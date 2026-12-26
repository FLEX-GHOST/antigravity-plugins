#!/usr/bin/env python3
"""Deterministic 74-rule offline static auditor for production Rust crates & workspaces.

Zero external dependencies (Python 3 stdlib only). Scans Cargo manifests and Rust
source files (excluding test modules and test directories for production-only rules)
covering zero-panic discipline, Edition 2024/1.101 safety, Tokio 1.55 async,
cancellation safety, networking, security, SQL/UTF-8 safety, multi-tenant
hyperscale daemon hygiene, real-time telemetry authenticity, clean-code rules,
and enterprise workspace boundaries.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Iterable

SKIP_DIRS = {".git", "target", "node_modules", ".cargo", "vendor", "dist", "build"}
TEST_DIR_NAMES = {"tests", "benches", "examples"}


@dataclass(frozen=True)
class Finding:
    rule_id: str
    severity: str  # ERROR | WARN | INFO
    file: str
    line: int
    message: str
    remediation: str


def strip_rs_comments_and_strings(text: str) -> str:
    """Replace comments and string literals with spaces while preserving line numbers."""
    out: list[str] = []
    i = 0
    n = len(text)
    block_depth = 0
    while i < n:
        ch = text[i]
        nxt = text[i + 1] if i + 1 < n else ""
        if block_depth > 0:
            if ch == "/" and nxt == "*":
                block_depth += 1
                out.append("  ")
                i += 2
            elif ch == "*" and nxt == "/":
                block_depth -= 1
                out.append("  ")
                i += 2
            elif ch == "\n":
                out.append("\n")
                i += 1
            else:
                out.append(" ")
                i += 1
            continue

        if ch == "/" and nxt == "/":
            while i < n and text[i] != "\n":
                out.append(" ")
                i += 1
            continue
        if ch == "/" and nxt == "*":
            block_depth = 1
            out.append("  ")
            i += 2
            continue
        if ch == "r" and (nxt == '"' or nxt == "#"):
            j = i + 1
            hashes = 0
            while j < n and text[j] == "#":
                hashes += 1
                j += 1
            if j < n and text[j] == '"':
                out.extend(" " * (j - i + 1))
                i = j + 1
                end_seq = '"' + ("#" * hashes)
                while i < n:
                    if text.startswith(end_seq, i):
                        out.extend(" " * len(end_seq))
                        i += len(end_seq)
                        break
                    out.append("\n" if text[i] == "\n" else " ")
                    i += 1
                continue
        if ch == '"':
            out.append(" ")
            i += 1
            while i < n:
                if text[i] == "\\":
                    out.append(" ")
                    i += 1
                    if i < n:
                        out.append("\n" if text[i] == "\n" else " ")
                        i += 1
                    continue
                if text[i] == '"':
                    out.append(" ")
                    i += 1
                    break
                out.append("\n" if text[i] == "\n" else " ")
                i += 1
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def find_test_lines(raw_lines: list[str]) -> set[int]:
    """Identify 1-based line numbers inside #[cfg(test)] or #[test] / #[tokio::test] items."""
    test_lines: set[int] = set()
    n = len(raw_lines)
    i = 0
    test_attr_re = re.compile(r"^\s*#\[\s*(cfg\s*\(\s*test\s*\)|(?:[\w:]+::)?test(?:\s*\(.*\))?)\s*\]")
    while i < n:
        if test_attr_re.match(raw_lines[i]):
            start = i
            j = i
            brace_depth = 0
            seen_brace = False
            while j < n:
                line = raw_lines[j]
                test_lines.add(j + 1)
                for ch in line:
                    if ch == "{":
                        brace_depth += 1
                        seen_brace = True
                    elif ch == "}":
                        brace_depth -= 1
                if seen_brace and brace_depth <= 0:
                    break
                if not seen_brace and j > start and line.strip().endswith(";"):
                    break
                j += 1
            i = j + 1
            continue
        i += 1
    return test_lines


def find_async_fn_lines(clean_lines: list[str]) -> set[int]:
    """Identify 1-based lines belonging to `async fn` bodies."""
    async_lines: set[int] = set()
    n = len(clean_lines)
    i = 0
    async_re = re.compile(r"\basync\s+(?:unsafe\s+)?fn\b")
    while i < n:
        if async_re.search(clean_lines[i]):
            j = i
            brace_depth = 0
            seen_brace = False
            while j < n:
                line = clean_lines[j]
                if seen_brace:
                    async_lines.add(j + 1)
                for ch in line:
                    if ch == "{":
                        brace_depth += 1
                        seen_brace = True
                        async_lines.add(j + 1)
                    elif ch == "}":
                        brace_depth -= 1
                if seen_brace and brace_depth <= 0:
                    break
                if not seen_brace and ";" in line:
                    break
                j += 1
            i = j + 1
            continue
        i += 1
    return async_lines


def iter_files(root: Path, suffix: str) -> Iterable[Path]:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for fname in sorted(filenames):
            if fname.endswith(suffix):
                yield Path(dirpath) / fname


def is_test_path(path: Path, root: Path) -> bool:
    rel_parts = set(path.relative_to(root).parts)
    if rel_parts & TEST_DIR_NAMES:
        return True
    name = path.name
    return name.endswith("_test.rs") or name == "tests.rs"


