# TCP Keepalive, Native HTTP/2, HTTP/3 (`quic-go`) & Linux Kernel Tuning

## 1. Granular TCP Keepalive (`net.KeepAliveConfig`) & Linux `TCP_USER_TIMEOUT`

Go's default TCP keepalive (`15s` idle, `15s` interval, `9` probes = ~150s) does not bound active writes stalled on a silently dropped NAT/LB mapping (where Linux defaults take ~15 minutes to time out!).

Configure both `net.KeepAliveConfig` (Go 1.23+, cross-platform) and Linux `TCP_USER_TIMEOUT` inside `net.Dialer.Control` / `net.ListenConfig.Control`:

```go
package transport

import (
    "net"
    "syscall"
    "time"

    "golang.org/x/sys/unix"
)

func NewTunedDialer() *net.Dialer {
    return &net.Dialer{
        Timeout: 5 * time.Second,
        KeepAliveConfig: net.KeepAliveConfig{
            Enable:   true,
            Idle:     20 * time.Second,
            Interval: 10 * time.Second,
            Count:    3,
        },
        Control: func(network, address string, c syscall.RawConn) error {
            var sockErr error
            err := c.Control(func(fd uintptr) {
                // Fail unacknowledged outbound TCP data within 60s on Linux
                // (note: on Linux TCP_USER_TIMEOUT overrides TCP_KEEPCNT)
                sockErr = unix.SetsockoptInt(int(fd), unix.IPPROTO_TCP, unix.TCP_USER_TIMEOUT, 60_000)
            })
            if err != nil {
                return err
            }
            return sockErr
        },
    }
}
```
- Go enables `TCP_NODELAY` by default on `*net.TCPConn` (low latency for small frames).
- Use `net.ListenConfig.Control` with `unix.SO_REUSEPORT` only when sharding accept loops across processes/listeners intentionally (avoid when single-listener zero-drop draining is required).

## 2. Native `http.HTTP2Config` & `http.Protocols` (Go 1.24–1.27+)

Go 1.24+ natively exposes `http.HTTP2Config` and `http.Protocols` directly on `http.Server` and `http.Transport` (eliminating fragile `golang.org/x/net/http2` manual wiring for keepalives, stream limits, and cleartext h2c):

```go
protocols := new(http.Protocols)
protocols.SetHTTP1(true)
protocols.SetHTTP2(true)
// For internal mesh / Cloud Run h2c behind TLS-terminating proxy:
// protocols.SetUnencryptedHTTP2(true)

h2 := &http.HTTP2Config{
    MaxConcurrentStreams:         200,
    MaxReadFrameSize:             1 << 20, // 1 MiB
    SendPingTimeout:              30 * time.Second, // probe idle HTTP/2 connections
    PingTimeout:                  10 * time.Second, // close if PING ACK missing
    WriteByteTimeout:             15 * time.Second, // fail stuck writes
    StrictMaxConcurrentRequests:  true,
}

srv := &http.Server{
    Addr:              ":8443",
    Handler:           handler,
    Protocols:         protocols,
    HTTP2:             h2,
    ReadHeaderTimeout: 5 * time.Second,
    ReadTimeout:       15 * time.Second,
    WriteTimeout:      30 * time.Second,
    IdleTimeout:       90 * time.Second,
}
```

- **Streaming RPC / SSE Timeout Warning:** `http.Server.ReadTimeout` and `WriteTimeout` apply to the *entire* request/response duration via `net.Conn.SetDeadline`. On long-lived SSE or streaming endpoints, set a shorter server `ReadHeaderTimeout` and manage per-chunk deadlines dynamically with `http.NewResponseController(w).SetWriteDeadline(...)`!

## 3. HTTP/3 & QUIC (`github.com/quic-go/quic-go`)

- Production-ready RFC 9000 / RFC 9114 pure-Go QUIC + HTTP/3 implementation (`http3.Server`, `http3.Transport`).
- **FIPS 140-3 Support:** Starting with **`quic-go v0.60+`** on **Go 1.26+**, QUIC uses Go stdlib cryptography cleanly in FIPS 140-3 mode.
- Always configure `quic.Config{MaxIdleTimeout: 30 * time.Second, KeepAlivePeriod: 10 * time.Second, MaxIncomingStreams: 100, MaxStreamReceiveWindow: 2 << 20, MaxConnectionReceiveWindow: 8 << 20}` so slow peers cannot exhaust server buffers.

## 4. Zero-Copy Socket Forwarding (`io.Copy` & `splice`/`sendfile`)

In Go on Linux, `io.Copy(dstTCPConn, srcFile)` automatically uses zero-copy `sendfile(2)`, and `io.Copy(dstTCPConn, srcTCPConn)` uses kernel `splice(2)` — **unless** you accidentally wrap the `net.Conn` or `*os.File` in a custom struct that hides `io.ReaderFrom` / `io.WriterTo`! Preserve fast paths by forwarding `ReadFrom`/`WriteTo` or using `io.CopyBuffer` with pooled 32 KiB buffers when wrapping connections.
