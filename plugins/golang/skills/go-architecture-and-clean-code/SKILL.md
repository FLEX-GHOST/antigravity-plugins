---
name: go-architecture-and-clean-code
version: 3.0.0
description: >-
  Enterprise Go architecture: official layout + Modular Monolith (cmd/, internal/<domain>/internal/, internal/app), Functional Core, depguard + go list CI boundary checks, and ADRs.
license: MIT
---

# Go Enterprise Architecture & Clean Code Standard

Hyperscaler blueprint for organizing Go repositories so boundaries are machine-enforced, packages read like plain English, and teams ship safely without stepping on each other.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Enterprise Project Layout** | Official `go.dev/doc/modules/layout` + Modular Monolith (`cmd/`, `internal/app`, `internal/<domain>/` with nested `internal/store`, `internal/platform/`, `api/`, `migrations/`, `docs/adr/`), why `pkg/`, `utils/`, `models/`, and horizontal layer folders (`controllers/`, `services/`) fail at scale. | [`enterprise_project_layout.md`](references/enterprise_project_layout.md) |
| **2. Clean Code & Package Design** | Functional Core / Imperative Shell (pure core with zero `time.Now()`/DB/HTTP imports), Parse Don't Validate, package-by-domain-noun, zero stuttering, fewer cohesive packages, consumer-defined narrow interfaces, early returns & guard clauses. | [`clean_code_and_package_design.md`](references/clean_code_and_package_design.md) |
| **3. Dependency Boundaries & `depguard`** | Machine-enforcing hexagonal & modular-monolith boundaries using nested `internal/`, `golangci-lint v2` `depguard` (`list-mode: strict` / `deny` rules), and `go list -deps` boundary CI tests (`-count=1`), plus ADRs and PR review checklists. | [`dependency_boundaries_and_depguard.md`](references/dependency_boundaries_and_depguard.md) |
| **4. Composition Root, DI & Config** | Thin `cmd/<service>/main.go` -> `internal/app` wiring without reflection DI frameworks, typed startup config with `slog.LogValuer` secrets, multi-component lifecycle orchestration, graceful draining. | [`composition_root_di_and_config.md`](references/composition_root_di_and_config.md) |

## 2. Core Architectural Laws

1. **Organize by Business Domain, Never by Technical Layer:** Put everything for orders in `internal/orders/` and billing in `internal/billing/` — never create `internal/controllers/`, `internal/models/`, `internal/services/`, or junk-drawer `utils/`/`helpers/`/`common/` packages.
2. **Start Modular Monolith, Enforce Boundaries Mechanically:** Sibling domain modules never import each other directly; hide private storage/clients in nested `internal/<domain>/internal/` (compiler error on breach!) and enforce cross-domain import isolation via `depguard` + `go list -deps` tests.
3. **Functional Core, Imperative Shell:** Pure domain logic takes data, `now time.Time`, and pre-generated IDs as inputs and returns values/decisions — zero `database/sql`, `net/http`, `os`, or `time.Now()` inside pure core packages.
4. **Thin `main()`, Explicit Wiring:** `cmd/<service>/main.go` only calls `run()` and exits; `internal/app` wires concrete implementations into consumer-defined interfaces explicitly with zero reflection DI magic.
5. **Prefer Fewer, Cohesive Packages:** Do not create a new package unless it owns a distinct domain noun and clean boundary; avoid tiny 1-file packages that force exporting internal types.
