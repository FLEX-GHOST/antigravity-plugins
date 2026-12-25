# TCP Socket Tuning, Framed Codecs, HTTP/2 & QUIC/HTTP/3 (`quinn`)

## 1. Socket-Level Hygiene & Half-Open Connection Detection

When a NAT gateway, firewall, or L4 load balancer silently drops idle connection state (sending neither `FIN` nor `RST`), writes continue succeeding into the local kernel send buffer while OS defaults take ~15 minutes to report failure.

Configure every production TCP listener and client (`socket2::Socket` -> `tokio::net::TcpStream` / `TcpListener`):

| Option | Production Baseline | Why It Matters |
| :--- | :--- | :--- |
| `TCP_NODELAY` | `true` | Disables Nagle's algorithm so small RPC/WS/TLS frames aren't delayed 40–200ms behind delayed ACKs. |
| `SO_KEEPALIVE` (`TCP_KEEPIDLE` / `INTVL` / `CNT`) | `20s` idle, `10s` interval, `3` probes | Detects vanished idle peers within ~50s across NATs/LBs. |
| `TCP_USER_TIMEOUT` (Linux) | `60s` (`>=` keepalive probe budget) | Fails active connections when transmitted data goes unacknowledged (note: on Linux `TCP_USER_TIMEOUT` overrides `TCP_KEEPCNT`!). |
| Listen Backlog (`listen(backlog)`) | `1024`–`4096` (match `net.core.somaxconn`) | Prevents SYN drops under connection bursts. |
| `SO_REUSEPORT` (Linux) | Optional for multi-accept-loop sharding | Lets multiple accept loops distribute incoming SYNs across cores (avoid if graceful rolling-restart drain across old/new PIDs requires strict single-listener handoff). |

```rust
use socket2::{SockRef, TcpKeepalive};
use std::time::Duration;
use tokio::net::TcpStream;

pub fn tune_tcp_socket(stream: &TcpStream) {
    let _ = stream.set_nodelay(true);
    let sock = SockRef::from(stream);
    let keepalive = TcpKeepalive::new()
        .with_time(Duration::from_secs(20))
        .with_interval(Duration::from_secs(10));
    #[cfg(any(target_os = "linux", target_os = "macos", target_os = "freebsd"))]
    let keepalive = keepalive.with_retries(3);
    if let Err(err) = sock.set_tcp_keepalive(&keepalive) {
        tracing::warn!(%err, "failed to set TCP keepalive; continuing with OS defaults");
    }
    #[cfg(target_os = "linux")]
    if let Err(err) = sock.set_tcp_user_timeout(Some(Duration::from_secs(60))) {
        tracing::warn!(%err, "failed to set TCP_USER_TIMEOUT");
    }
}
```

## 2. Length-Bounded Wire Framing (`tokio-util::codec::Framed`)

Never read arbitrary raw TCP byte streams with unbounded `read_to_end` or cancel-unsafe `read_exact` inside `tokio::select!`. Use `tokio_util::codec::{Framed, LengthDelimitedCodec}` with an explicit frame cap (`max_frame_length`) and zero-copy `BytesMut` -> `Bytes`:

```rust
use tokio_util::codec::{Framed, LengthDelimitedCodec};

let codec = LengthDelimitedCodec::builder()
    .length_field_length(4)
    .max_frame_length(1024 * 1024) // 1 MiB hard cap against OOM frames
    .new_codec();
let framed = Framed::new(tcp_stream, codec);
```

## 3. HTTP/1.1 Keep-Alive Pools & HTTP/2 Production Tuning (Hyper / Reqwest / Tonic)

### 3.1 HTTP/1.1 `pool_idle_timeout` vs Server Keep-Alive Race (`hyperium/hyper#2136`)

`reqwest`'s default `pool_idle_timeout` is **90 seconds**, whereas common reverse proxies and load balancers close idle HTTP/1.1 connections earlier (AWS ALB: `60s`, nginx default: `65s–75s`). When `pool_idle_timeout >= server_keepalive_timeout`, `hyper` can reuse a pooled socket at the exact instant the upstream sends `FIN`, failing requests with `hyper::Error(IncompleteMessage): connection closed before message completed`:
- **Mitigation:** Set `pool_idle_timeout` strictly **below** the upstream server/LB idle timeout (e.g., `Duration::from_secs(50)` or `55s` behind nginx/ALB; keep `tcp_keepalive(Duration::from_secs(15))`).
- **Retry Discipline:** Only retry idempotent `GET`/idempotency-key requests on `IncompleteMessage`; never blindly replay non-idempotent writes (`POST /sendMessage` or payment mutations) without verifying server state.

### 3.2 HTTP/2 Production Tuning

- **Keepalive Pings:** Enable `http2_keep_alive_interval(Some(Duration::from_secs(30)))` + `http2_keep_alive_timeout(Duration::from_secs(10))` + `http2_keep_alive_while_idle(true)` so intermediaries don't silently sever idle pooled HTTP/2 sockets. **Critical:** `http2_keep_alive_while_idle(true)` defaults to `false` and is a **silent no-op** unless `http2_keep_alive_interval` is also set!
- **Flow-Control Windows:** Use Hyper's `http2_adaptive_window(true)` for variable-RTT internet traffic, or explicit fixed windows (e.g., `initial_stream_window_size = 2–16 MiB`, `initial_connection_window_size = 4–32 MiB`) on high-bandwidth internal links (BDP = Bandwidth $\times$ RTT).
- **Rapid-Reset DoS Hardening (CVE-2023-44487):** Always cap `http2_max_concurrent_streams` (e.g., `100`–`256`), `http2_max_header_list_size` (`16 KiB`), and `http2_max_pending_accept_reset_streams` (`<= 50`) on public HTTP/2 listeners.

## 4. QUIC & HTTP/3 (`quinn` / `h3`)

QUIC eliminates TCP head-of-line blocking across multiplexed streams, merges TLS 1.3 into 1-RTT/0-RTT handshakes, and supports seamless IP migration (Wi-Fi <-> 5G).

Key `quinn::TransportConfig` production knobs:
- **`max_idle_timeout`:** Default `30s` (negotiated as `min(local, peer)`). Never set `None` on public servers.
- **`keep_alive_interval`:** Set strictly **below** `max_idle_timeout` (e.g., `10s` for a `30s` idle timeout) on at least one endpoint to keep NAT UDP bindings alive.
- **Stream & Memory Bounds:** Explicitly cap `max_concurrent_bidi_streams` (e.g., `100`), `max_concurrent_uni_streams` (e.g., `8`, or `0` if peer-initiated streams are forbidden), `stream_receive_window`, `receive_window` (larger than per-stream window so one paused stream cannot starve others), and **`send_window`** (bounds retained unacknowledged application buffers per connection so a fleet of slow peers cannot OOM the server!).
- **Congestion Control:** Select `CubicConfig` (default) or `BbrConfig` for lossy/high-BDP mobile networks.
