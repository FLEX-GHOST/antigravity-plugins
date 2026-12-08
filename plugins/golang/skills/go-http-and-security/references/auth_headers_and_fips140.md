# Security Headers, Cookies, Internal-Only `pprof` & Native FIPS 140-3

## 1. Security Headers & Hardened Cookies

`net/http` adds no security headers by default (`http.Error` sets only `X-Content-Type-Options: nosniff`). Attach a lightweight outermost middleware:

```go
func SecurityHeaders(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        h := w.Header()
        h.Set("X-Content-Type-Options", "nosniff")
        h.Set("X-Frame-Options", "DENY")
        h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
        h.Set("Strict-Transport-Security", "max-age=63072000; includeSubDomains")
        next.ServeHTTP(w, r)
    })
}
```

- **Session Cookies (gosec G124):** Always set `Secure: true`, `HttpOnly: true`, `SameSite: http.SameSiteLaxMode` (or `SameSiteStrictMode`), and explicit `Path`/`MaxAge`.

## 2. Internal-Only Diagnostics (`net/http/pprof`)

**NEVER** write `import _ "net/http/pprof"` in a production server — it mounts `/debug/pprof/*` onto global `http.DefaultServeMux`, leaking stack traces, memory dumps, goroutine labels, and command-line arguments!

Mount pprof explicitly on a dedicated `127.0.0.1` (or internal VPC) `http.Server`:

```go
func startDiagnosticsServer(ctx context.Context, addr string) *http.Server {
    diagMux := http.NewServeMux()
    diagMux.HandleFunc("GET /debug/pprof/", pprof.Index)
    diagMux.HandleFunc("GET /debug/pprof/cmdline", pprof.Cmdline)
    diagMux.HandleFunc("GET /debug/pprof/profile", pprof.Profile)
    diagMux.HandleFunc("GET /debug/pprof/symbol", pprof.Symbol)
    diagMux.HandleFunc("GET /debug/pprof/trace", pprof.Trace)
    // Automatically includes /debug/pprof/goroutineleak in Go 1.27+

    return &http.Server{
        Addr:              addr, // e.g., "127.0.0.1:6060"
        Handler:           diagMux,
        ReadHeaderTimeout: 5 * time.Second,
    }
}
```

## 3. Native FIPS 140-3 Mode (Go 1.24–1.27+)

For regulated workloads requiring NIST FIPS 140-3 validated cryptography without CGO/BoringCrypto:

- **Build-Time Selection:** Compile with `GOFIPS140=v1.0.0`, `v1.26.0`, `certified`, `inprocess`, or `latest`:
  ```bash
  GOFIPS140=certified CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o bin/service ./cmd/service
  ```
- **Runtime Inspection:** Query `crypto/fips140.Enabled()` and `crypto/fips140.Version()`.
- **Operational Trade-offs:**
  - FIPS mode runs init-time integrity checks, algorithm self-tests, and pairwise key consistency tests (up to 2x slower ephemeral keygen).
  - Module `v1.26.0+` reserves 32 MiB BSS for CPU jitter DRBG entropy.
  - `crypto/tls` automatically restricts negotiation to FIPS-approved TLS versions, ciphers, and key exchanges.
  - Do **not** enable FIPS 140-3 mode unless your compliance boundary requires it, and never ship `GODEBUG=fips140=only` (test-only mode that intentionally errors/panics).
