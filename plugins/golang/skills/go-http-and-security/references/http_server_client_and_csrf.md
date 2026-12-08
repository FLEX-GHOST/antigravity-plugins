# Hardened `net/http` Server, Shared Client Transport & `CrossOriginProtection`

## 1. Production `http.Server` Baseline & Middleware Order

Never use `http.ListenAndServe` or `http.DefaultServeMux` (any imported package can attach handlers to `DefaultServeMux`, and `ListenAndServe` has zero timeouts).

Apply middleware from outermost to innermost:
1. Recovery + structured request logging + request ID
2. Security headers (`X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Content-Security-Policy`)
3. Request body limit (`http.MaxBytesHandler` or per-handler `http.MaxBytesReader`)
4. Cross-origin CSRF protection (`http.CrossOriginProtection`, Go 1.25+) on cookie-authenticated endpoints
5. Authentication -> per-resource Authorization -> Handler

```go
mux := http.NewServeMux()
mux.HandleFunc("GET /v1/orders/{id}", handleGetOrder) // Go 1.22+ method + path params via r.PathValue("id")

csrf := http.NewCrossOriginProtection()
// Only add explicitly trusted cross-origins if needed:
// _ = csrf.AddTrustedOrigin("https://admin.example.com")

srv := &http.Server{
    Addr:                ":8443",
    Handler:             csrf.Handler(http.MaxBytesHandler(mux, 2<<20)), // 2 MiB hard cap
    ReadHeaderTimeout:   5 * time.Second,  // prevents Slowloris (gosec G112)
    ReadTimeout:         15 * time.Second,
    WriteTimeout:        30 * time.Second, // use http.ResponseController.SetWriteDeadline for SSE/streaming
    IdleTimeout:         90 * time.Second,
    MaxHeaderBytes:      64 << 10,         // 64 KiB (default is 1 MiB)
    MaxHeaderValueCount: 200,              // Go 1.27+ (default 500)
}
```

- When using `http.MaxBytesReader(w, r.Body, limit)` per handler, detect overflow via `errors.AsType[*http.MaxBytesError](err)` and return `413 Request Entity Too Large`.

## 2. Shared `*http.Client` & High-Concurrency `http.Transport`

Never use `http.DefaultClient` / `http.Get` (zero timeout = permanent goroutine leak on hanging upstream), and never instantiate a fresh `http.Client` per request or per tenant/bot (destroys TCP/TLS keep-alive pooling and exhausts ephemeral ports!).

Share **one** tuned `*http.Client` across all workers/bots (scales cleanly to 100K+ tenants):

```go
func NewSharedHTTPClient() *http.Client {
    transport := &http.Transport{
        DialContext: (&net.Dialer{
            Timeout:   5 * time.Second,
            KeepAlive: 30 * time.Second,
        }).DialContext,
        TLSClientConfig:       &tls.Config{MinVersion: tls.VersionTLS12},
        MaxIdleConns:          10_000,
        MaxIdleConnsPerHost:   256,
        MaxConnsPerHost:       512,
        IdleConnTimeout:       90 * time.Second,
        TLSHandshakeTimeout:   5 * time.Second,
        ResponseHeaderTimeout: 10 * time.Second,
        ExpectContinueTimeout: 1 * time.Second,
        ForceAttemptHTTP2:     true,
    }
    return &http.Client{
        Transport: transport,
        Timeout:   30 * time.Second,
    }
}
```

- **Always drain and close `resp.Body`:** To allow HTTP/1.1 connection reuse, read/discard bounded trailing bytes (`io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))`) before `resp.Body.Close()`.

## 3. `http.CrossOriginProtection` (Go 1.25+)

Rejects non-safe (`POST`, `PUT`, `PATCH`, `DELETE`) cross-origin browser requests using standard Fetch Metadata (`Sec-Fetch-Site: same-origin | none`) with `Origin` vs `Host` fallback — zero CSRF tokens or server state required.
- Never perform state-changing actions on `GET`, `HEAD`, or `OPTIONS` (always allowed as safe methods).
- Keep `AddTrustedOrigin` and `AddInsecureBypassPattern` (e.g., for server-to-server webhook endpoints verified via HMAC) minimal and explicitly audited.