def audit_cargo_toml(path: Path, root: Path) -> list[Finding]:
    findings: list[Finding] = []
    rel = str(path.relative_to(root))
    text = path.read_text(encoding="utf-8", errors="replace")
    is_virtual_ws = "[workspace]" in text and "[package]" not in text

    if "[package]" in text:
        ed_match = re.search(r'^\s*edition\s*=\s*"(\d{4})"', text, re.MULTILINE)
        if not ed_match:
            if not re.search(r"^\s*edition\.workspace\s*=\s*true", text, re.MULTILINE):
                findings.append(Finding(
                    "RS-001", "WARN", rel, 1,
                    "Missing explicit `edition = \"2024\"` in [package].",
                    "Set `edition = \"2024\"` (or `edition.workspace = true`)."
                ))
        elif ed_match.group(1) != "2024":
            line_no = text[:ed_match.start()].count("\n") + 1
            findings.append(Finding(
                "RS-001", "WARN", rel, line_no,
                f"Package targets legacy Rust edition `{ed_match.group(1)}` instead of `2024`.",
                "Migrate to `edition = \"2024\"` (`cargo fix --edition`)."
            ))

    has_lints = bool(re.search(r"^\s*\[(?:workspace\.)?lints(?:\.(?:rust|clippy|cargo))?\]", text, re.MULTILINE))
    if not has_lints and (path == root / "Cargo.toml" or not is_virtual_ws):
        findings.append(Finding(
            "RS-002", "WARN", rel, 1,
            "No `[lints]` or `[workspace.lints]` table found.",
            "Add zero-panic `[lints.rust]`, `[lints.clippy]`, and `[lints.cargo]` tables (`rust_config_gen.py --template cargo-lints`)."
        ))

    if has_lints:
        if "unwrap_used" not in text and "workspace = true" not in text:
            findings.append(Finding(
                "RS-003", "WARN", rel, 1,
                "`[lints.clippy]` does not deny `unwrap_used`.",
                "Add `unwrap_used = \"deny\"`, `expect_used = \"deny\"`, `panic = \"deny\"`, `indexing_slicing = \"deny\"`."
            ))
        if re.search(r"^\s*restriction\s*=", text, re.MULTILINE):
            m = re.search(r"^\s*restriction\s*=", text, re.MULTILINE)
            line_no = text[:m.start()].count("\n") + 1 if m else 1
            findings.append(Finding(
                "RS-004", "WARN", rel, line_no,
                "Enabling the entire `clippy::restriction` group causes contradictory warnings.",
                "Cherry-pick individual restriction lints instead of enabling the whole group."
            ))

    if path == root / "Cargo.toml":
        if "[profile.release]" in text and "overflow-checks" not in text:
            m = re.search(r"^\[profile\.release\]", text, re.MULTILINE)
            line_no = text[:m.start()].count("\n") + 1 if m else 1
            findings.append(Finding(
                "RS-005", "WARN", rel, line_no,
                "`[profile.release]` omits `overflow-checks = true`.",
                "Add `overflow-checks = true` in `[profile.release]` to trap release integer wraparound."
            ))
        if not (root / "Cargo.lock").exists() and "[package]" in text and (root / "src" / "main.rs").exists():
            findings.append(Finding(
                "RS-006", "WARN", rel, 1,
                "Binary crate missing committed `Cargo.lock`.",
                "Commit `Cargo.lock` and deploy/build with `--locked`."
            ))
        if not (root / "rust-toolchain.toml").exists():
            findings.append(Finding(
                "RS-007", "INFO", rel, 1,
                "No `rust-toolchain.toml` found at repository root.",
                "Pin toolchain channel with `profile = \"minimal\"` and components `[\"clippy\", \"rustfmt\"]`."
            ))

    if "rustls" in text and "ring" in text and "aws-lc-rs" in text:
        findings.append(Finding(
            "RS-008", "WARN", rel, 1,
            "Manifest mentions both `ring` and `aws-lc-rs` alongside `rustls` (dual CryptoProvider panic risk).",
            "Unify to one CryptoProvider (`default-features = false`) and call `CryptoProvider::install_default()` once at startup."
        ))

    if "prefer-post-quantum" in text:
        m = re.search(r"prefer-post-quantum", text)
        line_no = text[:m.start()].count("\n") + 1 if m else 1
        findings.append(Finding(
            "RS-051", "INFO", rel, line_no,
            "Obsolete `rustls` feature `prefer-post-quantum` detected (no-op in rustls 0.23.27+; `aws-lc-rs` prefers `X25519MLKEM768` by default).",
            "Remove obsolete `prefer-post-quantum` and use `aws-lc-rs` provider."
        ))

    if "rustls" in text and "ring" in text and "aws-lc-rs" not in text and "aws_lc_rs" not in text:
        findings.append(Finding(
            "RS-052", "INFO", rel, 1,
            "`rustls` configured with `ring` only — lacks default hybrid post-quantum `X25519MLKEM768` TLS 1.3 key exchange.",
            "Consider `aws-lc-rs` CryptoProvider for default post-quantum `X25519MLKEM768` and FIPS readiness."
        ))

    if re.search(r'^\s*(?:lazy_static|once_cell)\s*=', text, re.MULTILINE):
        m = re.search(r'^\s*(?:lazy_static|once_cell)\s*=', text, re.MULTILINE)
        line_no = text[:m.start()].count("\n") + 1 if m else 1
        findings.append(Finding(
            "RS-009", "INFO", rel, line_no,
            "Legacy `lazy_static`/`once_cell` dependency detected.",
            "Prefer stdlib `std::sync::OnceLock` / `std::sync::LazyLock` in Rust 1.80+."
        ))

    # Exa-verified Rust 1.101 / Reqwest 0.13 / Tokio 1.55 / OTel 0.33 Cargo rules (RS-059, RS-061, RS-062)
    if re.search(r'reqwest\s*=\s*\{[^}]*["\']0\.13[^}]*rustls-tls', text):
        m = re.search(r'rustls-tls', text)
        line_no = text[:m.start()].count("\n") + 1 if m else 1
        findings.append(Finding(
            "RS-059", "ERROR", rel, line_no,
            "`reqwest 0.13` removed the `rustls-tls` feature (renamed to `rustls`, now enabled by default with `aws-lc-rs`).",
            "Replace `rustls-tls` with `rustls` (or default features) and explicitly opt into `query`/`form` if needed."
        ))

    if re.search(r'\[profile\.release\]', text) and "trim-paths" not in text:
        m = re.search(r'\[profile\.release\]', text)
        line_no = text[:m.start()].count("\n") + 1 if m else 1
        findings.append(Finding(
            "RS-062", "INFO", rel, line_no,
            "`[profile.release]` missing `trim-paths = \"object\"` (stabilized in Rust 1.101.0, RFC 3127).",
            "Add `trim-paths = \"object\"` in `[profile.release]` to prevent leaking local build paths and improve binary reproducibility."
        ))

    # Architecture boundary rule: pure domain crate must not depend on web/DB frameworks
    if "domain" in path.parent.name.lower():
        for fw in ("axum", "tonic", "sqlx", "reqwest", "actix-web", "diesel", "sea-orm"):
            fw_m = re.search(rf"^\s*{re.escape(fw)}\s*=", text, re.MULTILINE)
            if fw_m:
                line_no = text[:fw_m.start()].count("\n") + 1
                findings.append(Finding(
                    "RS-035", "WARN", rel, line_no,
                    f"Domain crate `{path.parent.name}` directly depends on infrastructure crate `{fw}`.",
                    "Keep domain crates pure (zero web/DB framework deps); invert via port traits implemented in `infra_*`/`api_*` crates."
                ))

    return findings


