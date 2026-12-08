# PostgreSQL (`sqlx`), Redis Pools & `FOR UPDATE SKIP LOCKED` Job Queues

## 1. Production `sqlx::PgPoolOptions` Configuration

Never ship `PgPool::connect(url)` with unbounded/default timeouts in production. Always bound connection count, acquisition deadline, idle reclamation, and connection lifetime:

```rust
use sqlx::postgres::{PgPool, PgPoolOptions};
use std::time::Duration;

pub async fn open_pg_pool(database_url: &str) -> Result<PgPool, sqlx::Error> {
    PgPoolOptions::new()
        .max_connections(25)
        .min_connections(4)
        .acquire_timeout(Duration::from_secs(5))   // fail fast under saturation instead of hanging 30s
        .idle_timeout(Duration::from_secs(300))
        .max_lifetime(Duration::from_secs(1800))   // recycle across PgBouncer / RDS failover
        .connect(database_url)
        .await
}
```
- **PgBouncer Transaction Pooling Caveat:** When running behind PgBouncer in `transaction` mode, set `.statement_cache_capacity(0)` on `PgConnectOptions` unless PgBouncer >= 1.21 protocol-level prepared statement pooling is explicitly enabled and verified.
- **Zero Pool Starvation:** Never hold a `sqlx::Transaction` or checked-out `PoolConnection` across outbound HTTP calls, sleeps, or heavy CPU tasks.

## 2. Concurrent-Safe PostgreSQL Job & Outbox Queue (`FOR UPDATE SKIP LOCKED`)

Claim pending rows across $N$ horizontal worker instances without lock contention or duplicate execution:

```sql
UPDATE jobs
SET status = 'processing',
    started_at = NOW(),
    attempts = attempts + 1
WHERE id = (
    SELECT id
    FROM jobs
    WHERE status = 'pending'
      AND scheduled_at <= NOW()
      AND attempts < max_attempts
    ORDER BY priority DESC, scheduled_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 1
)
RETURNING id, kind, payload, attempts, trace_context;
```
- Pair with a **stale-lease reaper** (`WHERE status = 'processing' AND started_at < NOW() - INTERVAL '5 minutes'`) so a hard-killed worker's in-flight job returns safely to `'pending'` (or `'parked'` if `attempts >= max_attempts`).
- **Prevent N+1 Queries:** Batch lookups via `WHERE id = ANY($1)` (binding `&[i64]`) instead of querying inside a `for` loop.

## 3. Redis Pools & Atomic Lua Discipline (`deadpool-redis` / `fred`)

- Configure explicit connection, read, and write timeouts on Redis clients; never let a stalled Redis socket freeze the Tokio runtime.
- Execute multi-step read-modify-write state transitions (rate limiters, FloodWait monotonic deadlines, idempotency locks) atomically via preloaded **Lua scripts (`EVALSHA`)** rather than `GET` -> compute -> `SET` round-trips.
- Always set bounded `EX` / `PX` TTLs on every cache, dedupe, and session key so Redis memory stays strictly capped.

## 4. Zero-Downtime Expand-and-Contract Migrations

Never run destructive `ALTER TABLE ... DROP COLUMN` or table-locking `ADD COLUMN ... DEFAULT` (on older engines) in a single deploy while old application pods still serve traffic:
1. **Expand:** Add new nullable column / new index with `CREATE INDEX CONCURRENTLY` (outside transaction).
2. **Backfill & Dual-Write:** Deploy code writing both old and new schemas; backfill in keyset-paginated batches (`WHERE id > $1 LIMIT 5000`) with small sleeps to avoid WAL/replication lag.
3. **Contract:** Once zero running instances read the legacy column, drop it in a follow-up migration.
