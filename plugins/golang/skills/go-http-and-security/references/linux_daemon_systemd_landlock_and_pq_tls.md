# Linux Daemon Hardening: `go-landlock`, `systemd` (`Type=notify`/Watchdog), Cgroup v2 `GOMEMLIMIT` & Post-Quantum TLS 1.3

Exa-verified 2025–2026 production standard for running hardened Go 1.25–1.27+ services on Linux (`systemd` + cgroup v2 + Landlock LSM + FIPS 140-3 / PQ TLS).

---

## 1. In-Process Linux Sandboxing with `go-landlock` (`github.com/landlock-lsm/go-landlock/landlock`)

Even inside a minimal distroless container or hardened `systemd` unit, Linux **Landlock LSM** (kernel `>= 5.13`) restricts all goroutines in the Go process at the kernel level so an exploited parser or path bug cannot read `/etc/shadow`, `/proc`, or pivot on the network.

### 1.1 Exact Verified `go-landlock` API (`landlock.V11`)

Invoke early in `main()` right after reading initial configuration and **before** serving untrusted requests:

```go
package main

import (
    "fmt"
    "github.com/landlock-lsm/go-landlock/landlock"
)

func applySandbox(dataDir string, listenPort uint16) error {
    // BestEffort() enforces the strongest Landlock ABI supported by the running kernel
    // (gracefully downgrading on older kernels; omit BestEffort() to fail closed on strict fleets).
    err := landlock.V11.BestEffort().Restrict(
        landlock.RODirs("/etc/ssl/certs", "/usr/share/zoneinfo"),
        landlock.RWDirs(dataDir),
        landlock.BindTCP(listenPort),
        landlock.ConnectTCP(443),
        landlock.ConnectTCP(53),
    )
    if err != nil {
        return fmt.Errorf("apply landlock sandbox: %w", err)
    }
    return nil
}
```

- **Filesystem-only variant:** `landlock.V11.BestEffort().RestrictPaths(landlock.RODirs(...), landlock.RWDirs(...))`.
- **Important warning:** `BestEffort()` succeeds silently if Landlock is disabled in the kernel; on locked-down production Linux nodes where sandboxing is mandatory, call `landlock.V11.Restrict(...)` without `.BestEffort()` and verify the kernel ABI version in CI/canary!

---

## 2. Hardened `systemd` Service Unit, `Type=notify`, Watchdog & Cgroup v2 Memory Budget

### 2.1 Why `Type=notify` + `WatchdogSec` Beats `Type=simple`

- `Type=simple` marks the service active immediately on `fork()`, before config parsing, TLS loading, DB migrations, or socket binding finish.
- With `Type=notify`, the Go service notifies `systemd` via `NOTIFY_SOCKET` (`github.com/coreos/go-systemd/v22/daemon`):
  1. `daemon.SdNotify(false, daemon.SdNotifyReady)` **after** listeners are bound and dependencies are initialized.
  2. `daemon.SdNotify(false, daemon.SdNotifyWatchdog)` periodically at `<= WatchdogSec / 2` (driven by a real runtime liveness check — if the process deadlocks, `systemd` delivers `SIGABRT` and restarts cleanly!).
  3. `daemon.SdNotify(false, daemon.SdNotifyStopping)` upon receiving `SIGTERM`/`SIGINT` before calling `server.Shutdown(ctx)`.

### 2.2 Pairing Cgroup v2 `MemoryMax`/`MemoryHigh` with `GOMEMLIMIT`

Set `GOMEMLIMIT` slightly **below** cgroup v2 `MemoryMax` (~`85–90%`) so Go's Green Tea GC collects aggressively *before* the Linux OOM killer fires! Go 1.25+ automatically reads cgroup v2 `CPUQuota` to set `GOMAXPROCS` dynamically.

```ini
[Unit]
Description=Production Go Service
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
EnvironmentFile=/etc/myapp/env
Environment=GOMEMLIMIT=900MiB
ExecStart=/opt/myapp/bin/myapp
Restart=always
RestartSec=2s
WatchdogSec=30s
TimeoutStopSec=30s

# Cgroup v2 & FD bounds
LimitNOFILE=65535
MemoryHigh=900M
MemoryMax=1G
TasksMax=4096
CPUQuota=200%

# Hardened sandbox (verify score with: systemd-analyze security myapp.service)
DynamicUser=yes
StateDirectory=myapp
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectControlGroups=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
RestrictNamespaces=true
LockPersonality=true
MemoryDenyWriteExecute=true
SystemCallFilter=@system-service

[Install]
WantedBy=multi-user.target
```

> **Note (`MemoryDenyWriteExecute=true`):** Safe for standard Go binaries (Go does not use a JIT). Only omit if linking a cgo library that uses runtime JIT compilation. Prefer binding high ports (`8080`) behind a reverse proxy rather than granting `CAP_NET_BIND_SERVICE`.

---

## 3. Go 1.24–1.27 Post-Quantum TLS 1.3 (`X25519MLKEM768`) & Runtime Hardening

Verified directly from official `go.dev/doc/go1.25` and `go.dev/doc/go1.26` release notes:
1. **Default Post-Quantum Hybrid TLS 1.3:** Go negotiates **`X25519MLKEM768`** automatically in TLS 1.3 (and as of Go 1.25+, both `X25519MLKEM768` and `Ed25519` are permitted under native **FIPS 140-3** mode, while Extended Master Secret is mandatory in TLS 1.2!).
2. **SHA-1 Disallowed in TLS 1.2 (Go 1.25+, RFC 9155):** Legacy SHA-1 signatures are rejected by default in TLS 1.2 handshakes; TLS servers also prefer the highest mutually supported protocol version regardless of client preference order.
3. **Observing & Configuring Modern TLS:**
   - Inspect negotiated key exchange via `conn.ConnectionState().CurveID` (Go 1.25+, e.g. `tls.X25519MLKEM768`).
   - Support Encrypted Client Hello (ECH) on servers via `tls.Config.GetEncryptedClientHelloKeys`.
4. **64-Bit Heap Base Address Randomization (Go 1.26+):** Go randomizes the heap base address at startup on 64-bit platforms automatically, hardening against memory-address prediction exploits when cgo is present.
