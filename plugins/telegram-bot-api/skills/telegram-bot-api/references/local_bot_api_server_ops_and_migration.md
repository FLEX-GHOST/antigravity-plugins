# Local Bot API Server (`tdlib/telegram-bot-api`): Production Operations, Sharding & Zero-Loss Migration

Exa-verified operational reference grounded directly in `tdlib/telegram-bot-api` (`telegram-bot-api.cpp`) and official `core.telegram.org/bots/api` specifications.

---

## 1. Exact Verified Capabilities Unlocked by `--local` Mode

Running `telegram-bot-api` with `--local` unlocks capabilities unavailable on cloud `https://api.telegram.org`:
- **Download files with NO size limit** (vs `20 MB` on cloud).
- **Upload files up to `2,000 MB` (2 GB)** (vs `50 MB` on cloud).
- **Upload via local filesystem paths** using `file:///abs/path/to/file` URI scheme (zero HTTP multipart upload copy!).
- **`getFile` returns the absolute local filesystem path** directly in `result.file_path` (no HTTP download step needed — read directly from disk!).
- **HTTP, local IP, and arbitrary-port webhooks** (zero public TLS hop when co-located behind loopback/private VPC).
- **`max_webhook_connections` up to `100,000`** (default `100` in `--local` mode vs `40` otherwise).

> **CRITICAL WARNING:** Running a Local Bot API Server does **NOT** raise Telegram's MTProto flood limits (`429`/`420`). It eliminates cloud HTTP round-trip overhead (`< 0.3 ms` loopback) and removes file/webhook-connection ceilings, while still requiring full GCRA + FloodWait engineering!

---

## 2. Exact Verified CLI Flags (`telegram-bot-api.cpp`)

| Flag | Default | Purpose & Production Guidance |
| :--- | :---: | :--- |
| `--local` | off | Enables local mode (`2 GB` uploads, `file://`, local `file_path`, `100k` webhook connections) |
| `-p`, `--http-port` | `8081` | HTTP API listen port (accepts **HTTP only** — place Nginx/Envoy in front for external HTTPS!) |
| `--http-ip-address` | `0.0.0.0` | **Bind `127.0.0.1` or private VPC IP** in production so unauthenticated Bot API port is never exposed publicly! |
| `-s`, `--http-stat-port` | `0` (off) | Dedicated statistics HTTP endpoint (scrape for active bots, memory, queue depth, request rates) |
| `--http-stat-ip-address` | `0.0.0.0` | **Bind `127.0.0.1`** so internal server metrics stay loopback-only |
| `-d`, `--dir` | `./` | Server working directory (stores per-bot `<bot_user_id>/` SQLite/binlog & downloaded files) |
| `-f`, `--files-dir` | same as `--dir` | Separate directory for auxiliary/downloaded files (put on dedicated high-IOPS volume for easy quota/cleanup!) |
| `-t`, `--temp-dir` | same as `--dir` | Directory for HTTP server temporary files (mount on fast SSD or sized `tmpfs`) |
| `--max-webhook-connections` | `40` (`100` local) | Default `max_connections` per bot when not overridden in `setWebhook` |
| `--filter=<rem>/<mod>` | none | Horizontal shard filter: serves ONLY bots matching `bot_user_id % modulo == remainder` (`0 <= rem < mod`) |
| `-l`, `--log` | stdout | Log file path |
| `-v`, `--verbosity` | `0` | File/stderr verbosity (`0` fatal, `1` errors, `2` warnings — avoid `>= 4` in prod due to disk burn) |
| `--log-max-file-size` | `2000000000` | Rotate log file before reaching `2 GB` (lower to e.g. `104857600` = `100 MB` on small disks!) |
| `--proxy` | none | Outgoing HTTP proxy for webhook delivery |

---

## 3. Handling `getFile` Safely Across Cloud vs `--local` Mode

A common migration bug breaks file downloads immediately after switching to `--local`:
- On **cloud `api.telegram.org`**, `getFile` returns a relative path (`photos/file_12.jpg`), fetched via `GET https://api.telegram.org/file/bot<token>/<file_path>`.
- On **`--local`**, `getFile` returns an **absolute local filesystem path** (`/var/lib/tg-bot-api/<bot_id>/photos/file_12.jpg`)! Concatenating it onto `https://api.telegram.org/file/bot...` fails with HTTP 404!

**Mandatory Dual-Mode Pattern:**
```rust
pub async fn read_telegram_file(
    http: &reqwest::Client,
    bot_token: &str,
    file_path: &str,
    local_files_root: Option<&cap_std::fs::Dir>,
) -> anyhow::Result<Vec<u8>> {
    if file_path.starts_with('/') {
        // `--local` mode: validate containment under configured files root before reading!
        let Some(root) = local_files_root else {
            anyhow::bail!("received absolute local file_path without configured local_files_root");
        };
        let rel = file_path.trim_start_matches('/');
        // Strip root prefix and open safely via cap-std / os.Root (prevents traversal!)
        return read_contained_file(root, rel).await;
    }
    let url = telegram_file_url(bot_token, file_path);
    stream_bounded_bytes(http, &url, MAX_FILE_BYTES).await
}
```

---

## 4. Exact Zero-Loss Migration Checklists

### 4.1 Migrating from Cloud `api.telegram.org` → Local Bot API Server
1. Call `POST https://api.telegram.org/bot<TOKEN>/logOut` on the cloud server first (guarantees clean handoff of pending updates; note Telegram enforces a **10-minute cooldown** before the same token can log back into cloud `api.telegram.org`).
2. Switch the bot's base URL to `http://127.0.0.1:8081` (or your sharded upstream).
3. Re-register `setWebhook` (can now use local HTTP/IP and higher `max_connections`) and confirm `getFile` handles absolute local paths.

### 4.2 Migrating Local Server A → Local Server B (ZERO Update Loss)
Never log the same bot token into two Local Bot API servers simultaneously (causes unpredictable update loss!). Official zero-loss transfer sequence:
1. Call `deleteWebhook` (`drop_pending_updates: false`) on Server A.
2. Call `close` on Server A to flush and close the bot's TDLib instance cleanly.
3. Copy/move the bot's exact subdirectory `<working_dir>/<bot_user_id>/` from Server A to Server B's `<working_dir>/` (preserving file ownership & permissions).
4. Point bot traffic to Server B and call `setWebhook` — pending updates resume seamlessly!

---

## 5. Production Disk Hygiene & Sharded Cluster Operations

- **Media & Temp Sweeper:** `telegram-bot-api --local` writes every downloaded/uploaded file under `--files-dir` / `--dir/<bot_id>/` and does **not** auto-delete old media! Run a periodic disk reaper removing processed files older than your retention window (e.g. `> 24h`) while never deleting active TDLib SQLite DB/binlog files (`td.binlog*`, `db.sqlite*`).
- **Shard Routing with `--filter`:** Launch `N` instances (`--filter=0/4` through `--filter=3/4` on ports `8081..8084`) behind Nginx/Envoy/app router computing `bot_numeric_id % N` so every bot stays strictly pinned to ONE Local Bot API instance (zero session conflicts, linear CPU/memory scaling!).
- **Strict Loopback Binding + Stats Monitoring:** Always pass `--http-ip-address=127.0.0.1 --http-stat-ip-address=127.0.0.1 --http-stat-port=8082` and scrape `http://127.0.0.1:8082/` from Prometheus/alerting.
