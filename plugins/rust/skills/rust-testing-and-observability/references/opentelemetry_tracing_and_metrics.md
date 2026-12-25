# OpenTelemetry, `tracing` W3C Propagation & Bounded Prometheus Metrics

## 1. End-to-End W3C Trace Context Across HTTP, gRPC & Async Queues

Distributed tracing breaks the moment a request enqueues an async job or outbox row unless you persist the W3C `traceparent` header alongside the payload and restore it as the parent span in the consumer worker!

```rust
use opentelemetry::propagation::TextMapPropagator;
use opentelemetry_sdk::propagation::TraceContextPropagator;
use std::collections::HashMap;
use tracing_opentelemetry::OpenTelemetrySpanExt;

/// Producer: capture current span's W3C traceparent for DB outbox / job queue row.
#[must_use]
pub fn capture_trace_carrier() -> HashMap<String, String> {
    let mut carrier = HashMap::new();
    let ctx = tracing::Span::current().context();
    TraceContextPropagator::new().inject_context(&ctx, &mut carrier);
    carrier
}

/// Consumer worker: attach job processing span to the originating request trace.
pub fn attach_parent_trace(span: &tracing::Span, carrier: &HashMap<String, String>) {
    let parent_ctx = TraceContextPropagator::new().extract(carrier);
    span.set_parent(parent_ctx);
}
```

## 2. Production `tracing` + `opentelemetry-otlp` Rules & Version Pairing (Dec 2026)

1. **Exact Version Pairing Trap (NEVER assume matching minor numbers!):**
   Per official `tracing-opentelemetry` release notes (Dec 2026):
   - `tracing-opentelemetry 0.34.0` ↔ **`opentelemetry 0.33.1`** (latest verified Dec 2026!)
   - `tracing-opentelemetry 0.32.x` ↔ `opentelemetry 0.31.x` (breaking: renamed `otel.status_message` → **`otel.status_description`**, removed `metrics_gauge_unstable`, changed context activation)
   - `tracing-opentelemetry 0.31.x` ↔ `opentelemetry 0.30.x`
2. **Always `#[tracing::instrument(skip_all, fields(...))]`** — bare `#[instrument]` leaks tokens, cookies, passwords, and multi-megabyte buffers into spans!
3. **Preserve `WorkerGuard` AND Flush TracerProvider on Shutdown:**
   - Bind `tracing_appender::non_blocking`'s guard to `let _log_guard = guard;` for the entire lifetime of `main()`.
   - During Stage 4 of graceful shutdown (after HTTP/workers drain), call `tracer_provider.shutdown()?` before exiting so the final batch of spans exports cleanly.
4. **Structured Output:** Emit JSON (`tracing_subscriber::fmt::layer().json()`) in containers or `tracing_journald::layer()` under systemd; disable regex in untrusted `EnvFilter` (`with_regex(false)`).

## 3. RED / USE Metrics With Strict Label Cardinality (`metrics` + Prometheus)

- **RED** (Inbound HTTP/gRPC): `http_requests_total{route, method, status_class}` + `http_request_duration_seconds{route, method}`.
- **USE** (DB pools, Tokio semaphores, bounded queues): `queue_depth{lane}`, `semaphore_available_permits{pool}`, `db_pool_connections_idle{pool}`.
- **Route Templates Only:** Always use Axum's `MatchedPath` (`/v1/orders/{id}`), NEVER raw `uri.path()` (`/v1/orders/98421`), and NEVER include `user_id`, `tenant_id`, or raw error strings as metric labels (cardinality explosion OOMs Prometheus and process RAM!).
- Expose `/metrics` strictly on an internal-only admin port (`127.0.0.1:9090` / VPC CIDR), never on the public internet listener.
