# 10-Day Inactive Free-Bot Reclamation & Zero-Write-Amplification Activity Engine

> **Scope**: Production architecture for reclaiming inactive free-tier sub-bots in a hyperscale multi-tenant Telegram Meta-Factory (8-day 48h warning -> 9-day 24h final warning -> 10-day anti-race deletion) with zero SQLite write amplification on hot message paths, zero idle `bot.db` opens during sweeps, strict paid/grace exemptions, and parent-factory-token white-label notification isolation.

---

## 1. Why Naive Idle Tracking Breaks Hyperscale Bot Factories

Two anti-patterns immediately collapse multi-tenant Telegram factories at 1,000–100,000+ bots:

1. **Per-Message Control-Plane Writes (`TG-110`)**:
   - Executing `UPDATE factory_tenants SET last_command_at = ?1 WHERE tenant_id = ?2` on every incoming chat message turns every group message into a contended single-writer SQLite WAL write on `platform.db`, causing 5-second stalls and SSD write exhaustion.
2. **O(N) Idle `bot.db` Sweeps (`TG-113`)**:
   - Iterating over all 50,000 `factory_tenants` rows every 5 minutes and opening each bot's individual `bot.db` to check `last_command_at` exhausts `RLIMIT_NOFILE`, blows out Linux page cache / RSS, and wakes idle databases unnecessarily.

---

## 2. Two-Tier Zero-Write-Amplification Activity Heartbeat

Decouple hot-path activity recording from control-plane persistence using a 60-second RAM throttle and a single batched `BEGIN IMMEDIATE` flush:

### Tier A — Hot-Path RAM Coalescing (`record_command_activity_mem`)

Triggered strictly on real bot command/interaction processing (never on background ticks or passive group noise):

```rust
static TENANT_LAST_COMMAND_AT: OnceLock<FastDashMap<String, i64>> = OnceLock::new();
static DIRTY_COMMAND_ACTIVITY: OnceLock<FastDashMap<String, i64>> = OnceLock::new();
const COMMAND_ACTIVITY_PERSIST_INTERVAL_SECS: i64 = 60;

/// Returns `true` at most once per 60 seconds per bot to throttle per-bot DB writes,
/// while always updating DIRTY_COMMAND_ACTIVITY in RAM with monotonic max(ts).
pub fn record_command_activity_mem(bot_id: &str, now_ts: i64) -> bool {
    let last = tenant_last_command_map().get(bot_id).map(|v| *v.value()).unwrap_or(0);
    let should_persist = now_ts.saturating_sub(last) >= COMMAND_ACTIVITY_PERSIST_INTERVAL_SECS;
    if should_persist {
        tenant_last_command_map().insert(bot_id.to_string(), now_ts);
    }
    dirty_command_activity_map()
        .entry(bot_id.to_string())
        .and_modify(|ts| if now_ts > *ts { *ts = now_ts; })
        .or_insert(now_ts);
    should_persist
}
```

- When `record_command_activity_mem` returns `true` (at most 1x/minute per active bot), persist `BOT_LAST_COMMAND_SETTING` in the already-open sub-bot `bot.db` and clear `TENANT_IDLE_WARN_STAGE_SETTING`.
- On bot deletion/offboarding, ALWAYS call `clear_command_activity_mem(bot_id)` and `shrink_dashmap_if_bloated` so deleted tenant IDs never leak RAM.

### Tier B — Batched Control-Plane Flush (`flush_tenant_command_activity_batch`)

At the top of every 5-minute sweeper tick (300s), drain `DIRTY_COMMAND_ACTIVITY` in **one** `BEGIN IMMEDIATE` transaction:

```sql
-- Executed inside ONE BEGIN IMMEDIATE transaction for all active bots in the last 5 minutes:
UPDATE factory_tenants
SET last_command_at = CASE WHEN ?1 > last_command_at THEN ?1 ELSE last_command_at END,
    idle_warn_stage = CASE WHEN ?1 > last_command_at THEN 0 ELSE idle_warn_stage END
WHERE tenant_id = ?2;
```

