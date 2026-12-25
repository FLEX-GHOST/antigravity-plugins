# Bounded Concurrency, Subprocesses, Retries & Rate Limiters

## 1. Admission Control & Semaphore-Gated `spawn_blocking`

Never spawn an unbounded task per incoming request or queue unbounded tasks waiting on a semaphore inside spawned futures. Acquire the permit **before** spawning heavy work (or media/crypto `spawn_blocking` jobs), and move `_permit` into the task so it releases only after cleanup completes:

```rust
use std::sync::Arc;
use tokio::sync::Semaphore;

pub async fn run_cpu_job(
    sem: &Arc<Semaphore>,
    payload: Vec<u8>,
) -> Result<Vec<u8>, ServiceError> {
    let permit = Arc::clone(sem)
        .acquire_owned()
        .await
        .map_err(|_| ServiceError::ShuttingDown)?;

    tokio::task::spawn_blocking(move || {
        let _permit = permit;
        compress_bytes(&payload)
    })
    .await
    .map_err(|e| ServiceError::TaskJoin(e.to_string()))?
}
```

- **Cooperative Yielding (`M-YIELD-POINTS`):** Tokio schedules in 128-tick cooperative budgets. In long CPU loops or multi-tenant sweepers without I/O, periodically call `tokio::task::yield_now().await` (e.g., every 8 tenants) so sibling tasks on the worker thread are not starved.
- **Task-Local Scope Propagation Across `tokio::spawn`:** Spawned tasks do **NOT** inherit `tokio::task_local!` values! Always read task-locals with safe `.try_with()` (never panicking `.with()` in shared library helpers) and propagate explicitly via `TENANT_SCOPE.scope(scope, fut)` when spawning background work. See [`multi_tenant_hyperscale_daemon_architecture.md`](../../rust-architecture-and-clean-code/references/multi_tenant_hyperscale_daemon_architecture.md).

## 2. Subprocess Safety (`ffmpeg`, `yt-dlp`, CLI Workers)

Remember: **`tokio::time::timeout(dur, child.wait())` does NOT kill the child process when it times out!**

Mandatory subprocess contract:
1. Build with `tokio::process::Command::new(bin)` + `.kill_on_drop(true)`.
2. On Unix, call `.process_group(0)` (so descendants share a killable process group; avoid orphan ffmpeg/python child trees) or isolate inside cgroups.
3. Pass explicit `.env(...)` / `.env_remove(...)` rather than mutating parent process env.
4. Drain piped `stdout` and `stderr` **concurrently** with hard byte caps (`AsyncReadExt::take(MAX_BYTES)`) to avoid OS pipe buffer deadlocks and OOM.
5. On timeout or `CancellationToken`, explicitly call `child.kill().await` and wait to reap zombies.

```rust
use std::process::Stdio;
use std::time::Duration;
use tokio::io::AsyncReadExt;
use tokio::process::Command;

const MAX_PIPE_BYTES: u64 = 1024 * 1024; // 1 MiB cap

pub async fn run_bounded_cmd(
    bin: &str,
    args: &[&str],
    timeout_dur: Duration,
) -> Result<(Vec<u8>, Vec<u8>), ServiceError> {
    let mut cmd = Command::new(bin);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    #[cfg(unix)]
    cmd.process_group(0);

    let mut child = cmd.spawn().map_err(ServiceError::Io)?;
    let mut stdout = child.stdout.take().ok_or(ServiceError::MissingPipe)?;
    let mut stderr = child.stderr.take().ok_or(ServiceError::MissingPipe)?;

    let out_task = tokio::spawn(async move {
        let mut buf = Vec::new();
        stdout.take(MAX_PIPE_BYTES).read_to_end(&mut buf).await.map(|_| buf)
    });
    let err_task = tokio::spawn(async move {
        let mut buf = Vec::new();
        stderr.take(MAX_PIPE_BYTES).read_to_end(&mut buf).await.map(|_| buf)
    });

    let status = match tokio::time::timeout(timeout_dur, child.wait()).await {
        Ok(res) => res.map_err(ServiceError::Io)?,
        Err(_) => {
            let _ = child.kill().await;
            let _ = child.wait().await;
            return Err(ServiceError::Timeout);
        }
    };

    let out = out_task.await.map_err(|e| ServiceError::TaskJoin(e.to_string()))?.map_err(ServiceError::Io)?;
    let err = err_task.await.map_err(|e| ServiceError::TaskJoin(e.to_string()))?.map_err(ServiceError::Io)?;
    if !status.success() {
        return Err(ServiceError::NonZeroExit { code: status.code(), stderr: err });
    }
    Ok((out, err))
}
```

## 3. Bounded Channels, Retries (`backon`), Caches (`moka`) & Rate Limits (`governor`)

- **Channels:** Always use `mpsc::channel(cap)` (backpressure via `.send().await`, or load-shedding via `.try_send()` -> HTTP 429). For `broadcast::channel(cap)`, explicitly handle `RecvError::Lagged(n)`. Use `watch::channel` for latest-value config/state propagation.
- **Retries (`backon`):**
  - **ALWAYS** attach `.when(|e| e.is_retryable())` — omitting `.when()` retries ALL errors including `400 Bad Request` and auth failures!
  - Wrap the entire retry future in `tokio::time::timeout(total_deadline, ...)` (`with_total_delay` bounds sleep intervals only, not attempt execution time; jitter is additive).
  - Retry strictly idempotent operations or attach idempotency keys.
- **Bounded Caches (`moka`):** Replace unbounded `HashMap`/`DashMap` session caches with `moka::future::Cache::builder().max_capacity(n).time_to_live(...).time_to_idle(...).build()` (or `.weigher(...)` for byte-weighted limits).
- **Keyed Rate Limiters (`governor`):** When using `RateLimiter::keyed` (`DashMap` backend), cap key cardinality and run periodic maintenance off the hot path (never while holding map guards):
  ```rust
  limiter.retain_recent();
  limiter.shrink_to_fit();
  ```
