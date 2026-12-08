---
name: rust-storage-and-sqlite
version: 3.5.0
description: >-
  Rust durable storage: buffered tokio::fs, atomic Linux fsync, SQLite WAL (>= 3.51.3 single-writer BEGIN IMMEDIATE), PostgreSQL sqlx (SKIP LOCKED/UNNEST), and Redis Lua pools.
license: MIT
---

# Rust Storage, SQLite WAL & Crash-Safe File I/O

Corruption-proof embedded database and Linux durability standards for Rust services.

## 1. Reference Manuals (Progressive Disclosure)

| Manual | Scope | File |
| :--- | :--- | :--- |
| **1. SQLite WAL & `sqlx`/`rusqlite`** | Startup `sqlite_version()` check (`>= 3.51.3`, avoiding 3.7.0–3.51.2 WAL-reset bug & withdrawn 3.52.0), per-connection PRAGMAs, single-writer `max_connections(1)` + `BEGIN IMMEDIATE`, read-tx drop discipline, shutdown `wal_checkpoint(TRUNCATE)`. | [`sqlite_wal_and_sqlx.md`](references/sqlite_wal_and_sqlx.md) |
| **2. Atomic File I/O & FD Hygiene** | Buffered `tokio::fs` (`BufReader`/`BufWriter` + mandatory `flush().await?` + `sync_all().await?`), Linux crash-safe atomic write pattern (`NamedTempFile::new_in` + file `sync_all` + `persist` + **parent dir `sync_all`**), per-job temp cleanup & zero `(deleted)` FD leaks. | [`atomic_io_and_persistence.md`](references/atomic_io_and_persistence.md) |
| **3. Postgres, Redis & Job Queues** | `sqlx::PgPoolOptions` bounds, PgBouncer `statement_cache_capacity(0)`, `FOR UPDATE SKIP LOCKED` durable queues, `ANY($1)` N+1 elimination, atomic Redis Lua scripts, and zero-downtime expand-and-contract migrations. | [`postgres_sqlx_redis_and_queues.md`](references/postgres_sqlx_redis_and_queues.md) |

## 2. Non-Negotiable Storage Invariants

1. **Audit Linked SQLite Version at Startup:** Log `SELECT sqlite_version();` and verify `>= 3.51.3` (or `3.44.6`/`3.50.7`, avoiding withdrawn `3.52.0`).
2. **Per-Connection PRAGMAs + Single Writer + `BEGIN IMMEDIATE`:** Apply `journal_mode=WAL`, `synchronous=NORMAL` (or `FULL`), `busy_timeout=5000`, `foreign_keys=ON`, `wal_autocheckpoint=1000`, `journal_size_limit=67108864` on **every** connection. Keep a single-writer pool (`max_connections(1)`) and open short DB-only write transactions with `BEGIN IMMEDIATE` (zero HTTP/subprocess/sleeps inside transactions).
3. **Never Delete `-wal`/`-shm` Manually:** Run `PRAGMA wal_checkpoint(TRUNCATE)` on shutdown and inspect `(busy, log, checkpointed)`.
4. **Flush `BufWriter` & Fsync Parent Directory:** Dropping a `tokio::io::BufWriter` discards unflushed bytes; `NamedTempFile::persist` alone does NOT fsync the file or its parent directory entry.
