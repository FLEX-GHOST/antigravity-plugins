# Zero-Allocation Hot Paths, Safe `sync.Pool` & Escape Analysis

## 1. Reading Escape Analysis (`-gcflags="-m"`)

Stack allocations vanish for free on function return; heap allocations create GC work. Inspect why hot values escape:

```bash
go build -gcflags="-m" ./internal/router
```

Common preventable escape triggers:
- Returning `&localStruct` when returning `localStruct` by value (small structs <= 64 bytes) avoids heap escape.
- Passing concrete values through `any` / `interface{}` in tight loops (e.g., `fmt.Sprintf`) forces interface boxing onto the heap.
- Building slices without initial capacity (`var out []T` then appending `N` items triggers $\log_2 N$ reallocations) -> use `make([]T, 0, len(in))`.
- Concatenating strings with `+` inside loops -> use `strings.Builder` with `b.Grow(estimatedLen)`.
- Formatting numbers into byte slices via `fmt.Sprintf` -> use `strconv.AppendInt(buf, n, 10)` / `fmt.Appendf(buf, ...)`.

## 2. Production-Safe `sync.Pool` Pattern (With Capacity Cap Guard!)

`sync.Pool` reduces allocation churn for frequently reused, expensive-to-grow scratch buffers (e.g., JSON/HTTP encode buffers across 100K concurrent bot updates). Two critical bugs ruin naive `sync.Pool` code:
1. **Forgetting `.Reset()` before `Put`:** Leaks previous tenant's sensitive bytes or retains references to request objects, pinning memory indefinitely!
2. **Not Capping Returned Buffer Capacity:** One single 16 MiB upload grows a pooled `bytes.Buffer` to 16 MiB — returning it to `sync.Pool` keeps a 16 MiB slab alive until GC flushes the pool!

```go
const maxPooledCap = 64 << 10 // 64 KiB cap

var bufPool = sync.Pool{
    New: func() any {
        return bytes.NewBuffer(make([]byte, 0, 4096))
    },
}

func getBuffer() *bytes.Buffer {
    buf := bufPool.Get().(*bytes.Buffer)
    buf.Reset()
    return buf
}

func putBuffer(buf *bytes.Buffer) {
    if buf == nil || buf.Cap() > maxPooledCap {
        return // let GC reclaim oversized slab
    }
    buf.Reset()
    bufPool.Put(buf)
}
```

Always benchmark with `go test -bench=. -benchmem` to verify `sync.Pool` beats fresh stack/small allocations (for tiny cheap structs, Go 1.27's size-specialized allocator is often faster than pool lock/shard overhead).

## 3. Avoid Premature Concurrency & Map Pointer Bloat

- A goroutine per trivial item is often slower than a sequential loop due to scheduler overhead.
- Maps with pointer-free keys and values (`map[int64]uint64`) are marked `noscan` by the runtime and skipped completely by GC marking! Storing `map[string]*BigStruct` forces the GC to scan every entry every cycle — prefer flat integer indices or `unique.Handle[string]` where appropriate.
