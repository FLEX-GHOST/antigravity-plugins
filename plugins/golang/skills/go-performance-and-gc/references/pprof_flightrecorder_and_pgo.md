# Profiling (`pprof`), `trace.FlightRecorder`, PGO & `benchstat`

## 1. Diagnosing Live Bottlenecks with `pprof`

Collect profiles strictly from an internal-only diagnostics listener (`127.0.0.1:6060`):

```bash
# 30-second CPU profile
go tool pprof -http=:9999 'http://127.0.0.1:6060/debug/pprof/profile?seconds=30'

# Cumulative allocation hotspots (best view for reducing GC CPU!)
go tool pprof -alloc_space -http=:9999 'http://127.0.0.1:6060/debug/pprof/heap'

# Live retained memory (best view for diagnosing memory leaks!)
go tool pprof -inuse_space -http=:9999 'http://127.0.0.1:6060/debug/pprof/heap'

# Go 1.27+ permanently blocked leaked goroutines
curl -s 'http://127.0.0.1:6060/debug/pprof/goroutineleak?debug=2'
```

### Reading Flamegraph Signals
- `runtime.mallocgc` > 10% CPU -> allocation churn; open `-alloc_space` heap profile immediately.
- `runtime.schedule` / `runtime.findrunnable` > 5% CPU -> goroutine churn; bound workers.
- `sync.(*Mutex).Lock` prominent -> collect `/debug/pprof/mutex` (enable via `runtime.SetMutexProfileFraction(1)` in staging) and shrink/shard critical sections.

## 2. Continuous Anomaly Capture with `runtime/trace.FlightRecorder` (Go 1.25 GA)

Traditional execution tracing (`trace.Start`) produces huge files and requires knowing *beforehand* when a latency spike will happen. `trace.FlightRecorder` maintains a tiny low-overhead sliding ring buffer in memory and snapshots the last few seconds **after** an anomaly occurs (e.g., p99 latency > 500ms):

```go
rec := trace.NewFlightRecorder(trace.FlightRecorderConfig{
    MinAge:   5 * time.Second,
    MaxBytes: 3 << 20, // 3 MiB ring buffer
})
if err := rec.Start(); err != nil {
    return fmt.Errorf("start flight recorder: %w", err)
}
defer rec.Stop()

// On rare tail-latency spike (guarded by sync.Once or rate limiter):
if latency > 500*time.Millisecond {
    f, err := os.CreateTemp("", "spike-*.trace")
    if err == nil {
        _, _ = rec.WriteTo(f)
        _ = f.Close()
    }
}
```
Inspect captured snapshots with `go tool trace spike-*.trace`.

## 3. Profile-Guided Optimization (`default.pgo`) & `testing.B.Loop()`

- **PGO:** Capture a representative 60s CPU profile from production, place it at `cmd/<service>/default.pgo` (or pass `-pgo=prod.pgo`), and `go build` automatically applies PGO devirtualization and inlining for **2–7% free throughput gains** with zero code changes!
- **Modern Benchmarks (Go 1.24+):** Always use `for b.Loop() { ... }` instead of `for i := 0; i < b.N; i++` (prevents dead-code elimination and excludes setup/teardown automatically), and compare runs statistically with `benchstat`:
  ```bash
  go test -bench=BenchmarkDecode -benchmem -count=10 ./... > old.txt
  # apply optimization
  go test -bench=BenchmarkDecode -benchmem -count=10 ./... > new.txt
  benchstat old.txt new.txt
  ```
