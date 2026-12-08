# False Sharing, Lock-Free `runtime/metrics`, BCE & Modern Memory Patterns (Go 1.24–1.27+)

Microarchitectural and runtime observability standards for high-throughput, low-tail-latency Go services running on modern x86_64 and ARM64 (AWS Graviton / Apple Silicon / Ampere) servers.

---

## 1. CPU Cache-Line False Sharing (x86_64 64 B vs ARM64 128 B)

When two goroutines on different CPU cores mutate **independent** fields or array elements residing on the **same CPU cache line**, the hardware MESI/MOESI cache-coherency protocol continuously invalidates and bounces the line across L1/L2 caches (**false sharing**).

- **x86_64:** `64`-byte cache lines.
- **ARM64 (Apple Silicon, Graviton, Ampere) & s390x/ppc64:** `128`-byte cache-line / spatial-prefetch granularity. Hardcoding `[64]byte` padding STILL suffers false sharing on ARM64!

### 1.1 Use `golang.org/x/sys/cpu.CacheLinePad` (Architecture-Adaptive)

`cpu.CacheLinePad` automatically evaluates to the exact cache-line size for the compiled `GOARCH` (`64` bytes on `amd64`, `128` bytes on `arm64`/`ppc64le`/`s390x`).

```go
package metrics

import (
    "sync/atomic"
    "golang.org/x/sys/cpu"
)

// BAD: adjacent atomic counters share one cache line -> 8x-10x slowdown under contention.
type ContendedCounters struct {
    Accepted atomic.Int64
    Rejected atomic.Int64
    Retried  atomic.Int64
}

// GOOD: isolate hot independent writers onto separate cache lines.
type PaddedCounters struct {
    Accepted atomic.Int64
    _        cpu.CacheLinePad
    Rejected atomic.Int64
    _        cpu.CacheLinePad
    Retried  atomic.Int64
    _        cpu.CacheLinePad
}
```

### 1.2 Sharded Per-Worker Counters & Local Accumulation

Even with padding, a single shared `atomic.Int64` incremented by 64 goroutines creates true cache-line contention. Two proven production eliminations:
1. **Local accumulation before flush:** In batch/worker loops, accumulate into a stack-local `var n int64` and perform **one** `counter.Add(n)` per batch/request instead of per item (measured **10.1× faster** across 8 goroutines in benchmarks).
2. **Sharded striped counters:** Allocate a fixed power-of-two array of padded counters (`[64]struct { v atomic.Int64; _ cpu.CacheLinePad }`), index by worker ID or hash (`workerID & 63`), and sum on scrape.

```go
type ShardedCounter struct {
    shards [64]struct {
        v atomic.Int64
        _ cpu.CacheLinePad
    }
}

func (c *ShardedCounter) Add(workerID uint64, delta int64) {
    c.shards[workerID&63].v.Add(delta)
}

func (c *ShardedCounter) Load() int64 {
    var total int64
    for i := range c.shards {
        total += c.shards[i].v.Load()
    }
    return total
}
```

---

## 2. `runtime/metrics` vs `runtime.ReadMemStats` & `expvar` STW Traps

### 2.1 Why `runtime.ReadMemStats` and `_ "expvar"` Cause Production Latency Spikes

- **`runtime.ReadMemStats(&ms)`** executes a **Stop-The-World (STW)** pause across all goroutines to produce an exact snapshot! Calling it every 5–15 seconds from a Prometheus collector or health check injects synthetic tail-latency spikes proportional to goroutine/P count.
- **Hidden `_ "expvar"` Trap:** Importing `"expvar"` automatically registers `/debug/vars` on `http.DefaultServeMux` with a `"memstats"` key backed by `runtime.ReadMemStats` — both exposing internal state publicly AND triggering STW pauses whenever `/debug/vars` is scraped!
- **Ban both** in production hot paths and metrics scrapers; replace exclusively with `runtime/metrics` (Go 1.16+, expanded heavily through Go 1.24–1.27).

