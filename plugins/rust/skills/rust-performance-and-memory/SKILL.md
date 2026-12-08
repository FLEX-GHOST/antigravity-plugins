---
name: rust-performance-and-memory
version: 4.0.0
description: >-
  High-performance & low-RAM Rust: zero-copy Bytes/Cow/NumBuffer, struct layout, tikv-jemallocator, live jemalloc_pprof heap profiling, frame-pointer eBPF flamegraphs, and RuntimeMetrics.
license: MIT
---

# Rust Performance & Low-Allocation Memory Discipline

Zero-copy hot paths, cache-friendly memory layouts, disciplined allocator tuning, and measured release optimization.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Zero-Copy & Memory Layout** | `bytes::Bytes`/`BytesMut`, `Cow<'a, str>`, scratch buffer reuse + `core::fmt::NumBuffer` (1.98+), `SmallVec`/`ArrayVec`, descending-alignment struct field ordering, `Box<T>` enum boxing, `Box<[T]>` slices, disk offloading. | [`zero_copy_and_memory_layout.md`](references/zero_copy_and_memory_layout.md) |
| **2. Jemalloc, Allocator API & Hashing** | `tikv-jemallocator` safe `_RJEM_MALLOC_CONF` decay & post-startup `background_thread::write(true)`, ARM64 `LG_PAGE=16`, `std::alloc::Allocator` (1.100), `ahash`/`foldhash` vs SipHash HashDoS boundary. | [`jemalloc_allocators_and_hashing.md`](references/jemalloc_allocators_and_hashing.md) |
| **3. Profiling & Release Tuning** | `#[inline]` / `#[cold]` / `core::hint::cold_path` (1.95), release profile (`opt-level=3`, `lto="thin"`, `codegen-units=1`, `overflow-checks=true`), `criterion`, `cargo-flamegraph`, `dhat`, `heaptrack`, `cargo-bloat`. | [`profiling_and_release_tuning.md`](references/profiling_and_release_tuning.md) |
| **4. Live `jemalloc_pprof`, Frame Pointers & `RuntimeMetrics`** | `-C force-frame-pointers=yes` for `<1%` overhead `perf`/eBPF flamegraphs, `jemalloc_pprof` internal `/debug/pprof/heap` (`lg_prof_sample:19`, safe `MALLOC_CONF` env vs C ABI trap), and stable `tokio::runtime::RuntimeMetrics` (`num_workers`, `num_alive_tasks`, `global_queue_depth`). | [`live_profiling_jemalloc_pprof_and_runtime_metrics.md`](references/live_profiling_jemalloc_pprof_and_runtime_metrics.md) |

## 2. Core Low-RAM Laws

1. **Bound Queues & Caches First:** Allocator tuning never fixes an unbounded `HashMap` or channel.
2. **Never Clone `Vec<u8>` or `format!()` in Hot Loops:** Use `bytes::Bytes` zero-copy slicing, `Cow<'a, str>`, reusable `String`/`BytesMut` scratch buffers, and `core::fmt::NumBuffer` (`format_into`) for zero-alloc integer formatting.
3. **Eliminate Padding & Enum Bloat:** Order struct fields by descending alignment (8 -> 4 -> 2 -> 1 bytes) and `Box<T>` large enum variants.
4. **Safe Jemalloc Tuning:** Set `_RJEM_MALLOC_CONF=dirty_decay_ms:1000,muzzy_decay_ms:0` and enable `tikv_jemalloc_ctl::background_thread::write(true)` **after** startup — never `background_thread:true` at init and never `pub static _rjem_malloc_conf: &[u8]`.
5. **Never Hold Large Media in RAM:** Stream media to per-job temp files on disk and store only `PathBuf`.
