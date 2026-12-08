---
name: go-testing-and-observability
version: 4.0.0
description: >-
  Go testing & observability: testing/synctest + httptest, testcontainers-go, iotest chaos, -race -shuffle=on, 5-signal watchdog profiling, pprof.Do labels, log/slog, and OpenTelemetry.
license: MIT
---

# Go Testing, `testing/synctest` & Structured Observability (`log/slog`)

Zero-flakiness concurrency testing and production-grade structured telemetry standards for Go 1.24–1.27+.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Testing, `synctest` & Fuzzing** | Table-driven tests, `t.Parallel()`, `testing/synctest` (1.25+ bubbles, `synctest.Wait`, Go 1.27 `synctest.Sleep` & `httptest.NewTestServer`), `go test -race -shuffle=on`, native `Fuzz*` targets, `b.Loop()`, `testcontainers-go`, `goleak`. | [`testing_synctest_and_fuzzing.md`](references/testing_synctest_and_fuzzing.md) |
| **2. `log/slog`, OTEL & Probes** | Injected `*slog.Logger`, `slog.NewJSONHandler`, `slog.NewMultiHandler` (1.26+), `...Context` methods, `slog.LogValuer` automatic secret redaction, RED/USE bounded-cardinality metrics, `/healthz` + `/readyz`. | [`slog_otel_and_diagnostics.md`](references/slog_otel_and_diagnostics.md) |
| **3. Chaos Testing, `testcontainers` & CI** | Go 1.27 `synctest` + `httptest` zero-sleep retry/timeout bubbles, `testcontainers-go` shared `TestMain` + per-test isolated schemas, `testing/iotest` & fault `RoundTripper`, `goleak.VerifyTestMain`, and 8-stage enterprise Go CI gate matrix. | [`chaos_testing_and_ci_gates.md`](references/chaos_testing_and_ci_gates.md) |
| **4. Watchdog Profiling, `pprof` Labels & Go 1.27** | Symptom-triggered 5-signal self-profiling watchdog (`FlightRecorder` + heap + `goroutineleak`), `runtime/pprof.Do` labels + Go 1.27 automatic traceback label security rule (`tracebacklabels=0`), `pprof` flamegraph default, `go test` `stdversion` vet, and `go fix` 1.27 modernizers. | [`symptom_watchdog_profiling_and_pprof_labels.md`](references/symptom_watchdog_profiling_and_pprof_labels.md) |

## 2. Core Testing & Observability Invariants

1. **Zero `time.Sleep` in Concurrency Tests:** Use `testing/synctest.Test(t, func(t *testing.T) { ... })` so timeouts, retries, and cancellation tests execute deterministically in microseconds with automatic goroutine leak checking.
2. **Mandatory CI Test Flags:** Always run `go test -race -shuffle=on -count=1 ./...`.
3. **Structured `log/slog` Everywhere:** Inject `*slog.Logger` into constructors; never use `fmt.Println`/`log.Printf`; redact secrets automatically via `slog.LogValuer`.
4. **Bounded Metric Labels:** Never attach user IDs, raw URLs, or emails as Prometheus/OTEL metric labels (cardinality explosion OOM!).
