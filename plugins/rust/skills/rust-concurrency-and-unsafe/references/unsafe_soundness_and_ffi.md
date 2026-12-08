# Unsafe Code Soundness, Edition 2024 FFI & Panic Safety

Grounded in Microsoft Pragmatic Rust Guidelines (`M-UNSAFE`, `M-UNSOUND`, `M-UNSAFE-IMPLIES-UB`) and Rust Edition 2024 / 1.100+.

## 1. Legitimate Reasons for `unsafe` (`M-UNSAFE`)

Allow `unsafe` **only** for:
1. **FFI & OS/kernel syscalls** (prefer vetted bindings like `rustix`, `windows-sys`, `libc`, `cap-std` first).
2. **Benchmark-proven hot-path optimization** (only after profiling confirms safe code/slice iterators cannot achieve the target).
3. **Novel low-level abstractions** (custom allocators, lock-free queues, smart pointers) when no audited crate exists.

Set `unsafe_code = "forbid"` in `[lints.rust]` for pure-safe crates. Where `unsafe` is genuinely required, set `unsafe_code = "deny"` crate-wide and isolate `#[expect(unsafe_code, reason = "...")]` to one tiny audited module with a minimal safe API.

## 2. Edition 2024 & Rust 1.100 Unsafe Syntax Contract

- **Extern blocks:** Always `unsafe extern "C" { ... }` (`missing_unsafe_on_extern = "deny"`).
- **Link attributes:** Always `#[unsafe(no_mangle)]`, `#[unsafe(export_name = "...")]`, `#[unsafe(link_section = "...")]`.
- **Inside `unsafe fn`:** Always wrap unsafe operations in inner `unsafe { ... }` blocks (`unsafe_op_in_unsafe_fn = "deny"`).
- **Mandatory Documentation:**
  - Every `unsafe fn` MUST have a `/// # Safety` doc section listing exact caller preconditions.
  - Every `unsafe { ... }` block MUST have a preceding `// SAFETY:` comment proving every precondition holds.
- **Uninit & ZSTs:**
  - NEVER use `mem::uninitialized()` or `mem::zeroed()` on types with invalid bit patterns (references, `bool`, `NonZero*`, enums). Use `std::mem::MaybeUninit<T>`.
  - To construct an inhabited zero-sized type safely in unsafe code, use `core::mem::conjure_zst::<T>()` (Rust 1.100+) — never transmute `()`.
- **`UnsafeCell` Direct Access (Rust 1.99+):** Use `UnsafeCell::get()` / `as_ref_unchecked` / `as_mut_unchecked` carefully, upholding Stacked Borrows / Tree Borrows aliasing rules.

## 3. Adversarial Panic Safety & Misbehaving Traits

Safe code calling into your `unsafe` abstraction can:
- Panic inside user-supplied closures (`F: FnOnce`), `Clone::clone()`, `Drop::drop()`, `PartialEq::eq()`, or `Deref::deref()`.
- Return inconsistent values from `Ord`/`Eq`/`Hash` or violate `ExactSizeIterator::len()`.

Always ensure that if a user callback or trait method panics mid-operation, your structure remains **memory-safe** (e.g., never double-frees, never exposes uninitialized memory in `Drop`). Use `core::mem::DropGuard` (Rust 1.100+) to restore structural invariants on unwind:

```rust
use core::mem::DropGuard;

// Restore length/validity invariants even if a user closure panics
let guard = DropGuard::new(raw_vec, |v| v.restore_valid_len(safe_len));
user_closure()?;
let _ = DropGuard::dismiss(guard);
```

## 4. `Send` and `Sync` Safety Proofs

- `T: Send` means ownership of `T` can move across threads without data races.
- `T: Sync` means `&T` can be shared across threads (`T: Sync` <=> `&T: Send`).
- Never write `unsafe impl<T> Send for Wrapper<T> {}` without bounding `T: Send` (and `T: Sync` if `&T` can be observed concurrently).
- Remember: `unsafe` marks **Undefined Behavior risk only** (`M-UNSAFE-IMPLIES-UB`) — never mark a safe-but-destructive function (e.g., `drop_database()`) as `unsafe fn`.
