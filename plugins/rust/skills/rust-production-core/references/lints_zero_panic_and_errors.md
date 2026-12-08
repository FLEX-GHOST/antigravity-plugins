# Zero-Panic Lints, Checked Arithmetic & Error Architecture

Combines production Rust zero-panic guarantees with Microsoft Pragmatic Rust Guidelines (`M-STATIC-VERIFICATION`, `M-LINT-OVERRIDE-EXPECT`, `M-PANIC-IS-STOP`).

## 1. Authoritative `[lints]` Table in `Cargo.toml`

- Group lints **must** have `priority = -1` so individual overrides win cleanly.
- Use **underscores** in lint names (Cargo 1.99+ warns on hyphens).
- Never enable the entire `clippy::restriction` group globally (contains mutually contradictory rules); cherry-pick high-signal restriction lints explicitly.

```toml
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

# Zero-panic & async safety hard denies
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

# High-signal restriction cherry-picks
allow_attributes_without_reason = "warn"
clone_on_ref_ptr = "warn"
map_err_ignore = "warn"
unnecessary_safety_comment = "warn"
unnecessary_safety_doc = "warn"
unused_result_ok = "warn"

# Avoid false positives in structured tracing/logging
literal_string_with_formatting_args = "allow"
module_name_repetitions = "allow"

[lints.cargo]
unused_dependencies = "warn"
```

- **Workspaces:** Put these under `[workspace.lints.rust]`, `[workspace.lints.clippy]`, `[workspace.lints.cargo]` in root `Cargo.toml`, and opt every member in via `[lints] workspace = true`.
- **Test Exemptions (`clippy.toml`):**
  ```toml
  allow-unwrap-in-tests = true
  allow-expect-in-tests = true
  allow-panic-in-tests = true
  future-size-threshold = 16384
  ```

## 2. Prefer `#[expect(..., reason = "...")]` Over `#[allow]`

`#[expect]` emits an `unfulfilled_lint_expectations` warning if the underlying lint no longer triggers, preventing stale suppressions from rotting in the codebase:

```rust
#[expect(clippy::cast_possible_truncation, reason = "length checked <= u16::MAX above")]
let header_len = payload.len() as u16;
```

Reserve `#[allow]` exclusively for generated code or macro expansions.

## 3. Checked Arithmetic & Fallible Conversions

- Always set `overflow-checks = true` in `[profile.release]` as a defense-in-depth safety net against silent two's-complement wraparound.
- **`overflow-checks` does NOT guard `as` casts.** On wire lengths, buffer offsets, pagination counts, and financial/billing math, always use `checked_add` / `checked_mul` / `checked_sub` and `TryFrom` / `TryInto`:
  ```rust
  let wire_len = usize::try_from(header.len)
      .map_err(|_| ProtocolError::InvalidLength(header.len))?;
  let total = wire_len
      .checked_add(HEADER_SIZE)
      .ok_or(ProtocolError::LengthOverflow)?;
  ```
- Use `saturating_*` **only** when clamping at min/max bounds is the exact domain invariant (e.g., metrics counters or backoff ceilings), never to mask integer overflow bugs.

## 4. Error Boundary Architecture (`thiserror` vs `anyhow`)

- **Libraries & Domain Subsystems -> `thiserror::Error`:**
  - Enables exhaustive matching, telemetry categorization, retry predicates (`fn is_retryable(&self) -> bool`), and stable HTTP/RPC status mapping.
  - Keep `Result<T, E>` small on the stack: wrap error variants larger than 64 bytes in `Box<T>`.
  - Write lowercase error messages without trailing periods (`#[error("failed to load tenant {0}")]`).
  ```rust
  #[derive(thiserror::Error, Debug)]
  pub enum ServiceError {
      #[error("database query failed: {0}")]
      Database(#[from] sqlx::Error),

      #[error("upstream request failed: {0}")]
      Http(#[source] Box<reqwest::Error>),

      #[error("entity {0} not found")]
      NotFound(u64),

      #[error("rate limited; retry after {retry_after_secs}s")]
      RateLimited { retry_after_secs: u64 },
  }

  impl ServiceError {
      #[must_use]
      pub const fn is_retryable(&self) -> bool {
          matches!(self, Self::Http(_) | Self::RateLimited { .. })
      }
  }
  ```
- **Binary Entrypoints (`main.rs`, CLIs) -> `anyhow::Result`:**
  - Attach operational context with `.with_context(|| format!("loading config from {}", path.display()))?`.
  - Never discard error causes via `.map_err(|_| MyError::Failed)` — preserve `#[source]` or log the full chain.

## 5. `panic = "unwind"` vs `panic = "abort"`

- **Panics mean stop, not control flow (`M-PANIC-IS-STOP`):** Never use panics to signal recoverable operational errors (bad input, network drops, missing DB rows).
- **Use `panic = "unwind"`** for multi-tenant Tokio services relying on `tokio::spawn` `JoinError::is_panic()` task isolation, FFI `catch_unwind` boundaries, or Drop-based crash/telemetry flush guards (Sentry, OTEL).
- **Use `panic = "abort"`** strictly for single-responsibility, systemd-supervised daemons or size-constrained binaries where immediate restart on bug is preferred over unwinding (note: Rust 1.92+ preserves unwind tables on Linux even in `abort` mode for readable crash backtraces; `cargo test --release` still unwinds).
