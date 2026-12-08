# Chaos Testing, `testing/synctest` HTTP Bubbles, `testcontainers-go` & CI Verification Matrix

Deterministic verification engineering for production Go 1.25–1.27+ services: zero flaky sleeps, isolated parallel DB tests, fault-injected networking, and compiler-enforced CI gates.

---

## 1. Go 1.25–1.27 `testing/synctest` for Concurrency, Retries & `httptest`

`testing/synctest` (GA in Go 1.25, expanded in Go 1.27 with `synctest.Sleep` and bubble-aware `httptest.NewTestServer`) runs a test inside an isolated **bubble** with a **fake monotonic clock** that advances instantaneously the moment every goroutine in the bubble is durably blocked (`time.Sleep`, channel send/recv, `select`, `sync.Cond`, in-bubble `net.Pipe` / `httptest`).

### 1.1 Deterministic Retry + Timeout + HTTP Test (Runs in < 1 ms, Zero `time.Sleep`)

```go
package client_test

import (
    "context"
    "net/http"
    "net/http/httptest"
    "sync/atomic"
    "testing"
    "testing/synctest"
    "time"
)

func TestRetryBackoffHonorsRetryAfter(t *testing.T) {
    synctest.Test(t, func(t *testing.T) {
        var calls atomic.Int32
        srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
            if calls.Add(1) == 1 {
                w.Header().Set("Retry-After", "10")
                w.WriteHeader(http.StatusTooManyRequests)
                return
            }
            w.WriteHeader(http.StatusOK)
        }))
        defer srv.Close()

        start := time.Now()
        err := CallWithRetry(context.Background(), srv.Client(), srv.URL)
        if err != nil {
            t.Fatalf("unexpected error: %v", err)
        }
        if got := time.Since(start); got < 10*time.Second {
            t.Fatalf("expected virtual wait >= 10s, got %v", got)
        }
        if got := calls.Load(); got != 2 {
            t.Fatalf("expected 2 attempts, got %d", got)
        }
    })
}
```

### 1.2 `synctest` Bubble Rules (Avoid Deadlocks & Panics)

1. **Automatic Goroutine Leak Detection:** `synctest.Test` **fails the test immediately** if any goroutine spawned inside the bubble is still alive when the root function returns!
2. **Durably Blocked Operations Only:** Channels/timers/mutexes created *inside* the bubble count as durably blocked; real external TCP sockets or OS file I/O do **not** advance the fake clock (use `net.Pipe()`, in-bubble `httptest`, or fake `RoundTripper`s).
3. **Never share channels across bubble boundaries** — panics on cross-bubble send/close.

---

## 2. Fast Parallel Database Tests with `testcontainers-go`

Spinning up a fresh PostgreSQL container inside every `TestX` takes 2–5 seconds per test (minutes per suite). Production pattern: **ONE shared container per package via `TestMain`** + **per-test isolated schema or `TEMPLATE` database** so every `TestX` runs safely under `t.Parallel()`.

```go
package postgres_test

import (
    "context"
    "fmt"
    "os"
    "sync/atomic"
    "testing"

    "github.com/jackc/pgx/v5/pgxpool"
    "github.com/testcontainers/testcontainers-go/modules/postgres"
)

var (
    baseConnStr string
    schemaSeq   atomic.Int64
)

func TestMain(m *testing.M) {
    ctx := context.Background()
    pgC, err := postgres.Run(ctx, "postgres:17-alpine",
        postgres.WithDatabase("app_test"),
        postgres.WithUsername("test"),
        postgres.WithPassword("test"),
        postgres.BasicWaitStrategies(),
    )
    if err != nil {
        fmt.Fprintf(os.Stderr, "start postgres container: %v\n", err)
        os.Exit(1)
    }
    baseConnStr, err = pgC.ConnectionString(ctx, "sslmode=disable")
    if err != nil {
        _ = pgC.Terminate(ctx)
        os.Exit(1)
    }
    code := m.Run()
    _ = pgC.Terminate(ctx)
    os.Exit(code)
}

func NewTestPool(t *testing.T) *pgxpool.Pool {
    t.Helper()
    ctx := context.Background()
    schema := fmt.Sprintf("t_%d", schemaSeq.Add(1))

    admin, err := pgxpool.New(ctx, baseConnStr)
    if err != nil {
        t.Fatalf("admin pool: %v", err)
    }
    if _, err := admin.Exec(ctx, "CREATE SCHEMA "+schema); err != nil {
        admin.Close()
        t.Fatalf("create schema: %v", err)
    }
    admin.Close()

    cfg, err := pgxpool.ParseConfig(baseConnStr)
    if err != nil {
        t.Fatalf("parse cfg: %v", err)
    }
    cfg.ConnConfig.RuntimeParams["search_path"] = schema
    pool, err := pgxpool.NewWithConfig(ctx, cfg)
    if err != nil {
        t.Fatalf("test pool: %v", err)
    }
    t.Cleanup(func() { pool.Close() })

    if err := ApplyMigrations(ctx, pool); err != nil {
        t.Fatalf("migrate %s: %v", schema, err)
    }
    return pool
}
```

