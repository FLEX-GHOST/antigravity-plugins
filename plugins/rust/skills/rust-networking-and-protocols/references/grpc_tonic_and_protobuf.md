# Production gRPC (`tonic` + `prost`), Protobuf Governance & Kubernetes LB

## 1. Hardened `tonic` Server & Client Configuration

Default `tonic::transport::Server` disables HTTP/2 keepalive, TCP keepalive, and concurrency limits. Always configure explicit bounds:

```rust
use std::time::Duration;
use tonic::transport::Server;

Server::builder()
    .tcp_nodelay(true)
    .tcp_keepalive(Some(Duration::from_secs(20)))
    .tcp_keepalive_interval(Some(Duration::from_secs(10)))
    .tcp_keepalive_retries(Some(3))
    .http2_keepalive_interval(Some(Duration::from_secs(30)))
    .http2_keepalive_timeout(Some(Duration::from_secs(10)))
    .max_concurrent_streams(200)
    .concurrency_limit_per_connection(128)
    .timeout(Duration::from_secs(15))
    .add_service(
        MyServiceServer::new(service)
            .max_decoding_message_size(4 * 1024 * 1024) // 4 MiB cap
            .max_encoding_message_size(4 * 1024 * 1024),
    )
    .serve_with_shutdown(addr, shutdown_signal)
    .await?;
```

- **Important `tonic` Gotcha:** `.tcp_keepalive(...)` and `.tcp_nodelay(...)` on `Server::builder()` are **ignored** when using `.serve_with_incoming(stream)` — tune the accepted `TcpStream` yourself inside the incoming stream wrapper!

## 2. Kubernetes L4 Load Balancing & `max_connection_age` Caveat

gRPC multiplexes all RPCs over a single persistent HTTP/2 TCP connection. Behind a Kubernetes `ClusterIP` (L4 iptables/IPVS) service, newly scaled-up pods receive **zero traffic** from existing clients until connections recycle!

Two production solutions:
1. **L7 Load Balancing (Preferred at Scale):** Use Envoy/Linkerd/Istio sidecar, gRPC xDS, or client-side DNS balancing over a headless Kubernetes Service (`clusterIP: None`) with `tonic::transport::Channel::balance_channel`.
2. **Server-Side Connection Recycling (`max_connection_age`):** Periodically send HTTP/2 `GOAWAY` (e.g., every 5–15 minutes) so clients cleanly open fresh connections across new pods.
   - **CRITICAL `tonic 0.14.6` Caveat (`grpc/grpc-rust#2905`, Oct 2026):** In `tonic 0.14.6`, setting **both** `max_connection_age` AND `max_connection_age_grace` triggered a bug where graceful `GOAWAY` at `max_connection_age` was skipped and in-flight requests were force-cut at `age + grace`. Verify your `tonic` release includes the fix before enabling both together!

## 3. Deadlines, Interceptors & Streaming Backpressure

- **Deadline Propagation:** Always attach a deadline on outbound `tonic::Request::set_timeout(remaining)` derived from the incoming request's `grpc-timeout` header — never issue an unbounded RPC or retry past the caller's remaining deadline.
- **Tower Layers Over Raw Interceptors:** Compose auth, request-ID propagation, OpenTelemetry tracing, and metrics as standard `tower::Layer` middleware so the same stack works identically across Axum and Tonic.
- **Bounded Streaming Channels:** Feed server-streaming RPCs (`ReceiverStream::new(rx)`) through a **bounded** `tokio::sync::mpsc::channel(cap)` so slow gRPC clients exert backpressure via HTTP/2 flow control instead of inflating server RAM.
- **Status Code Hygiene:** Map domain errors cleanly to canonical `tonic::Code` values (`InvalidArgument`, `NotFound`, `AlreadyExists`, `PermissionDenied`, `FailedPrecondition`, `ResourceExhausted`, `Unavailable`, `DeadlineExceeded`) — never leak raw SQL errors in `Status::message`.

## 4. Protobuf Contract Governance (`buf`)

1. Enforce `buf lint` and `buf breaking --against '.git#branch=main'` in CI on every PR.
2. **Never reuse or renumber deleted field tags** — always mark removed numbers and names `reserved 4, 7; reserved "legacy_field";`.
3. Version packages explicitly (`package acme.billing.v1;`) and use `prost` generated types strictly inside the gRPC adapter crate — translate into pure domain types at the boundary.
