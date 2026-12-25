---
name: rust-architecture-and-clean-code
version: 3.5.0
description: >-
  Enterprise Rust architecture: flat virtual Cargo workspaces (crates/*), Hexagonal Modular Monolith, Functional Core / Imperative Shell, Parse Don't Validate, xtask, ADRs, and multi-tenant hyperscale daemon architecture.
license: MIT
---

# Rust Enterprise Architecture & Clean Code Standard

Hyperscaler blueprint for structuring Rust repositories so boundaries are enforced by the compiler, incremental builds stay fast, and new developers can contribute safely on day one.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Enterprise Workspace Architecture** | Flat virtual Cargo workspace (`crates/*`), Hexagonal + Modular Monolith layout, compile-time dependency arrows via `Cargo.toml`, `domain-contract` vs `domain-core` incremental build economics, when to stay modular monolith vs split services, `cargo xtask`. | [`enterprise_workspace_architecture.md`](references/enterprise_workspace_architecture.md) |
| **2. Clean Code & Module Design** | Functional Core / Imperative Shell (pure sync domain vs thin async shell), Parse Don't Validate, `pub(crate)`/`pub(super)` strict encapsulation, modern `foo.rs` + `foo/` layout, guard clauses (max nesting <= 3), banning `utils`/`helpers`/`common` buckets, reader locality. | [`clean_code_and_module_design.md`](references/clean_code_and_module_design.md) |
| **3. Team Scalability & Code Reviews** | Onboarding ergonomics, ADRs (`docs/adr/`), error taxonomy across crate boundaries, avoiding premature traits & proc-macro bloat, concrete-first vs trait-seam rules, production PR review checklist. | [`team_scalability_and_code_review.md`](references/team_scalability_and_code_review.md) |
| **4. Composition Root, DI & Config** | Typed validated startup config (parse once at boot), zero-magic constructor DI (generics vs `Arc<dyn Trait>` trade-off), clean `server/src/main.rs` wiring, multi-service orchestration & feature flags. | [`configuration_di_and_lifecycle.md`](references/configuration_di_and_lifecycle.md) |
| **5. Multi-Tenant Hyperscale Daemons** | Single-binary multi-tenant daemon blueprint: lease-pinned bounded working set (`MemAvailable`/`RLIMIT_NOFILE`), `CompactMap` + `OnceLock` vs `DashMap::new()`, `tokio::task_local!` `try_with` + `spawn_scoped`, SQLite `3.55.0` low-RAM + inode `(dev, ino)` migration fast-path, `XChaCha20-Poly1305` vault + keyed HMAC routing, UDS/`SO_REUSEPORT` + dual-lane `ResourceGovernor`, live port probing + `AddrInUse` auto-migration, lock-free `15 MiB` rotating logger, and off-worker OS memory purge. | [`multi_tenant_hyperscale_daemon_architecture.md`](references/multi_tenant_hyperscale_daemon_architecture.md) |

## 2. Core Architectural Laws

1. **Enforce Boundaries in `Cargo.toml`, Not Wiki Diagrams:** A boundary between modules is a suggestion; a boundary between crates is a compile error. Domain crates MUST have **zero** dependencies on `tokio`, `axum`, `tonic`, `sqlx`, or `reqwest`.
2. **Start Modular Monolith, Split Only For Proven Need:** One deployable binary built from isolated workspace crates gives microservices-level modularity with zero network latency, partial failure, or distributed transaction tax.
3. **Functional Core, Imperative Shell:** Business decisions live in pure, synchronous, deterministic functions (taking data + timestamps/IDs as inputs and returning values/decisions); thin async shells perform DB/HTTP/logging I/O.
4. **No Junk-Drawer Modules:** Never create `utils.rs`, `helpers.rs`, `common.rs`, or monolithic `models.rs` — organize by cohesive domain nouns (`billing`, `orders`, `identity`).
5. **Optimize for the Next Engineer (Reader Locality):** Prefer obvious, boring, flat code with early returns over clever macro DSLs or deeply nested abstractions.
