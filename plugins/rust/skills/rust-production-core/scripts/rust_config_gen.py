#!/usr/bin/env python3
"""Production configuration template generator for Rust Edition 2024 / 1.85-1.101.0 projects."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

TEMPLATES: dict[str, tuple[str, str]] = {
    "cargo-lints": (
        "Cargo.lints.toml.snippet",
        """# Paste into Cargo.toml (or prefix tables with `workspace.` for virtual workspaces)

[profile.release]
opt-level = 3
lto = "thin"
codegen-units = 1
strip = true
trim-paths = "object"
overflow-checks = true
# Keep `panic = "unwind"` for multi-tenant Tokio services relying on task isolation;
# set `panic = "abort"` strictly for single-responsibility supervised daemons.
panic = "unwind"

[lints.rust]
unsafe_op_in_unsafe_fn = "deny"
static_mut_refs = "deny"
unused_must_use = "deny"
unsafe_attr_outside_unsafe = "deny"
missing_unsafe_on_extern = "deny"
deprecated_safe_2024 = "deny"
ambiguous_negative_literals = "warn"
missing_debug_implementations = "warn"
redundant_imports = "warn"
redundant_lifetimes = "warn"
trivial_numeric_casts = "warn"
unused_lifetimes = "warn"

[lints.clippy]
all = { level = "warn", priority = -1 }
pedantic = { level = "warn", priority = -1 }
perf = { level = "warn", priority = -1 }
cargo = { level = "warn", priority = -1 }
unwrap_used = "deny"
expect_used = "deny"
panic = "deny"
indexing_slicing = "deny"
await_holding_lock = "deny"
await_holding_refcell_ref = "deny"
large_futures = "deny"
todo = "deny"
unimplemented = "deny"
dbg_macro = "deny"
undocumented_unsafe_blocks = "deny"
allow_attributes_without_reason = "warn"
clone_on_ref_ptr = "warn"
map_err_ignore = "warn"
unnecessary_safety_comment = "warn"
unnecessary_safety_doc = "warn"
unused_result_ok = "warn"
literal_string_with_formatting_args = "allow"
module_name_repetitions = "allow"

[lints.cargo]
unused_dependencies = "warn"
""",
    ),
    "clippy": (
        "clippy.toml",
        """allow-unwrap-in-tests = true
allow-expect-in-tests = true
allow-panic-in-tests = true
future-size-threshold = 16384
""",
    ),
    "toolchain": (
        "rust-toolchain.toml",
        """[toolchain]
channel = "1.101.0"
profile = "minimal"
components = ["clippy", "rustfmt"]
""",
    ),
    "deny": (
        "deny.toml",
        """[graph]
all-features = true

[advisories]
version = 2
yanked = "deny"
unmaintained = "all"
unsound = "all"
ignore = []

[licenses]
version = 2
confidence-threshold = 0.85
allow = [
  "MIT",
  "Apache-2.0",
  "Apache-2.0 WITH LLVM-exception",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "Unicode-3.0",
  "Zlib",
  "BSL-1.0",
  "CC0-1.0",
]

[bans]
multiple-versions = "warn"
wildcards = "deny"
highlight = "all"

[sources]
unknown-registry = "deny"
unknown-git = "deny"
allow-registry = ["https://github.com/rust-lang/crates.io-index"]
""",
    ),
    "cargo-config": (
        ".cargo/config.toml",
        """[build]
build-dir = "/var/cache/rust-build/{workspace-path-hash}"

[cache]
auto-clean-frequency = "1 day"

[registry]
global-min-publish-age = "3 days"

[profile.dev]
debug = 0
incremental = false
split-debuginfo = "off"

[profile.dev.package."*"]
debug = false

[profile.release]
strip = true
incremental = false
""",
    ),
    "workspace-toml": (
        "Cargo.workspace.toml.snippet",
        """# Enterprise Flat Virtual Cargo Workspace Root (crates/*)
