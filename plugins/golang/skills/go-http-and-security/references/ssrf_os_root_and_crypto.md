# SSRF Defense, `os.Root` Containment & Cryptographic Hygiene

## 1. Connection-Level SSRF Defense (`net.Dialer.Control` + `net/netip`)

Validating a URL string before calling `http.Client.Do` is defeated by DNS rebinding, IPv4-mapped IPv6 addresses (`[::ffff:169.254.169.254]`), and HTTP 302 redirects!

Enforce the IP policy **at connect time** inside `net.Dialer.Control`, paired with scheme/port validation, redirect blocking/re-validation, and bounded response reads (`io.LimitReader`):

```go
package netsec

import (
    "errors"
    "fmt"
    "net"
    "net/http"
    "net/netip"
    "syscall"
    "time"
)

var (
    errBlockedAddress = errors.New("outbound connection to non-public IP blocked")
    cgnatPrefix       = netip.MustParsePrefix("100.64.0.0/10")
)

func isPublicAddr(addr netip.Addr) bool {
    addr = addr.Unmap() // unwrap IPv4-mapped IPv6 (::ffff:127.0.0.1 -> 127.0.0.1)
    if !addr.IsValid() || !addr.IsGlobalUnicast() {
        return false
    }
    if addr.IsPrivate() || addr.IsLoopback() || addr.IsLinkLocalUnicast() ||
        addr.IsLinkLocalMulticast() || addr.IsMulticast() || addr.IsUnspecified() {
        return false
    }
    if addr.Is4() && cgnatPrefix.Contains(addr) {
        return false
    }
    return true
}

func NewSSRFProtectedClient() *http.Client {
    dialer := &net.Dialer{
        Timeout:   5 * time.Second,
        KeepAlive: 30 * time.Second,
        Control: func(network, address string, _ syscall.RawConn) error {
            host, _, err := net.SplitHostPort(address)
            if err != nil {
                return fmt.Errorf("parse dialed address: %w", err)
            }
            ip, err := netip.ParseAddr(host)
            if err != nil || !isPublicAddr(ip) {
                return errBlockedAddress
            }
            return nil
        },
    }
    return &http.Client{
        Timeout: 15 * time.Second,
        Transport: &http.Transport{
            DialContext:           dialer.DialContext,
            Proxy:                 nil, // ignore ambient HTTP_PROXY for untrusted fetches
            TLSHandshakeTimeout:   5 * time.Second,
            ResponseHeaderTimeout: 10 * time.Second,
        },
        CheckRedirect: func(_ *http.Request, _ []*http.Request) error {
            return http.ErrUseLastResponse
        },
    }
}
```

## 2. Symlink-Safe Filesystem Sandboxing (`os.Root`, Go 1.24.3+)

`filepath.Join(base, input)` + `strings.HasPrefix` fails on sibling prefixes (`/data-secret`), symlinks, and TOCTOU races. Always use `os.OpenRoot` (**require Go >= 1.24.3** for CVE-2025-22873!):

```go
root, err := os.OpenRoot(baseDir)
if err != nil {
    return fmt.Errorf("open root %q: %w", baseDir, err)
}
defer root.Close()

// Rejects ../ escapes, absolute paths, Windows device names, and symlinks leaving baseDir
data, err := root.ReadFile(relPath) // ReadFile/WriteFile/MkdirAll/RemoveAll added in Go 1.25
```

- **Archives (`archive/zip`, `archive/tar`):** Extract exclusively through `os.Root`, ignore or sanitize stored paths, and wrap every entry reader in `io.LimitReader` while enforcing total file count and uncompressed byte budgets (zip-slip & zip-bomb defense).
- **Sensitive Permissions:** Create secret files with `0o600`, private directories with `0o700`, and unpredictable temp files with `os.CreateTemp`.

## 3. Cryptography & Secrets

- **CSPRNG:** Always use `crypto/rand` (`rand.Text()` in Go 1.24+ returns 128-bit base32 random text with zero error path; `rand.Read` never returns an error in Go 1.24+ and crashes safely if OS entropy fails). Never use `math/rand` for tokens, nonces, or session IDs.
- **Constant-Time Verification:** Compare HMAC signatures and API tokens exclusively with `hmac.Equal` or `subtle.ConstantTimeCompare` — never `==` or `bytes.Equal`.
- **Passwords:** Use `golang.org/x/crypto/argon2` (`IDKey`) with bounded concurrency (semaphore) so attacker logins cannot saturate CPU/RAM.