def audit_rs_file(path: Path, root: Path) -> list[Finding]:
    findings: list[Finding] = []
    rel = str(path.relative_to(root))
    if is_test_path(path, root):
        return findings

    raw = path.read_text(encoding="utf-8", errors="replace")
    raw_lines = raw.splitlines()
    clean = strip_rs_comments_and_strings(raw)
    clean_lines = clean.splitlines()
    test_lines = find_test_lines(raw_lines)
    async_lines = find_async_fn_lines(clean_lines)

    has_req_body_limit = "RequestBodyLimitLayer" in raw
    has_rustls_install = "install_default(" in raw

    # Clean-code & architecture file-level checks
    junk_names = {"utils", "util", "helpers", "helper", "common", "misc"}
    rel_parts_lower = {p.lower() for p in path.relative_to(root).parts[:-1]}
    if path.stem.lower() in junk_names or (rel_parts_lower & junk_names):
        findings.append(Finding(
            "RS-033", "WARN", rel, 1,
            f"Generic junk-drawer module path `{rel}` degrades cohesion and discoverability.",
            "Name modules after cohesive domain nouns (`billing`, `orders`, `retry`) and co-locate small helpers with their callers."
        ))

    prod_line_count = sum(1 for i in range(1, len(raw_lines) + 1) if i not in test_lines)
    if prod_line_count > 650:
        findings.append(Finding(
            "RS-034", "WARN", rel, 1,
            f"God-file detected ({prod_line_count} non-test lines > 650).",
            "Split into cohesive domain sub-modules (`foo.rs` + `foo/*.rs`) for reader locality and faster incremental rebuilds."
        ))

    is_config_or_main = path.stem.lower() in {"main", "config", "settings", "env", "cli", "app"} or "config" in rel_parts_lower

    # Multi-tenant hyperscale daemon file-level check (RS-063)
    for m in re.finditer(r"\bstruct\s+[A-Za-z0-9_]*(?:TenantContext|AppContext|BotContext|TenantState)\s*\{([^}]*)\}", raw, re.DOTALL):
        if "DashMap<" in m.group(1) or "FastDashMap<" in m.group(1):
            line_no = raw[:m.start()].count("\n") + 1
            if line_no not in test_lines:
                findings.append(Finding(
                    "RS-063", "WARN", rel, line_no,
                    "Per-tenant context struct embeds `DashMap` directly (`CPU*4` shards per map × every active tenant).",
                    "Use `RwLock<AHashMap<K, V>>` (`CompactMap`) and `OnceLock<CompactMap>` for lazy zero-byte optional caches."
                ))

    # Track global cache statics without eviction/cap (RS-069)
    has_cache_hygiene = any(k in raw for k in ("max_cap", "MAX_", "retain(", "shrink_to_fit(", "evict", "moka::", "lru::"))
    for m in re.finditer(r"\bstatic\s+([A-Z0-9_]*CACHE[A-Z0-9_]*)\s*:\s*[^=]*(?:DashMap|HashMap|AHashMap)\b", raw):
        cache_name = m.group(1)
        line_no = raw[:m.start()].count("\n") + 1
        if line_no not in test_lines and f"{cache_name}.insert(" in raw and not has_cache_hygiene:
            findings.append(Finding(
                "RS-069", "WARN", rel, line_no,
                f"Global static cache `{cache_name}` inserts entries without visible capacity cap, `retain()`, or `shrink_to_fit()`.",
                "Bound global static caches with a hard entry cap, periodic expiry `retain()`, and `shrink_to_fit()` (or use `moka`)."
            ))

    uses_task_local = "task_local!" in raw or "TENANT_SCOPE" in raw or "BOT_SCOPE" in raw

    for idx, line in enumerate(clean_lines, start=1):
        if idx in test_lines:
            continue
        raw_line = raw_lines[idx - 1] if idx - 1 < len(raw_lines) else ""

        # Zero-panic rules
        if re.search(r"\.unwrap\s*\(\s*\)", line):
            findings.append(Finding(
                "RS-010", "ERROR", rel, idx,
                "`.unwrap()` in production code risks runtime panic.",
                "Propagate with `?`, pattern match, or use `.unwrap_or_default()` / `.ok_or(...)`."
            ))
        if re.search(r"\.expect\s*\(", line):
            findings.append(Finding(
                "RS-011", "WARN", rel, idx,
                "`.expect(...)` in production code risks runtime panic.",
                "Return `Result<T, E>` with `?` unless violating an unrecoverable program bug invariant."
            ))
        if re.search(r"\b(?:panic|todo|unimplemented|dbg)!\s*[\(\[\{]", line):
            findings.append(Finding(
                "RS-012", "ERROR", rel, idx,
                "Unconditional panic/debug macro (`panic!`/`todo!`/`unimplemented!`/`dbg!`) in production path.",
                "Return a typed error via `thiserror`/`anyhow` and log via `tracing`."
            ))

        # Edition 2024 / UB / env / static mut
        if re.search(r"\b(?:std::)?env::(?:set_var|remove_var)\s*\(", line):
            findings.append(Finding(
                "RS-013", "ERROR", rel, idx,
                "`std::env::set_var`/`remove_var` is UB in multi-threaded Tokio processes.",
                "Parse config once into owned structs; configure child processes with `Command::env(...)`."
            ))
        if re.search(r"\bstatic\s+mut\b", line):
            findings.append(Finding(
                "RS-014", "ERROR", rel, idx,
                "`static mut` violates `static_mut_refs = \"deny\"` in Edition 2024.",
                "Use `OnceLock`, `LazyLock`, atomics, or `Mutex`/`RwLock`."
            ))
        if re.search(r"^\s*extern\s+(?:\"[^\"]+\"\s*)?\{", raw_line) and "unsafe extern" not in raw_line:
            findings.append(Finding(
                "RS-015", "ERROR", rel, idx,
                "Bare `extern { ... }` block missing Edition 2024 `unsafe extern`.",
                "Write `unsafe extern \"C\" { ... }` and document invariants."
            ))
        if re.search(r"#\[\s*(?:no_mangle|export_name|link_section)\b", raw_line):
            findings.append(Finding(
                "RS-016", "ERROR", rel, idx,
                "Link-affecting attribute missing Edition 2024 `#[unsafe(...)]` wrapper.",
                "Use `#[unsafe(no_mangle)]` / `#[unsafe(export_name = \"...\")]`."
            ))
        if re.search(r"\bunsafe\s*\{", line):
            context_window = "\n".join(raw_lines[max(0, idx - 4):idx])
            if "SAFETY:" not in context_window:
                findings.append(Finding(
                    "RS-017", "ERROR", rel, idx,
                    "`unsafe { ... }` block missing preceding `// SAFETY:` proof comment.",
                    "Add a concise `// SAFETY:` comment proving all preconditions and verify with Miri."
                ))
        if re.search(r"\bmem::(?:uninitialized|zeroed)\s*(?:::<[^>]+>)?\s*\(", line):
            findings.append(Finding(
                "RS-018", "ERROR", rel, idx,
                "`mem::uninitialized()`/`mem::zeroed()` is a classic UB trap.",
                "Use `std::mem::MaybeUninit<T>` or `core::mem::conjure_zst` for inhabited ZSTs."
            ))

        # Async & Tokio rules
        if idx in async_lines:
            if re.search(r"\b(?:std::)?thread::sleep\s*\(", line):
                findings.append(Finding(
                    "RS-019", "ERROR", rel, idx,
                    "`std::thread::sleep` inside `async fn` freezes the Tokio worker thread.",
                    "Use `tokio::time::sleep(...).await`."
                ))
            if re.search(r"\bstd::fs::", line):
                findings.append(Finding(
                    "RS-020", "WARN", rel, idx,
                    "Synchronous `std::fs::*` inside `async fn` can stall Tokio workers.",
                    "Use buffered `tokio::fs` or semaphore-bounded `tokio::task::spawn_blocking`."
                ))
        if re.search(r"\bunbounded_channel\s*(?:::<[^>]+>)?\s*\(", line):
            findings.append(Finding(
                "RS-021", "ERROR", rel, idx,
                "`unbounded_channel()` permits unbounded RAM growth under load spikes (OOM risk).",
                "Use bounded `mpsc::channel(capacity)` with explicit backpressure or load shedding."
            ))

        # Security, TLS, Axum, HTTP, Tracing, Deserialization
        if re.search(r"danger_accept_invalid_(?:certs|hostnames)\s*\(\s*true\s*\)", line):
            findings.append(Finding(
                "RS-022", "ERROR", rel, idx,
                "TLS certificate/hostname verification disabled (`danger_accept_invalid_*`).",
                "Remove `danger_accept_invalid_*` and configure trusted root CAs properly."
            ))
        if re.search(r'\.route\s*\(\s*"[^"]*(?:/:[A-Za-z_]|/\*[A-Za-z_])', raw_line):
            findings.append(Finding(
                "RS-023", "ERROR", rel, idx,
                "Legacy Axum 0.7 route syntax (`/:id` or `/*path`) panics at startup in Axum 0.8+.",
                "Use Axum 0.8 syntax: `/{id}` and `/{*path}`."
            ))
        if "DefaultBodyLimit::disable()" in line and not has_req_body_limit:
            findings.append(Finding(
                "RS-024", "ERROR", rel, idx,
                "`DefaultBodyLimit::disable()` used without `RequestBodyLimitLayer`.",
                "Pair route-scoped limits with an outer `tower_http::limit::RequestBodyLimitLayer::new(max)`."
            ))
        if re.search(r"#\[\s*(?:tracing::)?instrument\s*\]", raw_line):
            findings.append(Finding(
                "RS-025", "WARN", rel, idx,
                "Bare `#[tracing::instrument]` logs all function arguments (risks leaking secrets/tokens/buffers).",
                "Use `#[tracing::instrument(skip_all, fields(id = %id))]`."
            ))
        if re.search(r"\blet\s+_\s*=\s*[^;]*non_blocking\s*\(", line):
            findings.append(Finding(
                "RS-026", "ERROR", rel, idx,
                "`tracing_appender::non_blocking` `WorkerGuard` immediately dropped via `let _ = ...`.",
                "Bind to a named variable (`let _log_guard = ...`) for the full lifetime of `main()`."
            ))
        if "disable_recursion_limit(" in line:
            findings.append(Finding(
                "RS-027", "ERROR", rel, idx,
                "`serde_json` recursion limit disabled (stack-overflow DoS on nested JSON).",
                "Retain `serde_json`'s default 128 recursion limit on untrusted input."
            ))
        if re.search(r"pub\s+static\s+_rjem_malloc_conf\s*:\s*&\[u8\]", raw_line):
            findings.append(Finding(
                "RS-028", "ERROR", rel, idx,
                "`pub static _rjem_malloc_conf: &[u8]` is C ABI UB (fat pointer instead of NUL-terminated C string).",
                "Configure jemalloc via `_RJEM_MALLOC_CONF` env var (`dirty_decay_ms:1000,muzzy_decay_ms:0`)."
            ))
        if "_RJEM_MALLOC_CONF" in raw_line and "background_thread:true" in raw_line:
            findings.append(Finding(
                "RS-029", "ERROR", rel, idx,
                "Startup `background_thread:true` in `_RJEM_MALLOC_CONF` can deadlock on init.",
                "Enable dynamically post-startup via `tikv_jemalloc_ctl::background_thread::write(true)`."
            ))
        if re.search(r"\breqwest::Client::new\s*\(", line):
            findings.append(Finding(
                "RS-030", "WARN", rel, idx,
                "`reqwest::Client::new()` has NO timeouts and unbounded idle pool.",
                "Build one shared `reqwest::Client::builder().connect_timeout(...).read_timeout(...).timeout(...).pool_max_idle_per_host(...).build()`."
            ))
        if re.search(r"tokio::process::Command::new\s*\(", line):
            window = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 8)])
            if "kill_on_drop" not in window:
                findings.append(Finding(
                    "RS-031", "WARN", rel, idx,
                    "`tokio::process::Command` spawned without `.kill_on_drop(true)`.",
                    "Set `.kill_on_drop(true)` and explicitly call `child.kill().await` on timeout/cancellation."
                ))
        if re.search(r"allow_credentials\s*\(\s*true\s*\)", line):
            window = "\n".join(clean_lines[max(0, idx - 6):min(len(clean_lines), idx + 6)])
            if "Any" in window:
                findings.append(Finding(
                    "RS-032", "ERROR", rel, idx,
                    "`CorsLayer::allow_credentials(true)` combined with wildcard `Any` panics at service construction.",
                    "Replace `Any` with explicit allowlisted origins, methods, and headers."
                ))

        # Networking, gRPC, WebSocket & Clean-Code rules (RS-036..RS-040)
        if re.search(r"\b(?:tonic::transport::)?Server::builder\s*\(", line):
            window = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 18)])
            if "http2_keepalive_interval" not in window and "timeout" not in window:
                findings.append(Finding(
                    "RS-036", "WARN", rel, idx,
                    "`tonic` `Server::builder()` configured without `http2_keepalive_interval` or `timeout`.",
                    "Configure `tcp_nodelay(true)`, `tcp_keepalive`, `http2_keepalive_interval`, `max_concurrent_streams`, and message size caps."
                ))
            if "max_connection_age(" in window and "max_connection_age_grace(" in window:
                findings.append(Finding(
                    "RS-037", "INFO", rel, idx,
                    "`tonic` sets both `max_connection_age` and `max_connection_age_grace` (verify fix for grpc/grpc-rust#2905).",
                    "Ensure `tonic` release includes the #2905 fix so graceful GOAWAY is sent at `max_connection_age` before forced close."
                ))
        if re.search(r"\b(?:WebSocketUpgrade|accept_async|accept_hdr_async)\b", line):
            if "max_frame_size" not in raw and "max_message_size" not in raw:
                findings.append(Finding(
                    "RS-038", "WARN", rel, idx,
                    "WebSocket endpoint/acceptor without explicit `max_frame_size`/`max_message_size` cap in file.",
                    "Bound `max_frame_size` (e.g., 64 KiB–1 MiB) and `max_message_size` (e.g., 256 KiB–2 MiB) to prevent OOM frames."
                ))
        if not is_config_or_main and re.search(r"\b(?:std::)?env::(?:var|var_os)\s*\(", line):
            findings.append(Finding(
                "RS-039", "WARN", rel, idx,
                "Environment variable read (`env::var`) scattered outside startup/config module.",
                "Parse and validate all environment configuration once at startup into a typed `AppConfig` struct."
            ))
        if re.search(r"#\[\s*allow\s*\(", raw_line) and "generated" not in raw_line.lower():
            findings.append(Finding(
                "RS-040", "INFO", rel, idx,
                "`#[allow(...)]` used instead of `#[expect(..., reason = \"...\")]`.",
                "Prefer `#[expect(..., reason = \"...\")]` (`M-LINT-OVERRIDE-EXPECT`) so stale suppressions emit warnings."
            ))

        # Deep Async, Safety, UTF-8, SQL & Memory rules (RS-041..RS-050)
        if idx in async_lines and re.search(r"\.lock\s*\(\s*\)", line) and ".lock().await" not in line:
            window_after = "\n".join(clean_lines[idx:min(len(clean_lines), idx + 8)])
            before_brace = window_after.split("}")[0]
            if ".await" in before_brace:
                before_await = before_brace.split(".await", 1)[0]
                if "drop(" not in before_await:
                    findings.append(Finding(
                        "RS-041", "ERROR", rel, idx,
                        "Synchronous `.lock()` guard appears held across `.await` (Tokio deadlock risk).",
                        "Acquire and drop sync lock inside a tight `{ ... }` lexical block (or `drop(guard)`) BEFORE `.await`."
                    ))
        if re.search(r"\bformat!\s*\(", line):
            window_before = "\n".join(clean_lines[max(0, idx - 6):idx])
            if re.search(r"\b(?:for|while|loop)\b", window_before) and not re.search(r"\berr|error|warn|context|anyhow", line, re.IGNORECASE):
                findings.append(Finding(
                    "RS-042", "INFO", rel, idx,
                    "`format!()` heap allocation inside a loop hot path.",
                    "Reuse a `String::with_capacity` scratch buffer with `write!()` or `core::fmt::NumBuffer::format_into`."
                ))
        if re.search(r"\btimeout\s*\(.*\b[A-Za-z_][A-Za-z0-9_]*\.wait\s*\(", line) and "child" in line.lower():
            window_after = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 8)])
            if "kill(" not in window_after:
                findings.append(Finding(
                    "RS-043", "ERROR", rel, idx,
                    "`timeout(..., child.wait())` does NOT kill the child process on timeout!",
                    "Call `child.kill().await` + `child.wait().await` explicitly on timeout and set `.kill_on_drop(true)`."
                ))
        if re.search(r"\.retry\s*\(", line) and "backon" in raw:
            window_after = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 6)])
            if ".when(" not in window_after:
                findings.append(Finding(
                    "RS-044", "ERROR", rel, idx,
                    "`backon` `.retry(...)` used without `.when(|e| e.is_retryable())` (retries ALL errors!).",
                    "Add `.when(|e| e.is_retryable())` and wrap total retry operation in `tokio::time::timeout`."
                ))
        if re.search(r"&\s*[A-Za-z_][A-Za-z0-9_]*\s*\[\s*(?:0\s*)?\.\.\s*[A-Za-z0-9_]+\s*\]", line):
            window = "\n".join(clean_lines[max(0, idx - 3):idx + 1])
            if "floor_char_boundary" not in window and "as_bytes" not in window:
                findings.append(Finding(
                    "RS-045", "WARN", rel, idx,
                    "Direct slice range `&x[..n]` risks panic on out-of-bounds or multi-byte UTF-8 (Arabic/Emoji) boundaries.",
                    "Use `s.floor_char_boundary(n)` with `.get(..end)` for strings, or `.get(..n)` for slices."
                ))
        if re.search(r"\.\s*(?:bytes|text)\s*\(\s*\)\s*\.await", line) and "reqwest" in raw:
            window = "\n".join(clean_lines[max(0, idx - 6):idx + 1])
            if "content_length" not in window and "bytes_stream" not in window:
                findings.append(Finding(
                    "RS-046", "WARN", rel, idx,
                    "Unbounded `reqwest` `.bytes().await`/`.text().await` without size cap (OOM DoS on large response).",
                    "Stream via `response.bytes_stream()`, inspect `content_length()`, and enforce hard `max_bytes`."
                ))
        if re.search(r"(?:sqlx::query(?:_as)?|conn\.execute|conn\.query_row)\s*\(\s*&?\s*format!\s*\(", line):
            findings.append(Finding(
                "RS-047", "ERROR", rel, idx,
                "SQL query constructed dynamically with `format!()` (SQL injection vulnerability).",
                "Use parameterized queries (`$1` / `?1`) with `.bind(...)` and allowlist identifiers strictly."
            ))
        if "DashMap" in raw:
            dm_iter_m = re.search(r"\.(?:iter|iter_mut|retain|alter)\s*\(", line)
            dm_get_m = re.search(r"\blet\b[^;]*\b([A-Za-z_][A-Za-z0-9_]*)\.(?:get|get_mut)\s*\(", line)
            if dm_iter_m:
                window_after = "\n".join(clean_lines[idx:min(len(clean_lines), idx + 8)])
                if re.search(r"\.(?:get|get_mut|insert|remove|entry)\s*\(", window_after):
                    findings.append(Finding(
                        "RS-048", "ERROR", rel, idx,
                        "Nested `DashMap` operation inside `.iter()`/`.retain()`/`.alter()` risks shard self-deadlock.",
                        "Collect keys into a local `Vec` first, drop the iterator guard, then mutate one key at a time."
                    ))
            elif dm_get_m:
                map_var = dm_get_m.group(1)
                window_after = "\n".join(clean_lines[idx:min(len(clean_lines), idx + 6)]).split("}")[0]
                if "drop(" not in window_after and re.search(rf"\b{re.escape(map_var)}\.(?:get_mut|insert|remove|entry)\s*\(", window_after):
                    findings.append(Finding(
                        "RS-048", "ERROR", rel, idx,
                        f"Nested `{map_var}` mutation while holding `DashMap` `Ref`/`RefMut` guard risks shard self-deadlock.",
                        "Clone/copy the value and drop the `Ref` guard before calling `.insert()`/`.remove()`/`.get_mut()`/`.entry()`."
                    ))
        if "tokio::select!" in line:
            window_after = "\n".join(clean_lines[idx:min(len(clean_lines), idx + 15)])
            if re.search(r"\b(?:write_all|read_exact|read_line|read_to_end)\s*\(", window_after):
                findings.append(Finding(
                    "RS-049", "WARN", rel, idx,
                    "Cancel-unsafe I/O (`write_all`/`read_exact`/`read_line`) used inside `tokio::select!`.",
                    "Use cancel-safe `Framed::next` / `Lines::next_line`, `tokio::pin!` outside loop, or a dedicated writer task."
                ))
        if re.search(r"\b(?:Box::leak|mem::forget|std::mem::forget)\s*\(", line):
            findings.append(Finding(
                "RS-050", "WARN", rel, idx,
                "`Box::leak`/`mem::forget` leaks memory or skips destructors.",
                "Reserve strictly for one-time startup `'static` init or audited FFI transfers; never call per request."
            ))

        # Exa-verified Linux production, PQ TLS & Tokio runtime diagnostics rules (RS-053..RS-055)
        if re.search(r"\blet\s+_\s*=\s*[^;]*install_default\s*\(", line):
            findings.append(Finding(
                "RS-053", "WARN", rel, idx,
                "`CryptoProvider::install_default()` error silently ignored via `let _ = ...`.",
                "Handle the `Result` explicitly at startup so conflicting rustls CryptoProvider installation never goes unnoticed."
            ))
        if re.search(r"tokio::runtime::Builder::new_multi_thread\s*\(", line):
            rt_win = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 10)])
            if "thread_name" not in rt_win:
                findings.append(Finding(
                    "RS-054", "INFO", rel, idx,
                    "Custom multi-threaded Tokio runtime built without `.thread_name(...)`.",
                    "Name worker threads (e.g. `.thread_name(\"svc-worker\")`) so `perf`, eBPF flamegraphs, and `top -H` distinguish workers from blocking pool threads."
                ))
        if re.search(r"\btokio::fs::(?:read|read_to_string|write)\s*\(", line):
            win_before = "\n".join(clean_lines[max(0, idx - 6):idx])
            win_around = "\n".join(clean_lines[max(0, idx - 8):min(len(clean_lines), idx + 6)])
            if re.search(r"\b(?:for|while)\b", win_before) and "tokio::spawn" in win_around and not any(
                k in win_around for k in ("Semaphore", "acquire_owned", "permit", "BufReader", "BufWriter")
            ):
                findings.append(Finding(
                    "RS-055", "WARN", rel, idx,
                    "Unbounded `tokio::fs` tasks spawned inside loop risk saturating Tokio's 512-thread blocking pool.",
                    "Gate concurrent file I/O behind an `Arc<Semaphore>` (`acquire_owned()`) or evaluate completion-based `io_uring` for high-IOPS storage."
                ))

        # Exa-verified v5.0.0 rules (RS-056..RS-061)
        if "pool_idle_timeout" in line and "http1_only" in raw:
            m_idle = re.search(r"from_secs\s*\(\s*(\d+)\s*\)", line)
            if m_idle and int(m_idle.group(1)) >= 60:
                findings.append(Finding(
                    "RS-056", "WARN", rel, idx,
                    f"HTTP/1.1 `pool_idle_timeout({m_idle.group(1)}s)` risks `hyper::Error(IncompleteMessage)` stale-socket races behind nginx (65–75s) or AWS ALB (60s).",
                    "Set `pool_idle_timeout` strictly below upstream idle timeout (e.g. `Duration::from_secs(50)` or `55s`)."
                ))
        if "http2_keep_alive_while_idle(true)" in line and "http2_keep_alive_interval" not in "\n".join(clean_lines[max(0, idx - 8):min(len(clean_lines), idx + 8)]):
            findings.append(Finding(
                "RS-057", "WARN", rel, idx,
                "`http2_keep_alive_while_idle(true)` has NO effect without `http2_keep_alive_interval(Some(...))`.",
                "Set `http2_keep_alive_interval(Some(Duration::from_secs(30)))` alongside `http2_keep_alive_while_idle(true)`."
            ))
        if re.search(r"(?:let\s+_\s*=\s*|^\s*)(?:core::mem::|std::mem::)?DropGuard::new\s*\(", line):
            findings.append(Finding(
                "RS-058", "ERROR", rel, idx,
                "`DropGuard::new(...)` immediately discarded (`let _ =` or bare statement) — runs cleanup immediately instead of at scope exit!",
                "Bind to a named variable (`let _guard = DropGuard::new(...)`) and disarm via `DropGuard::dismiss(_guard)` on commit."
            ))
        if re.search(r"\b(?:ClientConfig|ServerConfig)::builder\s*\(\s*\)", line) and "rustls" in raw:
            findings.append(Finding(
                "RS-060", "INFO", rel, idx,
                "Implicit-provider `rustls` `ClientConfig::builder()`/`ServerConfig::builder()` is deprecated in `rustls 0.23.49`.",
                "Prefer explicit `builder_with_provider(Arc::new(rustls::crypto::aws_lc_rs::default_provider()))`."
            ))
        if "otel.status_message" in raw_line:
            findings.append(Finding(
                "RS-061", "WARN", rel, idx,
                "Deprecated/removed `otel.status_message` attribute detected (renamed in `tracing-opentelemetry 0.32+`).",
                "Use `otel.status_description` and verify `tracing-opentelemetry 0.34.0` ↔ `opentelemetry 0.33.1` pairing."
            ))

        # Multi-tenant hyperscale daemon v5.5.0 rules (RS-064..RS-068, RS-070)
        if uses_task_local and "tokio::spawn(" in line:
            spawn_win = "\n".join(clean_lines[max(0, idx - 3):min(len(clean_lines), idx + 4)])
            if not any(k in spawn_win for k in (".scope(", "spawn_scoped", "with_bot_scope", "with_tenant_scope")):
                findings.append(Finding(
                    "RS-064", "WARN", rel, idx,
                    "`tokio::spawn` inside a `task_local!` module does not propagate scope (spawned tasks do NOT inherit Tokio task-locals!).",
                    "Wrap spawned futures in `SCOPE.scope(scope, fut)` or use a `spawn_scoped(...)` helper."
                ))
        if ".append(true)" in line and ".log" in "\n".join(raw_lines[max(0, idx - 4):min(len(raw_lines), idx + 6)]).lower():
            if not any(k in raw.lower() for k in ("rotate", "max_bytes", "max_log_size", "max_size", "rolling", "rename(", "truncate(")):
                findings.append(Finding(
                    "RS-065", "WARN", rel, idx,
                    "Append-only `.log` file opened without size-capped log rotation (unbounded disk exhaustion risk).",
                    "Route logs through a bounded non-blocking channel to a dedicated writer thread rotating atomically at e.g. `15 MiB`."
                ))
        if any(k in raw.lower() for k in ("tenant_port", "miniapp_port", "factory_port", "dynamic_port")) and re.search(
            r"(?:TcpListener::bind|TcpSocket::new_v4)", line
        ):
            if not any(k in raw for k in ("AddrInUse", "probe_port", "allocate_next", "is_port_available")):
                findings.append(Finding(
                    "RS-066", "WARN", rel, idx,
                    "Dynamic per-tenant TCP bind lacks live port probing or `ErrorKind::AddrInUse` recovery.",
                    "Probe live OS port availability via `TcpListener::bind` and auto-migrate persisted ports on `ErrorKind::AddrInUse`."
                ))
        if idx in async_lines and re.search(r"\bfor\b", line):
            loop_win = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 6)])
            if re.search(r"(?:get_setting|get_chat_setting|get_permission|get_rank_permission|query_row)\s*\([^)]*\)\.await", loop_win):
                findings.append(Finding(
                    "RS-067", "WARN", rel, idx,
                    "Sequential `for` loop awaits N+1 per-key DB queries inside `async fn`.",
                    "Replace with a single batched SQL query (`SELECT key, value FROM ... WHERE scope_id = ?1`) returning a map."
                ))
        if uses_task_local and re.search(r"\b(?:TENANT_SCOPE|BOT_SCOPE|[A-Z0-9_]*SCOPE)\s*\.\s*with\s*\(", line):
            findings.append(Finding(
                "RS-068", "WARN", rel, idx,
                "Tokio `task_local!` accessed via panicking `.with(...)` instead of `.try_with(...)`.",
                "Use `.try_with(...).ok()` so helper calls outside a task-local scope never panic at runtime."
            ))
        if idx in async_lines and "reqwest::Client::builder()" in line:
            builder_win = "\n".join(clean_lines[max(0, idx - 6):min(len(clean_lines), idx + 4)])
            if not any(k in builder_win for k in ("OnceLock", "LazyLock", "get_or_init")):
                findings.append(Finding(
                    "RS-070", "WARN", rel, idx,
                    "`reqwest::Client::builder()` invoked inside `async fn` without `OnceLock`/`LazyLock` (rebuilds TLS/connection pools per call!).",
                    "Share ONE process-wide `OnceLock<reqwest::Client>` with `pool_idle_timeout(Duration::from_secs(50))`."
                ))
        if re.search(r"\b(?:min|avg|p50|p95|p99|max)_latency_ms\s*:\s*(?:0\.\d*[1-9]\d*|[1-9]\d*(?:\.\d+)?)\b", line):
            findings.append(Finding(
                "RS-071", "ERROR", rel, idx,
                "Hardcoded non-zero latency literal in telemetry/stats struct (fake telemetry).",
                "Measure real request latency via a lock-free AtomicU64 ring/histogram in middleware and return genuine live readings."
            ))
        if idx in async_lines and re.search(r'std::fs::read(?:_to_string)?\s*\(\s*"/proc/', raw_line):
            proc_win = "\n".join(clean_lines[max(0, idx - 4):min(len(clean_lines), idx + 2)])
            if "spawn_blocking" not in proc_win:
                findings.append(Finding(
                    "RS-072", "WARN", rel, idx,
                    "Synchronous blocking `std::fs::read*` on `/proc/...` directly inside `async fn` stalls Tokio workers.",
                    "Sample `/proc` deltas on a background task via `tokio::task::spawn_blocking` with `MissedTickBehavior::Skip`."
                ))
        if re.search(r"\bfor\s+\w+\s+in\s+\(?\s*0\.\.(?:[6-9]|[1-9]\d+)\s*\)?\.rev\(\)", line):
            hist_win = "\n".join(clean_lines[max(0, idx - 4):min(len(clean_lines), idx + 8)])
            if ("METRICS_HISTORY" in hist_win or "metrics_history" in hist_win or "push_back" in hist_win) and (
                "Duration::minutes" in hist_win or "Duration::seconds" in hist_win
            ):
                findings.append(Finding(
                    "RS-073", "WARN", rel, idx,
                    "Synthetic flat-line metrics history backfill loop duplicates a single initial reading backward in time.",
                    "Record only real measured points from a background sampler into a bounded `VecDeque` (never backfill fake history)."
                ))
        if idx in async_lines and re.search(r"\.\s*(?:refresh_all|refresh_processes)\s*\(", line):
            sys_win = "\n".join(clean_lines[max(0, idx - 4):min(len(clean_lines), idx + 2)])
            if "spawn_blocking" not in sys_win:
                findings.append(Finding(
                    "RS-074", "WARN", rel, idx,
                    "`sysinfo` full table refresh (`refresh_all`/`refresh_processes`) inside `async fn` blocks Tokio workers and inflates RAM/CPU.",
                    "Read `/proc/self/stat`, `/proc/self/status` (`VmRSS`), and `/proc/stat` deltas directly inside `spawn_blocking`."
                ))

    # Suppress unused variable warning for future cross-file checks
    _ = has_rustls_install
    return findings