[workspace]
resolver = "3"
members = [
  "crates/*",
  "xtask",
]

[workspace.package]
edition = "2024"
rust-version = "1.95"
license = "MIT"

[workspace.dependencies]
anyhow = "1"
axum = "0.8"
bytes = "1"
reqwest = { version = "0.13", default-features = false, features = ["rustls", "json", "stream"] }
rustls = { version = "0.23", default-features = false, features = ["aws-lc-rs", "std", "tls12"] }
secrecy = "0.10"
serde = { version = "1", features = ["derive"] }
thiserror = "2"
tokio = { version = "1.54", features = ["rt-multi-thread", "macros", "signal", "net", "time", "sync"] }
tokio-util = { version = "0.7", features = ["rt", "codec"] }
tracing = "0.1"

[workspace.lints.rust]
unsafe_op_in_unsafe_fn = "deny"
static_mut_refs = "deny"
unused_must_use = "deny"
unsafe_attr_outside_unsafe = "deny"
missing_unsafe_on_extern = "deny"
deprecated_safe_2024 = "deny"

[workspace.lints.clippy]
all = { level = "warn", priority = -1 }
pedantic = { level = "warn", priority = -1 }
perf = { level = "warn", priority = -1 }
unwrap_used = "deny"
expect_used = "deny"
panic = "deny"
indexing_slicing = "deny"
await_holding_lock = "deny"
large_futures = "deny"
undocumented_unsafe_blocks = "deny"

[workspace.lints.cargo]
unused_dependencies = "warn"
""",
    ),
    "adr": (
        "docs/adr/0001-workspace-architecture.md",
        """# ADR 0001: Flat Cargo Virtual Workspace & Hexagonal Boundaries

- **Status:** Accepted
- **Date:** 2026-12-08

## Context
As teams and features scale, ad-hoc modules erode into cyclic dependencies where HTTP/SQL frameworks leak into business logic and incremental compile times degrade.

## Decision
Use a flat virtual Cargo workspace under `crates/*` with compiler-enforced inward dependency arrows (`api_*` / `infra_*` -> `*_app` -> `*_domain` -> `platform_kernel`). Domain crates carry zero async-runtime, HTTP, or database dependencies.

## Consequences & Enforcement
- Invalid architectural dependencies fail compilation (`Cargo.toml` is the enforcement mechanism).
- Business rules run as fast pure unit tests without Docker or mocks.
- `rust_audit.py --strict` and `cargo deny check` gate every pull request.
""",
    ),
    "multi-tenant-daemon": (
        "src/daemon_primitives.rs",
        """//! Production multi-tenant hyperscale daemon primitives (Rust Edition 2024 / Tokio 1.55).
//! Requires crates: `ahash`, `reqwest` (0.13+), `tokio`.

use ahash::AHashMap;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{mpsc, Arc, OnceLock, RwLock};
use std::time::Duration;
use tokio::sync::Semaphore;

/// Low-RAM per-tenant map (zero DashMap shard overhead; shrinks back to 0 when empty).
pub type CompactMap<K, V> = RwLock<AHashMap<K, V>>;

tokio::task_local! {
    pub static TENANT_SCOPE: Arc<str>;
}

/// Non-panicking scope read (always prefer `.try_with()` over `.with()`).
pub fn current_tenant_scope() -> Option<Arc<str>> {
    TENANT_SCOPE.try_with(Arc::clone).ok()
}

/// Spawn a Tokio task while explicitly propagating `TENANT_SCOPE`.
pub fn spawn_scoped<F>(fut: F) -> tokio::task::JoinHandle<F::Output>
where
    F: std::future::Future + Send + 'static,
    F::Output: Send + 'static,
{
    match current_tenant_scope() {
        Some(scope) => tokio::spawn(TENANT_SCOPE.scope(scope, fut)),
        None => tokio::spawn(fut),
    }
}

