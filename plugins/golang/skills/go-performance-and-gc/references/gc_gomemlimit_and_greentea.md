# Green Tea GC, `GOMEMLIMIT` & Container-Aware `GOMAXPROCS`

## 1. Green Tea Garbage Collector (Default in Go 1.26+)

Introduced experimentally in Go 1.25 and enabled **by default in Go 1.26+**, the Green Tea GC scans whole memory **pages** rather than chasing scattered individual objects across the heap:
- **Measured Impact:** 10–40% reduction in GC CPU overhead on allocation-heavy services, plus an additional ~10% GC CPU reduction on modern x86_64 CPUs with AVX-512 (Intel Ice Lake / AMD Zen 4+) via vectorized small-object scanning.
- **Complemented by Go 1.27's Size-Specialized Allocator:** Up to 30% faster allocations for small (<80 byte) heap objects automatically.
- **How to Help Green Tea GC:** Prefer flat structs with fewer pointers (pointer-free byte/int slices sit in `noscan` spans that the GC never scans at all!), preallocate slices (`make([]T, 0, n)`), and avoid pointer-heavy linked structures.

## 2. Container-Aware `GOMAXPROCS` (Go 1.25+)

Since Go 1.25, the runtime natively reads Linux cgroup CPU bandwidth limits (Kubernetes `resources.limits.cpu`) and periodically updates `GOMAXPROCS` if container CPU limits change dynamically.
- **Do NOT hardcode `GOMAXPROCS` manually** unless profiling proves a specific need (manual `GOMAXPROCS` disables both cgroup awareness and dynamic updates; call `runtime.SetDefaultGOMAXPROCS()` to restore).
- Note: The runtime inspects cgroup **limits**, not Kubernetes CPU **requests**.

## 3. `GOMEMLIMIT` & `GOGC` Tuning in Containers

Go exposes two complementary GC controls:
- **`GOGC` (default `100`):** Triggers GC when new allocations reach 100% of live heap size.
- **`GOMEMLIMIT` (default unlimited):** Sets a **soft** ceiling on total Go-managed memory (`Sys - HeapReleased`). As heap approaches `GOMEMLIMIT`, GC runs more frequently to stay below the container OOM threshold — while capping GC CPU at ~50% over a `2 * GOMAXPROCS` CPU-second window to prevent infinite GC thrashing.

### Production Container Rules
1. Set `GOMEMLIMIT` to **85–90% of the container's cgroup memory limit** (leaving 10–15% headroom for binary mappings, kernel buffers, and any CGO/off-heap memory invisible to Go). Example for a `512 MiB` container: `GOMEMLIMIT=460MiB`.
2. Leave `GOGC=100` by default. Only raise `GOGC` (e.g., `200` or `off` paired with a strict `GOMEMLIMIT`) if your service has well-understood steady-state live heap and benchmarked CPU savings under load.
3. Never set `GOMEMLIMIT` inside a shared host where multiple unrelated memory-hungry processes compete dynamically without per-service cgroup isolation.
