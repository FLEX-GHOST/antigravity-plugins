<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Rust Production Suite Logo" />
</p>

# Rust Production Suite (`v5.6.0`)

An isolated, zero-dependency Antigravity plugin encoding the complete **Rust Edition 2024 & 1.85–1.101.0 (Dec 2026)** hyperscaler production systems engineering standard. Combines an always-on concise directive (`rules/AGENTS.md`), **9 progressive-disclosure skills**, **34 Exa-verified reference manuals**, and **2 deterministic offline Python 3 CLI tools** (`rust_audit.py` + `rust_config_gen.py`).

## What's Included

- **Always-On Directive:** `rules/AGENTS.md` (zero-panic, compiler-enforced architecture, multi-tenant hyperscale daemon patterns, real-time lock-free telemetry & zero-fake-metrics law, networking, async/`io_uring`, PQ TLS/Landlock ABI 1–12/`systemd` security, live profiling, testing, observability, and build-hygiene law)
- **9 Isolated Skills (34 Reference Manuals):**
  1. `rust-production-core` — Edition 2024 & `1.85–1.101.0` (`SyncView`, `#[optimize]`, Cargo `trim-paths = "object"`, `build.profile`/`install.profile`, `!`, core `Allocator` subset, `DropGuard`, strict stable-vs-nightly boundaries), strict lints, error architecture, API guidelines, Cargo zero-bloat & supply chain, plus CLI tools
  2. `rust-tokio-async` — Tokio `1.48–1.55.0` (`full` dropped `parking_lot` in `1.55.0`, stable `LocalRuntime`, exact `RuntimeMetrics` stable vs `tokio_unstable` matrix), non-blocking executors, `select!` cancellation safety, 5-stage graceful shutdown, Axum SSE/WS drain, subprocess & retry resilience, Linux `io_uring` & Thread-per-Core (`compio`/`monoio`)
  3. `rust-networking-and-protocols` — TCP tuning (`TCP_NODELAY`, keepalive, Linux `TCP_USER_TIMEOUT`), `Framed` codecs, HTTP/1.1 `pool_idle_timeout < nginx/ALB keepalive` (`hyper#2136`), HTTP/2, QUIC/HTTP/3 (`quinn`), gRPC (`tonic` + K8s L4 rebalancing + `buf`), WebSocket split single-writer fan-out, SRE 10% retry budgets, idempotency keys & Transactional Outbox
  4. `rust-architecture-and-clean-code` — Flat virtual Cargo workspaces (`crates/*`, matklad pattern), compiler-enforced Hexagonal Modular Monolith boundaries, Functional Core / Imperative Shell, Parse Don't Validate, modern `foo.rs` + `foo/` layout, `cargo xtask`, ADRs, composition root DI, and **Multi-Tenant Hyperscale Daemons** (`CompactMap`+`OnceLock`, lease-pinned SQLite-per-tenant working sets, inode `(dev, ino)` migration fast-path, `task_local!` `try_with` + `spawn_scoped`, `XChaCha20-Poly1305` vault, UDS/`SO_REUSEPORT`, dual-lane `ResourceGovernor`, live port probing + `AddrInUse` migration, lock-free `15 MiB` rotating logger, off-worker OS memory purge)
  5. `rust-concurrency-and-unsafe` — Atomic memory ordering, `SyncView` (`1.101.0`), `DashMap` deadlock prevention, lock hierarchies, `unsafe` soundness, Miri, TSan, Loom & Kani
  6. `rust-axum-and-security` — Axum `0.8.9`, 3-layer upload budgets, `rustls 0.23.49` (`aws-lc-rs` default `X25519MLKEM768` + `SECP384R1` shares, explicit `builder_with_provider`), `reqwest 0.13.5` (`rustls` default, opt-in `query`/`form`, 5-layer SSRF defense), `cap-std`, Linux `landlock` ABI `1–12` negotiation, hardened `systemd` (`Type=notify`/`WatchdogSec`), `cargo-auditable 0.7.8`/`cargo-vet 0.10.5`/`cargo-deny 0.22.3`, zero-leak `tracing`
  7. `rust-performance-and-memory` — Zero-copy `Bytes`, `Cow`, `NumBuffer`, struct padding, enum boxing, core `Allocator` API, `tikv-jemallocator 0.8.0` (jemalloc `5.4.0`), live `jemalloc_pprof 0.10.0` heap profiling, `-C force-frame-pointers=yes` eBPF flamegraphs, `tokio::runtime::RuntimeMetrics`, `ahash`, profiling
  8. `rust-storage-and-sqlite` — Buffered `tokio::fs`, crash-safe atomic Linux fsync (file + directory), SQLite `3.55.0` WAL (`rusqlite 0.44` / `sqlx 0.9.1` / `libsql 0.10`, single-writer `BEGIN IMMEDIATE`, `PRAGMA optimize=0x10002`, WAL checkpoint starvation), PostgreSQL `sqlx` (`PgPoolOptions`, `FOR UPDATE SKIP LOCKED` queues, `UNNEST` batching), and Redis Lua/pipelines
  9. `rust-testing-and-observability` — `cargo-nextest 0.9.154`, `#[tokio::test(start_paused = true)]` virtual time, `tower::ServiceExt::oneshot`, `#[sqlx::test]`, `wiremock`, `proptest`, `fail-rs` chaos failpoints, OpenTelemetry `0.33.1` ↔ `tracing-opentelemetry 0.34.0` exact pairing & W3C `traceparent`, bounded-cardinality Prometheus metrics, **lock-free real-time latency histograms & ring-buffer quantiles (`p50`/`p95`/`p99`)**, Axum `0.8` SRE telemetry middleware, and **zero-blocking Linux `/proc` delta sampling** (Zero-Fake-Telemetry Law)
- **Built-in Offline CLI Tools (Python 3 stdlib, zero external deps):**
  - `skills/rust-production-core/scripts/rust_audit.py` — **74-rule** deterministic static auditor (`--strict`, `--json`, `--run-tools`)
  - `skills/rust-production-core/scripts/rust_config_gen.py` — Production config & daemon starter generator (`Cargo.toml` lints + `trim-paths`, `workspace-toml`, `clippy.toml`, `deny.toml`, `rust-toolchain.toml` `1.101.0`, `.cargo/config.toml`, `adr`, `multi-tenant-daemon`, `realtime-telemetry`)

## Quick CLI Usage

```bash
# Audit any Rust workspace or crate (74 deterministic rules)
python3 ~/.gemini/config/plugins/rust/skills/rust-production-core/scripts/rust_audit.py /path/to/repo --strict

# Generate virtual Cargo workspace, lints, deny.toml, clippy.toml, ADR, multi-tenant daemon & real-time telemetry primitives
python3 ~/.gemini/config/plugins/rust/skills/rust-production-core/scripts/rust_config_gen.py --list
python3 ~/.gemini/config/plugins/rust/skills/rust-production-core/scripts/rust_config_gen.py --template multi-tenant-daemon
python3 ~/.gemini/config/plugins/rust/skills/rust-production-core/scripts/rust_config_gen.py --template realtime-telemetry
```

## License

MIT
