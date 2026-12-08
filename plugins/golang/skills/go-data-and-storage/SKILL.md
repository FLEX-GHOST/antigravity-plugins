---
name: go-data-and-storage
version: 4.0.0
description: >-
  Go durable storage & messaging: SQLite WAL split pools, pgx/v5 (Batch/CopyFrom) + sqlc, SKIP LOCKED queues, Expand-Contract DDL, singleflight, go-redis/v9, franz-go Kafka, and NATS JetStream.
license: MIT
---

# Go Data Access, SQLite WAL & Crash-Safe Storage

Corruption-proof SQLite WAL, high-throughput PostgreSQL `pgx/v5`, and durable Linux file I/O standards for Go services.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. SQLite WAL & Go Drivers** | `modernc.org/sqlite` vs `mattn/go-sqlite3` vs `ncruces/go-sqlite3`, per-connection DSN PRAGMAs, split `Read` (`query_only=1`, `MaxOpenConns(4)`) & `Write` (`_txlock=immediate`, `MaxOpenConns(1)`) pools, `busy_timeout` vs `ctx` deadline caveat, `SQLITE_BUSY` full-tx retry, shutdown `wal_checkpoint(TRUNCATE)`. | [`sqlite_wal_and_drivers.md`](references/sqlite_wal_and_drivers.md) |
| **2. PostgreSQL (`pgx/v5`) & `sqlc`** | `jackc/pgx/v5` (`pgxpool`), `pgx.CollectRows`, hand-written SQL + `sqlc` codegen, parameterized queries, transactional helper with serialization retry, UUIDv7 PKs, `rows.Close()` + `rows.Err()`, explicit pool bounds. | [`postgres_pgx_and_sqlc.md`](references/postgres_pgx_and_sqlc.md) |
| **3. Atomic File I/O & Migrations** | Crash-safe atomic Linux file writes (same-dir temp + `Sync()` + `Close()` + `Rename()` + **parent dir `Sync()`**), FD leak prevention, numbered SQL migrations (`goose` / `golang-migrate`). | [`atomic_files_and_migrations.md`](references/atomic_files_and_migrations.md) |
| **4. Redis, `singleflight` & Job Queues** | `golang.org/x/sync/singleflight` (`DoChan` + `WithoutCancel` + `Forget`), chunked `pgx.Batch` (~2.8× faster) & `CopyFrom`/`UNNEST`, `FOR UPDATE SKIP LOCKED` durable Postgres queues + lease reaper, `redis/go-redis/v9` pool sizing & `redis.NewScript` Lua atomicity. | [`redis_singleflight_and_job_queues.md`](references/redis_singleflight_and_job_queues.md) |
| **5. Kafka (`franz-go`), JetStream & Zero-Downtime DDL** | `twmb/franz-go` at-least-once consumer (`DisableAutoCommit` + `BlockRebalanceOnPoll`), `nats-io/nats.go/jetstream` PullConsumer (`MaxAckPending` + `ConsumeErrHandler` + `Drain`), and 6-phase PostgreSQL Expand-Contract migrations (`lock_timeout`, `CREATE INDEX CONCURRENTLY`, `NOT VALID` constraints). | [`distributed_messaging_and_zero_downtime_migrations.md`](references/distributed_messaging_and_zero_downtime_migrations.md) |

## 2. Non-Negotiable Data Laws

1. **Always Parameterize SQL (`$1` / `?`):** Never build queries with `fmt.Sprintf` or `+`; allowlist dynamic table/column/ORDER BY identifiers strictly in Go maps.
2. **Pass `ctx` to Every Query & Close `rows` + Check `rows.Err()`:** Use `pgx.CollectRows` where available so both happen automatically.
3. **SQLite WAL Split Pools + `_txlock=immediate`:** Never leave Go's default unlimited `*sql.DB` pool on SQLite (causes `SQLITE_BUSY_SNAPSHOT` and cross-handle checkpoint races / `SQLITE_NOTADB`). Put PRAGMAs in the **DSN** so every pooled connection inherits them.
4. **Short DB-Only Transactions:** Perform HTTP calls, JSON encoding, and heavy CPU work *before* `BeginTx` — never while holding a database write lock!
