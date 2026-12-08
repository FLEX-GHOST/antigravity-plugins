---
name: rust-testing-and-observability
version: 3.5.0
description: >-
  Rust testing & observability: cargo-nextest, tokio::time::pause virtual clock, Axum oneshot, #[sqlx::test], wiremock, proptest, fail-rs chaos, OpenTelemetry traceparent, and metrics.
license: MIT
---

# Rust Testing, Deterministic Simulation & OpenTelemetry Observability

Zero-flakiness test architecture and end-to-end distributed telemetry manual for production Rust systems.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. `nextest`, Virtual Time & Chaos Testing** | `cargo-nextest` (`.config/nextest.toml` profiles & DB test-groups), `#[tokio::test(start_paused = true)]` / `tokio::time::pause()` microsecond timer testing, in-process `router.oneshot()`, `#[sqlx::test]`, `wiremock`, `proptest`, `insta`, and zero-cost `fail-rs` failpoints. | [`testing_nextest_proptest_and_virtual_time.md`](references/testing_nextest_proptest_and_virtual_time.md) |
| **2. OpenTelemetry, `tracing` & RED/USE Metrics** | `tracing` + `tracing-opentelemetry` + `opentelemetry-otlp`, W3C `traceparent` propagation across HTTP/gRPC and async Postgres job queues, `tower-http` `TraceLayer`, `metrics` Prometheus RED/USE histograms with bounded labels, and graceful span flush before `WorkerGuard` drop. | [`opentelemetry_tracing_and_metrics.md`](references/opentelemetry_tracing_and_metrics.md) |

## 2. Core Testing & Telemetry Laws

1. **Zero Real `sleep()` in Retry/Timeout Tests:** Always use `#[tokio::test(start_paused = true)]` (or `tokio::time::pause()`) so 30-second backoff and shutdown drain tests execute deterministically in `< 5 ms`.
2. **Test HTTP Stacks In-Process First:** Drive Axum routers directly via `tower::ServiceExt::oneshot(Request)` (zero ports, zero flakiness) and mock outbound HTTP via `wiremock::MockServer`; reserve real `TcpListener` sockets for thin smoke tests.
3. **Propagate W3C `traceparent` Across Every Async Hop:** Inject trace context into outbound HTTP/gRPC headers AND durable database job/outbox envelopes so consumer worker spans link seamlessly to the originating request.
4. **Never Leak Secrets or Explode Label Cardinality:** Always `#[tracing::instrument(skip_all, fields(...))]`, keep `WorkerGuard` alive until full drain, and never attach user IDs or raw URLs to metric labels.
