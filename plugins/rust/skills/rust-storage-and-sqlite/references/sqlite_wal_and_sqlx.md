# SQLite `3.55.0` WAL Production Contract (`sqlx 0.9.1`, `rusqlite 0.44.0` & `libsql 0.10.0`)

## 1. Linked SQLite Version Check at Startup

SQLite versions `3.7.0` through `3.51.2` contained a subtle WAL-reset corruption bug under specific interrupted checkpoint conditions, and `3.52.0` was withdrawn upstream. As of December 2026, `rusqlite 0.44.0` bundles **SQLite `3.55.0`** (with `sqlx 0.9.1` and `libsql 0.10.0` as current stable bindings). Always log and verify at startup (never assume dynamically linked system SQLite matches wrapper versions):
```sql
SELECT sqlite_version();
```
Ensure linked/bundled SQLite is **`>= 3.51.3`** (never withdrawn `3.52.0`).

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

## 4. Preventing WAL Starvation, Planner Optimization (`PRAGMA optimize`) & Memory Bounds

1. **Drop Read Transactions & Streams Immediately:** A long-lived open read transaction or continuously overlapping readers pin the WAL snapshot and cause **checkpoint starvation** (auto-checkpoint triggers at `1,000` pages, but cannot reset the WAL until readers release; `PASSIVE`, `FULL`, `RESTART`, and `TRUNCATE` have distinct blocking/reset semantics!).
2. **Planner Optimization (`PRAGMA optimize` — official SQLite docs):** `PRAGMA optimize` is **NOT** a checkpoint or compaction command. Run **`PRAGMA optimize=0x10002`** once on opening long-lived connections, and run `PRAGMA optimize` periodically (e.g., daily / after schema migrations) or right before closing short-lived connections.
3. **Low-RAM Bounds (`LOOKASIDE`, `mmap_size`, `soft_heap_limit`, `release_memory`) & Inode Fast-Path:**
   - `SQLITE_CONFIG_LOOKASIDE` is a process-global startup default (set via `sqlite3_config` before first DB init and check `rc == SQLITE_OK`), whereas `SQLITE_DBCONFIG_LOOKASIDE` configures an individual connection — neither is a hot-swappable per-request PRAGMA.
   - `PRAGMA mmap_size = 0` disables memory-mapped I/O (changing it may not take effect while mappings are active). Never place WAL databases on NFS or network filesystems.
   - `sqlite3_soft_heap_limit64` is a **soft** library-wide SQLite hint, **not** a hard process-RSS cap and does not bound Rust heap allocations.
   - `sqlite3_release_memory(N)` requires SQLite compiled with `SQLITE_ENABLE_MEMORY_MANAGEMENT` (otherwise a no-op); pair with per-connection `PRAGMA shrink_memory` (`sqlite3_db_release_memory(db)`) for portable reclamation.
   - **Multi-Tenant Inode Migration Fast-Path:** Cache `(st_dev, st_ino)` for migrated DB files alongside `PRAGMA user_version` (never write `schema_version`) and a minimum file size check so warm re-hydration runs `0` DDL queries while deleted-and-recreated DB files automatically migrate cleanly! See [`multi_tenant_hyperscale_daemon_architecture.md`](../../rust-architecture-and-clean-code/references/multi_tenant_hyperscale_daemon_architecture.md).
4. **Never Manually Delete `-wal` or `-shm` Files:** Deleting `-wal` destroys uncommitted/uncheckpointed transactions and corrupts the database.
5. **Graceful Shutdown Checkpoint:** After all request handlers and workers have drained (Stage 4 of shutdown):
   ```rust
   let (busy, log, checkpointed): (i64, i64, i64) =
       sqlx::query_as("PRAGMA wal_checkpoint(TRUNCATE)")
           .fetch_one(&writer_pool)
           .await?;
   tracing::info!(busy, log, checkpointed, "sqlite WAL checkpoint finished");
   writer_pool.close().await;
   ```
   If `busy != 0`, log a warning — another connection/process still held an active snapshot.
