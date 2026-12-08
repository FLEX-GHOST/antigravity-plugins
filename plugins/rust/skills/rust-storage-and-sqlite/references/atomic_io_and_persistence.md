# Buffered `tokio::fs`, Crash-Safe Atomic Linux Writes & FD Hygiene

## 1. Buffered `tokio::fs` Discipline

Every `tokio::fs::File::read` / `write` dispatches onto Tokio's blocking thread pool (`spawn_blocking`). Issuing thousands of small unbuffered reads/writes causes severe thread-pool scheduling overhead.

- Wrap `tokio::fs::File` in `tokio::io::BufReader` / `tokio::io::BufWriter`.
- **CRITICAL:** Dropping `tokio::io::BufWriter` **silently discards unflushed buffered bytes!** Always call `writer.flush().await?` explicitly, followed by `writer.get_ref().sync_all().await?` when crash durability is required.

```rust
use tokio::fs::File;
use tokio::io::{AsyncWriteExt, BufWriter};

pub async fn write_buffered_durable(path: &std::path::Path, chunks: &[&[u8]]) -> std::io::Result<()> {
    let file = File::create(path).await?;
    let mut writer = BufWriter::new(file);
    for chunk in chunks {
        writer.write_all(chunk).await?;
    }
    writer.flush().await?;
    writer.get_ref().sync_all().await?;
    Ok(())
}
```

## 2. Crash-Safe Atomic Linux State File Replacement

`std::fs::write` truncates the target file in place — a crash or power loss mid-write leaves a 0-byte or half-written corrupted file. Likewise, `NamedTempFile::persist` performs atomic `rename(2)` **without** calling `fsync(2)` on the file data or parent directory entry!

Execute durable atomic replacements inside `spawn_blocking`:
1. Create `NamedTempFile::new_in(parent)` (**same filesystem/mount** so `rename(2)` is atomic and never fails with `EXDEV`).
2. `write_all(data)?` and `flush()?`.
3. `temp.as_file().sync_all()?` (flushes file data & inode metadata to stable storage).
4. `temp.persist(parent.join(filename))?` (atomically replaces directory entry).
5. **Open and `sync_all()` the parent directory** (ensures the `rename(2)` directory entry itself survives power loss!):

```rust
use std::fs::File;
use std::io::Write;
use std::path::{Path, PathBuf};
use tempfile::NamedTempFile;

pub async fn atomic_write_durable(path: PathBuf, data: Vec<u8>) -> std::io::Result<()> {
    tokio::task::spawn_blocking(move || atomic_write_sync(&path, &data))
        .await
        .map_err(|e| std::io::Error::other(format!("spawn_blocking join error: {e}")))?
}

fn atomic_write_sync(path: &Path, data: &[u8]) -> std::io::Result<()> {
    let parent = path
        .parent()
        .ok_or_else(|| std::io::Error::other("target path has no parent directory"))?;
    let mut temp = NamedTempFile::new_in(parent)?;
    temp.write_all(data)?;
    temp.flush()?;
    temp.as_file().sync_all()?;
    temp.persist(path).map_err(|e| e.error)?;
    let dir = File::open(parent)?;
    dir.sync_all()?;
    Ok(())
}
```

## 3. File-Descriptor (FD) & Per-Job Temp Directory Hygiene

On Linux, unlinking a file (`remove_file` / `remove_dir_all`) does **not** release disk space or `tmpfs` RAM while any process holds an open file descriptor (`(deleted)` inode).

- Isolate temporary media downloads into per-job directories (`tempfile::TempDir::new_in(app_cache_dir)`).
- Explicitly drop/close `File` handles **before** removing the per-job directory.
- Pair per-job directories with a bounded startup/periodic TTL reaper using `File::lock` (Rust 1.89+) lease markers so orphaned failed jobs never accumulate gigabytes.
- Audit running daemons with `lsof -nP +L1` — zero large `(deleted)` open FDs should persist.
