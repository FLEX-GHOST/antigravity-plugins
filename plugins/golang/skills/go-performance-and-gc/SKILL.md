---
name: go-performance-and-gc
version: 3.5.0
description: >-
  Go performance & GC: Green Tea GC, container GOMAXPROCS, GOMEMLIMIT, escape analysis, sync.Pool, cpu.CacheLinePad false sharing, lock-free runtime/metrics, BCE, FlightRecorder, and PGO.
license: MIT
---

# Go Performance, Green Tea GC & Zero-Allocation Engineering

Measured, profile-driven optimization manual for low-latency, high-density Go services (including 100K+ tenant runtimes).

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Green Tea GC, `GOMEMLIMIT` & `GOMAXPROCS`** | Go 1.26+ Green Tea page-oriented GC (10–40% lower GC CPU), container-aware dynamic `GOMAXPROCS` (1.25+), `GOMEMLIMIT` (~90% container limit + thrashing guard), `GOGC` tuning, Go 1.27 size-specialized allocator. | [`gc_gomemlimit_and_greentea.md`](references/gc_gomemlimit_and_greentea.md) |
| **2. Zero-Alloc, `sync.Pool` & Escape Analysis** | `-gcflags="-m"` escape analysis, `sync.Pool` safe `.Reset()` + max-capacity drop guard, `strings.Builder`, `strconv.Append*`, preallocated slices/maps, avoiding interface boxing & `+` string concat, pointer-free value types. | [`zero_alloc_pool_and_escape_analysis.md`](references/zero_alloc_pool_and_escape_analysis.md) |
| **3. `pprof`, `FlightRecorder` & PGO** | `pprof` (`alloc_space` vs `inuse_space`, CPU, mutex, block, `goroutineleak`), `runtime/trace.FlightRecorder` (1.25 GA) sliding window capture, Profile-Guided Optimization (`default.pgo`), `testing.B.Loop()` + `benchstat`. | [`pprof_flightrecorder_and_pgo.md`](references/pprof_flightrecorder_and_pgo.md) |
| **4. False Sharing, `runtime/metrics` & BCE** | x86_64 64 B vs ARM64 128 B cache-line false sharing (`cpu.CacheLinePad`, sharded counters), banning STW `runtime.ReadMemStats`/`expvar` for lock-free `runtime/metrics`, BCE proofs (`-d=ssa/prove/debug=on`), `iter.Seq` tradeoffs, `unique.Make` & `weak.Pointer` + `runtime.AddCleanup` caches. | [`false_sharing_runtime_metrics_and_bce.md`](references/false_sharing_runtime_metrics_and_bce.md) |

## 2. Core Performance Laws

1. **Measure First, Optimize Second:** Never introduce `sync.Pool`, `unsafe`, or micro-tricks without a `b.Loop()` benchmark (`-benchmem`) or `pprof` flamegraph proving the bottleneck.
2. **Set `GOMEMLIMIT` (~90% Container Cap):** Let Go 1.26+'s Green Tea GC and Go 1.25+'s container-aware `GOMAXPROCS` work automatically; leave `GOGC=100` unless profiles prove otherwise.
3. **Cap Pooled Buffer Sizes:** Always `.Reset()` objects before `sync.Pool.Put`, and **discard** buffers whose capacity grew above a ceiling (e.g., `64 KiB`) so one giant request never pins megabytes across every P's pool!
4. **Keep Large Inactive State Off the Heap:** Evict idle tenant/session state to SQLite/disk rather than holding unbounded in-memory maps.
