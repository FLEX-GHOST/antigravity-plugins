# Crash-Safe Atomic Linux File Writes, FD Hygiene & SQL Migrations

## 1. Crash-Safe Atomic File Replacement

Never use `os.WriteFile(path, data, perm)` for state files or configs that must survive a crash or power loss — `os.WriteFile` truncates in place and does not fsync.

Follow the 5-step Linux durability sequence:
1. Create temp file in the **same directory** (`os.CreateTemp(dir, ".tmp-*")`) so `os.Rename` stays on the same filesystem mount (atomic, never `EXDEV`).
2. Write data, set exact permissions (`0o600` for sensitive data), and call `tmp.Sync()`.
3. Close `tmp` and verify `Close()` returned `nil`!
4. `os.Rename(tmpPath, destPath)` (atomically swaps directory entry).
5. Open the parent directory and call `dirFile.Sync()` so the directory entry survives power loss!

```go
func WriteFileAtomic(destPath string, data []byte, perm os.FileMode) (err error) {
    dir := filepath.Dir(destPath)
    tmp, err := os.CreateTemp(dir, ".atomic-*")
    if err != nil {
        return fmt.Errorf("create temp in %q: %w", dir, err)
    }
    tmpPath := tmp.Name()
    committed := false
    defer func() {
        if !committed {
            _ = os.Remove(tmpPath)
        }
    }()

    if _, err = tmp.Write(data); err != nil {
        _ = tmp.Close()
        return fmt.Errorf("write temp: %w", err)
    }
    if err = tmp.Chmod(perm); err != nil {
        _ = tmp.Close()
        return fmt.Errorf("chmod temp: %w", err)
    }
    if err = tmp.Sync(); err != nil {
        _ = tmp.Close()
        return fmt.Errorf("fsync temp: %w", err)
    }
    if err = tmp.Close(); err != nil {
        return fmt.Errorf("close temp: %w", err)
    }
    if err = os.Rename(tmpPath, destPath); err != nil {
        return fmt.Errorf("rename %q -> %q: %w", tmpPath, destPath, err)
    }
    committed = true

    d, err := os.Open(dir)
    if err != nil {
        return fmt.Errorf("open parent dir for fsync: %w", err)
    }
    defer func() { err = errors.Join(err, d.Close()) }()
    if err = d.Sync(); err != nil {
        return fmt.Errorf("fsync parent dir: %w", err)
    }
    return nil
}
```

## 2. File-Descriptor (FD) Hygiene & Per-Job Temp Isolation

- On Linux, `os.Remove` does **not** free disk or `tmpfs` space while any goroutine keeps an open `*os.File` (`(deleted)` inode).
- Close file handles **before** deleting per-job temp directories (`defer os.RemoveAll(jobDir)` registered *before* `defer f.Close()`, since Go `defer` runs LIFO!).
- Audit long-running services with `lsof -nP +L1` to guarantee zero lingering large `(deleted)` open files.

## 3. Database Schema Migrations

- Commit numbered, forward-only SQL migrations in `migrations/` (`goose` or `golang-migrate`, embeddable via `//go:embed migrations/*.sql`).
- Execute each migration inside a transaction where supported, never edit a shipped migration retroactively, and test migrations against a real database (`testcontainers-go` for Postgres, temp SQLite file for SQLite).
