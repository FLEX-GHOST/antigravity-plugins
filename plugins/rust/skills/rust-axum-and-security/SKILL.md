---
name: rust-axum-and-security
version: 4.0.0
description: >-
  Axum 0.8+ & Linux daemon security: upload budgets, rustls PQ TLS (aws-lc-rs X25519MLKEM768), 5-layer SSRF, cap-std, Landlock, hardened systemd, cargo-auditable/vet, and zero-leak tracing.
license: MIT
---

# Rust Axum 0.8+ Web API & Application Security Standard

Defense-in-depth engineering manual for internet-facing Rust HTTP servers, outbound clients, cryptographic boundaries, and observability.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Axum 0.8+ & Tower Hardening** | `/{id}` & `/{*path}` syntax, extractor ordering, 3 independent upload budgets (`RequestBodyLimitLayer` + route limit + `Field::chunk()`), `tower-http` 0.6/0.7 timeouts, CORS panic trap, Slowloris `header_read_timeout`, `axum-server` TLS. | [`axum_08_and_tower_hardening.md`](references/axum_08_and_tower_hardening.md) |
| **2. Rustls 0.23, SSRF & Cryptography** | Single CryptoProvider (`aws-lc-rs` + `X25519MLKEM768`) + `install_default()`, `reqwest 0.13` shared client + 5-layer SSRF defense + bounded `bytes_stream()`, `secrecy`/`zeroize`, `hmac`/`subtle` constant-time checks, CSPRNG, Argon2id. | [`rustls_ssrf_and_cryptography.md`](references/rustls_ssrf_and_cryptography.md) |
| **3. Filesystem, Parsing & Observability** | `cap-std >= 4.0.3` / `openat2` symlink-safe containment, `serde_json` recursion/stream caps, untrusted `regex` size limits, zero-leak `#[tracing::instrument(skip_all)]`, `EnvFilter::with_regex(false)`, `WorkerGuard` lifetime. | [`filesystem_parsing_and_observability.md`](references/filesystem_parsing_and_observability.md) |
| **4. PQ TLS, Landlock, `systemd` & Supply Chain** | `rustls 0.23.27+` `aws-lc-rs` default `X25519MLKEM768` (obsolete `prefer-post-quantum`), in-process Linux `landlock` crate (`Ruleset::default()`), hardened `systemd` (`Type=notify`, `WatchdogSec`, `MemoryDenyWriteExecute`, `systemd-analyze security`), `cargo-auditable` vs `cargo-vet` & `cargo-mutants`. | [`linux_daemon_landlock_systemd_and_supply_chain.md`](references/linux_daemon_landlock_systemd_and_supply_chain.md) |

## 2. Top Security Red Lines

1. **Axum 0.8 Syntax:** Use `/{id}` and `/{*path}` (`/:id` panics at startup); put all `FromRequestParts` extractors before the single body extractor.
2. **Three Upload Limits:** Never globally call `DefaultBodyLimit::disable()`; enforce outer `RequestBodyLimitLayer` + route limit + streaming `Field::chunk()`.
3. **CORS Panic Trap:** Never combine `.allow_credentials(true)` with `Any` origin/method/header.
4. **Rustls Dual-Provider Panic:** Unify to ONE provider (`cargo tree -e features -i rustls`) and call `default_provider().install_default()` once in `main()`.
5. **5-Layer SSRF Defense:** Parse & allowlist scheme/port + reject literal private IPs + custom DNS `Resolve` blocking RFC1918/loopback/metadata/IPv4-mapped IPv6 + redirect policy + `no_proxy()` + streaming byte & timeout caps.
6. **Zero-Leak Logging:** Always `#[tracing::instrument(skip_all, fields(...))]` and bind `WorkerGuard` to a named variable (`let _log_guard = ...`).
