<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Go Production Suite Logo" />
</p>

# Go Production Suite (`v4.0.0`)

An isolated, zero-dependency Antigravity plugin encoding the complete **Go 1.24–1.27+** hyperscaler production systems engineering standard. Combines an always-on concise directive (`rules/AGENTS.md`), **8 progressive-disclosure skills**, **32 Exa-verified reference manuals**, and **2 deterministic offline Python 3 CLI tools** (`go_audit.py` + `go_config_gen.py`).

## What's Included

- **Always-On Directive:** `rules/AGENTS.md` (idiomatic Go, modular monolith architecture, networking, bounded concurrency, Landlock/`systemd`/PQ TLS security, GC, messaging/zero-downtime DDL, and symptom watchdog profiling law)
- **8 Isolated Skills (32 Reference Manuals):**
  1. `go-production-core` — Go 1.24–1.27+ features (`new(expr)`, generic methods, `encoding/json/v2`, `errors.AsType`, Swiss Tables, `go fix` 1.27), Uber/Google style guides, `golangci-lint v2`, `govulncheck`, static builds, plus CLI tools
  2. `go-concurrency-and-context` — `context` lifecycle, `sync.WaitGroup.Go`, `errgroup.SetLimit`, bounded worker pools, typed atomics, `signal.NotifyContext` shutdown, `goroutineleak` profile GA
  3. `go-networking-and-protocols` — `net.KeepAliveConfig` + Linux `TCP_USER_TIMEOUT`, native `http.HTTP2Config` & `http.Protocols` (h2c), `quic-go` HTTP/3 (FIPS 140-3), gRPC `MaxConnectionAge`/`EnforcementPolicy` & ConnectRPC, `coder/websocket` vs 1M-conn `gobwas/ws` epoll, SRE 10% retry budgets, idempotency keys & Transactional Outbox
  4. `go-architecture-and-clean-code` — Official `go.dev/doc/modules/layout` + Modular Monolith (`cmd/`, `internal/app`, `internal/<domain>/internal/`, `internal/platform/`), Functional Core / Imperative Shell, Parse Don't Validate, banning `utils`/`models` buckets, `golangci-lint v2` `depguard` + `go list -deps` CI boundary tests, ADRs & explicit constructor DI
  5. `go-http-and-security` — Hardened `http.Server` & shared `http.Transport`, `CrossOriginProtection`, `Dialer.Control` SSRF defense, `os.Root`, in-process `go-landlock`, hardened `systemd` (`Type=notify`/`WatchdogSec`/cgroup v2 `GOMEMLIMIT`), default PQ `X25519MLKEM768` & FIPS 140-3, `crypto/subtle`, internal-only `pprof`
  6. `go-performance-and-gc` — Green Tea GC, container-aware `GOMAXPROCS`, `GOMEMLIMIT`/`GOGC`, escape analysis, `sync.Pool` zero-alloc discipline, `cpu.CacheLinePad` false-sharing defense, lock-free `runtime/metrics` (banning STW `ReadMemStats`/`expvar`), BCE, `unique`/`weak` caches, `pprof`, `trace.FlightRecorder`, PGO
  7. `go-data-and-storage` — SQLite WAL (`modernc`/`mattn`/`ncruces` split read/write pools + `_txlock=immediate`), `jackc/pgx/v5` (`pgx.Batch`/`CopyFrom`) + `sqlc` + UUIDv7, `FOR UPDATE SKIP LOCKED` queues, zero-downtime Postgres Expand-Contract DDL (`CREATE INDEX CONCURRENTLY`), `singleflight` (`DoChan` + `WithoutCancel`), `redis/go-redis/v9` + Lua, Kafka (`franz-go`), NATS JetStream (`PullConsumer`), crash-safe atomic file writes
  8. `go-testing-and-observability` — Table-driven tests, `testing/synctest` + `httptest` bubbles, `testcontainers-go` parallel schemas, `iotest`/fault chaos suites, `-race -shuffle=on`, `goleak`, symptom-triggered 5-signal watchdog (`FlightRecorder` + `goroutineleak`), Go 1.27 `pprof` traceback labels security, fuzzing, `log/slog` (`NewMultiHandler`, `LogValuer`), OpenTelemetry, `/healthz`/`/readyz`
- **Built-in Offline CLI Tools (Python 3 stdlib, zero external deps):**
  - `skills/go-production-core/scripts/go_audit.py` — **55-rule** deterministic static auditor (`--strict`, `--json`, `--run-tools`)
  - `skills/go-production-core/scripts/go_config_gen.py` — Production config generator (`.golangci.yml` v2, `depguard`, `boundary-test`, `Makefile`, distroless `Dockerfile`, `main.go`, `adr`)

## Quick CLI Usage

```bash
# Audit any Go module or monorepo (55 deterministic rules)
python3 ~/.gemini/config/plugins/golang/skills/go-production-core/scripts/go_audit.py /path/to/repo --strict

# Generate golangci-lint v2, depguard boundary rules, boundary test, Makefile, or Dockerfile
python3 ~/.gemini/config/plugins/golang/skills/go-production-core/scripts/go_config_gen.py --list
python3 ~/.gemini/config/plugins/golang/skills/go-production-core/scripts/go_config_gen.py --template depguard --out /path/to/repo
```

## License

MIT