- **Automatic Warning Reset**: Any single command immediately resets `idle_warn_stage = 0` monotonically (`?1 > last_command_at`), preventing stale Day-8/Day-9 states from carrying over into a future idle stretch!
- **Monotonic Protection**: Out-of-order timestamps can never regress `last_command_at` backwards.

---

## 3. Zero-Idle-DB-Open Keyset Indexing & Legacy Backfill

Add two columns and a composite covering index directly on `factory_tenants` in `platform.db`:

```sql
ALTER TABLE factory_tenants ADD COLUMN last_command_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE factory_tenants ADD COLUMN idle_warn_stage INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_factory_tenants_idle
  ON factory_tenants(last_command_at, tenant_id);
```

### Keyset Sweep Query (O(due candidates), ZERO `bot.db` Opens for Active Bots!)

Always include `factory_id` in the selected projection so warning and deletion notices route through the **owning parent factory's bot token**!

```sql
SELECT tenant_id, factory_id, bot_user_id, bot_username, owner_id,
       token_ciphertext, db_path, data_dir, last_command_at, idle_warn_stage
FROM factory_tenants
WHERE last_command_at > 0
  AND last_command_at <= ?1                 -- warn_cutoff_ts = now - (8 * 86400)
  AND (last_command_at, tenant_id) > (?2, ?3)
ORDER BY last_command_at ASC, tenant_id ASC
LIMIT 200;
```

- **50ms Inter-Batch Yield**: Sleep `50ms` between batches of `200` so background sweeping never starves webhook latency.
- **One-Time Legacy Backfill (`last_command_at = 0`)**:
  - Query `WHERE last_command_at = 0 AND tenant_id > ?1 ORDER BY tenant_id ASC LIMIT 200` (20ms pacing).
  - Paid bots immediately stamp `(now, 0)` without opening `bot.db`.
  - Free legacy bots read `BOT_LAST_COMMAND_SETTING` (defaulting to `now` if missing — NEVER immediately deleting untracked bots!), run `PRAGMA shrink_memory;`, drop the DB handle, and persist `(last_command, warn_stage)` to `factory_tenants`.

---

## 4. Three-Stage Reclamation Timeline (Day 8 / Day 9 / Day 10) & Mandatory Exemptions

| Idle Elapsed (`now - last_command_at`) | Threshold (Default) | `idle_warn_stage` Transition | Action & Guarantees |
| :--- | :--- | :--- | :--- |
| **Paid / Grace Bot (Any Age)** | Exempt | Stay `0` | **100% EXEMPT**: Bots present in `factory_paid_subscriptions` (active OR inside 72h grace period!) are NEVER warned or reclaimed (`TG-111`). |
| **Clock Skew (`last_command_at > now`)** | Negative delta | No-op | Skip safely; never underflow or trigger false deletion on NTP adjustments. |
| **`< 8 days`** | `< 691,200 s` | `0` | Active/healthy free bot; excluded automatically by `idx_factory_tenants_idle`. |
| **Day 8 (48h Warning)** | `691,200 .. 777,600 s` | `< 8` -> `8` | Persist `idle_warn_stage = 8`, send **48-hour warning DM** to `tenant.owner_id` via **parent factory bot token** (`resolve_factory_subscription_context(tenant.factory_id)`), explaining that sending any command resets the timer. |
| **Day 9 (24h Final Warning)** | `777,600 .. 864,000 s` | `< 9` -> `9` | Persist `idle_warn_stage = 9`, send **final 24-hour warning DM** via **parent factory bot token**. |
| **Day 10 (Reclamation)** | `>= 864,000 s` | Delete | Run **4-Step Anti-Race Double-Check Barrier**, execute ordered graceful teardown, delete control-plane row + disk folder, and send final deletion confirmation via **parent factory bot token**. |

> **Per-Factory Configurable Policy**: In white-label Meta-Factories, allow each Tenant Factory to configure `idle_cleanup_enabled` and `idle_reclaim_days` (default `10`, warnings at `N - 2` and `N - 1`) in `factory_scoped_settings` so enterprise factories can opt out or customize retention independently.

