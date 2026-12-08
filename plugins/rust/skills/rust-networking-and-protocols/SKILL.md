---
name: rust-networking-and-protocols
version: 3.0.0
description: >-
  Rust production networking: TCP_NODELAY/TCP_USER_TIMEOUT, Framed codecs, HTTP/2, QUIC/quinn, tonic gRPC, WebSocket single-writer fan-out, SRE retry budgets, and Transactional Outbox.
license: MIT
---

# Rust Production Networking, Protocols & Distributed Resilience

Hyperscaler transport, wire-protocol, RPC, WebSocket fan-out, and fault-tolerant communication engineering manual for Rust.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. TCP, Framing, HTTP/2 & QUIC/HTTP/3** | `TCP_NODELAY`, `TCP_KEEPIDLE`/`INTVL`/`CNT`, Linux `TCP_USER_TIMEOUT` (catching blackholed NAT/LB drops in ~60s instead of 15m), `SO_REUSEPORT`, `tokio-util::codec::Framed` + `LengthDelimitedCodec`, HTTP/2 adaptive/fixed windows & rapid-reset protection, `quinn` QUIC transport tuning. | [`tcp_quic_and_http2_tuning.md`](references/tcp_quic_and_http2_tuning.md) |
| **2. gRPC (`tonic`), Protobuf & K8s LB** | `tonic` + `prost` server/client tuning, deadline propagation, `tower` interceptors, HTTP/2 keepalive, K8s L4 `max_connection_age` recycling (including `tonic 0.14.6` `#2905` grace bug caveat), streaming backpressure, `buf` breaking-change governance. | [`grpc_tonic_and_protobuf.md`](references/grpc_tonic_and_protobuf.md) |
| **3. WebSockets & Real-Time Fan-Out** | Avoiding unified-stream read/write deadlock via `split()`, dedicated single-writer bounded channel pump, `max_frame_size` + `max_message_size`, Ping/Pong heartbeat vs data-only idle timeout, slow-consumer eviction, `Arc<Bytes>` zero-copy broadcast, NATS/Redis sharding. | [`websockets_and_realtime_fanout.md`](references/websockets_and_realtime_fanout.md) |
| **4. Distributed Resilience & Outbox** | Preventing metastatic retry storms (Google SRE <=3 attempts + 10% retry budget + single-hop retry), Full Jitter, AIMD adaptive concurrency & Little's Law, circuit breakers, bulkheads, `Idempotency-Key` + `UUIDv7`, Transactional Outbox (`FOR UPDATE SKIP LOCKED`, 3 failure buckets). | [`distributed_resilience_and_outbox.md`](references/distributed_resilience_and_outbox.md) |

## 2. Core Networking Red Lines

1. **Detect Half-Open Blackholed Sockets Fast:** Always configure `TCP_NODELAY`, TCP keepalive (`20s` idle, `10s` interval, `3` probes), and Linux `TCP_USER_TIMEOUT` (`60s`) alongside application heartbeats — never wait 15 minutes for OS defaults.
2. **Bound Every Frame, Stream & Buffer:** Cap `LengthDelimitedCodec::max_frame_length`, WebSocket `max_frame_size` & `max_message_size`, HTTP/2 `max_concurrent_streams` & pending reset limits, and QUIC `send_window`/`receive_window`.
3. **Never Fan-Out Sequentially Across Sockets:** Give every WebSocket/stream a bounded per-client queue and a dedicated writer task; evict slow consumers instead of letting one dead socket stall the broadcast loop.
4. **Never Create Metastatic Retry Storms:** Retry only idempotent operations (or carry `Idempotency-Key`), only at the hop immediately above failure, with Full Jitter, caller-deadline checks, and a 10% client retry budget.
