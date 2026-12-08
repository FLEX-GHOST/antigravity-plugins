# Live Production Profiling: `jemalloc_pprof`, Frame Pointers & Stable `tokio::runtime::RuntimeMetrics`

Zero-guesswork continuous CPU, heap, and async-scheduler diagnostics for Rust services running on Linux (`x86_64` and `ARM64`).

---

## 1. Frame Pointers for Zero-Overhead Continuous CPU Flamegraphs (`perf` / eBPF)

By default, optimized Rust release builds omit frame pointers (`-fomit-frame-pointer`), forcing Linux `perf` and eBPF profilers (Parca, Pyroscope, Polar Signals) to fall back to expensive DWARF stack unwinding (which truncates deep async stacks and burns CPU).

### 1.1 Mandatory Linux Production Build Flag

Enable frame pointers in `.cargo/config.toml` (or CI `RUSTFLAGS`):

```toml
[target.x86_64-unknown-linux-gnu]
rustflags = ["-C", "force-frame-pointers=yes"]

[target.aarch64-unknown-linux-gnu]
rustflags = ["-C", "force-frame-pointers=yes"]
```

- **Measured cost:** ~`0.5–1%` CPU on `x86_64` (virtually zero on `aarch64` where `x29` is dedicated by AAPCS64).
- **Payoff:** Full, accurate kernel + user-space eBPF / `perf record -F 99 --call-graph fp` flamegraphs in production with `< 1%` overhead, even on stripped binaries (`strip = true`) when debug symbols are uploaded separately in CI.

---

## 2. Live Production Heap Profiling with `jemalloc_pprof` (`polarsignals/rust-jemalloc-pprof`)

Traditional heap profilers (`dhat`, `valgrind`) are too slow for production traffic. With `tikv-jemallocator` (`profiling` feature) + `jemalloc_pprof`, jemalloc statistically samples allocations every `2^N` bytes (`lg_prof_sample:19` = `512 KiB`) at `< 1%` runtime overhead and exports standard Go-compatible `pprof` `.pb.gz` profiles on demand!

### 2.1 Safe Configuration (Avoid the C ABI Fat-Pointer UB Trap!)

```toml
[target.'cfg(not(target_env = "msvc"))'.dependencies]
tikv-jemallocator = { version = "0.6", features = ["profiling", "unprefixed_malloc_on_supported_platforms"] }
jemalloc_pprof = { version = "0.7", features = ["symbolize"] }
```

**CRITICAL SAFETY RULE:** Configure jemalloc profiling via environment variable (`_RJEM_MALLOC_CONF` or `MALLOC_CONF` when `unprefixed_malloc_on_supported_platforms` is enabled) — **NEVER** declare `pub static malloc_conf: &[u8]` (a Rust `&[u8]` fat pointer is C ABI UB; if exported in code, it MUST be `#[unsafe(export_name = "malloc_conf")] pub static MALLOC_CONF: *const c_char = c"...".as_ptr();`!):

```bash
# Safe runtime env configuration (512 KiB avg sample interval, immediate dirty decay)
MALLOC_CONF="prof:true,prof_active:true,lg_prof_sample:19,dirty_decay_ms:1000,muzzy_decay_ms:0"
```

### 2.2 Internal-Only Axum `/debug/pprof/heap` Endpoint

Expose heap profiling **strictly on an internal loopback/admin listener** (`127.0.0.1:9091`) — NEVER on your public internet router!

```rust
use axum::{http::StatusCode, response::IntoResponse};

pub async fn heap_pprof_handler() -> Result<impl IntoResponse, (StatusCode, String)> {
    let ctl = jemalloc_pprof::PROF_CTL
        .as_ref()
        .ok_or((StatusCode::SERVICE_UNAVAILABLE, "jemalloc profiling disabled".into()))?;
    let mut prof = ctl.lock().await;
    if !prof.activated() {
        return Err((StatusCode::SERVICE_UNAVAILABLE, "jemalloc prof_active=false".into()));
    }
    let pprof_bytes = prof
        .dump_pprof()
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, format!("dump failed: {e}")))?;
    Ok((
        [(axum::http::header::CONTENT_TYPE, "application/octet-stream")],
        pprof_bytes,
    ))
}
```

Inspect live production memory leaks immediately with:
```bash
go tool pprof -http=127.0.0.1:8080 http://127.0.0.1:9091/debug/pprof/heap
```

---

## 3. Stable `tokio::runtime::RuntimeMetrics` Telemetry (Zero `tokio_unstable` Required)

Verified against `docs.rs/tokio/latest/tokio/runtime/struct.RuntimeMetrics.html` (`rt` feature):

| Stable Method | Meaning | Production Alert / Diagnosis |
| :--- | :--- | :--- |
| `metrics.num_workers()` | Configured worker thread count (`1` on `current_thread`) | Sanity-check cgroup CPU pinning |
| `metrics.num_alive_tasks()` | Current live spawned tasks *(replaces deprecated `active_tasks_count`)* | Monotonic upward drift = **task leak** (forgotten `tokio::spawn` without `CancellationToken`/`JoinSet`!) |
| `metrics.global_queue_depth()` | Tasks waiting in the runtime's global injection queue | Sustained spike (`> num_workers * 8`) = **worker starvation** (blocking sync I/O, CPU loop, or sync mutex held across `.await`!) |

### 3.1 Periodic Runtime Metrics Exporter & Worker Naming

```rust
let rt = tokio::runtime::Builder::new_multi_thread()
    .enable_all()
    .thread_name("svc-tokio-worker")
    .build()?;
```

Export `Handle::current().metrics()` on a 5-second scrape timer into Prometheus gauges (`tokio_workers`, `tokio_alive_tasks`, `tokio_global_queue_depth`). Pair with `RUSTFLAGS="--cfg tokio_unstable"` strictly in staging/canary builds when deep per-worker steal counts, busy durations, or `tokio-console` live task inspection are needed.
