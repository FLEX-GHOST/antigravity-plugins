# Distributed Messaging (`franz-go` Kafka, NATS JetStream) & Zero-Downtime PostgreSQL Expand-Contract Migrations

Exa-verified production patterns for Go 1.24–1.27+ event-driven architectures and zero-downtime schema evolution.

---

## 1. Production Kafka in Go with `twmb/franz-go`

Prefer pure-Go **`github.com/twmb/franz-go/pkg/kgo`** over legacy `sarama` or cgo-bound `confluent-kafka-go`: zero cgo build friction, native cooperative sticky consumer-group rebalancing, automatic idempotent/transactional producer support, and zero-allocation fetch iteration.

### 1.1 Safe At-Least-Once Consumer Loop (Commit AFTER Durable Processing)

NEVER enable blind auto-commit before processing finishes (crashes lose uncommitted in-flight work!). Use `kgo.DisableAutoCommit()` (or `kgo.AutoCommitMarks()` marking records strictly *after* durable DB/sink write):

```go
cl, err := kgo.NewClient(
    kgo.SeedBrokers(cfg.Brokers...),
    kgo.ConsumerGroup(cfg.GroupID),
    kgo.ConsumeTopics(cfg.Topic),
    kgo.DisableAutoCommit(),
    kgo.BlockRebalanceOnPoll(),
)
if err != nil {
    return fmt.Errorf("init kafka client: %w", err)
}
defer cl.Close()

for {
    fetches := cl.PollFetches(ctx)
    if fetches.IsClientClosed() || ctx.Err() != nil {
        return ctx.Err()
    }
    if errs := fetches.Errors(); len(errs) > 0 {
        for _, fe := range errs {
            log.ErrorContext(ctx, "kafka fetch error", "topic", fe.Topic, "partition", fe.Partition, "err", fe.Err)
        }
        continue
    }

    var processErr error
    fetches.EachPartition(func(p kgo.FetchTopicPartition) {
        p.EachRecord(func(rec *kgo.Record) {
            if processErr != nil {
                return
            }
            if err := handler.Handle(ctx, rec); err != nil {
                processErr = err
            }
        })
    })
    if processErr != nil {
        cl.AllowRebalance()
        return processErr
    }
    if err := cl.CommitUncommittedOffsets(ctx); err != nil {
        cl.AllowRebalance()
        return fmt.Errorf("commit offsets: %w", err)
    }
    cl.AllowRebalance()
}
```

---

## 2. Production NATS JetStream in Go (`nats-io/nats.go/jetstream`)

Use the modern `github.com/nats-io/nats.go/jetstream` package (replacing legacy `nc.JetStream()`) with **Pull Consumers** (natural backpressure — workers pull only what they have capacity to process!) or ephemeral **`OrderedConsumer`** for strictly ordered projections.

### 2.1 Continuous Pull Consumer with Error Handler & Graceful Drain

```go
js, err := jetstream.New(nc)
if err != nil {
    return fmt.Errorf("init jetstream: %w", err)
}
cons, err := js.CreateOrUpdateConsumer(ctx, "ORDERS", jetstream.ConsumerConfig{
    Durable:       "orders-worker",
    AckPolicy:     jetstream.AckExplicitPolicy,
    AckWait:       30 * time.Second,
    MaxDeliver:    8,
    MaxAckPending: 256, // Hard backpressure bound!
})
if err != nil {
    return fmt.Errorf("create consumer: %w", err)
}

cc, err := cons.Consume(func(msg jetstream.Msg) {
    if err := processOrder(ctx, msg.Data()); err != nil {
        _ = msg.NakWithDelay(2 * time.Second)
        return
    }
    _ = msg.Ack()
}, jetstream.ConsumeErrHandler(func(_ jetstream.ConsumeContext, err error) {
    log.WarnContext(ctx, "jetstream consume error", "err", err)
}))
if err != nil {
    return fmt.Errorf("start consume: %w", err)
}

<-ctx.Done()
cc.Drain() // Finishes in-flight messages cleanly before process exit
```

- Always set `MaxAckPending` and `AckWait` explicitly; use `msg.InProgress()` heartbeats for long-running jobs or `msg.Term()` for non-retryable poison pills so bad payloads never spin forever.

---

## 3. Zero-Downtime PostgreSQL Expand-Contract Migrations

During rolling deployments, **both the old binary (v1) and new binary (v2) execute concurrently against the exact same database schema**. Any destructive DDL (`RENAME COLUMN`, `DROP COLUMN`, `ALTER COLUMN TYPE`, non-concurrent `CREATE INDEX`) causes immediate production outages or table-wide `ACCESS EXCLUSIVE` lock queues!

### 3.1 The Six-Phase Expand-Contract Protocol

| Phase | Schema / Deploy Action | Rollback Safety |
| :--- | :--- | :--- |
| **1. Expand** | Add nullable new column/table (no heavy table rewrite). | 100% safe — old code ignores new column |
| **2. Dual-Write** | Deploy code writing BOTH old and new columns (`COALESCE` reads). | 100% safe — old column remains current |
| **3. Chunked Backfill** | Run a **separate resumable background job** (NOT inside deploy migration!) copying `500–1,000` rows per short transaction with brief sleep between chunks (`WHERE new_col IS NULL LIMIT 1000`). | Pausable & resumable without WAL/vacuum storms |
| **4. Validate & Index** | Add `CREATE INDEX CONCURRENTLY` (outside transaction!) and `ADD CONSTRAINT ... NOT VALID` → `VALIDATE CONSTRAINT`. | Non-blocking (`SHARE UPDATE EXCLUSIVE`) |
| **5. Read New + Stop Old Write** | Switch reads to new column, then deploy code stopping writes to old column. | Verify 0 diff rows before final drop |
| **6. Contract** | Drop old column/table only after 100% of old pods are retired. | Clean final schema |

### 3.2 Mandatory PostgreSQL Lock-Safety Guardrails

```sql
-- ALWAYS cap lock wait time so a blocked DDL fails fast instead of queueing every web request behind it!
SET lock_timeout = '2s';
SET statement_timeout = '10s';

-- GOOD: Non-blocking index build (MUST execute OUTSIDE BEGIN/COMMIT transaction!)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_tenant_created
    ON orders (tenant_id, created_at DESC);

-- GOOD: Attach UNIQUE constraint using already-built concurrent index (millisecond metadata lock)
ALTER TABLE orders ADD CONSTRAINT uq_orders_idem UNIQUE USING INDEX idx_orders_idem_unique;

-- GOOD: Two-phase NOT NULL / CHECK constraint (no full-table ACCESS EXCLUSIVE scan!)
ALTER TABLE orders ADD CONSTRAINT chk_amount_pos CHECK (amount > 0) NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT chk_amount_pos; -- SHARE UPDATE EXCLUSIVE only!
```

**Strictly Forbidden in Live Zero-Downtime Migrations:**
- `CREATE INDEX` without `CONCURRENTLY` on tables with active traffic.
- `ALTER TABLE ... RENAME COLUMN` or `DROP COLUMN` in the same deploy that changes application queries.
- Massive single-statement `UPDATE big_table SET ...` backfills (holds row locks across millions of rows, bloats WAL/replication lag, and starves autovacuum).
