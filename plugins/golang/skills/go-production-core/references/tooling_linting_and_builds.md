# Go Tooling, `golangci-lint v2`, `govulncheck` & Zero-Bloat Builds

## 1. `golangci-lint v2` Configuration Standard

`golangci-lint v2` uses an explicit `version: "2"` schema and separates `formatters:` (`gofmt`, `gofumpt`, `goimports`, `gci`) out of `linters:`. Always run `golangci-lint config verify` in CI so misspelled keys are never silently ignored.

Do **not** set `default: all` and disable 60 linters — use `default: standard` plus a curated high-signal set:

```yaml
version: "2"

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
      - path: _test\.go
        linters:
          - errcheck
          - gosec
          - bodyclose

formatters:
  enable:
    - gofumpt
    - goimports
```

- **Strict `//nolint` Rule:** Blanket `//nolint` is banned (`nolintlint` enforces `//nolint:gosec // constant path, not user input`).

## 2. Vulnerability Scanning & Continuous Modernization

- **Reachability-Aware CVEs (`govulncheck`):** Run `govulncheck ./...` in CI and before every release. Because `govulncheck` analyzes the call graph, it fails **only** when vulnerable symbols are actually reachable by your binary.
- **Automated Idiom Upgrades (`go fix`):** Starting in Go 1.26/1.27, run `go fix -diff ./...` on a clean git tree after every Go toolchain upgrade to apply official modernizers (`any`, `slices`, `waitgroupgo`, `atomictypes`, `embedlit`, `slicesbackward`, `unsafefuncs`, `strings.Cut`, `for range n`).
- **Tool Pinning (`go.mod` `tool` directive, Go 1.24+):** Pin project CLI tools (`sqlc`, `govulncheck`, `mockgen`) inside `go.mod` via `go get -tool ...` and invoke them reproducibly via `go tool <name>`.

## 3. Hardened Zero-Bloat Production Builds & Cache Hygiene

```bash
# Pure-Go static stripped binary (reproducible, zero host paths in stack traces)
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
  go build -trimpath -ldflags="-s -w -X main.version=$(git describe --tags --always)" \
  -o bin/service ./cmd/service
```

- **`-trimpath`:** Removes local filesystem paths from binary metadata and stack traces.
- **`-ldflags="-s -w"`:** Strips symbol table and DWARF debug info (shrinks binary size 25–35%).
- **PGO (Profile-Guided Optimization):** Commit a representative production CPU profile as `default.pgo` in the main package directory — `go build` automatically detects and applies it for 2–7% free CPU gains!
- **Disk Hygiene:** Reclaim stale build/module caches away from active builds via `go clean -cache` / `go clean -modcache` without touching `$GOPATH/bin`.
