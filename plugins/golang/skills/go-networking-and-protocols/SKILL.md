---
name: go-networking-and-protocols
version: 3.0.0
description: >-
  Go production networking: KeepAliveConfig + TCP_USER_TIMEOUT, HTTP2Config/h2c, quic-go HTTP/3, gRPC/ConnectRPC, coder/websocket & 1M-conn gobwas/ws, SRE retry budgets, and Outbox.
license: MIT
---

# Go Production Networking, Protocols & Distributed Resilience

Hyperscaler transport, RPC, 1M-connection WebSocket, and fault-tolerant communication engineering manual for Go `1.24–1.27+`.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. TCP, HTTP/2, HTTP/3 & Kernel Tuning** | `net.KeepAliveConfig` (`Idle`/`Interval`/`Count`), Linux `TCP_USER_TIMEOUT` via `Dialer.Control`, `TCP_NODELAY`, `SO_REUSEPORT`, native Go 1.24+ `http.HTTP2Config` (`ReadIdleTimeout`/`PingTimeout`/`MaxConcurrentStreams`) & `http.Protocols` (h2c), `quic-go` HTTP/3 (FIPS 140-3 in v0.60+), zero-copy `io.Copy` `splice`. | [`tcp_http2_http3_and_kernel_tuning.md`](references/tcp_http2_http3_and_kernel_tuning.md) |
| **2. gRPC, ConnectRPC & Protobuf** | `google.golang.org/grpc` `keepalive.EnforcementPolicy` + `ServerParameters` (`MaxConnectionAge` + `MaxConnectionAgeGrace` for K8s L4 rebalancing), `ClientParameters`, `ConnectRPC` (`WithReadMaxBytes`, `http.Protocols` h2c), streaming backpressure, `buf` schema governance. | [`grpc_connectrpc_and_protobuf.md`](references/grpc_connectrpc_and_protobuf.md) |
| **3. WebSockets & 1M-Connection Scale** | `github.com/coder/websocket` (idiomatic, context-first, zero-dep, up to ~100K conns) vs `github.com/gobwas/ws` + epoll reactor (~2.9 GB for 1M conns), single-writer write-pump goroutine, Ping/Pong read deadlines, `SetReadLimit`, slow-consumer eviction, zero-copy fan-out. | [`websockets_and_million_connections.md`](references/websockets_and_million_connections.md) |
| **4. Distributed Resilience & Outbox** | Preventing metastatic retry storms (Google SRE <=3 attempts + 10% retry budget + single-hop retry), Full Jitter, AIMD adaptive concurrency & Little's Law, circuit breakers (`gobreaker`), bulkheads, `Idempotency-Key` + `UUIDv7`, Transactional Outbox (`FOR UPDATE SKIP LOCKED`, 3 failure buckets). | [`distributed_resilience_and_outbox.md`](references/distributed_resilience_and_outbox.md) |

## 2. Core Networking Red Lines

1. **Use Modern Stdlib Transport APIs (Go 1.23–1.27):** Configure `net.KeepAliveConfig`, `http.HTTP2Config` (ping/keepalive + concurrent stream caps), and `http.Protocols` (h2c) directly on `net/http` — pair with Linux `TCP_USER_TIMEOUT` in `Dialer.Control` to catch silent NAT/LB blackholes in ~60s instead of 15 minutes.
2. **Never Leave gRPC Connections Infinite Behind K8s ClusterIP:** Always configure `keepalive.ServerParameters{MaxConnectionAge, MaxConnectionAgeGrace}` and coordinate client `keepalive.ClientParameters` with `EnforcementPolicy` so pods rebalance cleanly without `GOAWAY ENHANCE_YOUR_CALM`.
3. **Never Broadcast Synchronously Over WebSockets:** Enforce `SetReadLimit`, Ping/Pong liveness, a bounded per-client send channel, and explicit slow-consumer eviction.
4. **Never Trigger Retry Storms:** Check `ctx.Err()` before retrying, cap attempts (<=3), enforce a 10% fleet retry budget with Full Jitter, and carry `Idempotency-Key` on write retries.
