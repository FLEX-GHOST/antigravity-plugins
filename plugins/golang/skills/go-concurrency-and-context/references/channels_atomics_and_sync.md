# Channels, Mutexes, Typed Atomics & Timer Hygiene

## 1. Channels vs Mutexes

- **Channels:** Pass data ownership, orchestrate pipelines, signal lifecycle/cancellation events.
- **`sync.Mutex` / `sync.RWMutex`:** Protect shared in-memory state (caches, counters, registries). Choose whichever is simpler and clearer.

### Channel Ownership Rules
1. **Only the sender closes a channel** — never a receiver, and never close twice (panics). Document clearly which goroutine owns closing.
2. **Keep buffers small (0 or 1) by default:** Arbitrary large buffers hide backpressure problems until memory exhausts; size buffers only with a measured throughput reason.
3. **Every blocking send or receive that can outlive its caller must `select` with `ctx.Done()`:**
   ```go
   select {
   case out <- result:
   case <-ctx.Done():
       return ctx.Err()
   }
   ```

## 2. Mutex Discipline & Typed Atomics

- **Declare the mutex directly above the fields it protects** (embed as a field, never embed `sync.Mutex` anonymously in exported structs — embedding exposes `Lock()`/`Unlock()` as part of your public API!).
- **Keep critical sections tiny:** Zero network I/O, disk I/O, or calls to unknown callbacks while holding a mutex.
- **Typed Atomics (Go 1.19+, `go fix` `atomictypes` in 1.27):** Prefer `atomic.Int64`, `atomic.Uint64`, `atomic.Bool`, and `atomic.Pointer[T]` over raw `atomic.AddInt64(&v, 1)` (eliminates 32-bit alignment pitfalls and accidental non-atomic reads).
- **Lazy Thread-Safe Init (`sync.OnceValue` / `OnceValues`):** Prefer `sync.OnceValue(initFn)` over manual `sync.Once` + package-level mutable vars.

## 3. Timer & Ticker Hygiene (Go 1.23–1.27)

- Starting in **Go 1.27**, `GODEBUG=asynctimerchan` is permanently removed: `time.Timer` and `time.Ticker` channels are **always unbuffered (synchronous)**, so `t.Stop()` and `t.Reset()` immediately prevent stale ticks from firing (no more manual `<-t.C` draining dance!).
- **Still avoid `time.After(d)` inside hot `for { select { ... } }` loops:** Even though unreferenced timers are GC-eligible since Go 1.23, creating a new `time.Timer` struct every loop iteration adds measurable heap churn under high QPS — reuse a single `t := time.NewTimer(d); defer t.Stop()` and call `t.Reset(d)`.
