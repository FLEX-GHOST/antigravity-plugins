# Atomics, Lock Hierarchies & `DashMap` Deadlock Prevention

## 1. Atomic Primitives & Memory Ordering Selection

Use `std::sync::atomic` (`AtomicBool`, `AtomicU64`, `AtomicUsize`, `AtomicPtr`) instead of `Mutex<u64>` for flags, sequence counters, and metrics. Choose the weakest sound ordering rather than defaulting blindly to `SeqCst`:

| Ordering | Semantics | Use Case |
| :--- | :--- | :--- |
| `Ordering::Relaxed` | Atomicity only; no happens-before edge | Metrics counters, throughput stats, monotonic IDs not publishing memory. |
| `Ordering::Release` (store) + `Ordering::Acquire` (load) | Synchronizes prior writes to loading thread | Producer-consumer publication, readiness flags, lock acquisition/release. |
| `Ordering::AcqRel` | Acquire + Release on RMW ops | `compare_exchange`, `fetch_add`, `Atomic*::update` (Rust 1.95+) synchronizing state transitions. |
| `Ordering::SeqCst` | Global total order across all SeqCst ops | Only when multiple independent atomics participate in a protocol requiring total sequential consistency (heavy fence overhead on ARM64/x86). |

### Modern CAS Loops with `Atomic*::update` (Rust 1.95+)
```rust
use std::sync::atomic::{AtomicU64, Ordering};

let prev = counter.update(Ordering::AcqRel, Ordering::Acquire, |cur| cur.saturating_add(1));
```

## 2. `DashMap` Shard Locking & Deadlock Elimination

`DashMap` partitions keys across $N$ internal shards protected by `RwLock`s. A single thread acquiring two guards that hash to the same shard permanently deadlocks itself.

### Mandatory Rules
1. **NEVER call `map.get()`, `map.insert()`, `map.remove()`, or `map.entry()`** while holding a `Ref` / `RefMut` guard or from inside `.iter()`, `.retain()`, or `.alter()`.
2. **Collect-Then-Act Pattern:** Gather keys in a local `Vec`, drop the iterator completely, then remove or mutate one key at a time:
   ```rust
   let expired_keys: Vec<TenantId> = tenants
       .iter()
       .filter(|e| e.value().is_expired(now))
       .map(|e| *e.key())
       .collect();

   for key in expired_keys {
       tenants.remove(&key);
   }
   ```
3. **Drop Guards Immediately:** Never perform I/O, `.await`, or acquire another lock while holding a `DashMap` entry or `RefMut`.
4. **Never Let Shared Maps Grow Unbounded:** Pair multi-tenant caches with `moka::future::Cache` capacity/TTL limits rather than bare `DashMap`s.

## 3. Deterministic Lock Hierarchy

Deadlock across multiple locks is mathematically impossible if every execution path acquires locks in one global total order:

- **Strict Level Order:** `Level 1 (Global Registry)` -> `Level 2 (Tenant State)` -> `Level 3 (Session Buffer)`.
- Never acquire Level $M \le N$ while holding Level $N$.
- **Same-Level Dual Lock (e.g., transfer between two accounts):** Sort by canonical ID before locking (`let (first, second) = if a.id < b.id { (a, b) } else { (b, a) };`).
- **Compute Outside the Lock:** Perform JSON parsing, hashing, and heap allocation *before* entering the `{ let mut g = lock.lock(); ... }` critical section.

## 4. `parking_lot` vs `std::sync` & Global Initialization

- **`parking_lot::Mutex` / `RwLock`:** 1-byte footprint (vs 40 bytes in `std::sync`), fast uncontended inline path, no `PoisonError`, and fair writer queuing in `RwLock` (eliminates writer starvation).
- **`std::sync::Mutex` Poisoning:** When using `std::sync::Mutex` in servers, never blindly `.lock().unwrap()` (a single panic cascades to every subsequent caller); either fail closed with an error or re-validate invariants before recovering via `PoisonError::into_inner`.
- **Global One-Time Init:** Prefer `std::sync::OnceLock` (non-poisoning; supports `OnceLock::wait()` in Rust 1.86+) over `LazyLock` (init panic permanently poisons `LazyLock`). Never depend on `lazy_static`, `once_cell`, or `static mut`.
