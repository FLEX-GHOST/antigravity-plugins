# Symptom-Triggered Watchdog Profiling, `pprof` Goroutine Labels & Go 1.26–1.27 Runtime Diagnostics

Exa-verified 2026 observability patterns combining Go 1.25–1.27 runtime APIs (`runtime/trace.FlightRecorder`, `goroutineleak`, `runtime/metrics`, `runtime/pprof.Do` traceback labels) with symptom-triggered self-profiling.

---

## 1. Why Symptom-Triggered Watchdog Profiling Beats Ad-Hoc & Blind Continuous Dumps

- **Manual post-alert profiling fails:** By the time an operator receives a pager alert and curls `/debug/pprof/heap`, the transient spike or OOM-causing goroutine burst has already passed or crashed the pod.
- **Blind fixed-schedule dumps waste storage** and still miss 2-second latency spikes between intervals.
- **Symptom-Triggered Watchdog Pattern:** Run a lightweight `500 ms` loop reading lock-free `runtime/metrics` + `/proc/self` signals. The exact tick any threshold breaches (with cooldown/rate-limit), capture the exact artifact (`FlightRecorder.WriteTo`, `heap`, `goroutine`, `goroutineleak`) to disk/object-storage and include the artifact pointer directly in the alert!

### 1.1 The Five Production Watchdog Signals

| Signal | Source | Recommended Breach Threshold | Artifact Captured on Breach |
| :--- | :--- | :---: | :--- |
| **1. Heap Pressure** | `runtime/metrics` `/gc/heap/live:bytes` vs `/gc/gomemlimit:bytes` | `>= 0.85 * GOMEMLIMIT` | `pprof.WriteHeapProfile` + `FlightRecorder` |
| **2. Off-Heap / RSS Pressure** | `/proc/self/statm` vs cgroup `memory.max` | `>= 0.85 * memory.max` | Catches cgo/mmap/stack bloat invisible to Go heap! |
| **3. Goroutine Growth** | `runtime/metrics` `/sched/goroutines:goroutines` | `>= 10,000` (or sustained monotonic drift) | `pprof.Lookup("goroutine")` + `goroutineleak` (Go 1.27 GA) |
| **4. File-Descriptor Pressure** | `/proc/self/fd` count vs `RLIMIT_NOFILE` | `>= 0.80 * RLIMIT_NOFILE` | Catches leaked sockets/files BEFORE `EMFILE` outage |
| **5. Scheduler Latency** | `runtime/metrics` `/sched/latencies:seconds` | `p99 > 10 ms` | `FlightRecorder.WriteTo` (proves CPU throttling / un-yielded loops) |

### 1.2 Go 1.25+ `runtime/trace.FlightRecorder` Ring-Buffer Snapshot

```go
fr := trace.NewFlightRecorder(trace.FlightRecorderConfig{
    MinAge:   5 * time.Second,
    MaxBytes: 4 << 20, // 4 MiB in-memory ring buffer
})
if err := fr.Start(); err != nil {
    return fmt.Errorf("start flight recorder: %w", err)
}
defer fr.Stop()

// Inside symptom watchdog when p99 scheduler latency > 10ms or slow request > 2s:
f, err := os.Create(filepath.Join(dumpDir, fmt.Sprintf("trace-%d.out", time.Now().Unix())))
if err == nil {
    _, _ = fr.WriteTo(f)
    _ = f.Close()
}
```

---

## 2. `runtime/pprof.Do` Goroutine Labels & Go 1.27 Traceback Behavior

Attach bounded, low-cardinality operational context (handler route, job queue name, tenant shard) to hot goroutines so CPU flamegraphs AND panic stack traces immediately pinpoint which workload caused contention:

```go
pprof.Do(ctx, pprof.Labels("worker", "billing-reconciler", "queue", queueName), func(ctx context.Context) {
    processBatch(ctx, batch)
})
```

### 2.1 CRITICAL Go 1.27 Security & Diagnostics Rule (`tracebacklabels`)

Verified directly from `go.dev/doc/go1.27`:
- Starting with **Go 1.27**, panic and crash **tracebacks automatically include `runtime/pprof` goroutine labels** in each goroutine's header line!
- **Security Red Line:** **NEVER** place secrets, bearer tokens, bot tokens, passwords, or raw PII inside `pprof.Labels(...)` — any crash will print them verbatim to stderr/logs!
- If third-party code attaches sensitive labels, opt out via `GODEBUG=tracebacklabels=0`.

---

## 3. Go 1.26–1.27 Verified Tooling & Diagnostic Upgrades

Verified from official `go.dev/doc/go1.26` and `go.dev/doc/go1.27` release notes:
1. **`pprof -http` defaults to Flame Graph view (Go 1.26+):** Instant visual hot-path triage without switching views manually.
2. **`go tool trace -http=:6060` binds localhost-only (Go 1.27+):** Matches `pprof` security defaults; explicitly pass `0.0.0.0:6060` only when intentional.
3. **Go 1.27 `goroutineleak` Profile GA:** `/debug/pprof/goroutineleak` and `pprof.Lookup("goroutineleak")` use GC reachability to detect goroutines permanently blocked on unreachable channels, `sync.Mutex`, or `sync.Cond` (note: primitives still reachable via global variables are not flagged — complement with `goleak.VerifyTestMain` in unit tests!).
4. **Go 1.27 `go test` & `go vet` Automatic Guards:**
   - `go test` invokes the `stdversion` vet analyzer by default (catching stdlib symbols newer than `go.mod`'s `go` directive).
   - `go vet` flags `fmt.Errorf("...: %w", ptr)` where `*E` wraps a pointer to a value-receiver `error` type `E` (latent `errors.Is`/`As` bug!).
   - `go fix` ships new modernizers: `atomictypes`, `embedlit`, `slicesbackward`, `unsafefuncs`, and `waitgroupgo` (renamed from `waitgroup`).
   - `GODEBUG=asynctimerchan` is permanently removed in Go 1.27 — `time.Timer`/`time.Ticker` channels are unconditionally unbuffered/synchronous!
   - `go mod tidy` automatically consolidates `go.mod` to at most two `require` blocks (direct + indirect).