### 2.2 Lock-Free, STW-Free `runtime/metrics` Collector

`runtime/metrics.Read` reads runtime counters lock-free without stopping the world and supports reusable sample slices (zero allocations per scrape):

```go
package telemetry

import (
    "runtime/metrics"
    "sync"
)

type RuntimeSnapshot struct {
    HeapObjectsBytes uint64
    HeapLiveBytes    uint64
    HeapGoalBytes    uint64
    GoMemLimitBytes  uint64
    GCCyclesTotal    uint64
    Goroutines       uint64
    GoMaxProcs       uint64
}

type RuntimeSampler struct {
    mu      sync.Mutex
    samples []metrics.Sample
}

func NewRuntimeSampler() *RuntimeSampler {
    return &RuntimeSampler{
        samples: []metrics.Sample{
            {Name: "/memory/classes/heap/objects:bytes"},
            {Name: "/gc/heap/live:bytes"},
            {Name: "/gc/heap/goal:bytes"},
            {Name: "/gc/gomemlimit:bytes"},
            {Name: "/gc/cycles/total:gc-cycles"},
            {Name: "/sched/goroutines:goroutines"},
            {Name: "/sched/gomaxprocs:threads"},
        },
    }
}

func (s *RuntimeSampler) Sample() RuntimeSnapshot {
    s.mu.Lock()
    defer s.mu.Unlock()
    metrics.Read(s.samples)
    return RuntimeSnapshot{
        HeapObjectsBytes: s.samples[0].Value.Uint64(),
        HeapLiveBytes:    s.samples[1].Value.Uint64(),
        HeapGoalBytes:    s.samples[2].Value.Uint64(),
        GoMemLimitBytes:  s.samples[3].Value.Uint64(),
        GCCyclesTotal:    s.samples[4].Value.Uint64(),
        Goroutines:       s.samples[5].Value.Uint64(),
        GoMaxProcs:       s.samples[6].Value.Uint64(),
    }
}
```

Key additional `runtime/metrics` series for SRE dashboards:
- `/sched/latencies:seconds` — histogram of goroutine runnable-queue scheduling delay (detects CPU throttling / `GOMAXPROCS` starvation immediately).
- `/cpu/classes/gc/total:cpu-seconds` vs `/cpu/classes/user:cpu-seconds` — exact GC CPU overhead ratio (validate Green Tea GC gains empirically).
- `/gc/scan/globals:bytes`, `/gc/scan/heap:bytes`, `/gc/scan/stack:bytes` — reveals pointer-heavy structures driving GC mark cost.

---

## 3. Bounds Check Elimination (BCE) & Compiler Proof Diagnostics

Go inserts memory-safety bounds checks before slice/array indexing. On hot parsers, codecs, and crypto/compression loops, eliminating redundant bounds checks removes branch instructions and unlocks vectorization/pipelining.

### 3.1 Inspecting Compiler Proofs

```bash
# Show every inserted bounds check (`Found IsInBounds` / `Found IsSliceInBounds`)
go build -gcflags="-d=ssa/prove/debug=on" ./internal/codec

# Inspect inlining decisions + escape analysis together
go build -gcflags="-m=2" ./internal/codec
```

### 3.2 Proven Idiomatic BCE Patterns

1. **Upfront single-check hoist (early-return guard):**
   ```go
   func readHeader(b []byte) (uint32, uint32, bool) {
       if len(b) < 8 {
           return 0, 0, false
       }
       _ = b[7] // single bounds check proves b[0..7] are all in bounds
       a := binary.BigEndian.Uint32(b[0:4])
       c := binary.BigEndian.Uint32(b[4:8])
       return a, c, true
   }
   ```
