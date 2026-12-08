# Redis (`go-redis/v9`), `singleflight` Stampede Defense & PostgreSQL Job Queues (`pgx/v5`)

Production caching, batching, and durable queue engineering patterns for high-concurrency Go backend services.

---

## 1. `golang.org/x/sync/singleflight` Cache-Stampede Protection (and Its 3 Traps)

When a hot cache key expires under 10,000 RPS, unguarded handlers unleash 10,000 identical DB queries simultaneously (**thundering herd / cache stampede**). `singleflight.Group` coalesces concurrent in-flight lookups for the same key into **one** backend call.

### 1.1 The Three Classic `singleflight` Production Traps

1. **Trap 1 — Caller Context Cancellation Poisoning:** If Caller A initiates `g.Do(key, func() { return db.Get(ctxA, key) })` and Caller A disconnects 5 ms later, `ctxA` cancels and **fails all 500 coalesced callers** waiting on that flight!
   - **Fix:** Use `g.DoChan(key, ...)` with a **detached bounded context** (`context.WithTimeout(context.WithoutCancel(ctx), 3*time.Second)`), and let each individual caller `select` on its own `ctx.Done()` vs the shared result channel.
2. **Trap 2 — Error Caching / Thundering Retry:** If a transient error occurs, concurrent waiters all receive the error; if you also want subsequent requests to retry immediately, call `g.Forget(key)` on error (or inside a timer for slow flights).
3. **Trap 3 — Returning Mutable Pointers/Slices:** Every coalesced caller receives the **exact same pointer/slice reference**! Mutating it causes a data race (`-race` crash). Always return immutable structs or defensive clones.

### 1.2 Production-Safe `singleflight` Wrapper

```go
package cache

import (
    "context"
    "time"

    "golang.org/x/sync/singleflight"
)

type Loader[V any] struct {
    group         singleflight.Group
    sharedTimeout time.Duration
}

func NewLoader[V any](sharedTimeout time.Duration) *Loader[V] {
    return &Loader[V]{sharedTimeout: sharedTimeout}
}

func (l *Loader[V]) Do(ctx context.Context, key string, fn func(context.Context) (V, error)) (V, error) {
    var zero V
    ch := l.group.DoChan(key, func() (any, error) {
        // Detach from first caller's cancellation while keeping trace values & strict upper deadline.
        sharedCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), l.sharedTimeout)
        defer cancel()

        v, err := fn(sharedCtx)
        if err != nil {
            l.group.Forget(key) // Allow fresh retry on transient failure
            return zero, err
        }
        return v, nil
    })

    select {
    case <-ctx.Done():
        return zero, ctx.Err()
    case res := <-ch:
        if res.Err != nil {
            return zero, res.Err
        }
        return res.Val.(V), nil
    }
}
```

---

## 2. High-Throughput `pgx/v5` Batching (`pgx.Batch`, `UNNEST` & `CopyFrom`)

Sequential `for _, item := range items { pool.Exec(...) }` loops pay 1 full network RTT per row. Three production alternatives ranked by use case:

| Pattern | Best For | Measured Gain vs Loop | Key Constraint |
| :--- | :--- | :--- | :--- |
| **`pgx.Batch` (`SendBatch`)** | Mixed heterogeneous queries/updates in one RTT | **~2.8× faster**, **~78% fewer allocs** | Chunk at `500–1,000` ops per batch; always `defer br.Close()` and read all results |
| **`UNNEST($1::type[], ...)`** | Homogeneous bulk `INSERT ... ON CONFLICT DO UPDATE` | **5–15× faster**, single SQL plan | Keep arrays equal length; cap batch size (`1,000–5,000` rows) |
| **`pgx.CopyFrom`** | Append-only bulk ingestion (telemetry, imports) | **10–50× faster** (binary COPY protocol) | Cannot use `ON CONFLICT` directly (stage into temp table if upserting) |

### 2.1 Safe Chunked `pgx.Batch` Example

```go
func UpsertMetricsBatch(ctx context.Context, pool *pgxpool.Pool, rows []MetricRow) error {
    const chunkSize = 500
    const query = `
        INSERT INTO tenant_metrics (tenant_id, bucket_ts, count)
        VALUES ($1, $2, $3)
        ON CONFLICT (tenant_id, bucket_ts)
        DO UPDATE SET count = tenant_metrics.count + EXCLUDED.count`

    for start := 0; start < len(rows); start += chunkSize {
        end := min(start+chunkSize, len(rows))
        batch := &pgx.Batch{}
        for _, r := range rows[start:end] {
            batch.Queue(query, r.TenantID, r.BucketTS, r.Count)
        }
        br := pool.SendBatch(ctx, batch)
        for range end - start {
            if _, err := br.Exec(); err != nil {
                _ = br.Close()
                return fmt.Errorf("batch exec: %w", err)
            }
        }
        if err := br.Close(); err != nil {
            return fmt.Errorf("batch close: %w", err)
        }
    }
    return nil
}
```

