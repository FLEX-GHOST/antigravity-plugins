# SQLite WAL Production Contract (`sqlx` & `rusqlite`)

## 1. Linked SQLite Version Check at Startup

SQLite versions `3.7.0` through `3.51.2` contained a subtle WAL-reset corruption bug under specific interrupted checkpoint conditions, and `3.52.0` was withdrawn upstream.

At service startup, always log and verify:
```sql
SELECT sqlite_version();
```
Ensure linked/bundled SQLite is **`>= 3.51.3`** (or patched LTS `3.44.6` / `3.50.7`, never withdrawn `3.52.0`). Prefer `rusqlite` `bundled` or `sqlx` linking an audited SQLite build.

## 2. Mandatory Per-Connection PRAGMAs

Because `foreign_keys`, `busy_timeout`, `synchronous`, and `journal_size_limit` are **per-connection** (not persistent DB header flags), configure them in `SqliteConnectOptions` / connection init hooks — NEVER as a one-off `sqlx::query("PRAGMA ...")` on an arbitrary pool connection:

| PRAGMA | Recommended Value | Purpose |
| :--- | :--- | :--- |
| `journal_mode` | `WAL` | Concurrent readers while one writer commits; verify returned mode equals `wal`. |
| `synchronous` | `NORMAL` (or `FULL`) | `NORMAL` is crash-safe against process crash in WAL mode; use `FULL` if power-loss durability is mandatory. |
| `busy_timeout` | `5000` (ms) | Waits cleanly on transient lock overlap rather than failing immediately. |
| `foreign_keys` | `ON` | Enforces referential integrity on every connection. |
| `wal_autocheckpoint` | `1000` (pages) | Bounds WAL growth (~4 MiB with 4 KiB pages). |
| `journal_size_limit` | `67108864` (64 MiB) | Truncates oversized WAL files after checkpointing. |

## 3. Split Pools & `BEGIN IMMEDIATE` Discipline

SQLite allows **one writer at a time**. Use:
- **Writer Pool:** `max_connections(1)` — serializes writers cleanly in Rust async queue rather than thrashing OS file locks.
- **Reader Pool (optional for read-heavy workloads):** `max_connections(4..8)` opened with `read_only(true)` (`PRAGMA query_only = ON`) so readers run concurrently without blocking writers.

Always start write transactions with **`BEGIN IMMEDIATE`** so the write lock is acquired up front under `busy_timeout` instead of failing mid-transaction with unretryable `SQLITE_BUSY_SNAPSHOT`:

```rust
// sqlx
let mut tx = writer_pool.begin_with("BEGIN IMMEDIATE").await?;
// short DB-only statements — ZERO HTTP calls, ffmpeg, or sleeps inside tx!
sqlx::query("UPDATE sessions SET state = ?1 WHERE id = ?2")
    .bind(&new_state)
    .bind(session_id)
    .execute(&mut *tx)
    .await?;
tx.commit().await?;
```
In `rusqlite`, use `conn.transaction_with_behavior(TransactionBehavior::Immediate)?`.

## 4. Preventing WAL Starvation & Clean Shutdown

1. **Drop Read Transactions & Streams Immediately:** A long-lived open read transaction or unconsumed `sqlx::query(...).fetch(...)` stream pins the WAL snapshot, blocking checkpoints until the `-wal` file fills the disk!
2. **Never Manually Delete `-wal` or `-shm` Files:** Deleting `-wal` destroys uncommitted/uncheckpointed transactions and corrupts the database.
3. **Graceful Shutdown Checkpoint:** After all request handlers and workers have drained (Stage 4 of shutdown):
   ```rust
   let (busy, log, checkpointed): (i64, i64, i64) =
       sqlx::query_as("PRAGMA wal_checkpoint(TRUNCATE)")
           .fetch_one(&writer_pool)
           .await?;
   tracing::info!(busy, log, checkpointed, "sqlite WAL checkpoint finished");
   writer_pool.close().await;
   ```
   If `busy != 0`, log a warning — another connection/process still held an active snapshot.