2. **Equal-length slice proof for pair loops:**
   ```go
   func xorBytes(dst, src []byte) {
       n := min(len(dst), len(src))
       if n == 0 {
           return
       }
       dst = dst[:n:n]
       src = src[:n:n]
       for i := range n {
           dst[i] ^= src[i] // zero per-iteration bounds checks
       }
   }
   ```
3. **Rule of restraint:** Apply BCE hints ONLY to functions shown hot in `pprof` CPU profiles and confirm improvement with `testing.B.Loop()` + `benchstat`.

---

## 4. `iter.Seq` Tradeoffs, `unique.Make` Interning & `weak.Pointer` Caches (Go 1.23–1.27)

### 4.1 `iter.Seq` / `range`-over-func Performance Discipline

Go's `iter.Seq[V]` / `iter.Seq2[K, V]` compiles to a callback closure (`func(yield func(V) bool)`):
- **Fast path:** When the producer is small and inlined into the loop body (e.g., `slices.Values`, `maps.Keys`, simple slice filters), the compiler fuses the loop with near-zero overhead.
- **Hot-path trap:** Complex stateful iterators (recursive tree walks, `iter.Pull` coroutines, or non-inlined interface-dispatched `Seq`) allocate closures or coroutine stacks and run measurably slower than an explicit index loop or reusable cursor struct.
- **Rule:** Use `iter.Seq` freely for clean domain APIs and streaming I/O; in sub-microsecond inner loops, verify with `-benchmem` and prefer concrete slice/cursor iteration if allocations appear.

### 4.2 `unique.Make` Value Canonicalization (Zero-Duplication Interning)

`unique.Make(v)` (Go 1.23+) interns comparable values (e.g., repeated HTTP header names, tenant region tags, normalized `netip.Addr`, country codes) into weak runtime maps that **automatically reclaim unreachable entries during GC** — eliminating manual interning memory leaks AND turning string equality into a single pointer compare (`h1 == h2`):

```go
import "unique"

type RegionTag struct {
    h unique.Handle[string]
}

func MakeRegionTag(s string) RegionTag {
    return RegionTag{h: unique.Make(s)}
}

func (r RegionTag) String() string { return r.h.Value() }
```

### 4.3 `weak.Pointer` + `runtime.AddCleanup` (Go 1.24+) Canonical Caches

Use `weak.Make(ptr)` when caching expensive immutable values (parsed templates, compiled schemas, decoded tenant configs) that should stay deduplicated while referenced in flight but automatically release memory under GC pressure:

```go
package cache

import (
    "runtime"
    "sync"
    "weak"
)

type CanonicalCache[K comparable, V any] struct {
    mu sync.Mutex
    m  map[K]weak.Pointer[V]
}

func NewCanonicalCache[K comparable, V any]() *CanonicalCache[K, V] {
    return &CanonicalCache[K, V]{m: make(map[K]weak.Pointer[V])}
}

func (c *CanonicalCache[K, V]) GetOrLoad(key K, load func() (*V, error)) (*V, error) {
    c.mu.Lock()
    if wp, ok := c.m[key]; ok {
        if v := wp.Value(); v != nil {
            c.mu.Unlock()
            return v, nil
        }
    }
    c.mu.Unlock()

    v, err := load()
    if err != nil {
        return nil, err
    }

    c.mu.Lock()
    defer c.mu.Unlock()
    if wp, ok := c.m[key]; ok {
        if existing := wp.Value(); existing != nil {
            return existing, nil
        }
    }
    wp := weak.Make(v)
    c.m[key] = wp
    runtime.AddCleanup(v, func(k K) {
        c.mu.Lock()
        if cur, ok := c.m[k]; ok && cur == wp {
            delete(c.m, k)
        }
        c.mu.Unlock()
    }, key)
    return v, nil
}
```

> **Warning (`runtime.AddCleanup` vs `SetFinalizer`):** Never capture the tracked pointer `v` inside the cleanup closure (that retains a strong reference and prevents collection forever!). Pass only the key `K` as the cleanup argument.