---

## 5. Critical White-Label Isolation Rule for Idle Notifications (`TG-109`)

A subtle, high-impact bug in multi-factory architectures is invoking a global `send_factory_user_notification(owner_id, text)` helper that reads the **Primary Factory bot token** inside the idle sweeper!

**Why this breaks both isolation and deliverability:**
1. **White-Label Identity Leak**: A user who created a free bot inside **Tenant Factory B** suddenly receives a deletion warning from **Primary Factory A**.
2. **Guaranteed `403 Forbidden` Silent Failure**: In Telegram, a bot cannot DM a user who never pressed `/start` on that bot. Users of **Tenant Factory B** started Factory B — they never started Primary Factory A, so Primary Factory A's Day-8 and Day-9 warnings silently fail with `403`, and the user's bot vanishes on Day 10 without ever seeing a single warning!

**Canonical Fix**:
- Always select `factory_id` in `IdleTenantCheckRecord`.
- Resolve the sending token via `resolve_factory_subscription_context(pool, &tenant.factory_id)` -> send Day-8, Day-9, and Day-10 notices strictly through **parent factory `tenant.factory_id`'s own bot token** (with optional Day-8/Day-9 fallback to the sub-bot's own token if the user blocked the parent factory bot, classifying terminal `403` without infinite retries).

---

## 6. Four-Step Anti-Race Double-Check Barrier Before Deletion (`TG-111`, `TG-114`)

Never delete a free bot solely on the initial batch query result — a user could send a command or purchase a paid subscription in the exact millisecond between batch selection and deletion!

```text
Candidate reaches idle_seconds >= 10 days (864,000s):
  Step 1: Sleep 1s -> Re-check RAM `get_cached_command_activity_at(tenant_id)`.
          If cached_ts > tenant.last_command_at -> update DB (cached_ts, stage=0) & ABORT!
  Step 2: Open ONLY this single candidate's `bot.db` -> read `BOT_LAST_COMMAND_SETTING` ->
          execute `PRAGMA shrink_memory;` -> drop handle immediately.
          If latest_ts > tenant.last_command_at -> update DB (latest_ts, stage=0) & ABORT!
  Step 3: Fresh query against `factory_paid_subscriptions` (active + 72h grace).
          If bot was upgraded to Paid -> ABORT deletion immediately!
  Step 4: Safe Ordered Teardown (never delete files under live writers!):
          4a. `UPDATE factory_tenants SET status = 'stopped' WHERE tenant_id = ?1 AND factory_id = ?2;`
          4b. `unregister_bot_token_hash(&token)` + `deleteWebhook(drop_pending_updates = true)`.
          4c. `stop_worker_and_cleanup(tenant_id, data_dir)`:
              - Call `shutdown_and_evict_bot(tenant_id)`.
              - Poll `tenant_runtime_is_active(tenant_id)` with bounded 15s deadline (50ms sleep).
              - If still active past 15s -> LOG ERROR & ABORT (preserve data; retry next sweep!).
              - Remove `bot_load_lock`, invalidate migrated-DB cache, `rm -rf` confined tenant dir.
          4d. `DELETE FROM factory_tenants WHERE tenant_id = ?1 AND factory_id = ?2;`
          4e. `clear_command_activity_mem(tenant_id)`.
          4f. Send final deletion notice via parent factory's bot token.
```

---

## 7. Startup & Scheduling Discipline

- **Initial Boot Delay**: Delay the first idle cleanup sweep by **45 seconds** after process boot so startup route hydration and webhook pre-warming complete cleanly before maintenance runs.
- **Interval Policy**: Run every **300 seconds (5 minutes)** with `MissedTickBehavior::Skip` (`TG-115`) so slow ticks never stack back-to-back sweeps.
- **No Unbounded Parallelism**: Process deletions sequentially or with low bounded concurrency (`<= 4`) to keep disk I/O, SQLite locks, and Telegram `deleteWebhook` rate limits completely flat.
