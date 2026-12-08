# Production Rust Testing: `cargo-nextest`, Virtual Time, `proptest` & Failpoints

## 1. Deterministic Microsecond Async Tests (`tokio::time::pause`)

Never write `tokio::time::sleep(Duration::from_secs(5))` in real wall-clock tests (slow, flaky under CI CPU load). Use Tokio's built-in virtual clock (`start_paused = true` — Rust's counterpart to Go's `testing/synctest`):

```rust
#[tokio::test(start_paused = true)]
async fn retry_respects_30s_backoff_in_microseconds() {
    let start = tokio::time::Instant::now();
    tokio::time::sleep(std::time::Duration::from_secs(30)).await;
    assert_eq!(start.elapsed(), std::time::Duration::from_secs(30));
}
```
When all tasks on the single-threaded test runtime sleep, Tokio fast-forwards virtual time instantaneously!

## 2. In-Process Router, Real DB & HTTP Mocking Pyramid

| Layer | Canonical Tool | Why It Wins |
| :--- | :--- | :--- |
| **Pure Business Logic** | Plain `#[test]` + `proptest` | Runs in milliseconds; zero Tokio runtime, zero mocks, explores edge-case inputs automatically. |
| **Axum HTTP Stack** | `tower::ServiceExt::oneshot(req)` | Exercises full routing, extractors, auth middleware, and error mapping without binding a TCP port. |
| **Outbound HTTP (`reqwest`)** | `wiremock::MockServer` | Verifies exact headers (`Idempotency-Key`), timeouts, 429/5xx retries, and malformed bodies locally. |
| **PostgreSQL Repositories** | `#[sqlx::test(migrations = "./migrations")]` | Provisions an isolated database per test, runs real migrations, hands in `PgPool`, cleans up automatically. |
| **Multi-Service Dependencies** | `testcontainers` + `testcontainers-modules` | Real Redis/Kafka/Postgres/NATS containers gated behind `#[ignore]` / nextest filtersets. |
| **Crash/Boundary Chaos** | `fail-rs` (behind optional Cargo `failpoints` feature) | Zero-cost no-op in release builds; injects exact crashes between DB commit and outbox relay in tests! |

## 3. `cargo-nextest` CI Configuration (`.config/nextest.toml`)

`cargo-nextest` runs every test in its own isolated OS process (preventing shared global state contamination), enforces per-test timeouts, and supports `test-groups` to serialize DB/failpoint suites cleanly:

```toml
[profile.default]
slow-timeout = { period = "30s", terminate-after = 2 }

[profile.ci]
fail-fast = false
retries = { backoff = "fixed", count = 1, delay = "1s" }
junit = { path = "junit.xml" }

[test-groups]
serial-db = { max-threads = 1 }

[[profile.ci.overrides]]
filter = 'test(/db_integration|failpoint/)'
test-group = 'serial-db'
```

- **Keep Link Times Fast:** Remember each file in `tests/*.rs` compiles as its own separate crate! Group integration tests under one `tests/it/main.rs` entry crate with submodules (`tests/it/orders.rs`, `tests/it/auth.rs`) instead of 30 top-level `tests/*.rs` files.
