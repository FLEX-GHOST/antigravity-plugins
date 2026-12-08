---
name: go-production-core
version: 4.0.0
description: >-
  Go 1.24–1.27+ core standard: generic methods, new(expr), encoding/json/v2, errors.AsType, go fix, Uber/Google style, golangci-lint v2, govulncheck, plus go_audit.py (55 rules) and go_config_gen.py.
license: MIT
---

# Go Production Core Standard (Go 1.24–1.27+)

Master engineering guide for idiomatic, clean, modern, and supply-chain-verified Go modules and services.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Go 1.24–1.27+ Modern Features** | Generic methods (1.27), `new(expr)` & self-referential constraints (1.26), `errors.AsType[T]`, Swiss Tables, `omitzero`, `iter.Seq`/`slices`/`maps`, `unique`/`weak`/`runtime.AddCleanup`, `go.mod` `tool`, `go fix` modernizers, `asynctimerchan` removal. | [`go_124_to_127_features.md`](references/go_124_to_127_features.md) |
| **2. Errors, Interfaces & Style** | Uber & Google Go Style Guide synthesis: `%w` wrapping, `errors.Is`/`As`/`AsType`, custom sentinel vs typed errors, consumer-defined small interfaces, functional options, zero global state, nil-slice vs empty-slice semantics. | [`errors_interfaces_and_idioms.md`](references/errors_interfaces_and_idioms.md) |
| **3. `encoding/json/v2` & Serialization** | Go 1.27 `encoding/json/v2` & `encoding/json/jsontext` streaming API, stricter defaults (rejecting invalid UTF-8 & duplicate object keys, nil slices as `[]`), safe migration options (`DefaultOptionsV1`), mass-assignment prevention. | [`json_v2_and_serialization.md`](references/json_v2_and_serialization.md) |
| **4. Tooling, Linting & Builds** | `golangci-lint v2` (`version: "2"`, separated `formatters:`), `golangci-lint config verify`, `govulncheck ./...`, `go fix -diff ./...`, static stripped builds (`CGO_ENABLED=0`, `-trimpath`, `-ldflags="-s -w"`), Go cache hygiene. | [`tooling_linting_and_builds.md`](references/tooling_linting_and_builds.md) |

## 2. Built-In Deterministic CLI Tools

- **55-Rule Offline Static Auditor:** `scripts/go_audit.py`
  ```bash
  python3 scripts/go_audit.py <project_dir> --strict
  python3 scripts/go_audit.py <project_dir> --json --run-tools
  ```
- **Production Config Scaffolder:** `scripts/go_config_gen.py`
  ```bash
  python3 scripts/go_config_gen.py --list
  python3 scripts/go_config_gen.py --template golangci-v2 --out <project_dir>
  python3 scripts/go_config_gen.py --template all --out <project_dir>
  ```

## 3. Core Verification Gate

Before declaring any Go task complete, run:
1. `python3 scripts/go_audit.py . --strict`
2. `go vet ./...`
3. `go test -race -shuffle=on ./...`
4. `golangci-lint config verify && golangci-lint run ./...`
5. `govulncheck ./...`
6. `go build -trimpath -ldflags="-s -w" -o bin/<service> ./cmd/<service>`
