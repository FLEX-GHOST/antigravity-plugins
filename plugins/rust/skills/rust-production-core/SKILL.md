---
name: rust-production-core
version: 5.6.0
description: >-
  Rust Edition 2024 & 1.85–1.101.0 (Dec 2026) core standard: SyncView, #[optimize], trim-paths, strict zero-panic lints, thiserror/anyhow, API guidelines, Cargo zero-bloat, plus rust_audit.py (74 rules) and rust_config_gen.py (multi-tenant-daemon & realtime-telemetry templates).
license: MIT
---

# Rust Production Core Standard (Edition 2024 / Rust 1.85–1.101.0)

Master engineering guide for idiomatic, zero-panic, supply-chain-hardened Rust crates and workspaces.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Edition 2024 & 1.85–1.101.0 Contract** | `SyncView`, `#[optimize(size\|speed\|none)]`, Cargo `trim-paths`, `build.profile`, `!` never type, core `Allocator` subset, `DropGuard`, `conjure_zst`, `let` chains (Ed. 2024), `if let` match guards, `cfg_select!`, `AsyncFn`, `floor_char_boundary`, `NumBuffer`, UTF-8 safety, exact stable-vs-nightly boundaries. | [`edition_2024_and_1_100_contract.md`](references/edition_2024_and_1_100_contract.md) |
| **2. Zero-Panic Lints & Error Architecture** | Production `[lints.rust]`, `[lints.clippy]`, `[lints.cargo]`, `#[expect(..., reason = "...")]`, checked arithmetic, `thiserror` vs `anyhow`, enum variant boxing, `panic = "unwind"` vs `"abort"`. | [`lints_zero_panic_and_errors.md`](references/lints_zero_panic_and_errors.md) |
| **3. API Design & Typestate Safety** | Rust API Guidelines (`C-CASE`, `C-CONV`, `C-GETTER`, `C-BORROW`, `C-FROM-NOT-INTO`), newtype IDs, making invalid states unrepresentable, builders with `#[must_use]`, `#[non_exhaustive]`, sealed traits. | [`api_design_and_typestate.md`](references/api_design_and_typestate.md) |
| **4. Cargo Zero-Bloat & Supply Chain** | `build.build-dir` with `{workspace-path-hash}`, `global-min-publish-age`, `cargo::unused_dependencies`, `cargo-deny` (`unsound = "all"`), `cargo-audit`, `cargo-auditable`, ELF PIE/RELRO verification, `cargo clean` trap. | [`cargo_zero_bloat_and_supply_chain.md`](references/cargo_zero_bloat_and_supply_chain.md) |

## 2. Built-In Deterministic CLI Tools

- **74-Rule Offline Static Auditor:** `scripts/rust_audit.py`
  ```bash
  python3 scripts/rust_audit.py <project_dir> --strict
  python3 scripts/rust_audit.py <project_dir> --json --run-tools
  ```
- **Production Config & Daemon Scaffolder:** `scripts/rust_config_gen.py`
  ```bash
  python3 scripts/rust_config_gen.py --list
  python3 scripts/rust_config_gen.py --template multi-tenant-daemon
  python3 scripts/rust_config_gen.py --template realtime-telemetry
  python3 scripts/rust_config_gen.py --template all --out <project_dir>
  ```

## 3. Core Verification Gate

Before declaring any Rust task complete, run:
1. `python3 scripts/rust_audit.py . --strict`
2. `cargo fmt --all -- --check`
3. `cargo clippy --locked --all-targets -- -D warnings`
4. `cargo test --locked` (or `cargo nextest run --locked`)
5. `cargo deny check advisories bans licenses sources`
6. `cargo build --release --locked` and verify binary hardening (`readelf -hW/-lW/-dW`).
