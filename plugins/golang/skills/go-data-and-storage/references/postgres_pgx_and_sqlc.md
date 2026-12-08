# PostgreSQL (`jackc/pgx/v5`) & `sqlc` Production Patterns

## 1. Driver & Query Architecture

- **PostgreSQL Driver:** Use **`github.com/jackc/pgx/v5/pgxpool`** for new services (native PostgreSQL binary protocol, lower allocations, `pgx.CollectRows`, batching, listen/notify). Reserve `database/sql` for driver-neutral libraries or SQLite.
- **Hand-Written SQL + `sqlc`:** Write explicit SQL queries and generate zero-reflection, compile-time type-safe Go with `sqlc`. Avoid heavy runtime ORMs (hidden N+1 queries, unexpected reflections, mass-assignment pitfalls). If genuinely dynamic filters are required, use a lightweight query builder (`squirrel`) with strict identifier allowlists.
- **Domain Isolation:** Keep `pgtype.*` and SQL scanner structs strictly inside the `internal/postgres` repository package; translate into pure domain structs and domain sentinel errors (`ErrNotFound`, `ErrConflict`) at the boundary.
- **UUIDv7 Primary Keys:** Generate time-ordered UUIDv7 IDs in Go (or PostgreSQL 18 `uuidv7()`) stored as native `uuid` columns for B-tree index locality without sequential ID enumeration.

## 2. Explicit Pool Bounds & `pgx.CollectRows`

Always configure explicit pool limits rather than relying on defaults:

```go
cfg, err := pgxpool.ParseConfig(dsn)
if err != nil {
    return nil, fmt.Errorf("parse pg dsn: %w", err)
}
cfg.MaxConns = 25
cfg.MinConns = 4
cfg.MaxConnLifetime = 30 * time.Minute
cfg.MaxConnIdleTime = 5 * time.Minute
cfg.HealthCheckPeriod = 1 * time.Minute

pool, err := pgxpool.NewWithConfig(ctx, cfg)
```

Use `pgx.CollectRows` / `pgx.CollectOneRow` so `rows.Close()` and `rows.Err()` are handled reliably every time:

```go
rows, err := pool.Query(ctx, "SELECT id, email, created_at FROM users WHERE tenant_id = $1 LIMIT $2", tenantID, limit)
if err != nil {
    return nil, fmt.Errorf("query tenant users: %w", err)
}
users, err := pgx.CollectRows(rows, pgx.RowToStructByName[userRow])
if err != nil {
    return nil, fmt.Errorf("collect tenant users: %w", err)
}
```

## 3. Centralized Transaction Helper With Serialization Retry

Wrap multi-statement writes in one reusable helper that handles `Rollback`, `Commit`, panic safety, and PostgreSQL serialization/deadlock retries (`40001` / `40P01`):

```go
func WithTx(ctx context.Context, pool *pgxpool.Pool, opts pgx.TxOptions, fn func(pgx.Tx) error) (err error) {
    tx, err := pool.BeginTx(ctx, opts)
    if err != nil {
        return fmt.Errorf("begin tx: %w", err)
    }
    defer func() {
        if p := recover(); p != nil {
            _ = tx.Rollback(ctx)
            panic(p)
        }
        if err != nil {
            _ = tx.Rollback(ctx)
        }
    }()

    if err = fn(tx); err != nil {
        return err
    }
    if err = tx.Commit(ctx); err != nil {
        return fmt.Errorf("commit tx: %w", err)
    }
    return nil
}
```
