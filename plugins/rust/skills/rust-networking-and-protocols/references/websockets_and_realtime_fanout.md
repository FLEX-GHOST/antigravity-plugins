# WebSockets & High-Concurrency Real-Time Fan-Out in Rust

Production patterns for `axum::extract::ws`, `tokio-tungstenite`, and `sockudo-ws` handling 100K+ simultaneous persistent sockets.

## 1. The Split Reader/Writer Single-Writer Architecture

On a unified WebSocket stream, awaiting a write while a peer's TCP send window is full **stops polling the read half**, freezing Ping/Pong control frames and idle detection! Moreover, broadcasting sequentially across sockets lets one stalled mobile client block every other subscriber.

**Mandatory Architecture:**
1. Split the upgraded WebSocket into `(sink, stream)` (`ws.split()`).
2. Spawn a **dedicated single-writer task** owning `sink` and draining a **bounded** `mpsc::channel<Arc<Bytes>>(cap)` (e.g., `cap = 64–256`).
3. Keep the read task focused on inbound frames, Pong timestamps, and application commands, passing outgoing frames solely via the bounded channel.
4. Track both tasks in a `TaskTracker` + `CancellationToken` (sending RFC 6455 close code `1001 Going Away` on server shutdown).

```rust
use bytes::Bytes;
use std::sync::Arc;
use tokio::sync::mpsc;

pub enum FanoutResult {
    Delivered,
    SlowConsumerEvicted,
}

/// Non-blocking fan-out: never `.await` a slow socket inside a room broadcast loop!
pub fn send_or_evict(tx: &mpsc::Sender<Arc<Bytes>>, frame: &Arc<Bytes>) -> FanoutResult {
    match tx.try_send(Arc::clone(frame)) {
        Ok(()) => FanoutResult::Delivered,
        Err(mpsc::error::TrySendError::Full(_)) => FanoutResult::SlowConsumerEvicted,
        Err(mpsc::error::TrySendError::Closed(_)) => FanoutResult::SlowConsumerEvicted,
    }
}
```

- **Zero-Copy Fan-Out:** Serialize broadcast JSON/Protobuf **once** into `Arc<Bytes>` (or `tokio_tungstenite::tungstenite::Message` wrapping `Bytes`), then clone only the 8-byte `Arc` pointer across 10,000 subscribers!

## 2. Mandatory Frame Caps, Heartbeats & Idle Timeouts

| Control | Production Baseline | Why It Matters |
| :--- | :--- | :--- |
| `max_frame_size` | `64 KiB`–`1 MiB` (default 16 MiB is too high for public chats!) | Bounds single-frame allocation before message assembly. |
| `max_message_size` | `256 KiB`–`2 MiB` (default 64 MiB is OOM-prone!) | Bounds fragmented multi-frame reassembly memory per socket. |
| `read_buffer_size` | `4 KiB`–`8 KiB` for idle-heavy fleets | Dropping per-conn read buffer from 64 KiB -> 4 KiB saves **6 GB RAM** across 100K sockets! |
| Ping Interval + Pong Timeout | Ping every `25s`, disconnect (`1001`) if no Pong in `10s` | Detects dead mobile/NAT peers promptly; resets on any inbound frame. |
| Application-Data Idle Timeout | Separate timer resetting **only** on Text/Binary payloads | Prevents a stuck peer that still auto-replies to kernel/WS Pings from hiding a dead data stream. |
| Write Flush Timeout | `5s`–`10s` per `sink.send().await` | Guarantees a peer with zero TCP window gets disconnected rather than wedging the writer task forever. |

## 3. Slow-Consumer Policy & Multi-Node Scaling

- **Slow-Consumer Policies:** Choose explicitly per domain:
  1. **Disconnect & Re-sync (Default for chat/order books):** Evict when bounded channel overflows; client reconnects with `last_event_id` cursor.
  2. **Coalesce / Latest-Only (Telemetry/prices):** Use `tokio::sync::watch` or overwrite ring slot so slow dashboards receive the newest tick without backlog.
  3. **Drop Non-Critical Frames (Presence/typing):** Drop `P3` updates while reserving queue slots for `P0` state transitions.
- **Horizontal Fan-Out Across Nodes:** Partition local connection registries by shard (`DashMap` sharded by `RoomId` / `ConnId`, never global single `Mutex`) and bridge cross-node broadcasts via **NATS Core/JetStream** or **Redis Streams** with subject/topic sharding.
