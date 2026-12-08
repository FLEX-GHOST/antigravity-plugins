# Tokio Cancellation Safety, `select!` & Cross-`.await` Lock Discipline

When one branch of `tokio::select!` completes, every other pending branch is immediately dropped at its current yield point. Any non-atomic in-progress state inside a dropped future is permanently lost.

## 1. Authoritative Cancellation-Safety Matrix

| Operation | Status | Failure Mode on Cancel | Safe Production Pattern |
| :--- | :--- | :--- | :--- |
| `mpsc::Receiver::recv()` | **Cancel-Safe** | Item stays queued | Use directly in `select!`. |
| `broadcast::Receiver::recv()` | **Cancel-Safe** | Item stays queued (handle `Lagged`) | Use directly in `select!`. |
| `watch::Receiver::changed()` | **Cancel-Safe** | Dirty flag preserved | Use directly in `select!`. |
| `TcpListener::accept()` | **Cancel-Safe** | Connection remains in backlog | Use directly in `select!`. |
| `Signal::recv()` | **Cancel-Safe** | Signal preserved | Use directly in `select!`. |
| `AsyncReadExt::read` / `read_buf` | **Cancel-Safe** | Unread bytes stay in socket | Safe if buffer survives across ticks. |
| `AsyncWriteExt::write` / `write_buf` | **Cancel-Safe** | Returns bytes written | Advance buffer cursor manually. |
| `Lines::next_line` / `Framed::next` | **Cancel-Safe** (if reader survives) | Partial frame preserved inside codec | Keep `Lines`/`Framed` outside loop; cap frame length. |
| `read_exact` / `read_to_end` / `read_to_string` | **NOT Cancel-Safe** | Partial bytes discarded | `tokio::pin!(op)` outside loop or use `Framed`. |
| `write_all` | **NOT Cancel-Safe** | Partial frame written, corrupting stream | Own socket in dedicated writer task fed via `mpsc`. |
| `AsyncBufReadExt::read_line` | **NOT Cancel-Safe** | Partial line dropped | Use `Lines::next_line()` with bounded codec. |
| `mpsc::Sender::send(val)` | **NOT Cancel-Safe** | Moved `val` is dropped! | Use `tx.reserve().await` then `permit.send(val)` (Tokio >= 1.53.2 / 1.51.5+). |
| `SinkExt::send(item)` | **NOT Cancel-Safe** | Partial flush/item lost | Use `poll_ready` / dedicated writer task. |
| `Mutex::lock`, `RwLock`, `Semaphore::acquire`, `Notify::notified`, `Sender::reserve` | **Loses Queue Fairness** | Re-enters wait queue at tail | `tokio::pin!(op)` outside loop when fairness matters. |

## 2. Mandatory Patterns

### Pattern A: `tokio::pin!` Outside the Loop
```rust
let sleep = tokio::time::sleep(Duration::from_secs(30));
tokio::pin!(sleep);

loop {
    tokio::select! {
        _ = &mut sleep => {
            tracing::warn!("operation deadline reached");
            break;
        }
        Some(msg) = rx.recv() => {
            handle(msg).await?;
        }
    }
}
```

### Pattern B: Ownership-Preserving Send via `reserve()` + `Permit::send()`
```rust
let mut pending: Option<Job> = Some(job);

loop {
    tokio::select! {
        biased;
        _ = shutdown.cancelled() => {
            if let Some(unsent) = pending.take() {
                persist_for_retry(unsent).await?;
            }
            break;
        }
        Ok(permit) = tx.reserve(), if pending.is_some() => {
            if let Some(item) = pending.take() {
                permit.send(item);
            }
            break;
        }
    }
}
```

## 3. Lock Safety Across `.await`

Never hold a `std::sync::MutexGuard`, `parking_lot::MutexGuard`, or `DashMap` `Ref`/`RefMut` across an `.await`:
- Prefer a lexical block `{ ... }` so the guard drops automatically (more robust than `drop(guard)` under `?` early returns and Edition 2024 temporary drop rules).
- Reserve `tokio::sync::Mutex` strictly for resources that must stay exclusively owned during async I/O (e.g., an encrypted framing connection), and keep critical sections minimal.
- Remember: unlike `std::sync::Mutex`, `tokio::sync::Mutex` does **not** poison on panic — if a task panics mid-mutation while holding an async lock, the mutex silently unlocks with half-mutated state. Use `DropGuard` (Rust 1.100+) or atomic state swaps to maintain invariants.
