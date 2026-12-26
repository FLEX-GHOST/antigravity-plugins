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
    "realtime-telemetry": (
        "src/telemetry.rs.snippet",
        """// Lock-free real-time latency recorder + zero-blocking Linux /proc sampler starter.
use std::collections::VecDeque;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{OnceLock, RwLock};
use std::time::{Duration, Instant};

const RECENT_RING_CAP: usize = 256;
const HISTORY_CAP: usize = 48;

#[derive(Debug, Clone, Copy, Default, serde::Serialize)]
pub struct LatencySnapshot {
    pub min_ms: f64,
    pub avg_ms: f64,
    pub p50_ms: f64,
    pub p95_ms: f64,
    pub p99_ms: f64,
    pub max_ms: f64,
    pub sample_count: u64,
    pub total_requests: u64,
    pub success_rate_pct: f64,
}

pub struct LockFreeLatencyRecorder {
    requests_total: AtomicU64,
    requests_ok: AtomicU64,
    latency_count: AtomicU64,
    recent_us: [AtomicU64; RECENT_RING_CAP],
    cursor: AtomicU64,
}

impl LockFreeLatencyRecorder {
    pub const fn new() -> Self {
        Self {
            requests_total: AtomicU64::new(0),
            requests_ok: AtomicU64::new(0),
            latency_count: AtomicU64::new(0),
            recent_us: [const { AtomicU64::new(0) }; RECENT_RING_CAP],
            cursor: AtomicU64::new(0),
        }
    }

    pub fn record(&self, elapsed: Duration, ok: bool) {
        let us = elapsed.as_micros().clamp(1, u64::MAX as u128) as u64;
        self.requests_total.fetch_add(1, Ordering::Relaxed);
        if ok {
            self.requests_ok.fetch_add(1, Ordering::Relaxed);
        }
        self.latency_count.fetch_add(1, Ordering::Relaxed);
        let slot = (self.cursor.fetch_add(1, Ordering::Relaxed) as usize) & (RECENT_RING_CAP - 1);
        self.recent_us[slot].store(us, Ordering::Relaxed);
    }

    pub fn total_requests(&self) -> u64 {
        self.requests_total.load(Ordering::Relaxed)
    }

    pub fn snapshot(&self) -> LatencySnapshot {
        let total = self.requests_total.load(Ordering::Relaxed);
        let ok = self.requests_ok.load(Ordering::Relaxed);
        let success_rate_pct = if total > 0 {
            ((ok as f64 / total as f64) * 100.0).clamp(0.0, 100.0)
        } else {
            100.0
        };
        let n = (self.cursor.load(Ordering::Relaxed) as usize).min(RECENT_RING_CAP);
        let mut buf = [0u64; RECENT_RING_CAP];
        let mut len = 0usize;
        let mut sum_us = 0u128;
        for slot in self.recent_us.iter().take(n) {
            let v = slot.load(Ordering::Relaxed);
            if v > 0 {
                buf[len] = v;
                sum_us += v as u128;
                len += 1;
            }
        }
        if len == 0 {
            return LatencySnapshot {
                total_requests: total,
                success_rate_pct: (success_rate_pct * 100.0).round() / 100.0,
                ..LatencySnapshot::default()
            };
        }
        let filled = &mut buf[..len];
        filled.sort_unstable();
        let pct = |p: usize| filled[((len - 1) * p) / 100] as f64 / 1000.0;
        let r2 = |v: f64| (v * 100.0).round() / 100.0;
        LatencySnapshot {
            min_ms: r2(filled[0] as f64 / 1000.0),
            avg_ms: r2((sum_us as f64 / len as f64) / 1000.0),
            p50_ms: r2(pct(50)),
            p95_ms: r2(pct(95)),
            p99_ms: r2(pct(99)),
            max_ms: r2(filled[len - 1] as f64 / 1000.0),
            sample_count: self.latency_count.load(Ordering::Relaxed),
            total_requests: total,
            success_rate_pct: r2(success_rate_pct),
        }
    }
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct MetricSample {
    pub cpu_pct: f32,
    pub ram_mb: f32,
    pub requests_per_min: f32,
    pub avg_latency_ms: f32,
}

static BOOT_TIME: OnceLock<Instant> = OnceLock::new();
static RECORDER: LockFreeLatencyRecorder = LockFreeLatencyRecorder::new();
static SAMPLER_ONCE: AtomicBool = AtomicBool::new(false);
static HISTORY: OnceLock<RwLock<VecDeque<MetricSample>>> = OnceLock::new();

pub fn init_telemetry() {
    BOOT_TIME.get_or_init(Instant::now);
    if SAMPLER_ONCE.swap(true, Ordering::AcqRel) {
        return;
    }
    tokio::spawn(async move {
        let mut prev_cpu = tokio::task::spawn_blocking(read_proc_stat_cpu).await.ok().flatten();
        let mut prev_reqs = RECORDER.total_requests();
        let mut prev_ts = Instant::now();
        tokio::time::sleep(Duration::from_secs(1)).await;
        let mut tick = tokio::time::interval(Duration::from_secs(15));
        tick.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            tick.tick().await;
            let (curr_cpu, ram_mb) = tokio::task::spawn_blocking(|| {
                (read_proc_stat_cpu(), read_proc_rss_mb())
            }).await.unwrap_or((None, 0.0));
            let now = Instant::now();
            let elapsed = now.saturating_duration_since(prev_ts).as_secs_f64();
            let curr_reqs = RECORDER.total_requests();
            let cpu_pct = match (prev_cpu, curr_cpu) {
                (Some((pb, pt)), Some((cb, ct))) if ct > pt => {
                    ((cb.saturating_sub(pb) as f64 / (ct - pt) as f64) * 100.0).clamp(0.0, 100.0) as f32
                }
                _ => 0.0,
            };
            let rpm = if elapsed > 0.05 {
                (curr_reqs.saturating_sub(prev_reqs) as f64 * 60.0 / elapsed) as f32
            } else {
                0.0
            };
            let snap = RECORDER.snapshot();
            let store = HISTORY.get_or_init(|| RwLock::new(VecDeque::with_capacity(HISTORY_CAP)));
            if let Ok(mut g) = store.write() {
                if g.len() >= HISTORY_CAP {
                    g.pop_front();
                }
                g.push_back(MetricSample {
                    cpu_pct: (cpu_pct * 10.0).round() / 10.0,
                    ram_mb: (ram_mb * 100.0).round() / 100.0,
                    requests_per_min: (rpm * 10.0).round() / 10.0,
                    avg_latency_ms: snap.avg_ms as f32,
                });
            }
            prev_cpu = curr_cpu;
            prev_reqs = curr_reqs;
            prev_ts = now;
        }
    });
}

fn read_proc_stat_cpu() -> Option<(u64, u64)> {
    let text = std::fs::read_to_string("/proc/stat").ok()?;
    let mut parts = text.lines().next()?.split_whitespace().skip(1);
    let user: u64 = parts.next()?.parse().ok()?;
    let nice: u64 = parts.next()?.parse().ok()?;
    let sys: u64 = parts.next()?.parse().ok()?;
    let idle: u64 = parts.next()?.parse().ok()?;
    let iowait: u64 = parts.next().and_then(|v| v.parse().ok()).unwrap_or(0);
    let irq: u64 = parts.next().and_then(|v| v.parse().ok()).unwrap_or(0);
    let softirq: u64 = parts.next().and_then(|v| v.parse().ok()).unwrap_or(0);
    let steal: u64 = parts.next().and_then(|v| v.parse().ok()).unwrap_or(0);
    let busy = user + nice + sys + irq + softirq + steal;
    Some((busy, busy + idle + iowait))
}

fn read_proc_rss_mb() -> f32 {
    std::fs::read_to_string("/proc/self/status")
        .ok()
        .and_then(|s| s.lines().find(|l| l.starts_with("VmRSS:"))?.split_whitespace().nth(1)?.parse::<u64>().ok())
        .map_or(0.0, |kb| kb as f32 / 1024.0)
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
