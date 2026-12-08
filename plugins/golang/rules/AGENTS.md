# Go Production Systems Engineering Directive (`v4.0.0`)

## 1. Skill Routing (Load On Demand)
- **`go-production-core`**: Go 1.24–1.27 (generic methods, `new(expr)`, `encoding/json/v2`, `errors.AsType`, `go fix`), Uber/Google style, `golangci-lint v2`, `govulncheck`, `go_audit.py` (55 rules), `go_config_gen.py`.
- **`go-concurrency-and-context`**: `context` discipline, `WaitGroup.Go`, `errgroup.SetLimit`, bounded pools, `signal.NotifyContext`, `goroutineleak` (1.27 GA) + `goleak`.
- **`go-networking-and-protocols`**: `KeepAliveConfig` + `TCP_USER_TIMEOUT`, `HTTP2Config`/`Protocols`, `quic-go`, gRPC (`MaxConnectionAge`) & ConnectRPC, WebSockets (`coder/websocket`/`gobwas/ws`), SRE retries & Outbox.
- **`go-architecture-and-clean-code`**: Modular Monolith (`cmd/`, `internal/app`, `internal/<domain>/internal/`), Functional Core / Imperative Shell, `depguard` + `go list -deps` CI, explicit DI.
- **`go-http-and-security`**: Hardened `http.Server`, `CrossOriginProtection` (1.25), `Dialer.Control` SSRF, `os.Root` (`>= 1.24.3`), `go-landlock`, `systemd` (`Type=notify`/`WatchdogSec`), PQ `X25519MLKEM768` & FIPS 140-3.
- **`go-performance-and-gc`**: Green Tea GC (1.26+), container `GOMAXPROCS`, `GOMEMLIMIT` (90%), `sync.Pool` reset+cap, `cpu.CacheLinePad`, `runtime/metrics` (no STW `ReadMemStats`/`expvar`), BCE, `FlightRecorder`, PGO.
- **`go-data-and-storage`**: SQLite WAL split pools (`MaxOpenConns(1)` + `_txlock=immediate`), `pgx/v5` (`Batch`/`CopyFrom`) + `sqlc`, `SKIP LOCKED`, Expand-Contract DDL (`CONCURRENTLY`), `singleflight`, `go-redis/v9`, `franz-go`, JetStream.
- **`go-testing-and-observability`**: `testing/synctest` + `httptest`, `testcontainers-go`, `iotest` chaos, `-race -shuffle=on`, 5-signal watchdog profiling, `pprof.Do` (no secrets in Go 1.27 tracebacks!), `log/slog`, OTEL.

## 2. Non-Negotiable Red Lines
1. **Errors & Architecture**: Never silently discard errors; wrap with `%w` and check via `errors.Is`/`As`/`AsType`. Keep domain packages pure; ban `utils`/`helpers`/`common`/`models`.
2. **Bounded Concurrency**: `ctx` first + `defer cancel()`; bound goroutines (`errgroup.SetLimit`/pools); zero `time.After` or `defer` inside loops.
3. **Security & Runtime**: Ban bare `http.ListenAndServe`, `DefaultServeMux`, `DefaultClient`, public `pprof`, and STW `ReadMemStats`/`expvar`. Validate SSRF in `Dialer.Control`; confine paths via `os.OpenRoot`; redact secrets via `slog.LogValuer`.
4. **Verification Gate**: Run `go_audit.py --strict`, `go vet ./...`, `go test -race -shuffle=on -count=1 ./...`, `golangci-lint config verify && golangci-lint run ./...`, `govulncheck ./...`, and build with `-trimpath -ldflags="-s -w"`.
