---
name: go-http-and-security
version: 4.0.0
description: >-
  Go net/http & Linux daemon security: server timeouts, CrossOriginProtection, Dialer.Control SSRF, os.Root, go-landlock, hardened systemd + cgroup GOMEMLIMIT, PQ TLS, and FIPS 140-3.
license: MIT
---

# Go `net/http` Hardening & Application Security (Go 1.24–1.27+)

Defense-in-depth engineering standard for internet-facing Go services, outbound clients, filesystem boundaries, and cryptography.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. HTTP Server, Client & CSRF** | Hardened `http.Server` timeouts & `MaxHeaderValueCount` (1.27), `ServeMux` routing, middleware ordering, `http.MaxBytesReader`, `http.CrossOriginProtection` (1.25), shared `*http.Client` & `http.Transport` (100K-bot scale). | [`http_server_client_and_csrf.md`](references/http_server_client_and_csrf.md) |
| **2. SSRF, `os.Root` & Cryptography** | Connection-level SSRF policy via `net.Dialer.Control` + `net/netip`, `os.OpenRoot` (`>= 1.24.3`) syscall path containment, archive zip-slip/decompression caps, `crypto/rand` (`rand.Text()`), `crypto/subtle.ConstantTimeCompare`. | [`ssrf_os_root_and_crypto.md`](references/ssrf_os_root_and_crypto.md) |
| **3. Auth, Headers, `pprof` & FIPS 140-3** | Security response headers, `HttpOnly`/`Secure`/`SameSite` cookies, internal-only `pprof` listener (never `import _ "net/http/pprof"`), native Go FIPS 140-3 (`GOFIPS140`, `crypto/fips140`). | [`auth_headers_and_fips140.md`](references/auth_headers_and_fips140.md) |
| **4. Landlock, `systemd`, Cgroup v2 & PQ TLS** | In-process Linux `go-landlock` (`landlock.V11.BestEffort().Restrict`), hardened `systemd` (`Type=notify`, `WatchdogSec`, `MemoryHigh`/`MemoryMax` paired with `GOMEMLIMIT`, `MemoryDenyWriteExecute`), default post-quantum `X25519MLKEM768` (allowed in FIPS 140-3 in Go 1.25+), RFC 9155 SHA-1 ban, ECH, and Go 1.26 64-bit heap randomization. | [`linux_daemon_systemd_landlock_and_pq_tls.md`](references/linux_daemon_systemd_landlock_and_pq_tls.md) |

## 2. Top Security Red Lines

1. **Never Ship `http.ListenAndServe` or `http.DefaultClient`:** Always configure `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`, `MaxBytesReader`, and a shared `*http.Client` with explicit timeouts.
2. **CSRF with Zero Tokens:** Wrap cookie-authenticated routes with `http.NewCrossOriginProtection()` (Go 1.25+).
3. **SSRF at Dial Time:** Validate resolved `netip.Addr` inside `net.Dialer.Control` (not URL string regexes!) and restrict redirects.
4. **Confine User File Paths with `os.Root` (`Go >= 1.24.3`):** Never trust `filepath.Join` + `strings.HasPrefix`.
5. **Isolate `pprof`:** Never blank-import `_ "net/http/pprof"` on a public server; mount explicitly on `127.0.0.1` / internal admin listener.
