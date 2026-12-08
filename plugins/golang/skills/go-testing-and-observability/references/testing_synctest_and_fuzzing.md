# Table-Driven Testing, `testing/synctest` & Native Fuzzing

## 1. Deterministic Concurrency Testing with `testing/synctest` (Go 1.25–1.27+)

`testing/synctest` runs a test inside an isolated **bubble** where `time` uses a fake clock that advances instantaneously once every goroutine in the bubble is durably blocked — eliminating flaky `time.Sleep` tests forever and failing automatically if any bubble goroutine leaks!

In **Go 1.27**, `synctest.Sleep` combines `time.Sleep` + `synctest.Wait`, and `httptest.NewTestServer` provides an in-memory fake network compatible with `synctest` bubbles!

```go
package retry_test

import (
    "context"
    "testing"
    "testing/synctest"
    "time"
)

func TestTimeoutCancelsWorkerDeterministically(t *testing.T) {
    synctest.Test(t, func(t *testing.T) {
        ctx, cancel := context.WithTimeout(t.Context(), 30*time.Second)
        defer cancel()

        done := make(chan error, 1)
        go func() {
            <-ctx.Done()
            done <- ctx.Err()
        }()

        // Advances virtual clock 30s instantaneously in <1ms real time!
        time.Sleep(30 * time.Second)
        synctest.Wait()

        if err := <-done; err != context.DeadlineExceeded {
            t.Fatalf("got %v, want %v", err, context.DeadlineExceeded)
        }
    })
}
```
Note `t.Context()` (Go 1.24+): automatically creates a context cancelled right before `t.Cleanup` runs!

## 2. Table-Driven Tests, `-race -shuffle=on` & Real Stores

- Structure unit tests as table-driven `t.Run(tc.name, ...)` subtests using `t.Helper()` on assertion helpers.
- Always run `go test -race -shuffle=on -count=1 ./...` in CI so order-dependent state bugs and data races are caught immediately.
- In Go 1.27+, `go test` runs the `stdversion` vet check by default alongside standard vet checks.
- **Test Databases Against Real Engines:** Prefer `testcontainers-go` (PostgreSQL) or `t.TempDir()` SQLite files over fragile SQL mock drivers (`sqlmock` misses real SQL syntax, constraint, and locking bugs).

## 3. Native Fuzzing (`go test -fuzz`)

Add native fuzz targets for every parser, decoder, webhook validator, and state machine touching untrusted input:

```go
func FuzzParseFrame(f *testing.F) {
    f.Add([]byte("PING\r\n"))
    f.Add([]byte{0x00, 0xff, 0x01})
    f.Fuzz(func(t *testing.T, data []byte) {
        _, _ = ParseFrame(data) // Must never panic or exhaust memory
    })
}
```
Run in CI with bounded time: `go test -fuzz=FuzzParseFrame -fuzztime=30s ./...`.
