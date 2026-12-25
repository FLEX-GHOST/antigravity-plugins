# Post-Quantum TLS (`X25519MLKEM768`), Linux Landlock Sandboxing, Hardened `systemd` & Supply-Chain Auditability

Exa-verified 2025–2026 Linux production hardening standard for Rust daemons, API servers, and high-trust services.

---

## 1. Post-Quantum Hybrid TLS 1.3 (`rustls 0.23.49` + `aws-lc-rs`)

Per `docs.rs/rustls` (`0.23.48` / `0.23.49`, Dec 11, 2026):
- **`rustls 0.23.49` with `aws-lc-rs`** (the default provider) prefers hybrid post-quantum **`X25519MLKEM768`** by default, sends **both `X25519MLKEM768` and `SECP384R1`** as default client key shares, and adds non-default `SECP384R1MLKEM1024`.
- **`ring` provider limitation:** Using `ring` does **NOT** include ML-KEM post-quantum key exchange; choose `aws-lc-rs` for PQ TLS 1.3 and FIPS 140-3 readiness.
- **Obsolete feature flag & deprecated builders:** `prefer-post-quantum` is obsolete; `0.23.49` also deprecates implicit-provider `ClientConfig::builder()`/`ServerConfig::builder()` in favor of explicit **`builder_with_provider(...)`**.
- **Startup invariant:** Prefer explicit `builder_with_provider(...)`, and if calling `install_default()`, never silently discard `Err` with `let _ = ...`:
  ```rust
  rustls::crypto::aws_lc_rs::default_provider()
      .install_default()
      .map_err(|_| anyhow::anyhow!("rustls CryptoProvider already installed"))?;
  ```
- **Empirical TLS PQ verification:**
  ```bash
  openssl s_client -connect your-service.example:443 -groups X25519MLKEM768 </dev/null 2>/dev/null | grep -i group
  ```

---

## 2. In-Process Linux Sandboxing with `landlock` (ABI `1–12` Negotiation)

