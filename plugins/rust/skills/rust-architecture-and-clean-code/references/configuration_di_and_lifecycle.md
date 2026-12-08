# Configuration, Dependency Injection & Composition Root Lifecycle

## 1. Parse & Validate Configuration Once at Startup

Never scatter `std::env::var("DB_URL")` calls across domain or handler files (untestable, crashes 3 hours after boot when a rare code path runs!). Parse, validate, and freeze all configuration into a strongly typed `AppConfig` struct at boot inside `crates/server`:

```rust
use secrecy::SecretString;
use std::net::SocketAddr;
use std::time::Duration;

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub listen_addr: SocketAddr,
    pub database_url: SecretString,
    pub max_db_conns: u32,
    pub request_timeout: Duration,
    pub shutdown_drain: Duration,
}
```
- Fail fast at startup with a clear diagnostic naming every missing/invalid variable.
- Wrap all secrets (`database_url`, `api_key`, `jwt_secret`) in `secrecy::SecretString` so logging `tracing::info!(?cfg, "loaded config")` never leaks credentials.

## 2. Explicit Constructor DI (No Reflection Containers Needed)

Rust requires zero magic DI frameworks. Assemble the dependency graph explicitly in one readable function (`crates/server/src/app.rs` or `main.rs`) — the compiler guarantees every dependency is satisfied and acyclic!

### Static Generics vs `Arc<dyn Trait>` Rule of Thumb
- **Core hot-path / small service:** Generic struct `pub struct OrderService<R, E> { repo: R, events: E }` — zero vtable overhead, fully inlined.
- **Large multi-domain HTTP/gRPC server (10+ services in `AppState`):** Wrap boundary ports in `Arc<dyn OrderRepo + Send + Sync>` inside `AppState` to eliminate gnarly 12-parameter generic signatures (`Router<AppState<A, B, C, D, E, ...>>`) and keep compile times fast!

## 3. Clean Composition Root (`crates/server/src/main.rs`)

Keep `main.rs` short (< 80 lines), linear, and readable from top to bottom:
1. Install process-level `rustls::crypto::aws_lc_rs::default_provider().install_default()` once.
2. Enable jemalloc post-startup `background_thread::write(true)` (if using jemalloc).
3. Initialize structured `tracing` and bind `let _log_guard = ...;` for the full lifetime of `main()`.
4. Load & validate `AppConfig`.
5. Construct infrastructure adapters (DB pool + SQLite/Postgres health check, shared `reqwest::Client`, broker client).
6. Wire domain services (`OrderService`, `BillingService`) and transport routers (`api_http`, `api_grpc`) + internal diagnostics server.
7. Run all subsystems under shared `CancellationToken` + `TaskTracker`, executing the 5-stage reverse-dependency graceful shutdown on `SIGTERM`/`SIGINT`.
8. Exit with structured status code (never `std::process::exit` before dropping `_log_guard` and closing DB pools!).