/// Dual-lane concurrency governor keeping interactive traffic instant under bulk load.
#[derive(Debug)]
pub struct ResourceGovernor {
    pub update_processing: Arc<Semaphore>,
    pub interactive_processing: Arc<Semaphore>,
}

impl ResourceGovernor {
    pub fn new(cpus: usize) -> Self {
        let update_permits = cpus.saturating_mul(128).clamp(512, 2048);
        Self {
            update_processing: Arc::new(Semaphore::new(update_permits)),
            interactive_processing: Arc::new(Semaphore::new(256)),
        }
    }
}

/// Process-wide shared HTTP client with keep-alive timeout strictly below nginx/ALB (60-75s).
pub fn shared_http_client() -> Result<&'static reqwest::Client, reqwest::Error> {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    if let Some(c) = CLIENT.get() {
        return Ok(c);
    }
    let built = reqwest::Client::builder()
        .pool_idle_timeout(Duration::from_secs(50))
        .pool_max_idle_per_host(256)
        .connect_timeout(Duration::from_secs(5))
        .timeout(Duration::from_secs(20))
        .build()?;
    Ok(CLIENT.get_or_init(|| built))
}

/// Lock-free bounded rotating file logger (15 MiB cap) offloaded to a dedicated OS thread.
#[derive(Debug)]
pub struct RotatingLogger {
    tx: mpsc::SyncSender<String>,
    dropped: Arc<AtomicU64>,
}

impl RotatingLogger {
    pub fn start(path: PathBuf, max_bytes: u64) -> Self {
        let (tx, rx) = mpsc::sync_channel::<String>(16_384);
        let dropped = Arc::new(AtomicU64::new(0));
        let backup = path.with_extension("log.1");
        let _ = std::thread::Builder::new()
            .name("rotating-logger".to_string())
            .spawn(move || {
                let mut written = fs::metadata(&path).map_or(0, |m| m.len());
                let mut file = OpenOptions::new().create(true).append(true).open(&path).ok();
                while let Ok(line) = rx.recv() {
                    if written >= max_bytes {
                        drop(file.take());
                        let _ = fs::rename(&path, &backup);
                        written = 0;
                        file = OpenOptions::new().create(true).append(true).open(&path).ok();
                    }
                    if let Some(f) = file.as_mut() {
                        if f.write_all(line.as_bytes()).is_ok() {
                            written = written.saturating_add(line.len() as u64);
                        }
                    }
                }
            });
        Self { tx, dropped }
    }

    pub fn log_line(&self, line: String) {
        if self.tx.try_send(line).is_err() {
            self.dropped.fetch_add(1, Ordering::Relaxed);
        }
    }

    pub fn dropped_count(&self) -> u64 {
        self.dropped.load(Ordering::Relaxed)
    }
}
""",
    ),
}


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate production Rust configuration files.")
    parser.add_argument("--list", action="store_true", help="List available templates")
    parser.add_argument("--template", choices=[*TEMPLATES.keys(), "all"], help="Template name or 'all'")
    parser.add_argument("--out", help="Output directory (prints to stdout if omitted)")
    parser.add_argument("--force", action="store_true", help="Overwrite existing files when using --out")
    args = parser.parse_args()

    if args.list or not args.template:
        for key, (rel_path, _) in TEMPLATES.items():
            print(f"  {key:<14} -> {rel_path}")
        return 0

    selected = list(TEMPLATES.keys()) if args.template == "all" else [args.template]

    if not args.out:
        for key in selected:
            rel_path, content = TEMPLATES[key]
            print(f"# === {key} ({rel_path}) ===")
            print(content)
        return 0

    out_dir = Path(args.out).resolve()
    for key in selected:
        rel_path, content = TEMPLATES[key]
        dest = out_dir / rel_path
        if dest.exists() and not args.force:
            print(f"Skip existing: {dest} (pass --force to overwrite)", file=sys.stderr)
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(content, encoding="utf-8")
        print(f"Wrote: {dest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
