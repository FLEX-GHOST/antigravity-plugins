#!/usr/bin/env python3
"""Deterministic 55-rule offline static auditor for production Go modules & services.

Zero external dependencies (Python 3 stdlib only). Scans go.mod, .golangci.yml,
and non-test .go source files covering idiomatic Go 1.24-1.27 safety, concurrency,
HTTP/gRPC/WebSocket networking, security, performance/STW traps, clean-code
hygiene, and enterprise Modular Monolith / Hexagonal package boundaries.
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

SKIP_DIRS = {".git", "vendor", "node_modules", "bin", "dist", "build", ".cache"}


@dataclass(frozen=True)
class Finding:
    rule_id: str
    severity: str  # ERROR | WARN | INFO
    file: str
    line: int
    message: str
    remediation: str


def strip_go_comments_and_strings(text: str) -> str:
    """Replace comments and string literals with spaces while preserving line numbers."""
    out: list[str] = []
    i = 0
    n = len(text)
    while i < n:
        ch = text[i]
        nxt = text[i + 1] if i + 1 < n else ""
        if ch == "/" and nxt == "/":
            while i < n and text[i] != "\n":
                out.append(" ")
                i += 1
            continue
        if ch == "/" and nxt == "*":
            out.append("  ")
            i += 2
            while i < n:
                if text[i] == "*" and i + 1 < n and text[i + 1] == "/":
                    out.append("  ")
                    i += 2
                    break
                out.append("\n" if text[i] == "\n" else " ")
                i += 1
            continue
        if ch == "`":
            out.append(" ")
            i += 1
            while i < n:
                if text[i] == "`":
                    out.append(" ")
                    i += 1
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
        if ch == "'":
            out.append(" ")
            i += 1
            while i < n:
                if text[i] == "\\":
                    out.append(" ")
                    i += 1
                    if i < n:
                        out.append(" ")
                        i += 1
                    continue
                if text[i] == "'":
                    out.append(" ")
                    i += 1
                    break
                out.append("\n" if text[i] == "\n" else " ")
                i += 1
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def iter_files(root: Path, suffix: str) -> Iterable[Path]:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for fname in sorted(filenames):
            if fname.endswith(suffix):
                yield Path(dirpath) / fname


def is_generated_go(raw: str) -> bool:
    for line in raw.splitlines()[:15]:
        if re.match(r"^// Code generated .* DO NOT EDIT\.$", line):
            return True
    return False


def audit_go_mod(path: Path, root: Path) -> list[Finding]:
    findings: list[Finding] = []
    rel = str(path.relative_to(root))
    text = path.read_text(encoding="utf-8", errors="replace")

    m = re.search(r"^\s*go\s+(\d+)\.(\d+)(?:\.(\d+))?", text, re.MULTILINE)
    if not m:
        findings.append(Finding(
            "GO-001", "WARN", rel, 1,
            "Missing `go` directive in go.mod.",
            "Specify `go 1.26` or `go 1.27` (minimum `1.24.3` for CVE-2025-22873 `os.Root` fix)."
        ))
    else:
        major, minor, patch = int(m.group(1)), int(m.group(2)), int(m.group(3) or 0)
        line_no = text[:m.start()].count("\n") + 1
        if (major, minor) < (1, 24) or ((major, minor) == (1, 24) and patch < 3):
            findings.append(Finding(
                "GO-001", "WARN", rel, line_no,
                f"Go version `{m.group(0).strip()}` is older than 1.24.3 (missing `os.Root` fix, Green Tea GC, `synctest`, `CrossOriginProtection`).",
                "Upgrade `go` directive to `1.26` or `1.27`."
            ))

    if path == root / "go.mod":
        has_lint_cfg = any((root / name).exists() for name in (".golangci.yml", ".golangci.yaml", ".golangci.toml", ".golangci.json"))
        if not has_lint_cfg:
            findings.append(Finding(
                "GO-002", "INFO", rel, 1,
                "No `.golangci.yml` found at module root.",
                "Generate a v2 config (`go_config_gen.py --template golangci-v2`) and verify with `golangci-lint config verify`."
            ))
        else:
            for name in (".golangci.yml", ".golangci.yaml"):
                cfg = root / name
                if cfg.exists():
                    cfg_txt = cfg.read_text(encoding="utf-8", errors="replace")
                    if not re.search(r'^\s*version\s*:\s*["\']?2["\']?', cfg_txt, re.MULTILINE):
                        findings.append(Finding(
                            "GO-003", "WARN", name, 1,
                            "Legacy golangci-lint v1 configuration detected (missing `version: \"2\"`).",
                            "Migrate via `golangci-lint migrate` or generate a v2 schema config."
                        ))
    return findings


def audit_go_file(path: Path, root: Path) -> list[Finding]:
    findings: list[Finding] = []
    if path.name.endswith("_test.go"):
        return findings

    raw = path.read_text(encoding="utf-8", errors="replace")
    if is_generated_go(raw):
        return findings

    rel = str(path.relative_to(root))
    raw_lines = raw.splitlines()
    clean = strip_go_comments_and_strings(raw)
    clean_lines = clean.splitlines()

    # Clean-code & architecture file-level checks (GO-033..GO-035)
    pkg_m = re.search(r"^\s*package\s+([A-Za-z_][A-Za-z0-9_]*)", clean, re.MULTILINE)
    pkg_name = pkg_m.group(1) if pkg_m else ""
    banned_pkgs = {"util", "utils", "helper", "helpers", "common", "shared", "misc", "base"}
    if pkg_name.lower() in banned_pkgs:
        findings.append(Finding(
            "GO-033", "WARN", rel, 1,
            f"Generic junk-drawer package name `package {pkg_name}` erodes architecture and causes coupling.",
            "Rename after a cohesive domain noun (`billing`, `orders`, `retry`) or co-locate small helpers with their callers."
        ))
    if len(raw_lines) > 650:
        findings.append(Finding(
            "GO-034", "WARN", rel, 1,
            f"God-file detected ({len(raw_lines)} lines > 650).",
            "Split into focused domain files (~150-350 lines) for reader locality and clean diffs."
        ))
    rel_parts_lower = [p.lower() for p in path.relative_to(root).parts]
    if "domain" in rel_parts_lower:
        for forbidden_imp in ('"database/sql"', '"net/http"', "github.com/jackc/pgx", "github.com/gin-gonic", "github.com/labstack/echo", "github.com/gofiber/fiber"):
            if forbidden_imp in raw:
                findings.append(Finding(
                    "GO-035", "WARN", rel, 1,
                    f"Domain package `{rel}` directly imports infrastructure/transport package `{forbidden_imp}`.",
                    "Keep domain packages pure; define consumer-side port interfaces and isolate adapters in `internal/<domain>/internal/`."
                ))
    is_config_or_main = pkg_name in {"main", "config", "env", "app"} or any(p in {"cmd", "config", "app"} for p in rel_parts_lower)

    if re.search(r'^\s*_\s*"expvar"', raw, re.MULTILINE):
        m = re.search(r'^\s*_\s*"expvar"', raw, re.MULTILINE)
        line_no = raw[:m.start()].count("\n") + 1 if m else 1
        findings.append(Finding(
            "GO-041", "WARN", rel, line_no,
            "Blank import `_ \"expvar\"` exposes `/debug/vars` on `http.DefaultServeMux` and triggers STW `ReadMemStats` on scrape.",
            "Replace with `runtime/metrics` on an internal-only `http.NewServeMux()`."
        ))

    # Multi-line struct checks: containedctx (GO-044) & embedded sync.Mutex in exported struct (GO-045)
    for m in re.finditer(r"\btype\s+([A-Za-z_][A-Za-z0-9_]*)\s+struct\s*\{([^}]*)\}", clean, re.DOTALL):
        struct_name = m.group(1)
        body = m.group(2)
        base_line = clean[:m.start()].count("\n") + 1
        for offset, sline in enumerate(body.splitlines()):
            if re.search(r"\bcontext\.Context\b", sline):
                findings.append(Finding(
                    "GO-044", "ERROR", rel, base_line + offset,
                    f"Struct `{struct_name}` stores `context.Context` field (`containedctx` anti-pattern).",
                    "Pass `ctx context.Context` explicitly as the first parameter of each method instead of storing it in a struct."
                ))
            if struct_name[0].isupper() and any(
                re.match(r"^\s*sync\.(?:RW)?Mutex\s*$", part) for part in sline.split(";")
            ):
                findings.append(Finding(
                    "GO-045", "WARN", rel, base_line + offset,
                    f"Exported struct `{struct_name}` anonymously embeds `sync.Mutex`/`sync.RWMutex` (leaks Lock/Unlock onto public API).",
                    "Use an unexported named field (`mu sync.Mutex`) instead of embedding."
                ))

    # File-level checks
    if re.search(r'^\s*_\s*"net/http/pprof"', raw, re.MULTILINE):
        m = re.search(r'^\s*_\s*"net/http/pprof"', raw, re.MULTILINE)
        line_no = raw[:m.start()].count("\n") + 1 if m else 1
        findings.append(Finding(
            "GO-004", "ERROR", rel, line_no,
            "Blank import `_ \"net/http/pprof\"` registers `/debug/pprof/` on global `http.DefaultServeMux`.",
            "Mount pprof handlers explicitly on a dedicated localhost/internal-only `http.NewServeMux()`."
        ))

    if '"math/rand"' in raw and '"math/rand/v2"' not in raw and '"crypto/rand"' not in raw:
        m = re.search(r'"math/rand"', raw)
        line_no = raw[:m.start()].count("\n") + 1 if m else 1
        findings.append(Finding(
            "GO-005", "WARN", rel, line_no,
            "Legacy `math/rand` imported.",
            "Use `crypto/rand` (`rand.Text()`) for secrets/tokens/IDs, or `math/rand/v2` for non-crypto randomness."
        ))

    # Multi-line http.Server literal check
    for m in re.finditer(r"http\.Server\s*\{", clean):
        start_line = clean[:m.start()].count("\n") + 1
        block = clean[m.start():m.start() + 900]
        if "ReadHeaderTimeout" not in block:
            findings.append(Finding(
                "GO-006", "ERROR", rel, start_line,
                "`http.Server` literal missing `ReadHeaderTimeout` (Slowloris DoS / gosec G112).",
                "Set `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, and `IdleTimeout` explicitly."
            ))

    # Multi-line http.Client literal check
    for m in re.finditer(r"http\.Client\s*\{", clean):
        start_line = clean[:m.start()].count("\n") + 1
        block = clean[m.start():m.start() + 600]
        if "Timeout" not in block and "Transport" not in block:
            findings.append(Finding(
                "GO-007", "WARN", rel, start_line,
                "`http.Client{}` created without `Timeout` or custom `Transport`.",
                "Share one `*http.Client` with explicit `Timeout` and tuned `*http.Transport`."
            ))

    # SQLite DSN checks
    if ("sqlite" in raw.lower()) and ("sql.Open" in raw):
        if "journal_mode" not in raw and "WAL" not in raw:
            findings.append(Finding(
                "GO-008", "WARN", rel, 1,
                "SQLite `sql.Open` detected without `journal_mode=WAL` DSN configuration.",
                "Set `journal_mode=WAL`, `busy_timeout=5000`, `foreign_keys=1`, and `_txlock=immediate` in the DSN."
            ))
        if "_txlock=immediate" not in raw and "BEGIN IMMEDIATE" not in raw:
            findings.append(Finding(
                "GO-009", "WARN", rel, 1,
                "SQLite open detected without `_txlock=immediate` / `BEGIN IMMEDIATE` (risks `SQLITE_BUSY_SNAPSHOT`).",
                "Use split read/write `*sql.DB` pools with `writeDB.SetMaxOpenConns(1)` and `_txlock=immediate`."
            ))

    for idx, line in enumerate(clean_lines, start=1):
        raw_line = raw_lines[idx - 1] if idx - 1 < len(raw_lines) else ""

        # HTTP server & client security
        if re.search(r"\bhttp\.ListenAndServe(?:TLS)?\s*\(", line):
            findings.append(Finding(
                "GO-010", "ERROR", rel, idx,
                "`http.ListenAndServe` has zero timeouts (Slowloris DoS / gosec G114).",
                "Construct an explicit `*http.Server` with `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`."
            ))
        if re.search(r"\bhttp\.(?:Get|Post|PostForm|Head|DefaultClient)\b", line):
            findings.append(Finding(
                "GO-011", "ERROR", rel, idx,
                "`http.DefaultClient` / `http.Get`/`Post` has NO timeout (goroutine leak on hanging upstream).",
                "Inject a shared `*http.Client` with explicit `Timeout`, tuned `http.Transport`, and `http.NewRequestWithContext`."
            ))
        if re.search(r"\bhttp\.(?:Handle|HandleFunc|DefaultServeMux)\b", line):
            findings.append(Finding(
                "GO-012", "WARN", rel, idx,
                "Using global `http.DefaultServeMux` allows third-party imports to register handlers on your public port.",
                "Create a dedicated `mux := http.NewServeMux()`."
            ))
        if re.search(r"InsecureSkipVerify\s*:\s*true", line):
            findings.append(Finding(
                "GO-013", "ERROR", rel, idx,
                "`tls.Config{InsecureSkipVerify: true}` disables TLS certificate validation (MITM vulnerability).",
                "Remove `InsecureSkipVerify: true` and configure `RootCAs` properly."
            ))
        if re.search(r"tls\.VersionTLS1[01]\b|tls\.VersionSSL30\b", line):
            findings.append(Finding(
                "GO-014", "ERROR", rel, idx,
                "Deprecated insecure TLS version (`TLS 1.0`/`1.1`/`SSL 3.0`) referenced.",
                "Set `MinVersion: tls.VersionTLS12` (or `tls.VersionTLS13`)."
            ))

        # SQL injection
        if re.search(r"\.(?:Query|QueryRow|Exec)(?:Context)?\s*\([^)]*(?:fmt\.Sprintf|\+)", line):
            findings.append(Finding(
                "GO-015", "ERROR", rel, idx,
                "Dynamic SQL built with `fmt.Sprintf` or `+` inside Query/Exec (SQL injection risk).",
                "Pass user values strictly as bind parameters (`$1`, `?`) or use `sqlc`."
            ))

        # Path traversal
        if re.search(r"\bfilepath\.Join\s*\(", line):
            window = "\n".join(raw_lines[max(0, idx - 3):min(len(raw_lines), idx + 3)])
            if any(tok in window for tok in ("r.URL", "r.PathValue", "r.FormValue", "r.Header", "os.Open", "os.ReadFile")):
                findings.append(Finding(
                    "GO-016", "WARN", rel, idx,
                    "`filepath.Join` near request/file I/O does not prevent `../` or symlink escapes.",
                    "Open base directory with `os.OpenRoot(base)` (Go 1.24.3+) and access files via `root.Open(name)`."
                ))

        # Concurrency & context
        if re.search(r"\bcontext\.(?:WithCancel|WithTimeout|WithDeadline|WithTimeoutCause|WithDeadlineCause)\s*\(", line):
            window = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 6)])
            if "cancel" not in window:
                findings.append(Finding(
                    "GO-017", "WARN", rel, idx,
                    "Cancellable `context.With*` without visible `defer cancel()` nearby.",
                    "Immediately call `defer cancel()` to release timer/context resources."
                ))
        if re.search(r"\bcontext\.TODO\s*\(\s*\)", line):
            findings.append(Finding(
                "GO-018", "WARN", rel, idx,
                "`context.TODO()` left in production code.",
                "Propagate caller's `ctx context.Context` (or `context.Background()` strictly at entrypoint)."
            ))
        if re.search(r"\btime\.After\s*\(", line):
            window_before = "\n".join(clean_lines[max(0, idx - 8):idx])
            if re.search(r"\bfor\b", window_before):
                findings.append(Finding(
                    "GO-019", "WARN", rel, idx,
                    "`time.After(...)` inside a loop allocates a fresh timer every iteration.",
                    "Reuse `time.NewTimer` with `Reset` (or `time.NewTicker` with `defer t.Stop()`)."
                ))
        if re.search(r"\bgo\s+func\s*\(", line):
            window_around = "\n".join(clean_lines[max(0, idx - 5):min(len(clean_lines), idx + 6)])
            if re.search(r"\bfor\b", "\n".join(clean_lines[max(0, idx - 4):idx])) and not any(
                k in window_around for k in ("errgroup", "SetLimit", "sem", "Semaphore", "wg.Go", "WaitGroup")
            ):
                findings.append(Finding(
                    "GO-020", "WARN", rel, idx,
                    "Unbounded `go func()` inside loop without visible `errgroup.SetLimit`, semaphore, or `WaitGroup`.",
                    "Bound concurrency via `errgroup.Group.SetLimit(n)` or a fixed worker pool; wait for exit via `WaitGroup.Go`."
                ))

        # Error handling & panics
        if re.search(r"\bpanic\s*\(", line):
            findings.append(Finding(
                "GO-021", "WARN", rel, idx,
                "`panic(...)` in production code path.",
                "Return an explicit wrapped `error` unless enforcing a startup/unreachable bug invariant."
            ))
        if re.search(r"^\s*_\s*=\s*[\w.]+\.(?:Close|Write|Flush|Sync|Commit|Shutdown)\s*\(", line):
            findings.append(Finding(
                "GO-022", "WARN", rel, idx,
                "Explicitly discarding error from I/O/Close/Commit/Shutdown (`_ = ...`).",
                "Handle or join the error (`err = errors.Join(err, f.Close())`) or document why ignoring is safe."
            ))
        if re.search(r"\berr\s*(?:==|!=)\s*(?:io\.EOF|sql\.ErrNoRows|os\.ErrNotExist|context\.Canceled|context\.DeadlineExceeded)\b", line):
            findings.append(Finding(
                "GO-023", "WARN", rel, idx,
                "Direct `err == sentinel` comparison fails when errors are wrapped with `%w`.",
                "Use `errors.Is(err, sentinel)`."
            ))
        if re.search(r'fmt\.Errorf\s*\([^)]*%[sv][^)]*err\b', raw_line) and "%w" not in raw_line:
            findings.append(Finding(
                "GO-024", "INFO", rel, idx,
                "`fmt.Errorf` formats `err` with `%v`/`%s` instead of `%w` (breaks error unwrapping).",
                "Use `%w` when callers may inspect the wrapped cause via `errors.Is`/`As`/`AsType`."
            ))

        # Observability & hygiene
        if re.search(r"\b(?:fmt\.Print(?:ln|f)?|log\.Print(?:ln|f)?)\s*\(", line):
            findings.append(Finding(
                "GO-025", "INFO", rel, idx,
                "Unstructured `fmt.Print*`/`log.Print*` logging in production code.",
                "Use injected `*slog.Logger` (`log.InfoContext(ctx, \"event\", \"key\", val)`)."
            ))
        if re.search(r"//\s*nolint\s*$", raw_line):
            findings.append(Finding(
                "GO-026", "ERROR", rel, idx,
                "Blanket `//nolint` without specific linter name and justification.",
                "Write `//nolint:<linter> // specific reason`."
            ))
        if re.search(r"\bjson\.NewDecoder\s*\(\s*r\.Body\s*\)", line):
            window = "\n".join(clean_lines[max(0, idx - 6):min(len(clean_lines), idx + 4)])
            if "MaxBytesReader" not in window and "MaxBytesHandler" not in window:
                findings.append(Finding(
                    "GO-027", "WARN", rel, idx,
                    "`json.NewDecoder(r.Body)` without `http.MaxBytesReader` body cap nearby.",
                    "Wrap `r.Body = http.MaxBytesReader(w, r.Body, maxBytes)` before decoding."
                ))
        if re.search(r"\.Put\s*\(", line) and "Pool" in raw_line:
            window = "\n".join(clean_lines[max(0, idx - 4):idx + 1])
            if "Reset(" not in window:
                findings.append(Finding(
                    "GO-028", "WARN", rel, idx,
                    "`sync.Pool.Put` without visible `.Reset()` beforehand (data leak / stale buffer risk).",
                    "Reset pooled buffers before `Put` and drop buffers exceeding max capacity cap."
                ))
        if re.search(r"\bmd5\.New\s*\(|\bsha1\.New\s*\(|\bdes\.NewCipher\s*\(|\brc4\.NewCipher\s*\(", line):
            findings.append(Finding(
                "GO-029", "WARN", rel, idx,
                "Weak cryptographic primitive (`MD5`/`SHA-1`/`DES`/`RC4`) detected.",
                "Use `crypto/sha256`, `crypto/sha512`, `crypto/aes` (GCM), or `golang.org/x/crypto/argon2`."
            ))
        if re.search(r"\bhttp\.SetCookie\s*\(", line):
            window = "\n".join(clean_lines[max(0, idx - 12):idx + 1])
            if "HttpOnly" not in window or "Secure" not in window:
                findings.append(Finding(
                    "GO-030", "WARN", rel, idx,
                    "`http.SetCookie` without visible `HttpOnly: true` and `Secure: true`.",
                    "Set `HttpOnly: true`, `Secure: true`, and `SameSite: http.SameSiteLaxMode` (or `StrictMode`)."
                ))
        if re.search(r"\breflect\.", line):
            findings.append(Finding(
                "GO-031", "INFO", rel, idx,
                "`reflect` usage detected — verify generics (`errors.AsType`, type params) cannot replace it.",
                "Prefer compile-time generics over runtime `reflect` on hot paths."
            ))
        if re.search(r"\bunsafe\.(?:Pointer|Slice|String)\b", line):
            window = "\n".join(raw_lines[max(0, idx - 4):idx])
            if "//" not in window:
                findings.append(Finding(
                    "GO-032", "ERROR", rel, idx,
                    "`unsafe` usage without preceding safety invariant comment.",
                    "Document the exact memory/aliasing invariant in a comment and verify with `-race` and `-gcflags=all=-d=checkptr`."
                ))

        # Networking, gRPC, ConnectRPC, WebSocket & Clean-Code rules (GO-036..GO-040)
        if re.search(r"\bgrpc\.Dial(?:Context)?\s*\(", line):
            findings.append(Finding(
                "GO-036", "WARN", rel, idx,
                "Deprecated `grpc.Dial`/`DialContext` used.",
                "Use `grpc.NewClient(...)` with TLS credentials and coordinated `keepalive.ClientParameters`."
            ))
        if re.search(r"\bgrpc\.NewServer\s*\(", line):
            window = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 15)])
            if "KeepaliveParams" not in window or "MaxRecvMsgSize" not in window:
                findings.append(Finding(
                    "GO-037", "WARN", rel, idx,
                    "`grpc.NewServer` missing `KeepaliveParams` (MaxConnectionAge) or `MaxRecvMsgSize`.",
                    "Configure `MaxRecvMsgSize`, `KeepaliveParams` (`MaxConnectionAge` + `Grace` for K8s L4 rebalancing), and `KeepaliveEnforcementPolicy`."
                ))
        if re.search(r"\bwebsocket\.Accept\s*\(", line) or re.search(r"\bUpgrader\s*\{", line):
            if "SetReadLimit" not in raw:
                findings.append(Finding(
                    "GO-038", "WARN", rel, idx,
                    "WebSocket handler missing `SetReadLimit(...)` message cap in file.",
                    "Call `conn.SetReadLimit(maxBytes)` immediately after accept to prevent OOM frames."
                ))
        if not is_config_or_main and re.search(r"\bos\.(?:Getenv|LookupEnv)\s*\(", line):
            findings.append(Finding(
                "GO-039", "WARN", rel, idx,
                "Environment variable lookup (`os.Getenv`/`LookupEnv`) scattered outside config/main.",
                "Load and validate all configuration once at startup in `internal/platform/config` and inject via constructors."
            ))
        if re.search(r"\bNew[A-Z]\w*Handler\s*\(", line) and "connectrpc.com/connect" in raw:
            window = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 10)])
            if "WithReadMaxBytes" not in window:
                findings.append(Finding(
                    "GO-040", "WARN", rel, idx,
                    "ConnectRPC handler constructed without `connect.WithReadMaxBytes(...)`.",
                    "Connect imposes no default message limit; pass `connect.WithReadMaxBytes(4 << 20)` on untrusted servers."
                ))

        # Deep runtime, resource-leak, performance & Go 1.24-1.27 modernization rules (GO-041..GO-050)
        if re.search(r"\bruntime\.ReadMemStats\s*\(", line):
            findings.append(Finding(
                "GO-041", "WARN", rel, idx,
                "`runtime.ReadMemStats` triggers a Stop-The-World (STW) pause on every call.",
                "Read lock-free runtime counters via `runtime/metrics.Read` instead."
            ))
        if re.search(r"\.(?:Query|QueryContext)\s*\(", line) and not re.search(r"\.QueryRow", line):
            window_after = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 35)])
            if "Err()" not in window_after and "CollectRows" not in window_after:
                findings.append(Finding(
                    "GO-042", "WARN", rel, idx,
                    "SQL `Query`/`QueryContext` without visible `rows.Err()` check nearby (can silently truncate partial results).",
                    "Always `defer rows.Close()` and inspect `if err := rows.Err(); err != nil` (or use `pgx.CollectRows`)."
                ))
        if re.search(r"\.Do\s*\(\s*req\b", line) or re.search(r"\b(?:client|cli|httpClient)\.Do\s*\(", line):
            window_after = "\n".join(clean_lines[idx - 1:min(len(clean_lines), idx + 14)])
            if "Body.Close()" not in window_after:
                findings.append(Finding(
                    "GO-043", "WARN", rel, idx,
                    "HTTP `.Do(...)` without visible `defer resp.Body.Close()` nearby (leaks TCP connections & FDs).",
                    "Close `resp.Body` immediately after checking `err == nil` and drain small residual bodies for keep-alive reuse."
                ))
        if re.search(r"\b[A-Za-z_][A-Za-z0-9_]*\s*\+=\s*", line) and (
            '"' in raw_line or "`" in raw_line or "fmt.Sprintf(" in raw_line or "string(" in raw_line
        ):
            window_before = "\n".join(clean_lines[max(0, idx - 8):idx])
            if re.search(r"\bfor\b", window_before):
                findings.append(Finding(
                    "GO-046", "WARN", rel, idx,
                    "String `+=` concatenation inside a `for` loop causes O(N^2) allocations.",
                    "Accumulate into a `strings.Builder` (with `.Grow(...)`) or `bytes.Buffer`."
                ))
        if re.search(r"\bregexp\.(?:Compile|MustCompile|MatchString|Match)\s*\(", line):
            window_before = "\n".join(clean_lines[max(0, idx - 12):idx])
            if re.search(r"\bfor\b|\bServeHTTP\b|\bhttp\.ResponseWriter\b", window_before):
                findings.append(Finding(
                    "GO-047", "WARN", rel, idx,
                    "`regexp` compiled/matched dynamically inside a loop or HTTP handler (high CPU & alloc overhead).",
                    "Precompile regexes once at package initialization (`var re = regexp.MustCompile(...)`)."
                ))
        if re.search(r"\bio\.ReadAll\s*\(\s*(?:r|req|resp)\.Body\s*\)", line):
            window_before = "\n".join(clean_lines[max(0, idx - 6):idx + 1])
            if not any(k in window_before for k in ("MaxBytesReader", "MaxBytesHandler", "LimitReader")):
                findings.append(Finding(
                    "GO-048", "ERROR", rel, idx,
                    "Unbounded `io.ReadAll` on HTTP request/response `Body` (OOM DoS vulnerability).",
                    "Wrap with `http.MaxBytesReader(w, r.Body, max)` on servers or `io.LimitReader(resp.Body, max+1)` on clients."
                ))
        if re.search(r"^\s*defer\s+", line):
            window_before = "\n".join(clean_lines[max(0, idx - 8):idx])
            if re.search(r"\bfor\b[^{]*\{", window_before) and not re.search(r"\bfunc\s*\(", window_before):
                findings.append(Finding(
                    "GO-049", "WARN", rel, idx,
                    "`defer` inside a `for` loop defers execution until the enclosing function returns (leaks FDs/locks/memory).",
                    "Extract the loop body into a helper function (or close/unlock explicitly at end of iteration)."
                ))
        if re.search(r"\batomic\.(?:Add|Load|Store|Swap|CompareAndSwap)(?:Int32|Int64|Uint32|Uint64|Uintptr)\s*\(", line):
            findings.append(Finding(
                "GO-050", "INFO", rel, idx,
                "Legacy function-style `sync/atomic` call (`atomic.AddInt64`, etc.) lacks compile-time alignment/type safety.",
                "Migrate to typed `atomic.Int64` / `atomic.Uint64` / `atomic.Pointer[T]` (`go fix ./...`)."
            ))

        # Exa-verified zero-downtime DDL, Go 1.27 pprof/vet/GODEBUG & messaging rules (GO-051..GO-055)
        if re.search(r"\bCREATE\s+(?:UNIQUE\s+)?INDEX\b", raw_line, re.IGNORECASE) and "CONCURRENTLY" not in raw_line.upper():
            if "sqlite" not in raw.lower():
                findings.append(Finding(
                    "GO-051", "WARN", rel, idx,
                    "PostgreSQL `CREATE INDEX` without `CONCURRENTLY` blocks concurrent table writes.",
                    "Run `CREATE INDEX CONCURRENTLY` outside a transaction and set `SET lock_timeout = '2s'`."
                ))
        if re.search(r"\bALTER\s+TABLE\s+\S+\s+RENAME\s+COLUMN\b", raw_line, re.IGNORECASE):
            findings.append(Finding(
                "GO-051", "WARN", rel, idx,
                "`ALTER TABLE ... RENAME COLUMN` breaks running pods during zero-downtime rolling deploys.",
                "Use the 6-phase Expand-Contract migration pattern (add nullable column -> dual-write -> chunked backfill -> switch reads -> drop old)."
            ))
        if re.search(r"\bpprof\.Labels\s*\(", line):
            if re.search(r"(?:token|secret|password|passwd|apikey|api_key|authorization|bearer)", raw_line, re.IGNORECASE):
                findings.append(Finding(
                    "GO-052", "ERROR", rel, idx,
                    "Sensitive credential key passed into `pprof.Labels(...)` (Go 1.27 prints goroutine pprof labels directly into panic tracebacks!).",
                    "Keep `pprof.Labels` strictly low-cardinality and non-sensitive (route, queue, shard)."
                ))
        if "asynctimerchan" in raw_line:
            findings.append(Finding(
                "GO-053", "WARN", rel, idx,
                "`GODEBUG=asynctimerchan` was permanently removed in Go 1.27 (timer channels are always synchronous/unbuffered).",
                "Remove `asynctimerchan` overrides and rely on standard Go 1.23+ synchronous timer/ticker semantics."
            ))
        if re.search(r"0\.0\.0\.0:\d+", raw_line) and any(k in raw_line.lower() for k in ("pprof", "/debug/", "trace")):
            findings.append(Finding(
                "GO-054", "ERROR", rel, idx,
                "Debug/pprof/trace listener bound to `0.0.0.0` (exposes runtime profiles publicly).",
                "Bind debug/pprof/trace strictly to `127.0.0.1:<port>` (internal loopback only)."
            ))
        if re.search(r"\bkgo\.NewClient\s*\(", line):
            if "DisableAutoCommit" not in raw and "AutoCommitMarks" not in raw:
                findings.append(Finding(
                    "GO-055", "WARN", rel, idx,
                    "`franz-go` `kgo.NewClient` without `kgo.DisableAutoCommit()` or `kgo.AutoCommitMarks()` (auto-commits before durable processing).",
                    "Use `kgo.DisableAutoCommit()` + `CommitUncommittedOffsets` (or `AutoCommitMarks`) strictly after durable writes."
                ))
        if re.search(r"\.Consume\s*\(", line) and "jetstream" in raw:
            if "ConsumeErrHandler" not in raw:
                findings.append(Finding(
                    "GO-055", "WARN", rel, idx,
                    "NATS JetStream `Consume(...)` without `jetstream.ConsumeErrHandler(...)` hides transient/terminal consumer errors.",
                    "Pass `jetstream.ConsumeErrHandler(...)` and call `cc.Drain()` during graceful shutdown."
                ))

    return findings


def run_external_tools(root: Path) -> list[dict[str, object]]:
    results: list[dict[str, object]] = []
    if not (root / "go.mod").exists():
        return results

    commands: list[tuple[str, list[str]]] = [
        ("go-vet", ["go", "vet", "./..."]),
        ("go-test-race", ["go", "test", "-race", "-shuffle=on", "./..."]),
    ]
    if shutil.which("golangci-lint"):
        commands.append(("golangci-lint", ["golangci-lint", "run", "./..."]))
    if shutil.which("govulncheck"):
        commands.append(("govulncheck", ["govulncheck", "./..."]))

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
    parser = argparse.ArgumentParser(description="55-rule offline static auditor for production Go codebases.")
    parser.add_argument("path", nargs="?", default=".", help="Path to Go module or workspace")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on WARN as well as ERROR")
    parser.add_argument("--json", action="store_true", help="Emit JSON report")
    parser.add_argument("--run-tools", action="store_true", help="Also run installed go vet/test -race/golangci-lint/govulncheck")
    args = parser.parse_args()

    root = Path(args.path).resolve()
    if not root.exists():
        print(f"Error: path does not exist: {root}", file=sys.stderr)
        return 2

    findings: list[Finding] = []
    mods = list(iter_files(root, "go.mod"))
    go_files = list(iter_files(root, ".go"))

    for mf in mods:
        findings.extend(audit_go_mod(mf, root))
    for gf in go_files:
        findings.extend(audit_go_file(gf, root))

    tool_results = run_external_tools(root) if args.run_tools else []
    errors = sum(1 for f in findings if f.severity == "ERROR")
    warns = sum(1 for f in findings if f.severity == "WARN")
    infos = sum(1 for f in findings if f.severity == "INFO")
    tool_failures = sum(1 for t in tool_results if t.get("status") == "fail")

    if args.json:
        print(json.dumps({
            "root": str(root),
            "files_scanned": {"go_mods": len(mods), "go_files": len(go_files)},
            "summary": {"errors": errors, "warnings": warns, "info": infos, "tool_failures": tool_failures},
            "findings": [asdict(f) for f in findings],
            "tools": tool_results,
        }, indent=2))
    else:
        print(f"Go Production Audit: {root}")
        print(f"Scanned: {len(mods)} go.mod, {len(go_files)} .go files")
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