def run_external_tools(root: Path) -> list[dict[str, object]]:
    results: list[dict[str, object]] = []
    if not (root / "Cargo.toml").exists():
        return results

    commands: list[tuple[str, list[str]]] = [
        ("cargo-fmt", ["cargo", "fmt", "--all", "--", "--check"]),
        ("cargo-clippy", ["cargo", "clippy", "--all-targets", "--", "-D", "warnings"]),
    ]
    if shutil.which("cargo-deny"):
        commands.append(("cargo-deny", ["cargo", "deny", "check"]))
    if shutil.which("cargo-audit"):
        commands.append(("cargo-audit", ["cargo", "audit"]))

    for name, cmd in commands:
        if not shutil.which(cmd[0]):
            results.append({"tool": name, "status": "skipped", "reason": f"{cmd[0]} not found"})
            continue
        proc = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=180)
        results.append({
            "tool": name,
            "status": "pass" if proc.returncode == 0 else "fail",
            "returncode": proc.returncode,
            "output": (proc.stdout + "\n" + proc.stderr).strip()[:4000],
        })
    return results


def main() -> int:
    parser = argparse.ArgumentParser(description="74-rule offline static auditor for production Rust codebases.")
    parser.add_argument("path", nargs="?", default=".", help="Path to Rust crate or workspace")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on WARN as well as ERROR")
    parser.add_argument("--json", action="store_true", help="Emit JSON report")
    parser.add_argument("--run-tools", action="store_true", help="Also run installed cargo fmt/clippy/deny/audit")
    args = parser.parse_args()

    root = Path(args.path).resolve()
    if not root.exists():
        print(f"Error: path does not exist: {root}", file=sys.stderr)
        return 2

    findings: list[Finding] = []
    manifests = list(iter_files(root, "Cargo.toml"))
    rs_files = list(iter_files(root, ".rs"))

    for mf in manifests:
        findings.extend(audit_cargo_toml(mf, root))
    for rf in rs_files:
        findings.extend(audit_rs_file(rf, root))

    tool_results = run_external_tools(root) if args.run_tools else []
    errors = sum(1 for f in findings if f.severity == "ERROR")
    warns = sum(1 for f in findings if f.severity == "WARN")
    infos = sum(1 for f in findings if f.severity == "INFO")
    tool_failures = sum(1 for t in tool_results if t.get("status") == "fail")

    if args.json:
        print(json.dumps({
            "root": str(root),
            "files_scanned": {"manifests": len(manifests), "rust_files": len(rs_files)},
            "summary": {"errors": errors, "warnings": warns, "info": infos, "tool_failures": tool_failures},
            "findings": [asdict(f) for f in findings],
            "tools": tool_results,
        }, indent=2))
    else:
        print(f"Rust Production Audit: {root}")
        print(f"Scanned: {len(manifests)} Cargo.toml, {len(rs_files)} .rs files")
        print(f"Summary: {errors} ERROR | {warns} WARN | {infos} INFO")
        for f in findings:
            print(f"  [{f.severity}] {f.rule_id} {f.file}:{f.line} — {f.message}")
            print(f"      Fix: {f.remediation}")
        for t in tool_results:
            print(f"  [TOOL] {t['tool']}: {t['status']}")
            if t.get("status") == "fail" and t.get("output"):
                print(f"      {str(t['output'])[:600]}")

    if errors > 0 or tool_failures > 0:
        return 1
    if args.strict and warns > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
