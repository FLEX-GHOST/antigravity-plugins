# SQLite WAL Production Architecture in Go

## 1. Driver Selection Matrix

| Driver | CGO | Trade-off & Best Fit |
| :--- | :--- | :--- |
| **`modernc.org/sqlite`** (`driver: "sqlite"`) | **No** | Pure Go translation; seamless static cross-compilation (`CGO_ENABLED=0`); pin `modernc.org/libc` carefully; slightly slower on heavy CPU queries, parity on I/O-bound workloads. |
| **`github.com/mattn/go-sqlite3`** (`driver: "sqlite3"`) | **Yes** | Native C SQLite amalgamation; fastest CPU throughput & C extensions; requires C toolchain / libc target matching. |
| **`github.com/ncruces/go-sqlite3`** (`driver: "sqlite3"`) | **No** | Wasm-compiled SQLite; exposes low-level WAL/backup/VFS hooks; measure per-connection sandbox RAM; **requires `file:` URI prefix** for query params (`_txlock`) to parse! |

## 2. Why Unlimited `*sql.DB` Pools & One-Off PRAGMAs Fail

1. **`*sql.DB` defaults to unlimited open connections:** Under concurrent goroutines, multiple SQLite handles contend on WAL writes and auto-checkpoints (leading to `SQLITE_BUSY`, and in abrupt termination races, `SQLITE_NOTADB`).
2. **`foreign_keys`, `busy_timeout`, `synchronous` are connection-local:** Running a single `db.Exec("PRAGMA foreign_keys = ON")` only configures *one* pooled connection — newly opened connections silently have `foreign_keys = OFF`!
3. **Deferred `BEGIN` upgrades fail immediately with `SQLITE_BUSY_SNAPSHOT`:** Even with `busy_timeout=5000`, a deferred transaction that reads first and later tries `UPDATE` returns `SQLITE_BUSY` **instantly** without waiting if another writer committed!

## 3. Canonical Split Read/Write Pool Pattern (`modernc.org/sqlite`)

```go
package store

import (
    "context"
    "database/sql"
    "fmt"
    "net/url"

    _ "modernc.org/sqlite"
)

type SQLiteStore struct {
    Read  *sql.DB
    Write *sql.DB
}

func OpenSQLite(ctx context.Context, path string) (*SQLiteStore, error) {
    base := url.URL{Scheme: "file", Opaque: path}

    wq := url.Values{}
    wq.Add("_txlock", "immediate")
    wq.Add("_pragma", "journal_mode(WAL)")
    wq.Add("_pragma", "synchronous(NORMAL)")
    wq.Add("_pragma", "busy_timeout(5000)")
    wq.Add("_pragma", "foreign_keys(1)")
    wq.Add("_pragma", "wal_autocheckpoint(1000)")
    wq.Add("_pragma", "journal_size_limit(67108864)")
    wDSN := base
    wDSN.RawQuery = wq.Encode()

    writeDB, err := sql.Open("sqlite", wDSN.String())
    if err != nil {
        return nil, fmt.Errorf("open sqlite writer: %w", err)
    }
    writeDB.SetMaxOpenConns(1) // Serialize writes cleanly in Go
    writeDB.SetMaxIdleConns(1)

    // Verify WAL actually activated on the target filesystem/VFS
    var mode string
    if err := writeDB.QueryRowContext(ctx, "PRAGMA journal_mode").Scan(&mode); err != nil {
        _ = writeDB.Close()
        return nil, fmt.Errorf("verify journal_mode: %w", err)
    }
    if mode != "wal" {
        _ = writeDB.Close()
        return nil, fmt.Errorf("expected journal_mode=wal, got %q", mode)
    }

    rq := url.Values{}
    rq.Add("_pragma", "query_only(1)")
    rq.Add("_pragma", "busy_timeout(5000)")
    rq.Add("_pragma", "foreign_keys(1)")
    rDSN := base
    rDSN.RawQuery = rq.Encode()

    readDB, err := sql.Open("sqlite", rDSN.String())
    if err != nil {
        _ = writeDB.Close()
        return nil, fmt.Errorf("open sqlite reader: %w", err)
    }
    readDB.SetMaxOpenConns(4)
    readDB.SetMaxIdleConns(4)

    return &SQLiteStore{Read: readDB, Write: writeDB}, nil
}

func (s *SQLiteStore) Close(ctx context.Context) error {
    _, _ = s.Write.ExecContext(ctx, "PRAGMA wal_checkpoint(TRUNCATE)")
    rErr := s.Read.Close()
    wErr := s.Write.Close()
    if rErr != nil {
        return rErr
    }
    return wErr
}
```

## 4. `busy_timeout` vs `ctx` Deadline Caveat & Retries

- **Important:** In drivers like `modernc.org/sqlite`, SQLite's C/Go `busy_timeout` handler is **not** always preempted immediately by a shorter `context.WithTimeout` — keep `busy_timeout` below your shortest request deadline (e.g., `2000`–`5000` ms) and verify behavior in tests.
- If `SQLITE_BUSY` (code 5 / 517) still occurs (e.g., cross-process writer), roll back and retry the **entire** idempotent transaction with bounded exponential backoff + jitter (never retry one failing statement mid-transaction, and never retry constraint/syntax errors).
- Never manually delete `-wal` or `-shm` files; run `PRAGMA wal_checkpoint(TRUNCATE)` on graceful shutdown.
