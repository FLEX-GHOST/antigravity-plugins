# Enterprise Rust Workspace Architecture (Hexagonal Modular Monolith)

Synthesizes matklad's *Large Rust Workspaces* (`rust-analyzer`), compile-verified Hexagonal crate DAGs, and hyperscaler multi-team Modular Monolith standards.

## 1. Flat Virtual Cargo Workspace Layout (`crates/*`)

For any production service or multi-engineer codebase (> 5K–1M LOC), use a **virtual root `Cargo.toml`** (`[workspace]`) with **all crates flat under `crates/`** (directory name == crate name — never nest arbitrary folder trees that drift from Cargo's flat namespace):

```text
acme-platform/
├── Cargo.toml                 # Virtual manifest: members, [workspace.dependencies], [workspace.lints]
├── Cargo.lock                 # Committed; always build with --locked
├── rust-toolchain.toml        # Pinned stable channel + clippy + rustfmt
├── clippy.toml                # Test exemptions & future-size threshold
├── deny.toml                  # Supply-chain advisories, licenses, bans, sources
├── config/                    # Non-secret defaults (base.toml, staging.toml, prod.toml)
├── migrations/                # Versioned forward-only SQL migrations
├── docs/adr/                  # Architecture Decision Records
├── xtask/                     # Project automation written in Rust (`cargo xtask ...`)
└── crates/
    ├── platform_kernel/       # Shared primitives ONLY: Money, TenantId, Clock trait, CorrelationId (ZERO framework deps!)
    ├── orders_domain/         # Pure sync business rules, state machines, value objects, driven port traits (NO tokio/axum/sqlx!)
    ├── orders_app/            # Use-case orchestration, transaction boundaries, DTO mapping (depends on orders_domain)
    ├── billing_domain/        # Independent bounded context — NEVER depends on orders_domain!
    ├── billing_app/           # Billing use cases
    ├── infra_postgres/        # SQLx/Postgres adapters implementing domain repository traits
    ├── infra_messaging/       # Outbox relay, NATS/Kafka/Redis adapters
    ├── api_http/              # Axum 0.8 routers, DTOs, extractors, HTTP status error mapping (NO sqlx!)
    ├── api_grpc/              # Tonic/Prost generated stubs & gRPC adapters (NO sqlx!)
    └── server/                # Thin Composition Root binary: config, telemetry, wiring, 5-stage shutdown + e2e tests/
```

### Root `Cargo.toml` Discipline
- Centralize every external dependency version in `[workspace.dependencies]` and every lint in `[workspace.lints]` so all member crates opt in with `dep.workspace = true` and `[lints] workspace = true`.
- Set `version = "0.0.0"` and `publish = false` on internal workspace crates (place any externally published crates in a separate `libs/` folder so `libs/` can never accidentally depend on `crates/`).
- Replace ad-hoc fragile bash/Makefile glue with a dedicated `xtask/` Rust crate (`cargo xtask migrate`, `cargo xtask codegen`, `cargo xtask release-check`).

## 2. Compiler-Enforced Dependency Arrows

In Rust, **a boundary not encoded in `Cargo.toml` will eventually be crossed under deadline pressure**. The crate DAG makes architectural violations impossible to compile:

```text
api_http ──► orders_app ──► orders_domain ──► platform_kernel
api_grpc ──► billing_app ──► billing_domain ──► platform_kernel
infra_postgres ──► orders_domain, billing_domain
server ──► (wires api_*, *_app, infra_* together — ONLY crate that sees all adapters!)
```

Look at what is **forbidden at compile time**:
- `orders_domain` cannot import `sqlx`, `axum`, `tonic`, `reqwest`, or `tokio` (they are absent from its `Cargo.toml`).
- `api_http` cannot reach into `infra_postgres` directly — it must invoke use cases through `*_app`.
- `billing_domain` cannot import `orders_domain` — cross-context integration happens exclusively via narrow contracts/events wired at `server`.
- Running `cargo tree --workspace --depth 1` instantly prints a living, verified architecture diagram!

## 3. Fast Incremental Compilation Economics for Large Teams

1. **Avoid the Monolithic `shared` / `models` Trap:** Putting every struct and error in one giant `common` crate forces Cargo to recompile the entire workspace after any 1-line edit. Keep `platform_kernel` ultra-minimal and stable.
2. **Contract vs Core Split for Hot Domains:** On large actively developed domains, split `orders_contract` (traits, commands, events, IDs) from `orders_core` (implementations). Editing business logic in `orders_core` rebuilds **only `orders_core` + `server`** (2 crates), leaving `api_http`, `api_grpc`, and `infra_postgres` completely cached!
3. **Quarantine Heavy Proc-Macro Crates:** Keep `serde` / `sqlx::query!` / `prost` / `utoipa` macros strictly in boundary adapter crates (`api_*`, `infra_*`), keeping domain crates sub-second to compile and unit-test!
4. **Right-Size for Team Maturity:** For a small single-team MVP (< 5K LOC), keep one crate with strict module folders (`domain/`, `app/`, `infra/`, `api/`) and promote to a Cargo workspace the moment a second engineer or second binary joins.
