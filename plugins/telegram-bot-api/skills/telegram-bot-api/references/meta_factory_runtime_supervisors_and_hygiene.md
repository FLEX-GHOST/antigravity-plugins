# Meta-Factory Runtime Supervisors, Webhook Fencing, Token Uniqueness & Hygiene

> **Scope**: Battle-tested runtime supervision patterns for hyperscale multi-tenant Telegram Bot Factories: Dual-Lane `ResourceGovernor`, Webhook Activation-Time Fencing & Negative Token Hash DoS Shield, Cross-Factory Bot Token Uniqueness, Dynamic `MemAvailable` + `RLIMIT_NOFILE` LRU Eviction, Bounded Zero-Leak Dedup & Content-Fingerprint Edit Detection, Safe Startup Orphan Reconciliation, and Flood-Safe Broadcast Pacing.

---

## 1. Dual-Lane `ResourceGovernor` Priority Isolation (`TG-118`)

In a single-process multi-tenant factory serving thousands of groups, a sudden message flood in 20 active supergroups must NEVER freeze inline button presses (`callback_query`) or inline searches (`inline_query`) for admins and users in other bots.

- **Two Independent Bounded Semaphores**:
  - **Standard Update Lane (`DEFAULT_UPDATE_PERMITS = 512`)**: Bounds concurrent `message`, `edited_message`, `chat_member`, and media processing.
  - **Dedicated Interactive Lane (`DEFAULT_INTERACTIVE_PERMITS = 256`)**: Dedicated strictly to `callback_query` and `inline_query` so button taps bypass message bursts with sub-50ms responsiveness.
- **Zero Shared State Ownership**: The governor owns ONLY concurrency permits — NEVER Telegram clients, SQLite pools, or tenant identity.
- **Shared Worker Queue**: Bound the global dispatch queue (`GLOBAL_UPDATE_QUEUE_CAPACITY = 32768`, worker concurrency `(cpus * 128).clamp(512, 1024)`) — never spawn unbounded `tokio::spawn` tasks per raw HTTP packet.

---

## 2. Webhook Stale-Update Fencing & Negative Token-Hash Shield (`TG-119`, `TG-120`)

### A. Activation-Time Fencing (`FACTORY_ACTIVATION_TIMES`)

When a Tenant Factory is suspended (`is_active = 0`) and later renewed or re-enabled, Telegram may still deliver queued updates generated *before* reactivation (or retries still in flight).

1. Maintain two O(1) lock-free maps:
   - `INACTIVE_FACTORIES: FastDashSet<String>`
   - `FACTORY_ACTIVATION_TIMES: FastDashMap<String, i64>`
2. On `set_factory_active(factory_id, true)`:
   - Remove `factory_id` from `INACTIVE_FACTORIES`.
   - Record `FACTORY_ACTIVATION_TIMES.insert(factory_id, now_unix_secs)`.
3. On every incoming webhook update for a factory OR any child sub-bot belonging to `factory_id`:
   - Extract `upd_date` (message/callback/post Unix timestamp).
   - If `act_ts > 0 && upd_date > 0 && upd_date < act_ts`: **drop silently with `200 OK`**! Never replay stale pre-reactivation commands.

### B. Negative Token-Hash Cache (`NEGATIVE_TOKEN_HASH_CACHE`)

Deleted bots or external scanners hitting `/webhook/{unknown_hash}` can trigger a control-plane SQLite lookup per request if uncached.

1. Cache **confirmed** `Ok(None)` misses in `NEGATIVE_TOKEN_HASH_CACHE` for **60 seconds**, bounded strictly (`len > 1000` -> prune expired; `len > 2000` -> clear + `shrink_dashmap_if_bloated`).
2. **CRITICAL ZERO-POISONING INVARIANT (`TG-120`)**:
   - **NEVER** insert into `NEGATIVE_TOKEN_HASH_CACHE` when the database lookup returned `Err(e)` (transient SQLite busy / timeout)! Track a `db_error: bool` flag and cache ONLY confirmed non-existence.
   - **IMMEDIATELY** call `clear_negative_token_hash(&hash)` inside `register_bot_token_hash` / `register_bot_hash` when a deleted bot is re-installed!