Linux **Landlock LSM** (`docs.kernel.org/userspace-api/landlock.html`, ABI **v1–v12**) lets an unprivileged Rust daemon permanently restrict its own filesystem, networking, and IPC rights at runtime — neutralizing arbitrary file/network exploits even inside a compromised handler:
- **Kernel ABI Progression:** v1 basic FS, v2 `REFER`, v3 `TRUNCATE`, v4 TCP bind/connect, v5 device `ioctl`, v6 abstract UNIX socket & signal scopes, v7 logging controls, v8 thread sync, v9 pathname UNIX sockets, v10 UDP, v11 integrated `no-new-privileges`, v12 capability/namespace restrictions.
- **Mandatory Kernel Negotiation:** Always query `LANDLOCK_CREATE_RULESET_VERSION` (via `rust-landlock`'s `CompatLevel` negotiation), mask unsupported rights on older distro kernels, and explicitly decide (`HardRequirement` vs `BestEffort`) whether degraded enforcement is acceptable — never assume host kernels support ABI 12!

### 2.1 Production `landlock` Ruleset Pattern (`landlock.io/rust-landlock`)

Call `apply_sandbox()` **early in `main()`**, right after reading config and **before** spawning worker threads or accepting untrusted traffic:

```rust
use landlock::{
    Access, AccessFs, CompatLevel, PathBeneath, PathFd, RestrictionStatus,
    Ruleset, RulesetAttr, RulesetCreatedAttr, RulesetStatus, ABI,
};

pub fn apply_filesystem_sandbox(
    read_only_dirs: &[&str],
    read_write_dirs: &[&str],
    strict: bool,
) -> anyhow::Result<RulesetStatus> {
    let abi = ABI::V5; // Increment and test periodically against target kernel ABI
    let access_all = AccessFs::from_all(abi);
    let access_ro = AccessFs::from_read(abi);

    let mut ruleset = Ruleset::default();
    if strict {
        ruleset = ruleset.set_compatibility(CompatLevel::HardRequirement);
    }

    let mut created = ruleset.handle_access(access_all)?.create()?;
    for dir in read_only_dirs {
        created = created.add_rule(PathBeneath::new(PathFd::new(dir)?, access_ro))?;
    }
    for dir in read_write_dirs {
        created = created.add_rule(PathBeneath::new(PathFd::new(dir)?, access_all))?;
    }

    let status: RestrictionStatus = created.restrict_self()?;
    Ok(status.ruleset)
}
```

- **Best-effort default vs HardRequirement:** By default, `Ruleset::default()` degrades gracefully on older kernels; pass `CompatLevel::HardRequirement` on controlled Linux fleet nodes where un-sandboxed execution must fail closed.
- **Note:** Always use `Ruleset::default()` (NOT deprecated `Ruleset::new()`).

---

## 3. Hardened `systemd` Unit, `Type=notify` Readiness & Watchdog

Never deploy critical Rust services as `Type=simple` — systemd marks `Type=simple` as `active` immediately after `fork()`, before config parsing, DB migrations, or socket binding finish!

### 3.1 `sd_notify` Readiness & Liveness Watchdog

Use `Type=notify` + `WatchdogSec=30s`:
1. Bind listeners, run startup migrations, warm critical caches.
2. Send `READY=1` via `NOTIFY_SOCKET` (using `sd-notify` or raw `UnixDatagram`).
3. Spawn a lightweight liveness loop running at `<= WatchdogSec / 2` (e.g. every `10s`) that verifies the Tokio runtime is responsive (not deadlocked) before sending `WATCHDOG=1`. If the process freezes, systemd sends `SIGABRT` (capturing a core/backtrace) and restarts it cleanly.
4. On `SIGTERM`, send `STOPPING=1` immediately so systemd tracks drain progress up to `TimeoutStopSec=30s`.

### 3.2 Production Hardened Unit Template

```ini
[Unit]
Description=Production Rust Service
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/opt/myapp/bin/myapp
Restart=always
RestartSec=2s
WatchdogSec=30s
TimeoutStopSec=30s

# Resource & cgroup v2 bounds
LimitNOFILE=65535
MemoryHigh=900M
MemoryMax=1G
TasksMax=4096

# Kernel & filesystem sandbox (audit via: systemd-analyze security myapp.service)
DynamicUser=yes
StateDirectory=myapp
RuntimeDirectory=myapp
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
RestrictNamespaces=true
LockPersonality=true
MemoryDenyWriteExecute=true
SystemCallArchitectures=native
SystemCallFilter=@system-service

[Install]
WantedBy=multi-user.target
```

Verify exposure score immediately: `systemd-analyze security myapp.service` (target `< 2.0 SAFE`).

---

## 4. Supply-Chain Auditability & Binary Provenance (`cargo-auditable`, `cargo-vet`, `cargo-deny`)

| Tool | Exact Role | Command | Honest Limitation |
| :--- | :--- | :--- | :--- |
| **`cargo-auditable` + `cargo-audit`** | Embeds exact dependency tree JSON into a dedicated ELF/PE/Mach-O/WASM linker section so shipped binaries can be vulnerability-scanned in production with zero bookkeeping | `cargo auditable build --release --locked` → `cargo audit bin bin/myapp` | **Does NOT prevent supply-chain attacks** (malicious crates can tamper with SBOMs). Used for post-build CVE scanning! |
| **`cargo-vet`** | Enforces human/org cryptographic audit trails for every third-party crate version & diff (Mozilla/Google standard) | `cargo vet` / `cargo vet diff <crate> <v1> <v2>` | Requires maintaining `supply-chain/audits.toml` or importing trusted org audit registries |
| **`cargo-deny`** | Enforces RustSec advisories, banned crates, SPDX licenses, duplicate crate checks, and registry sources | `cargo deny check advisories bans licenses sources` | Static metadata gate; pair with `[registry] global-min-publish-age = "3 days"` |
| **`cargo-mutants`** | Mutation testing verifying unit tests actually catch logic/boundary bugs (not just line coverage!) | `cargo mutants --in-diff origin/main` | Run in CI PR diff mode (`--in-diff`) to keep execution fast |
