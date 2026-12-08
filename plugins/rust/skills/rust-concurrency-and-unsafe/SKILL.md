---
name: rust-concurrency-and-unsafe
version: 2.0.0
description: >-
  Rust multi-threaded concurrency & unsafe soundness: atomics, DashMap deadlock safety, lock hierarchies, Ed. 2024 FFI/SAFETY proofs, and Miri/TSan/ASan/Loom/Kani verification.
license: MIT
---

# Rust Concurrency, Shared State & Unsafe Soundness

Zero-deadlock, Miri-verified concurrency and unsafe-code engineering standard.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Atomics, Locks & `DashMap`** | Memory orderings (`Relaxed`, `Acquire`/`Release`, `AcqRel`, `SeqCst`), `Atomic*::update` (1.95), `DashMap` shard self-deadlock rules, total lock hierarchies, `parking_lot` vs `std::sync`, `OnceLock`/`LazyLock`. | [`atomics_locks_and_dashmap.md`](references/atomics_locks_and_dashmap.md) |
| **2. Unsafe Soundness & FFI** | `M-UNSAFE` / `M-UNSOUND`, `// SAFETY:` proofs, Edition 2024 `unsafe extern` & `#[unsafe(no_mangle)]`, `MaybeUninit`, `conjure_zst` (1.100), `UnsafeCell`, panic safety under adversarial closures/traits, `Send`/`Sync` invariants. | [`unsafe_soundness_and_ffi.md`](references/unsafe_soundness_and_ffi.md) |
| **3. Miri, Loom & Sanitizers** | Exact bug-class-to-tool matrix: `cargo +nightly miri test`, TSan, ASan, Loom systematic interleaving checks, Kani formal harnesses, property testing (`proptest`). | [`miri_loom_and_sanitizers.md`](references/miri_loom_and_sanitizers.md) |

## 2. Core Non-Negotiable Invariants

1. **No Unsound Abstractions Ever (`M-UNSOUND`):** Even a remote edge case where safe callers can trigger UB makes an abstraction unsound and forbidden.
2. **Every `unsafe` Block Proves Safety (`// SAFETY:`):** Minimize `unsafe` scope to the exact operation; enforce `unsafe_op_in_unsafe_fn = "deny"` and `clippy::undocumented_unsafe_blocks = "deny"`.
3. **Never Nest `DashMap` Calls:** Calling `.get()`/`.insert()`/`.remove()` while holding a `Ref`/`RefMut` or inside `.iter()`/`.retain()`/`.alter()` deadlocks when keys hash to the same shard. Collect keys first, drop guards, then mutate.
4. **Total Lock Ordering:** Define a strict lock hierarchy (Level 1 -> Level 2 -> Level 3); for same-level peer locks, sort by unique ID before acquiring.
5. **Test Every `unsafe` Module Under Miri:** Run `cargo +nightly miri test` including adversarial panic/aliasing tests.