---

## 3. Cross-Factory Bot Token Uniqueness & `getMe` Proof

What prevents User B in **Factory B** from submitting the exact same BotFather token already registered by User A in **Factory A** (hijacking webhooks or creating split-brain routing)?

1. **Cryptographic Token Verification (`getMe`)**:
   - Always call official Telegram `getMe` with the submitted token BEFORE persisting anything, extracting canonical `bot_user_id: i64` and `bot_username`.
2. **Global `bot_user_id UNIQUE` Across All Factories**:
   - Enforce `bot_user_id INTEGER NOT NULL UNIQUE` on `factory_tenants` AND check `meta_factories` (so a factory bot token can never be registered as a sub-bot or inside a second factory!).
   - Checking only `token_hash` is insufficient because BotFather's `/revoke` issues a new token with a different SHA-256 hash for the **same `bot_user_id`**! Always check `bot_user_id` as the canonical primary identity.
3. **Single-Flight Install Lock (`try_acquire_bot_install_lock(bot_user_id)`)**:
   - Acquire an atomic per-`bot_user_id` in-memory lock (60s TTL, released on completion) before running install transactions so concurrent button clicks or dual-factory submissions cannot race each other.
4. **Safe Token Rotation (`replace_tenant_token`)**:
   - Verify `getMe` returns the **exact same `bot_user_id`**, verify caller owns `(factory_id, tenant_id)`, call `unregister_bot_token_hash(&old_token)` + `deleteWebhook(&old_token)` (optional if revoked), encrypt new token with `factory_id` AAD, register new `token_hash`, and call `setWebhook` on the new token.

---

## 4. Dynamic `MemAvailable` + `RLIMIT_NOFILE` Hot LRU Eviction (`TG-117`)

Never hardcode a static `MAX_HOT_BOTS` constant that either OOMs a 1 GB VPS or wastes 90% of a 32 GB server:

```rust
// Read /proc/meminfo ("MemAvailable:", NEVER "MemFree:"!) + /proc/self/limits ("Max open files") asynchronously:
let ram_cap = (mem_available_kib.saturating_mul(3) / 4) / 140;  // 75% available RAM / ~140 KiB per hot bot
let fd_cap  = nofile_soft_limit.saturating_sub(512) / 4;       // Reserve 512 FDs; ~4 FDs per WAL bot DB
let hot_budget = ram_cap.min(fd_cap).max(16) as usize;
```

### TOCTOU-Safe Eviction Protocol (Central 30s Sweeper)

1. Use **`tokio::time::interval(Duration::from_secs(30))`** with **`MissedTickBehavior::Skip`** (`TG-115`).
2. **Exempt Active Subsystems**: Skip factory contexts, polling bots, and any sub-bot with active voice/music calls (`music.has_active_calls().await == true`).
3. **Sort by `last_activity_timestamp()`** and select excess candidates with `idle >= 60s` (`MIN_LRU_EVICTION_IDLE_SECS`).
4. **Double-Check Under `try_lock()`**:
   - Acquire `bot_load_lock.try_lock()` (if currently loading, skip!).
   - Re-check `fresh_now - cur.last_activity_timestamp() < 5` (if a webhook arrived in the last 5s, abort eviction!).
   - Re-check `has_active_calls()`.
   - Evict cleanly without aborting in-flight handlers (`evict_bot_context_no_abort`), then prune idle `bot_load_locks`.
5. **Cooperative Yielding & Dirty-Gated WAL Maintenance**:
   - Yield to the Tokio scheduler (`tokio::task::yield_now().await`) every 8 contexts so a 10,000-context sweep never causes tail-latency spikes.
   - Disconnect idle MTProto helpers (`disconnect_idle_mtproto(120)`) and unload idle `MusicManager`s (`unload_music_if_idle(120)`).
   - Run `PRAGMA wal_checkpoint(PASSIVE); PRAGMA shrink_memory;` ONLY on contexts where `ctx.take_db_dirty() == true` (zero wasted I/O on idle bots!).
   - Periodically (every 10 ticks = 5 min) call `sqlite3_release_memory()` and OS allocator trim (`malloc_trim(0)` / jemalloc `arena.ALL.purge`) inside `spawn_blocking`.