---

## 3. Fault Injection, Chaos Testing & Goroutine Leak Gates

### 3.1 Built-in `testing/iotest` & Fault-Injecting `http.RoundTripper`

Test parsers, stream readers, and HTTP clients against adversarial I/O without external frameworks:
- `iotest.OneByteReader(r)` — returns 1 byte per `Read` call (exposes framing/partial-read bugs).
- `iotest.DataErrReader(r)` — returns `(n > 0, io.EOF)` simultaneously (exposes handlers that check `err != nil` before processing `buf[:n]`).
- `iotest.TimeoutReader(r)` / `iotest.ErrReader(err)` — verifies error propagation and stream cleanup.

```go
type FaultRoundTripper struct {
    Base  http.RoundTripper
    Fault func(req *http.Request, attempt int32) (*http.Response, error)
    seq   atomic.Int32
}

func (f *FaultRoundTripper) RoundTrip(req *http.Request) (*http.Response, error) {
    if resp, err := f.Fault(req, f.seq.Add(1)); resp != nil || err != nil {
        return resp, err
    }
    return f.Base.RoundTrip(req)
}
```

### 3.2 Mandatory Goroutine Leak Gate (`goleak` + Go 1.27 `goroutineleak`)

Add `goleak.VerifyTestMain(m)` to every concurrent package (`internal/worker`, `internal/transport`, `internal/client`) so leaked background goroutines fail CI automatically:

```go
func TestMain(m *testing.M) {
    goleak.VerifyTestMain(m,
        // Ignore only documented runtime/third-party background workers if required:
        goleak.IgnoreTopFunction("go.opencensus.io/stats/view.(*worker).start"),
    )
}
```

On Go 1.27+, also capture `pprof.Lookup("goroutineleak")` in staging canary suites to catch blocked-on-unreachable-channel goroutines that never unblock.

---

## 4. Enterprise Go CI Verification Matrix

Execute gates in strict fail-fast order:

| Stage | Command | What It Enforces |
| :--- | :--- | :--- |
| **1. Static Hygiene Audit** | `python3 go_audit.py . --strict` | 50 production rules (Slowloris, SSRF, SQLi, STW `ReadMemStats`, `defer` in loop, `containedctx`, architecture leaks) |
| **2. Format & Lint Config** | `golangci-lint config verify && golangci-lint run ./...` | v2 schema, `depguard` hexagonal boundaries, `gosec`, `errcheck`, `bodyclose`, `noctx`, `exhaustive` |
| **3. Vet & Architecture** | `go vet ./... && go test -count=1 ./internal/archtest` | Stdlib static checks + `go list -deps` domain purity verification |
| **4. Race & Order Chaos** | `go test -race -shuffle=on -count=1 ./...` | Data races, hidden test-order coupling, `synctest` virtual-time determinism, `goleak` |
| **5. Vulnerability Scan** | `govulncheck ./...` | Call-graph reachability scan against Go Vulnerability Database |
| **6. Fuzz Smoke** | `go test -fuzz=Fuzz -fuzztime=10s ./internal/codec/...` | Parser/wire-codec crash & OOM resilience |
| **7. Reproducible Build** | `CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o bin/svc ./cmd/svc` | Static stripped binary, zero host paths embedded |
| **8. Artifact Smoke** | `ls -lh bin/svc && ./bin/svc --version` | Verifies executable exists, stripped, and launches cleanly |
