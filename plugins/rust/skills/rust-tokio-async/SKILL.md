---
name: rust-tokio-async
version: 5.0.0
description: >-
  Tokio 1.48–1.55.0 (Dec 2026) async & Linux io_uring standard: full dropped parking_lot, stable LocalRuntime, RuntimeMetrics stable vs tokio_unstable split, cancellation-safe select!, 5-stage shutdown, bounded spawn_blocking, subprocess safety, backon/moka/governor, and Thread-per-Core.
license: MIT
---

# Tokio Async Production Architecture (Tokio 1.48–1.55.0)

Zero-starvation, cancellation-safe, bounded-concurrency engineering manual for async Rust daemons and services (verified through **Tokio 1.55.0**, December 20, 2026).

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. Cancellation Safety & `select!`** | Complete cancel-safe vs cancel-unsafe matrix, `tokio::pin!` outside loops, `tx.reserve()` + `Permit::send`, length-limited framing, lock-across-`.await` elimination. | [`cancellation_safety_and_select.md`](references/cancellation_safety_and_select.md) |
| **2. Graceful Shutdown & Supervision** | 5-stage `SIGTERM`/`SIGINT` shutdown under one `timeout_at`, `CancellationToken` + `TaskTracker` + `JoinSet`, Axum 0.8.9 SSE (`take_until`) & WebSocket (`on_upgrade`) drain traps, ordered teardown. | [`graceful_shutdown_and_supervision.md`](references/graceful_shutdown_and_supervision.md) |
| **3. Bounded Concurrency & Resilience** | `Semaphore`-gated `spawn_blocking`, zero blocking on workers, `yield_now()` budgeting, subprocess safety (`kill_on_drop`, `process_group(0)`, bounded pipe drain), `backon`, `moka`, `governor`. | [`bounded_concurrency_and_subprocesses.md`](references/bounded_concurrency_and_subprocesses.md) |
| **4. Linux `io_uring` & Thread-per-Core** | Why `epoll` + `spawn_blocking` (512-thread cap) hits disk/NVMe ceilings, completion-based `io_uring` (SQ/CQ rings, `'static` owned-buffer cancellation soundness), Thread-per-Core work-steering (`compio`/`monoio`) vs Tokio work-stealing decision matrix, and Docker/K8s seccomp & `SQPOLL` caveats. | [`io_uring_and_thread_per_core.md`](references/io_uring_and_thread_per_core.md) |

## 2. Tokio `1.54.2` / `1.55.0` Verified Production Updates

- **`features = ["full"]` no longer enables `parking_lot` (`Tokio 1.55.0`, Dec 20, 2026):** Explicitly enable `parking_lot` only if required (raises Tokio MSRV to **1.95**).
- **Stable `tokio::runtime::LocalRuntime` (`rt` feature):** Runs `!Send` local tasks without needing a `LocalSet` wrapper; `LocalRuntime` is `!Send`/`!Sync` and **cannot** nest a `LocalSet` inside it.
- **`RuntimeMetrics` Stability Split:** `num_workers()`, `num_alive_tasks()`, and `global_queue_depth()` are **stable**; per-worker queues/histograms and `taskdump` remain gated behind `tokio_unstable` (and Linux/arch support for `taskdump`).
- **Waker Panic Hardening (`Tokio 1.54.2`, Dec 11, 2026):** Fixes double-panic aborts and waker panic recovery in `current_thread`, `LocalSet`, and task harnesses (`#8867`–`#8880`).

## 3. Quick Non-Negotiable Rules

1. **Zero Blocking on Tokio Workers:** Never call `std::thread::sleep`, `std::fs::*`, `std::net::*`, sync SQLite, or heavy CPU/crypto on async worker threads — offload to `Semaphore`-bounded `spawn_blocking` and call `tokio::task::yield_now().await` in long CPU loops.
2. **Never Hold Sync Locks Across `.await`:** Scope `parking_lot`/`std::sync` guards inside tight `{ ... }` blocks dropped before `.await`; enforce `await_holding_lock = "deny"`.
3. **Never Lose Data in `tokio::select!`:** Construct and `tokio::pin!(op)` outside loops; use `tx.reserve()` + `permit.send(val)` instead of `tx.send(val)` inside `select!`.
4. **No Unbounded Queues or Orphan Tasks:** Ban `mpsc::unbounded_channel`; track spawned work in `TaskTracker`/`JoinSet` and coordinate shutdown via `CancellationToken`.
5. **Subprocesses:** Always set `.kill_on_drop(true)`, call explicit `child.kill().await` on timeout/cancel, drain stdout/stderr concurrently with byte caps, and isolate descendants with `process_group(0)`.