---

## 5. Bounded Zero-Leak Dedup & Content-Fingerprint Edit Detection

### A. Canonical Multi-Namespace Deduplication

Every global deduplication map MUST enforce a **hard entry cap + TTL retention + `shrink_dashmap_if_bloated`** inside the central 30s sweeper (`TG-120`):

| Namespace | Key Format | TTL | Hard Cap | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| Incoming messages | `{bot_id}:{bare_chat_id}:{message_id}` | 60s | 2,000 | Drops duplicate webhook retries (normalizes `-100...` supergroup IDs). |
| Edited messages | `e:{bot_id}:{bare_chat_id}:{message_id}:{edit_date}` | 60s | 2,000 | Distinct `e:` prefix prevents colliding with original incoming message entry! |
| Callback queries | `{bot_id}:{canonical_u64_query_id}` | 30s | 2,000 | Canonicalizes signed MTProto `i64` vs unsigned Bot API `u64` query IDs identically! |
| Outbound echo dedup | `hash(bot_id, bare_chat_id, reply_to, trimmed_text)` | 3s | 1,000 | Prevents duplicate identical bot replies within 3s burst windows. |
| Join requests / Kick guards | `{bot_id}:{bare_chat_id}:{user_id}` | 4s–60s | 2,048–5,000 | Prevents double-kicks and duplicate moderation alerts across parallel updates. |

### B. Content-Fingerprint Edit Tracking (`edit_fingerprint`)

Telegram delivers certain no-op events (such as emoji reactions or link-preview refreshes) through the `edited_message` update path. A naive "lock edits -> delete every `edited_message`" handler will **falsely delete messages when users react to them**!

- Record `(content_hash(media_tag, media_id, text), edit_ts, Instant::now())` scoped by `bot_scope` on every seen message (bounded to `1,000` entries, `900s` TTL).
- Treat an `edited_message` update as a genuine user edit **iff**:
  1. The message was previously seen in the fingerprint map (never delete an unseen pre-restart message!), AND
  2. `edit_ts > prev_ts` AND `current_fingerprint != prev_fingerprint`.

---

## 6. Safe Startup Orphan Directory Reconciler (`TG-116`)

Crash recovery or hard container kills can leave orphaned `factories/{fid}/sub_bots/{bot_id}/` directories on disk that no longer exist in `factory_tenants`.

- Run `reconcile_and_purge_orphaned_sub_bots(pool)` asynchronously once at startup:
  1. Load all valid `tenant_id` and `bot_user_id` forms (`bot_<id>` and `<id>`) from `factory_tenants`.
  2. **MANDATORY EMPTY-SET CIRCUIT BREAKER (`TG-116`)**:
     ```rust
     if active_bots.is_empty() {
         return; // NEVER purge disk if DB is empty or failed to read!
     }
     ```
  3. Scan `factories/*/sub_bots/*`: for any directory name not in `active_bots`, call `invalidate_migrated_db(&db_path)` BEFORE `tokio::fs::remove_dir_all(&path)`.

---

## 7. Flood-Safe Broadcast Pacing (Zero-Fallback, Exact-Error Handling)

When broadcasting to a sub-bot's isolated groups/users (`groups WHERE is_active = 1`) or a factory's scoped subscribers (`factory_notification_users_scoped WHERE factory_id = ?1`):

- **Single Canonical Delivery Path**: Use `forwardMessage` strictly when source `msg.is_forward()`, otherwise `copyMessage` (supports custom emojis, stickers, captions natively) — NEVER degrade formatting or fall back across methods.
- **Bounded 429 Backoff Only**: Retry strictly on HTTP `429` (`error_code == 429`), clamping `parameters.retry_after` to `1..30s` + `200ms` safety jitter for at most `3` attempts.
- **Immediate Terminal Abort on `400` / `403`**: On `can't parse entities` (`400`) or `bot was blocked` / `kicked` (`403`), abort that target cleanly without retrying.
- **Pinned Broadcasts**: Extract `result.message_id` from the successful response and invoke `pinChatMessage` through the exact same `429`-aware sender.
