# Rust Edition 2024 & 1.85–1.100+ Language Contract

Authoritative reference for modern stable Rust (verified against official `doc.rust-lang.org` release notes through **Rust 1.100.1**, November 2026).

## 1. Edition 2024 Mandatory Changes (Rust 1.85+)

| Area | Edition 2024 Rule | Production Action |
| :--- | :--- | :--- |
| **Env Mutation** | `std::env::set_var` and `remove_var` are `unsafe` | Never call in multi-threaded Tokio processes (UB with concurrent C/DNS reads). Parse config once into owned structs; configure child processes via `Command::env(...)` / `env_remove(...)`. |
| **Mutable Statics** | `static_mut_refs` is deny-by-default | Replace `static mut` with `OnceLock` (non-poisoning, `wait()` in 1.86+), `LazyLock`, atomics, or `Mutex`/`RwLock`. Prefer fallible startup returning `Result` over panicking global initializers. |
| **FFI & Symbols** | `unsafe extern "C" { ... }` and `#[unsafe(no_mangle)]` / `#[unsafe(export_name = "...")]` | Always mark extern blocks and link-affecting attributes `unsafe`, paired with `unsafe_op_in_unsafe_fn = "deny"`. |
| **RPIT Capture** | `impl Trait` captures all in-scope type & lifetime params by default | Use explicit `use<..>` precise capturing (stable 1.82+, traits 1.87+) when excluding lifetimes from returned opaque futures or iterators. |
| **Temporary Drop Order** | `if let` & block tail-expression temporaries drop earlier | Audit code holding lock guards or custom `Drop` handles in `if let` conditions or tail expressions to prevent premature unlock or deadlock regressions. |
| **Prelude & Keywords** | `Future` & `IntoFuture` in prelude; `gen` reserved | Remove redundant `use std::future::Future;` imports; avoid naming identifiers `gen`. |
| **Workspace Features** | Edition 2024+ members can set `default-features = false` on inherited workspace deps (RFC 3945, Rust 1.100) | Override heavy default features cleanly per workspace member without duplicating versions. |

## 2. Stabilized Modern Stdlib & Language Timeline (1.85–1.100)

Prefer standard library primitives over legacy third-party crates:

- **Rust 1.85 (Edition 2024):** Async closures (`async ||`, `AsyncFn` / `AsyncFnMut` / `AsyncFnOnce` — still verify `Send` bounds when passing to `tokio::spawn`).
- **Rust 1.86:** `OnceLock::wait()`, trait upcasting (`dyn Subtrait` -> `dyn Supertrait`), `HashMap::get_disjoint_mut`.
- **Rust 1.88:** `let` chains in `if` and `while` (`if let Some(a) = x && let Ok(b) = y && b > 0`), eliminating deeply nested pyramids; Cargo automatic `$CARGO_HOME` cache GC (`cache.auto-clean-frequency`).
- **Rust 1.89:** Cross-platform `std::fs::File::lock`, `lock_shared`, `try_lock`, `unlock` (replaces basic `fs2` locking boilerplate).
- **Rust 1.90:** Unix domain sockets set `MSG_NOSIGNAL` by default (still handle `ErrorKind::BrokenPipe` / `EPIPE` explicitly).
- **Rust 1.91:** `str::floor_char_boundary` & `str::ceil_char_boundary`; Cargo `build.build-dir` stabilization.
- **Rust 1.92:** Restored Linux `panic = "abort"` unwind tables by default for clean crash backtraces.
- **Rust 1.95:** `std::cfg_select!` (replaces `cfg-if` crate), `if let` guards in `match` arms (`Some(x) if let Ok(y) = parse(x) => ...`), `Atomic*::update` / `try_update`, `core::hint::cold_path`, `Vec::push_mut` / `insert_mut`.
- **Rust 1.97:** `dead_code_pub_in_binary` lint (catches unused `pub` items in binaries); integer `bit_width`, `highest_one`, `lowest_one`.
- **Rust 1.98:** `core::fmt::NumBuffer` + `<{integer}>::format_into` (zero-allocation stack integer formatting), `str::strip_circumfix`, `bool::ok_or` / `ok_or_else`, `Option::map_or_default`, `Result::map_or_default`, `Path::is_empty`.
- **Rust 1.99:** C-variadic function definitions, `#[my_macro] mod foo;` outline module support, `raw_borrows_via_references` lint, `unreachable_cfg_select_predicates` lint, `UnsafeCell` direct access guarantee.
- **Rust 1.100 (Nov 2026):**
  - **Never type `!` stabilized everywhere** (`Result<T, !>`, `Infallible` is an alias for `!`, `!` fallback across all editions).
  - **`std::alloc::Allocator` core API stabilized** (`Global`, `System`, `Box::new_in`, `Vec::new_in`, `Vec::with_capacity_in`, `Vec::into_parts`, `Box::into_non_null`).
  - **`core::mem::DropGuard`** — scoped cleanup closure on every exit path (`return`, `?`, panic) with `DropGuard::dismiss(guard)` for rollback-on-error transactions.
  - **`core::mem::conjure_zst`** — canonical unsafe constructor for inhabited zero-sized types (never transmute `()` or `MaybeUninit::uninit().assume_init()`).
  - **Cargo `[lints.cargo]` & `cargo::unused_dependencies`** — built-in unused dependency detection across workspace/crate targets.
  - **Cargo `min-publish-age`** — dependency supply-chain cooldowns (`[registry] global-min-publish-age = "3 days"`).
  - **Cargo build-step `build-dir` layout** — consistent build-config hashing eliminating cross-feature cache collisions.
  - **Stabilized helpers:** `str::trim_prefix`, `str::trim_suffix`, `Path::trim_prefix`, `String::from_utf8_lossy_owned`, `Vec::from_fn`, `Box::take`/`map`, `Arc::map`, `std::fs::set_times_nofollow`, `bool::toggle`.

## 3. Panic-Free UTF-8 & Multi-Byte (Arabic / Emoji) Truncation

Never slice UTF-8 strings by raw byte index (`&s[..max_bytes]`) — slicing inside a multi-byte Arabic character (2 bytes) or Emoji (4 bytes) panics at runtime.

```rust
/// Safely truncates `input` to at most `max_bytes` UTF-8 bytes without panicking.
pub fn truncate_utf8_bytes(input: &str, max_bytes: usize) -> &str {
    let end = input.floor_char_boundary(max_bytes);
    input.get(..end).unwrap_or_default()
}
```

- **Grapheme Cluster Caveat:** `floor_char_boundary` guarantees valid UTF-8 codepoint boundaries, **not** visual grapheme boundaries (e.g., Arabic diacritics / tashkeel or ZWJ emoji sequences can still be split). When truncating user-visible text, use `unicode-segmentation::UnicodeSegmentation::graphemes(true)`.

## 4. Rollback Guards with `core::mem::DropGuard` (Rust 1.100+)

```rust
use core::mem::DropGuard;

pub fn update_state(state: &mut State) -> Result<(), AppError> {
    let prev = state.begin_mutation();
    let guard = DropGuard::new(state, |s| s.rollback(prev));

    guard.apply_step_one()?;
    guard.apply_step_two()?;

    // Commit succeeded: disarm rollback guard
    let _ = DropGuard::dismiss(guard);
    Ok(())
}
```

## 5. Reproducible Toolchains

Pin toolchains explicitly in `rust-toolchain.toml` (distinct from `Cargo.toml`'s `rust-version` MSRV floor):

```toml
[toolchain]
channel = "1.100.1"
profile = "minimal"
components = ["clippy", "rustfmt"]
```
