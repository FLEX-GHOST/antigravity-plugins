# Multi-Team Scalability, ADRs & Principal Code Review Standards

Practices that keep a 100K+ LOC Rust codebase easy for new developers to navigate, audit, and evolve safely over years.

## 1. Avoiding Over-Abstraction & Trait Bloat

One of the fastest ways to ruin a Rust codebase for other developers is premature Java-style interfaces everywhere (`IUserRepositoryFactory`, `async_trait` on every single struct with 1 implementation):
- **Concrete-First Rule:** Write a concrete struct (`PostgresOrderRepo`) first. Extract a trait **only** at genuine architectural seams:
  1. Domain ports isolating pure business logic from I/O (`OrderRepository`, `PaymentGateway`, `Clock`).
  2. Polymorphic runtime strategies with 2+ real implementations (`StorageBackend`: S3 vs local disk).
- **Prefer Native RPITIT / `impl Future` Over `#[async_trait]`** when static dispatch (`impl OrderRepo`) suffices (zero heap-boxed `Pin<Box<dyn Future>>` per call!). Use `dyn Trait` (with `async_trait` or `dynosaur` / boxed futures) strictly when dynamic runtime dispatch or heterogeneous collections are genuinely required — and note dynamic dispatch also shrinks monomorphization compile times at application boundaries!
- **Avoid Clever Macro DSLs:** Never invent custom proc-macros or opaque `macro_rules!` to save 15 lines of clear boilerplate — macros degrade IDE autocomplete, compiler diagnostics, and onboarding speed.

## 2. Error Taxonomy Across Crate Boundaries

Each architectural layer owns its own error enum and translates cleanly at the boundary — never expose `sqlx::Error` from `api_http` or `axum::Error` from `orders_domain`:

| Layer | Error Type | Responsibility |
| :--- | :--- | :--- |
| **`*_domain`** | `DomainError` (`thiserror`) | Pure business rule failures (`InsufficientFunds`, `OrderAlreadyShipped`) — zero infra types! |
| **`*_app`** | `UseCaseError` (`thiserror`) | Wraps `DomainError` + port failures (`StorageUnavailable`, `UpstreamTimeout`) + `is_retryable()`. |
| **`api_http` / `api_grpc`** | `ApiError` (`IntoResponse` / `tonic::Status`) | Maps internal errors to RFC 9457 Problem Details / gRPC `Code`, redacting internal stack/SQL strings from clients while logging full `#[source]` via `tracing`. |
| **`server/main.rs`** | `anyhow::Result` | Startup wiring, config loading, and fatal exit context. |

## 3. Architecture Decision Records (`docs/adr/`)

For every non-reversible architectural choice (database engine, auth model, workspace boundary, wire protocol, allocator), commit a short 1-page ADR (`docs/adr/0001-modular-monolith-workspace.md`) containing:
1. **Status** (Proposed / Accepted / Superseded)
2. **Context** (constraints and problem statement)
3. **Decision** (exact choice + invariant)
4. **Consequences & Trade-offs** (what becomes easier, what becomes harder, and how CI enforces it)

## 4. Production PR Review Checklist

Every PR in a multi-developer Rust repository must satisfy:
- [ ] **Boundary Integrity:** Did any domain crate gain a framework/DB dependency? Are new items `pub(crate)` unless intentionally public?
- [ ] **Zero Panics & Safe Arithmetic:** No `.unwrap()`, `.expect()`, direct `slice[i]`, or unchecked `as` casts on wire/user data.
- [ ] **Async & Concurrency Safety:** Zero blocking I/O in `async fn`, zero sync locks held across `.await`, bounded channels/semaphores, cancel-safe `select!`.
- [ ] **Failure Modes Explicit:** Every network/DB call has a timeout, error cause is preserved, retries are bounded + jittered + idempotent.
- [ ] **Reader Ergonomics:** Boring obvious control flow, validated domain types at boundaries, meaningful names, zero dead code or noisy echo comments.
- [ ] **Machine Verification Passed:** `rust_audit.py --strict`, `cargo fmt --check`, `cargo clippy --locked --all-targets -- -D warnings`, `cargo test --locked`, `cargo deny check`.
