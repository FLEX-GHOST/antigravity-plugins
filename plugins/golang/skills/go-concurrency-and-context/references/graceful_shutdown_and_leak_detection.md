# Graceful Shutdown, Background Panic Recovery & Goroutine Leak Detection

## 1. Ordered Graceful Shutdown (`signal.NotifyContext`)

Always shut down subsystems in **reverse dependency order** under a bounded deadline:
1. Catch `SIGINT` + `SIGTERM` via `ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM); defer stop()`.
2. Stop inbound HTTP/gRPC admission and drain in-flight requests via `srv.Shutdown(shutdownCtx)`.
3. Cancel background worker contexts and wait for `wg.Wait()` / `errgroup.Wait()`.
4. Run SQLite `PRAGMA wal_checkpoint(TRUNCATE)` and close database pools (`db.Close()` / `pool.Close()`).
5. Flush OpenTelemetry traces/metrics and log buffers before returning from `run()`.

## 2. Panic Recovery in Long-Lived Goroutines

Go's `net/http` server recovers panics per HTTP handler, **but** any panic in a background worker goroutine you spawned yourself immediately crashes the entire process!

Wrap every long-lived background worker loop with explicit panic recovery, stack trace logging, and restart/escalation:

```go
func safeRun(ctx context.Context, logger *slog.Logger, name string, fn func(context.Context)) {
    defer func() {
        if r := recover(); r != nil {
            logger.ErrorContext(ctx, "background goroutine panicked",
                "worker", name,
                "panic", r,
                "stack", string(debug.Stack()),
            )
        }
    }()
    fn(ctx)
}
```

## 3. Native `goroutineleak` Profile (Go 1.27 GA) & `goleak`

Go 1.27 promotes the **`goroutineleak` runtime profile** (contributed by Uber) to general availability:
- **How it works:** During GC, if a goroutine $G$ is blocked on a concurrency primitive $P$ (channel, `sync.Mutex`, `sync.Cond`, etc.) and $P$ is unreachable from every runnable goroutine, $G$ can never wake up and is flagged as leaked.
- **Runtime inspection:** Exposed automatically at internal-only `/debug/pprof/goroutineleak` or programmatically via `pprof.Lookup("goroutineleak").WriteTo(&buf, 2)`.
- **Limitations:** Cannot detect leaks blocked on primitives still reachable through package-level globals or live goroutines' local variables.
- **In Unit Tests:** Combine `goroutineleak` checks with **`go.uber.org/goleak`** (`goleak.VerifyTestMain(m)`) and `testing/synctest` bubbles (which automatically fail the test if any goroutine spawned inside the bubble leaks past return!).
