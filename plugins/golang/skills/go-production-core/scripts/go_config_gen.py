#!/usr/bin/env python3
"""Production configuration & skeleton generator for Go 1.24-1.27+ services."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

TEMPLATES: dict[str, tuple[str, str]] = {
    "golangci-v2": (
        ".golangci.yml",
        """version: "2"

run:
  timeout: 5m

linters:
  default: standard
  enable:
    - bodyclose
    - containedctx
    - contextcheck
    - copyloopvar
    - durationcheck
    - errcheck
    - errname
    - errorlint
    - exhaustive
    - fatcontext
    - gocritic
    - gosec
    - govet
    - ineffassign
    - intrange
    - misspell
    - modernize
    - nilerr
    - noctx
    - nolintlint
    - revive
    - rowserrcheck
    - sloglint
    - sqlclosecheck
    - staticcheck
    - unconvert
    - unparam
    - unused
  settings:
    govet:
      enable-all: true
      disable:
        - fieldalignment
    nolintlint:
      require-explanation: true
      require-specific: true
    revive:
      rules:
        - name: context-as-argument
        - name: error-return
        - name: error-strings
        - name: indent-error-flow
        - name: unexported-return
  exclusions:
    generated: strict
    warn-unused: true
    rules:
      - path: _test\\.go
        linters:
          - errcheck
          - gosec
          - bodyclose

formatters:
  enable:
    - gofumpt
    - goimports
""",
    ),
    "makefile": (
        "Makefile",
        """BINARY ?= service
CMD ?= ./cmd/$(BINARY)
VERSION ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)
LDFLAGS := -s -w -X main.version=$(VERSION)

.PHONY: build test lint vuln fix clean

build:
\tCGO_ENABLED=0 go build -trimpath -ldflags="$(LDFLAGS)" -o bin/$(BINARY) $(CMD)

test:
\tgo vet ./...
\tgo test -race -shuffle=on -count=1 ./...

lint:
\tgolangci-lint config verify
\tgolangci-lint run ./...

vuln:
\tgovulncheck ./...

fix:
\tgo fix -diff ./...

clean:
\trm -rf bin/
""",
    ),
    "dockerfile": (
        "Dockerfile",
        """# syntax=docker/dockerfile:1
FROM golang:1.27-bookworm AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
ARG TARGETOS=linux
ARG TARGETARCH=amd64
RUN CGO_ENABLED=0 GOOS=${TARGETOS} GOARCH=${TARGETARCH} \\
    go build -trimpath -ldflags="-s -w" -o /out/service ./cmd/service

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /out/service /service
# Set GOMEMLIMIT to ~90% of container memory limit
ENV GOMEMLIMIT=460MiB
EXPOSE 8080
USER nonroot:nonroot
ENTRYPOINT ["/service"]
""",
    ),
    "main-skeleton": (
        "cmd/service/main.go",
        """package main

import (
\t"context"
\t"errors"
\t"log/slog"
\t"net/http"
\t"os"
\t"os/signal"
\t"syscall"
\t"time"
)

func main() {
\tlogger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
\tif err := run(logger); err != nil {
\t\tlogger.Error("service exited with error", "err", err)
\t\tos.Exit(1)
\t}
}

func run(logger *slog.Logger) error {
\tctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
\tdefer stop()

\tmux := http.NewServeMux()
\tmux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
\t\tw.WriteHeader(http.StatusOK)
\t})

\tcsrf := http.NewCrossOriginProtection()
\tsrv := &http.Server{
\t\tAddr:              ":8080",
\t\tHandler:           csrf.Handler(mux),
\t\tReadHeaderTimeout: 5 * time.Second,
\t\tReadTimeout:       15 * time.Second,
\t\tWriteTimeout:      30 * time.Second,
\t\tIdleTimeout:       90 * time.Second,
\t\tMaxHeaderBytes:    1 << 20,
\t}

\terrCh := make(chan error, 1)
\tgo func() {
\t\tlogger.Info("http server listening", "addr", srv.Addr)
\t\terr := srv.ListenAndServe()
\t\tif err != nil && !errors.Is(err, http.ErrServerClosed) {
\t\t\terrCh <- err
\t\t\treturn
\t\t}
\t\terrCh <- nil
\t}()

