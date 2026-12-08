# Rust Production Systems Engineering Directive (`v4.0.0`)

## 1. Skill Routing (Load On Demand)
- **`rust-production-core`**: Ed. 2024 & Rust 1.85–1.100 (`!`, `Allocator`, `DropGuard`), zero-panic lints, `thiserror`/`anyhow`, Cargo `build-dir`, `rust_audit.py` (55 rules), `rust_config_gen.py`.
- **`rust-tokio-async`**: Non-blocking workers, `select!` cancel-safety, 5-stage shutdown, subprocess teardown, `backon`/`moka`/`governor`, Linux `io_uring` (`compio`/`monoio`).
- **`rust-networking-and-protocols`**: `TCP_NODELAY`/`TCP_USER_TIMEOUT`, `Framed`, HTTP/2, `quinn` QUIC, `tonic` gRPC, WebSocket single-writer fan-out, SRE 10% retry budgets & Outbox.
- **`rust-architecture-and-clean-code`**: Flat virtual Cargo workspaces (`crates/*`), Hexagonal Modular Monolith, Functional Core / Imperative Shell, `cargo xtask`, ADRs.
- **`rust-concurrency-and-unsafe`**: Atomics, `DashMap` deadlock safety, `unsafe` (`// SAFETY:`, Ed. 2024 FFI), Miri/TSan/Loom/Kani.
- **`rust-axum-and-security`**: Axum 0.8 (`/{id}`), 3-layer upload caps, `rustls` PQ (`aws-lc-rs` `X25519MLKEM768`), 5-layer SSRF, `cap-std`, Linux `landlock`, `systemd`, `cargo-auditable`/`vet`, `tracing(skip_all)`.
- **`rust-performance-and-memory`**: `Bytes`/`Cow`/`NumBuffer`, padding/boxing, `tikv-jemallocator`, `jemalloc_pprof`, `-C force-frame-pointers=yes`, `RuntimeMetrics`.
- **`rust-storage-and-sqlite`**: Buffered `tokio::fs`, atomic Linux fsync (file+dir), SQLite WAL (`>= 3.51.3`, `BEGIN IMMEDIATE`), Postgres `sqlx` (`SKIP LOCKED`), Redis.
- **`rust-testing-and-observability`**: `cargo-nextest`, virtual-time `tokio::test`, `oneshot`, `#[sqlx::test]`, `wiremock`, `proptest`, `fail-rs`, OpenTelemetry `traceparent`.

## 2. Non-Negotiable Red Lines
1. **Zero-Panic Ed. 2024**: Target `edition = "2024"` + `--locked`. Ban `set_var`/`remove_var`, `static mut`, `unwrap`/`expect`/`panic`/`indexing_slicing`/`await_holding_lock`/`undocumented_unsafe_blocks`. Override via `#[expect(..., reason = "...")]`; enable `overflow-checks = true` in release.
2. **Async & Resilience**: Zero blocking I/O on Tokio workers; drop sync locks before `.await`; ban `unbounded_channel`; gate `spawn_blocking` via `Semaphore`; `.kill_on_drop(true)` + explicit `child.kill().await`.
3. **Security & Storage**: Single `rustls` provider + checked `install_default()`; shared `reqwest::Client` with timeouts + SSRF + byte caps; `secrecy`/`subtle`; `tracing::instrument(skip_all)` + named `WorkerGuard`; SQLite WAL single-writer + atomic fsync.
4. **Verification Gate**: Run `rust_audit.py --strict`, `cargo fmt --all -- --check`, `cargo clippy --locked --all-targets -- -D warnings`, `cargo nextest run` (or `cargo test`), and `cargo deny check`. Never `cargo clean` a live binary in `target/release/`.
