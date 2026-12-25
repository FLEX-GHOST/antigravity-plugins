# Allocator Hygiene (`tikv-jemallocator 0.8.0` / `jemalloc 5.4.0`), Core `Allocator` API & Fast Hashing

## 1. `tikv-jemallocator 0.8.0` Production Tuning (Linux x86_64 & ARM64)

Long-running multi-threaded Tokio services using glibc `malloc` often retain fragmented arenas and never return freed RSS pages promptly to the OS. `tikv-jemallocator 0.8.0` bundles **`jemalloc 5.4.0`** (paired with `jemalloc_pprof 0.10.0` for sampled live profiling — never enable per-allocation profiling in production and always secure the profiling endpoint!). Register `tikv-jemallocator` after bounding queues, caches, and worker pools:

```rust
#[cfg(not(target_env = "msvc"))]
#[global_allocator]
static GLOBAL: tikv_jemallocator::Jemalloc = tikv_jemallocator::Jemalloc;
```

### Critical Safety Rules
1. **Configure decay via `_RJEM_MALLOC_CONF` environment variable** (e.g., in systemd unit):
   ```ini
   Environment="_RJEM_MALLOC_CONF=dirty_decay_ms:1000,muzzy_decay_ms:0"
   ```
2. **NEVER set `background_thread:true` in `_RJEM_MALLOC_CONF` at process startup** — upstream jemalloc warns it can deadlock during static initialization before `main()`. Instead, enable background purging **dynamically after startup**:
   ```rust
   #[cfg(not(target_env = "msvc"))]
   if let Err(err) = tikv_jemalloc_ctl::background_thread::write(true) {
       tracing::warn!(%err, "failed to enable jemalloc background purge thread");
   }
   ```
3. **NEVER write `pub static _rjem_malloc_conf: &[u8] = b"...";`** — Rust slices are 16-byte fat pointers, whereas jemalloc C ABI expects a NUL-terminated `*const c_char` (`pub static _rjem_malloc_conf: *const c_char` or simply the env var). Using `&[u8]` is immediate C ABI Undefined Behavior.
4. **ARM64 Kernel Page Size Check:** Verify `getconf PAGESIZE` on target Linux ARM64 hosts. If deploying onto 64-KiB page kernels (e.g., some RHEL/Oracle/Asahi kernels), compile with:
   ```bash
   AARCH64_UNKNOWN_LINUX_GNU_JEMALLOC_SYS_WITH_LG_PAGE=16 cargo build --release --locked
   ```
5. **Off-Worker Periodic Arena Purge in Multi-Tenant Daemons:** After clearing tenant caches or evicting LRU entries, trigger jemalloc arena purge (`epoch`, `arena.4096.purge`/`decay`, `thread.tcache.flush`) and Linux glibc `malloc_trim(0)` strictly inside `tokio::task::spawn_blocking` — NEVER directly on Tokio async worker threads! For per-tenant structs, prefer `RwLock<AHashMap<K, V>>` + `OnceLock` over per-tenant `DashMap::new()` (`CPU*4` shard bloat). See [`multi_tenant_hyperscale_daemon_architecture.md`](../../rust-architecture-and-clean-code/references/multi_tenant_hyperscale_daemon_architecture.md).

## 2. Stabilized `std::alloc::Allocator` API (Rust 1.100+)

Rust 1.100 stabilized `std::alloc::Allocator`, `Global`, `System`, `Box::new_in`, `Vec::new_in`, and `Vec::with_capacity_in`:
- Enables per-request arena / bump allocators (`bumpalo`, custom pool allocators) plugged directly into standard `Vec<T, A>` and `Box<T, A>` for zero-fragmentation parser/request scratch arenas that free in O(1) at request end.
- Use `Vec::into_parts` / `Vec::from_parts` (1.100+) instead of raw `into_raw_parts` pointer arithmetic where applicable.

## 3. Fast Internal Hashing (`ahash` / `foldhash`) vs SipHash

- Standard `HashMap` uses SipHash 1-3 (cryptographically hardened against HashDoS, 2x–5x slower on small integer/enum keys).
- For **internal trusted keys** (`TenantId`, `i64`, `u64`, internal enums), use `ahash::AHashMap` / `AHashSet` (or `foldhash` used internally by `hashbrown`).
- **Keep cryptographic SipHash (`std::collections::HashMap`)** for any map keyed by untrusted external user input (HTTP headers, JSON object keys, query params) to prevent algorithmic HashDoS CPU exhaustion.
