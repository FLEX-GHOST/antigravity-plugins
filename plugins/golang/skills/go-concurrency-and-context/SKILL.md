---
name: go-concurrency-and-context
version: 2.0.0
description: >-
  Go 1.24–1.27+ concurrency: context propagation, sync.WaitGroup.Go, errgroup.SetLimit, bounded pools, typed atomics, signal.NotifyContext shutdown, and Go 1.27 goroutineleak + goleak.
license: MIT
---

# Go Concurrency, Context & Leak-Free Goroutines

Zero-leak, bounded-concurrency engineering manual for high-throughput Go systems.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Goroutine Lifecycles & `errgroup`** | Zero fire-and-forget goroutines, `sync.WaitGroup.Go` (1.25+), `errgroup.WithContext` + `SetLimit(n)`, bounded worker pools (100K-bot scale), `context.WithTimeoutCause`, `AfterFunc`, `WithoutCancel`. | [`goroutine_lifecycles_and_errgroup.md`](references/goroutine_lifecycles_and_errgroup.md) |
| **2. Channels, Atomics & Sync** | Channel ownership & single-sender close, unbuffered vs buffered backpressure, `select` with `ctx.Done()`, mutex placement & short critical sections, typed atomics (`atomic.Int64`/`Pointer[T]`), `sync.OnceValue`/`OnceValues`, timer hygiene (`asynctimerchan` removal in 1.27). | [`channels_atomics_and_sync.md`](references/channels_atomics_and_sync.md) |
| **3. Graceful Shutdown & Leak Detection** | `signal.NotifyContext`, ordered reverse-dependency teardown, panic recovery in background goroutines, Go 1.27 GA `goroutineleak` profile (`/debug/pprof/goroutineleak`) + `go.uber.org/goleak`. | [`graceful_shutdown_and_leak_detection.md`](references/graceful_shutdown_and_leak_detection.md) |

## 2. Core Non-Negotiable Concurrency Laws

1. **Know Every Goroutine's Exit Before Starting It:** Every goroutine must exit on `ctx.Done()`, input channel close, or finite work completion — and be waited on via `sync.WaitGroup.Go` or `errgroup.Group`.
2. **Never Spawn Unbounded `go func()` Per Request/Item:** Bound parallelism with `errgroup.SetLimit(n)` or a fixed worker pool.
3. **Context First & `defer cancel()` Always:** Pass `ctx context.Context` as param 1 (never store `ctx` inside a struct); always `defer cancel()`.
4. **Always Test With `-race`:** A race detector finding is always a real bug — never treat it as flaky.
