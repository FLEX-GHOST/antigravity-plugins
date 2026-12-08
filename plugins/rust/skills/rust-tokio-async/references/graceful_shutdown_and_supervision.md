# 5-Stage Graceful Shutdown & Axum/Tokio Supervision

Graceful shutdown is a strict contract: stop accepting new work, notify long-lived handlers, drain in-flight operations under a single deadline, close downstream pools last, and escalate cleanly before systemd/Kubernetes sends `SIGKILL`.

## 1. Signal Registration (`SIGTERM` + `SIGINT`)

Register both `SignalKind::terminate()` and `SignalKind::interrupt()` at startup (dropping signal listeners does **not** restore OS default handlers):

```rust
use tokio::signal;

pub async fn shutdown_signal() -> Result<(), std::io::Error> {
    #[cfg(unix)]
    {
        let mut sigterm = signal::unix::signal(signal::unix::SignalKind::terminate())?;
        let mut sigint = signal::unix::signal(signal::unix::SignalKind::interrupt())?;
        tokio::select! {
            _ = sigterm.recv() => tracing::info!("received SIGTERM"),
            _ = sigint.recv() => tracing::info!("received SIGINT"),
        }
        Ok(())
    }
    #[cfg(not(unix))]
    {
        signal::ctrl_c().await?;
        tracing::info!("received Ctrl-C");
        Ok(())
    }
}
```

## 2. The 5-Stage Ordered Teardown Under One `timeout_at(deadline, ...)`

Release resources in **reverse dependency order** (never close the DB pool while HTTP handlers or workers are still draining!):

1. **Stop Admission:** Halt TCP listeners (`axum::serve(...).with_graceful_shutdown(...)`), queue consumers, and webhook admission.
2. **Broadcast Cancellation:** Call `shutdown_token.cancel()` (`tokio_util::sync::CancellationToken`). Child tokens cancel automatically.
3. **Drain Tracked Tasks:** Call `tracker.close();` then `tracker.wait().await` (`tokio_util::task::TaskTracker`) or drain `JoinSet::join_next().await` under the shared deadline.
4. **Reap Subprocesses & Flush Storage:** Explicitly `child.kill().await` lingering subprocesses, run `PRAGMA wal_checkpoint(TRUNCATE)` on SQLite, call `pool.close().await`, and flush telemetry before dropping `WorkerGuard`.
5. **Escalate at Deadline:** Log uncompleted subsystems and exit cleanly so systemd `TimeoutStopSec=` (set slightly above the internal drain deadline — e.g., internal `20s`, systemd `30s`) handles any unabortable `spawn_blocking` threads cleanly.

## 3. Axum 0.8+ SSE & WebSocket Shutdown Traps

Verified on `axum 0.8.9` / `tokio 1.54.1`:
- **SSE Trap:** `axum::serve(...).with_graceful_shutdown(...)` waits for every active HTTP connection task to finish. An open SSE stream never finishes on its own, causing shutdown to hang forever unless terminated via `.take_until(state.shutdown.cancelled_owned())`!
- **WebSocket Trap:** `WebSocketUpgrade::on_upgrade(...)` completes the HTTP 101 response and hands the socket to a detached task — `axum::serve` returns **immediately** without waiting for WebSockets unless wrapped in `state.tasks.track_future(...)`!

```rust
use axum::extract::ws::{CloseFrame, Message, WebSocket, WebSocketUpgrade};
use axum::extract::State;
use axum::response::sse::{Event, KeepAlive, Sse};
use axum::response::IntoResponse;
use futures_util::{stream, Stream, StreamExt};
use std::convert::Infallible;
use tokio_util::sync::CancellationToken;
use tokio_util::task::TaskTracker;

#[derive(Clone)]
pub struct AppState {
    pub shutdown: CancellationToken,
    pub tasks: TaskTracker,
}

pub async fn sse_events(
    State(state): State<AppState>,
) -> Sse<impl Stream<Item = Result<Event, Infallible>>> {
    let updates = stream::pending::<Result<Event, Infallible>>();
    Sse::new(updates.take_until(state.shutdown.cancelled_owned()))
        .keep_alive(KeepAlive::default())
}

pub async fn ws_handler(
    State(state): State<AppState>,
    upgrade: WebSocketUpgrade,
) -> impl IntoResponse {
    upgrade.on_upgrade(move |socket| {
        state.tasks.track_future(run_socket(socket, state.shutdown))
    })
}

async fn run_socket(mut socket: WebSocket, shutdown: CancellationToken) {
    tokio::select! {
        _ = shutdown.cancelled() => {
            let frame = CloseFrame {
                code: 1001,
                reason: "server shutting down".into(),
            };
            let _ = socket.send(Message::Close(Some(frame))).await;
        }
        msg = socket.recv() => {
            let _ = msg;
        }
    }
}
```

## 4. Supervising Task Panics (`JoinSet`)

Never fire-and-forget `tokio::spawn` for critical workers. Observe task completion and panics via `JoinSet`:

```rust
while let Some(res) = join_set.join_next().await {
    match res {
        Ok(Ok(())) => tracing::info!("worker exited cleanly"),
        Ok(Err(err)) => tracing::error!(%err, "worker returned error"),
        Err(join_err) if join_err.is_panic() => {
            tracing::error!("worker panicked; isolated from process crash");
        }
        Err(join_err) => tracing::warn!(%join_err, "worker cancelled"),
    }
}
```
