# Go 1.24–1.27+ Modern Language, Runtime & Stdlib Contract

Empirically verified against official `go.dev/doc/go1.24` through `go.dev/doc/go1.27` release notes (August 2026).

## 1. Release Milestone Reference (1.24 -> 1.27)

### Go 1.24 (Feb 2025)
- **Swiss Tables `map`** & spinbit runtime mutex (2–3% lower CPU overhead across workloads).
- **`os.Root` (`os.OpenRoot`)**: Syscall-level directory-confined FS preventing `../` and symlink escapes (**require Go >= 1.24.3** for CVE-2025-22873).
- **Native FIPS 140-3 Cryptographic Module**: `GOFIPS140` build flag & `crypto/fips140` package.
- **`testing.B.Loop()`**: Replaces error-prone `for i := 0; i < b.N; i++` benchmark loops with automatic timer management and anti-dead-code optimization.
- **JSON `omitzero` struct tag**: Properly omits zero-value `time.Time` and custom `IsZero() bool` structs (fixing longstanding `omitempty` quirks).
- **Generic type aliases**, `weak.Pointer`, `runtime.AddCleanup` (replaces `SetFinalizer`), and `go.mod` `tool` directive (`go get -tool ...` + `go tool <name>`).

### Go 1.25 (Aug 2025)
- **Container-aware dynamic `GOMAXPROCS`**: Automatically reads Linux cgroup CPU quota limits and periodically adjusts when limits change (no longer requires `uber-go/automaxprocs` for standard Kubernetes deployments; disabled automatically if `GOMAXPROCS` env or `runtime.GOMAXPROCS` is explicitly set).
- **`testing/synctest` GA**: Deterministic isolated concurrency test bubbles with a virtualized clock that advances instantaneously when all bubble goroutines block.
- **`runtime/trace.FlightRecorder` GA**: Low-overhead moving ring buffer capturing execution traces on demand when anomalies occur in production.
- **`net/http.CrossOriginProtection`**: Zero-token Fetch Metadata (`Sec-Fetch-Site` / `Origin`) CSRF protection middleware.
- **`sync.WaitGroup.Go(func())`**: Eliminates `wg.Add(1)` / `defer wg.Done()` boilerplate and race bugs.
- **Expanded `os.Root`**: Adds `ReadFile`, `WriteFile`, `MkdirAll`, `RemoveAll`, `Rename`, `Symlink`, `Readlink`, `Chmod`, `Chown`, `Chtimes`.
- **Parallel `runtime.AddCleanup`** execution + `GODEBUG=checkfinalizers=1` diagnostics.

### Go 1.26 (Feb 2026)
- **`new(expr)`**: Built-in `new` accepts any expression to allocate and initialize a pointer in one step — eliminates custom `ptr[T](v T) *T` helper functions:
  ```go
  cfg := Config{
      TimeoutSecs: new(30),
      Label:       new(computeLabel(env)),
  }
  ```
- **Self-referential generic type constraints**: `type Adder[A Adder[A]] interface { Add(A) A }`.
- **Green Tea GC enabled by default**: Page-oriented mark-sweep lowering GC CPU cost by 10–40% (+~10% vector acceleration on Ice Lake / Zen 4+).
- **`errors.AsType[T](err)`**: Generic, type-safe, zero-reflection-boilerplate replacement for `var target *MyErr; errors.As(err, &target)`:
  ```go
  if apiErr, ok := errors.AsType[*APIError](err); ok {
      return apiErr.StatusCode
  }
  ```
- **`slog.NewMultiHandler(h1, h2)`**: Fan-out structured logs cleanly to multiple sinks (e.g., stdout JSON + file/OTEL).
- **Revamped `go fix` modernizer engine**: Built on the Go analysis framework (`go fix -diff ./...`, `go fix ./...`) plus `//go:fix inline` directives.
- **Runtime hardening & speed**: 64-bit heap base address randomization, ~30% lower cgo call overhead, `os.Process.WithHandle` (Linux `pidfd`).

### Go 1.27 (Aug 2026)
- **Generic methods**: Concrete type methods can declare type parameters (`func (r *Rand) N[Int intType](n Int) Int`); interface methods remain non-generic.
- **`encoding/json/v2` & `encoding/json/jsontext` GA**: Faster unmarshaling, streaming `MarshalWrite`/`UnmarshalRead`, strict UTF-8 and duplicate-key rejection; backs `encoding/json` v1 cleanly.
- **`goroutineleak` profile GA**: `runtime/pprof` and `/debug/pprof/goroutineleak` use GC reachability to detect goroutines permanently blocked on unreachable channels, mutexes, or condvars.
- **Size-specialized allocator**: Up to 30% faster small (<80 byte) heap allocations automatically.
- **Goroutine pprof labels in crash tracebacks** enabled by default (`GODEBUG=tracebacklabels=0` to opt out if labels hold sensitive data).
- **`asynctimerchan` removed permanently**: `time.Timer` / `time.Ticker` channels are unconditionally unbuffered/synchronous.
- **Testing & HTTP upgrades**: `net/http.Server.MaxHeaderValueCount` (default 500), `httptest.NewTestServer` (in-memory fake network compatible with `testing/synctest`), `synctest.Sleep`, `go test` runs `stdversion` vet analyzer by default, `go fix` adds `atomictypes`, `embedlit`, `slicesbackward`, `unsafefuncs`.
- **Experimental `simd`** (`GOEXPERIMENT=simd`): Portable vector-width-agnostic hardware SIMD.

## 2. Standard Library Over Third-Party Replacements

Always prefer modern stdlib before pulling external dependencies:
- `slices` / `maps` / `cmp` / `iter` (`iter.Seq`, `iter.Seq2`) instead of lodash-style helper packages.
- `log/slog` instead of `logrus`/`zap` for greenfield services.
- `net/http.ServeMux` (Go 1.22+ `"GET /users/{id}"` + `r.PathValue("id")`) + `http.CrossOriginProtection` instead of heavy web frameworks when standard REST routing suffices.
- `math/rand/v2` for non-crypto randomness, `crypto/rand` (`rand.Text()` in 1.24+) for tokens/secrets.
- `unique.Make` for string/value interning and `weak.Make` for canonicalizing caches.