\tselect {
\tcase err := <-errCh:
\t\treturn err
\tcase <-ctx.Done():
\t\tlogger.Info("shutdown signal received")
\t\tshutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
\t\tdefer cancel()
\t\treturn errors.Join(srv.Shutdown(shutdownCtx), <-errCh)
\t}
}
""",
    ),
    "depguard": (
        ".golangci.depguard.snippet.yml",
        """# Paste under `linters.settings.depguard` in `.golangci.yml` (version: "2")
# Replace `example.com/acme` with your module path from go.mod
rules:
  pure-domain:
    files:
      - "**/internal/orders/*.go"
      - "**/internal/billing/*.go"
      - "!$test"
    deny:
      - pkg: "database/sql"
        desc: "Domain packages must not import database/sql; put storage inside internal/<domain>/internal/."
      - pkg: "github.com/jackc/pgx"
        desc: "Domain packages must not depend on pgx; define a consumer port interface instead."
  orders-isolation:
    files:
      - "**/internal/orders/**"
    deny:
      - pkg: "example.com/acme/internal/billing"
        desc: "Sibling domain modules must not import each other; coordinate via internal/app or eventbus."
  billing-isolation:
    files:
      - "**/internal/billing/**"
    deny:
      - pkg: "example.com/acme/internal/orders"
        desc: "Sibling domain modules must not import each other; coordinate via internal/app or eventbus."
  platform-no-domains:
    files:
      - "**/internal/platform/**"
    deny:
      - pkg: "example.com/acme/internal/orders"
        desc: "internal/platform must never depend on business domains."
      - pkg: "example.com/acme/internal/billing"
        desc: "internal/platform must never depend on business domains."
  no-testutil-in-prod:
    files:
      - "$all"
      - "!$test"
    deny:
      - pkg: "example.com/acme/internal/testutil"
        desc: "Production code must never import internal/testutil."
""",
    ),
    "boundary-test": (
        "internal/app/boundaries_test.go",
        """package app_test

import (
\t"os/exec"
\t"strings"
\t"testing"
)

// Run in CI with `go test -count=1 ./internal/app` so test caching never hides new imports.
func TestModuleBoundaries(t *testing.T) {
\tforbidden := map[string][]string{
\t\t"../orders":       {"internal/billing"},
\t\t"../billing":      {"internal/orders"},
\t\t"../platform/...": {"internal/orders", "internal/billing"},
\t}
\tfor pkg, banned := range forbidden {
\t\tout, err := exec.Command("go", "list", "-deps", pkg).CombinedOutput()
\t\tif err != nil {
\t\t\tt.Fatalf("go list -deps %s: %v\\n%s", pkg, err, out)
\t\t}
\t\tdeps := string(out)
\t\tfor _, b := range banned {
\t\t\tif strings.Contains(deps, b) {
\t\t\t\tt.Errorf("module boundary violated: %s transitively imports %s", pkg, b)
\t\t\t}
\t\t}
\t}
}
""",
    ),
    "adr": (
        "docs/adr/0001-modular-monolith-boundaries.md",
        """# ADR 0001: Modular Monolith With Enforced `internal/` & `depguard` Boundaries

- **Status:** Accepted
- **Date:** 2026-12-08

## Context
Unconstrained package imports allow cross-domain coupling and horizontal layer spaghetti (`controllers/`, `models/`, `utils/`), slowing multi-team delivery.

## Decision
Organize code by business domain under `internal/<domain>/` with nested `internal/<domain>/internal/` for private storage adapters, `internal/platform/` for shared plumbing, and `internal/app/` as the sole composition root.

## Consequences & Enforcement
- Sibling domain modules cannot import each other; cross-domain coordination occurs via explicit adapters or events in `internal/app`.
- Enforced mechanically by Go's `internal/` compiler rule, `golangci-lint v2` `depguard`, `go test -count=1 ./internal/app`, and `go_audit.py --strict`.
""",
    ),
}


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate production Go configuration files.")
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
