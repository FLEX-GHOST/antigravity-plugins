# Inlining Discipline, Release Profiles & Empirical Profiling

Never optimize blindly — profile first, optimize the proven bottleneck, and verify with benchmarks.

## 1. Hot/Cold Path Hints

- **`#[inline]`:** Apply selectively to small (< 15 lines) frequently called helpers across crate boundaries to unlock constant folding and SIMD auto-vectorization. Over-inlining bloats L1 instruction cache and slows compilation.
- **Cold Error & Bailout Paths:** Annotate rare error constructors and fallback handlers with `#[cold]` + `#[inline(never)]`, or branch with `core::hint::cold_path()` (stable Rust 1.95+) so error formatting instructions stay out of the CPU's hot instruction cache:
  ```rust
  if payload.len() > MAX_FRAME {
      core::hint::cold_path();
      return Err(FrameError::TooLarge(payload.len()));
  }
  ```

## 2. Production Release Profile

```toml
[profile.release]
opt-level = 3
lto = "thin"
codegen-units = 1
strip = true
overflow-checks = true
# `unwind` for multi-tenant Tokio task isolation; `abort` only for single-purpose supervised daemons
panic = "unwind"
```

- When profiling a release binary without shipping symbols to production, use a dedicated profile inheriting `release`:
  ```toml
  [profile.profiling]
  inherits = "release"
  debug = "line-tables-only"
  strip = false
  ```

## 3. Empirical Profiling Toolkit

| Bottleneck | Tool | Command |
| :--- | :--- | :--- |
| **Microbenchmarks & regressions** | `criterion` / `divan` | `cargo bench` |
| **CPU hot spots** | `cargo-flamegraph` (`perf` / `dtrace`) | `cargo flamegraph --profile profiling -- <args>` |
| **Heap allocation counts & churn** | `dhat-rs` / `heaptrack` / `bytehound` | `heaptrack ./target/profiling/<bin>` |
| **Binary size bloat** | `cargo-bloat` / `twiggy` | `cargo bloat --release --crates` |
| **Compile-time bottlenecks** | `cargo build --timings` | Inspect `target/cargo-timings/cargo-timing.html` |
| **Async task stalls / lock contention** | `tokio-console` | `RUSTFLAGS="--cfg tokio_unstable"` in staging builds |
