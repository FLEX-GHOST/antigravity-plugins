# Formal & Dynamic Verification: Miri, Loom, Sanitizers & Kani

Safe Rust prevents data races at compile time, not logic races, deadlocks, or UB inside `unsafe` / FFI. Match every bug class to its exact verification tool.

## 1. Bug-Class-to-Tool Matrix

| Bug Class | Primary Tool | Command | Blind Spots |
| :--- | :--- | :--- | :--- |
| **Aliasing, provenance, uninit UB in `unsafe`** | **Miri** | `cargo +nightly miri test` | Only explores executed paths; cannot execute foreign C FFI bodies. |
| **Memory errors across C FFI** | **AddressSanitizer (ASan)** | `RUSTFLAGS="-Zsanitizer=address" cargo +nightly test --target <triple>` | Misses Rust Stacked/Tree Borrows aliasing violations. |
| **Data races in `unsafe` / FFI** | **ThreadSanitizer (TSan)** | `RUSTFLAGS="-Zsanitizer=thread" cargo +nightly test -Zbuild-std --target <triple>` | Does not explore all interleavings; limited `atomic::fence` support. |
| **Lock-free / atomic ordering interleavings** | **Loom** | `RUSTFLAGS="--cfg loom" cargo test --release` | Requires swapping `std::sync` -> `loom::sync` types; state-space explosion on large graphs. |
| **Bounded mathematical proof of invariants** | **Kani** | `cargo kani` | Limited to inputs explored by the proof harness; slow on complex loops/allocators. |
| **Parser / protocol boundary fuzzing** | **cargo-fuzz / proptest** | `cargo fuzz run target` / `cargo test` | Probabilistic coverage; combine with corpus seeding. |

## 2. Strict Miri Flags for `unsafe` Audits

Test both Stacked Borrows and Tree Borrows, with deterministic provenance and isolation:

```bash
MIRIFLAGS="-Zmiri-strict-provenance -Zmiri-symbolic-alignment-check" cargo +nightly miri test
MIRIFLAGS="-Zmiri-tree-borrows" cargo +nightly miri test
```

## 3. Adversarial Test Requirements for `unsafe` Modules

Every module containing `unsafe` must ship unit tests (run under Miri) verifying:
1. **Zero-length slices, empty inputs, and ZST element types (`()`).**
2. **Panic-during-callback unwind safety** (a closure/custom `Drop` that panics halfway through mutation must not cause double-free or dangling reads).
3. **Aliasing & re-entrancy** (mutating through shared references where interior mutability is exposed).
4. **Drop-order & leak checks** (Miri fails automatically on memory leaks unless explicitly allowed).