---

## 3. Durable PostgreSQL Job Queues (`FOR UPDATE SKIP LOCKED`)

Before adding Kafka or RabbitMQ, evaluate a PostgreSQL-backed transactional queue: it gives **exact transactional consistency with business writes** (Transactional Outbox), zero dual-write drift, and comfortably sustains **5,000–15,000 jobs/sec** with `FOR UPDATE SKIP LOCKED`.

### 3.1 Production Queue Schema & Partial Index

```sql
CREATE TABLE jobs (
    id              BIGSERIAL PRIMARY KEY,
    queue           TEXT        NOT NULL,
    idempotency_key TEXT        UNIQUE,
    payload         JSONB       NOT NULL,
    status          TEXT        NOT NULL DEFAULT 'queued', -- queued | running | done | dead
    attempts        INT         NOT NULL DEFAULT 0,
    max_attempts    INT         NOT NULL DEFAULT 8,
    run_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    lease_until     TIMESTAMPTZ,
    traceparent     TEXT,
    last_error      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Compact partial index keeps hot queue scans sub-millisecond even with millions of archived rows.
CREATE INDEX idx_jobs_claimable
    ON jobs (queue, run_at, id)
    WHERE status = 'queued';

CREATE INDEX idx_jobs_expired_lease
    ON jobs (lease_until)
    WHERE status = 'running';
```

### 3.2 Atomic Lease-Claim Query (`FOR UPDATE SKIP LOCKED`)

```sql
WITH claimed AS (
    SELECT id
    FROM jobs
    WHERE queue = $1
      AND status = 'queued'
      AND run_at <= now()
    ORDER BY run_at ASC, id ASC
    FOR UPDATE SKIP LOCKED
    LIMIT $2
)
UPDATE jobs j
SET status      = 'running',
    attempts    = j.attempts + 1,
    lease_until = now() + ($3::int * interval '1 second')
FROM claimed
WHERE j.id = claimed.id
RETURNING j.id, j.payload, j.attempts, j.max_attempts, j.traceparent;
```

**Mandatory Operational Invariants:**
1. **Never hold a DB transaction open while executing the job!** Claim and commit in <5 ms (`status = 'running'`, `lease_until = now() + 60s`), run HTTP/I/O work outside DB locks, then execute a tiny completion `UPDATE`.
2. **Stale-Lease Reaper:** A periodic task (guarded by `pg_try_advisory_xact_lock(key)`) resets rows where `status = 'running' AND lease_until < now()` back to `queued` (or `dead` if `attempts >= max_attempts`).
3. **Low-Latency Wakeup:** Combine `LISTEN job_queue_wakeup` (non-durable hint) with a `1–2 s` fallback polling ticker so jobs start in <5 ms without losing notifications on disconnect.
4. **Trace Context Continuity:** Store the producer's W3C `traceparent` header in the `jobs` row and extract it into the worker's `context.Context` via `otel.GetTextMapPropagator().Extract(...)`.

---

## 4. Production `redis/go-redis/v9` Engineering

### 4.1 Explicit Pool & Timeout Configuration

Never rely on bare `redis.NewClient(&redis.Options{Addr: addr})` defaults in multi-tenant production:

```go
rdb := redis.NewClient(&redis.Options{
    Addr:            cfg.RedisAddr,
    Username:        cfg.RedisUser,
    Password:        cfg.RedisPass,
    PoolSize:        max(32, runtime.GOMAXPROCS(0)*8),
    MinIdleConns:    8,
    DialTimeout:     2 * time.Second,
    ReadTimeout:     1 * time.Second,
    WriteTimeout:    1 * time.Second,
    PoolTimeout:     1500 * time.Millisecond,
    ConnMaxIdleTime: 5 * time.Minute,
    MaxRetries:      2, // Keep small; never stack retries on top of caller retries
})
```

### 4.2 Atomic Lua Scripts (`redis.NewScript`), Pipelining & Anti-Patterns

- **Atomic multi-key mutations:** Always pre-define `var script = redis.NewScript(luaSrc)` at package/struct init and execute via `script.Run(ctx, rdb, keys, args...)` (`go-redis` sends `EVALSHA` and transparently falls back to `EVAL` on `NOSCRIPT`).
- **Ban `KEYS *` in production:** `KEYS` blocks single-threaded Redis for seconds on million-key instances! Use `rdb.Scan(ctx, cursor, pattern, 200)` strictly in offline admin tasks, or maintain explicit sorted sets / hashes.
- **Bounded Pipelining:** Chunk `rdb.Pipelined` to `<= 250–500` commands per round-trip to prevent memory spikes and head-of-line blocking on Redis's event loop.
- **Graceful Degradation:** Treat Redis as a **speed/coordination layer**, not a silent SPOF — put short timeouts (`1s`) and a circuit breaker around Redis cache lookups so Redis blips degrade cleanly to rate-limited DB reads instead of cascading 504 timeouts.
