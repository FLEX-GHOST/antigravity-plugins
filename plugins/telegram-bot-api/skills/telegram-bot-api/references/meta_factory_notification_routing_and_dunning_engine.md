# Multi-Factory Subscription Notification Routing & Dunning Engine

> **Scope**: Universal engineering blueprint for multi-tenant Telegram Meta-Factories ("Factory of Factories") governing near-expiry reminders, 72-hour grace-period alerts, final expiry/downgrade/stop transitions, Layer 1 B2B factory expiration, white-label sender-token isolation, transactional outbox idempotency, and permanent `403`/`400` unreachable-user handling.

---

## 1. Core Architectural Invariant: Parent-Factory White-Label Delivery

In a 3-Tier Meta-Factory (**Tier 0 Meta-Platform -> Tier 1 Tenant Factories -> Tier 2 Sub-Bots -> Tier 3 Chats**), every subscription alert must preserve **total brand, token, and recipient isolation**:

1. **Resolve Owning Factory Context First (`resolve_factory_subscription_context`)**:
   - Given a sub-bot `tenant_id`, look up its owning `factory_id` in `factory_tenants`.
   - Load the parent factory's record from `meta_factories` (`bot_token_ciphertext` decrypted with `factory_id` AAD, `owner_id`, `source_dev`) and its scoped administrators from `factory_admins_scoped WHERE factory_id = ?1`.
   - Build an immutable notification context:
     ```text
     FactorySubscriptionNotifyContext {
       factory_id:      String,       // Owning factory slug (e.g. "acme")
       factory_token:   SecretString, // Parent Tenant Factory bot token (NEVER Primary Factory token!)
       recipients:      Vec<i64>,     // Deduplicated: { meta_factories.owner_id } U factory_admins_scoped(factory_id)
       owner_id:        i64,          // Parent factory sovereign owner_id
       owner_username:  Option<String>,
       owner_btn_text:  String,       // Dynamic button label pointing to owning factory owner
     }
     ```
2. **Zero Cross-Factory Leakage Rule**:
   - If User `U` owns Paid Bot `B1` inside **Factory A** (`free_bots_enabled = false`) and Paid Bot `B2` inside **Factory B** (`free_bots_enabled = true`):
     - `B1` expiration alerts MUST dispatch exclusively from **Bot B1 / Factory A's bot token**, embed **Factory A's owner contact button**, notify ONLY **Factory A's owner & scoped admins**, and stop `B1` after 72h grace without touching `B2`.
     - `B2` expiration alerts MUST dispatch exclusively from **Bot B2 / Factory B's bot token**, embed **Factory B's owner contact button**, notify ONLY **Factory B's owner & scoped admins**, and downgrade `B2` to Free Tier after 72h grace.
   - A Meta-Platform operator or Primary Factory owner MUST NEVER receive child-factory sub-bot renewal alerts or have the Primary Factory token used as a delivery sender for child-factory tenants (`TG-108`).

---

## 2. Three-Stage Paid Sub-Bot Alert Pipeline (60s Supervisor Loop)

Run a single centralized background supervisor (`supervise_paid_subscription_reminders`) using `MissedTickBehavior::Skip` (60-second cadence) executing three deterministic SQL passes plus orphan cleanup:

| Stage | Window Condition | Idempotency Column | Delivery Sender | Recipients & Inline Action | Dynamic Policy Branch (`free_bots_enabled` scoped to `factory_id`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. T-24h Pre-Expiry Reminder** | `now < expires_at <= now + 86400` AND `reminder_sent_at IS NULL` | `reminder_sent_at = now` | **Sub-bot token** first; if `403`/unreachable -> **Parent Factory token** (same `factory_id`) | `subscription.developer_id` + owning Factory Owner profile/contact button | `true`: warns automatic downgrade to Free Tier; `false`: warns automatic bot stop |
| **2. T+0h Grace Period Start (72h)** | `now - 259200 < expires_at <= now` AND `COALESCE(grace_notified_at, 0) = 0` | `grace_notified_at = now` | **Bot Owner**: Sub-bot token first -> fallback to **Parent Factory token**. **Factory Staff**: **Parent Factory token** | **Bot Owner**: 72h grace warning + owning Factory Owner contact button. **Parent Factory Owner + `factory_admins_scoped`**: structured metadata + **1-click inline renewal markup** (`manage`, `1m`, `3m`, `details`) | Explicitly states 72-hour grace deadline and exact post-grace outcome (`Free Tier` vs `Auto-Stop`) |
| **3. T+72h Grace Expired Final Transition** | `expires_at <= now - 259200` | Atomic state finalization deletes `factory_paid_subscriptions` row | **Parent Factory token** (`sub_ctx.factory_token`) for BOTH Bot Owner & Factory Staff | **Bot Owner**: final downgrade or auto-stop notice + Factory Owner contact button. **Parent Factory Owner + `factory_admins_scoped`**: final status notice + **1-click renewal markup** | `true`: keeps bot running on Free Tier; `false`: sets `status = 'stopped'`, stops worker, evicts hot context, syncs route |

### Exact Finalization Sequence at T+72h (`finalize_expired_grace_subscription_state`)

Execute state mutation **before** emitting final notifications so any click on a renewal button observes consistent state:

1. **Snapshot Durable Add-Ons Before Deletion**:
   - Inside `BEGIN IMMEDIATE`, copy `COALESCE(p.music_allowed, 0)` onto `factory_tenants.music_allowed` so a future renewal retains granted add-ons automatically while ungranted bots stay `0` (`TG-094`).
2. **Delete Expired Paid Row**:
   - `DELETE FROM factory_paid_subscriptions WHERE tenant_id = ?1 AND factory_id = ?2;`
3. **Immediately Reconcile Live Runtime State**:
   - `suspend_sub_bot_runtime_music_on_expiry(tenant_id)`: flip live `AppContext` music gate to `false` without dropping durable DB flag.
   - `sync_bot_custom_rights_to_runtime(pool, tenant_id)`: refresh cached white-label custom rights so paid custom branding reverts cleanly to parent factory defaults.
4. **Branch Strictly on Parent Factory's Scoped `free_bots_enabled`**:
   - **`free_bots_enabled == false`**:
     - `UPDATE factory_tenants SET status = 'stopped' WHERE tenant_id = ?1 AND factory_id = ?2;`
     - Stop worker & evict hot `AppContext` (`shutdown_and_evict_bot`), sync in-memory route (`sync_single_tenant_route_checked`), and wake supervisor.
   - **`free_bots_enabled == true`**:
     - Sync in-memory route (`is_paid = false`) so paid-only features gate off immediately while free features remain live.

### Post-Pass Safety Cleanup (`cleanup_expired_paid_subscriptions`)

Only purge rows past `now - 259200` that already carry `grace_notified_at > 0` so a server outage cannot silently delete a subscription before its grace-period notice is processed.

---

## 3. Delivery Error Classification & Transactional Outbox Idempotency

A classic production failure in Telegram billing supervisors is marking `reminder_sent_at` **only on `ok == true`** while ignoring `403 Forbidden`: if a bot owner blocked the bot, the 60-second supervisor retries `sendMessage` 1,440 times per day until Telegram rate-limits the entire bot token!

### Deterministic Telegram Delivery Outcome Classification

| HTTP / API Response | Classification | Supervisor Action |
| :--- | :--- | :--- |
| `200 OK` (`ok: true`) | `DELIVERED` | Stamp `reminder_sent_at` / `grace_notified_at` (or mark outbox row `sent`). |
| `403 Forbidden` (`bot was blocked by the user`, `user is deactivated`, `bot can't initiate conversation`) | `PERMANENT_UNREACHABLE` | If tried with sub-bot token, attempt **once** via **parent factory bot token**. If still `403`, **stamp terminal undeliverable (`reminder_sent_at = -now` or `status = 'undeliverable_403'`)** and log — NEVER loop forever (`TG-112`)! |
| `400 Bad Request` (`chat not found`, `PEER_ID_INVALID`) | `PERMANENT_UNREACHABLE` | Same terminal stamp as `403`; do not retry. |
| `429 Too Many Requests` (`parameters.retry_after`) | `TRANSIENT_RATE_LIMIT` | Honor `retry_after` (clamped `1..30s` + `200ms` jitter), bound retries to max 3 attempts, and leave outbox row eligible for next cycle. |
| `5xx` / Network Timeout | `TRANSIENT_ERROR` | Bounded exponential retry (max 3 passes); abandon stale notices older than 7 days (`expire_at`). |

### Transactional Outbox Pattern (Multi-Worker / Restart-Safe)

For high-volume Meta-Factories or multi-worker deployments, persist outbound billing alerts inside the same `BEGIN IMMEDIATE` transaction that advances subscription state using a deterministic cycle key:

```sql
CREATE TABLE IF NOT EXISTS billing_notification_outbox (
  idempotency_key  TEXT PRIMARY KEY,   -- "notice:{factory_id}:{tenant_id}:{expires_at}:{stage}"
  factory_id       TEXT NOT NULL,
  tenant_id        TEXT NOT NULL,
  recipient_id     INTEGER NOT NULL,
  sender_kind      TEXT NOT NULL CHECK (sender_kind IN ('sub_bot', 'parent_factory')),
  payload_json     TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'pending', -- pending | sent | undeliverable_403 | expired
  attempts         INTEGER NOT NULL DEFAULT 0,
  next_attempt_at  INTEGER NOT NULL,
  created_at       INTEGER NOT NULL
);
```

- **Cycle Key Invariant**: Including `expires_at` (Unix seconds) in `idempotency_key` guarantees that renewing a subscription creates a brand-new cycle key (so next month's T-24h reminder fires cleanly), while crashes or duplicate workers in the same cycle hit `ON CONFLICT DO NOTHING`.
- **Transactional Priority**: Dunning/expiry notices bypass user marketing quiet-hours preferences (they are transactional service notices, never promotional broadcasts).

---

## 4. Layer 1 Platform -> Tenant Factory B2B Expiration Guard (30s Loop)

Tenant Factory B2B subscriptions (`meta_factories.subscription_expires_at`, exempting `plan_tier = 'lifetime'`) operate on an independent 30-second supervisor (`check_and_expire_subscriptions`):

1. **Query Expired Active Factories**:
   ```sql
   SELECT factory_id, owner_id, bot_token_ciphertext
   FROM meta_factories
   WHERE is_active = 1
     AND plan_tier != 'lifetime'
     AND subscription_expires_at <= ?1;
   ```
2. **Instant Contained Freeze (Zero Sibling Impact)**:
   - Flip in-memory `set_factory_active(fid, false)` immediately (webhook ingress drops new updates for `fid` and its sub-bots in O(1) without touching DB!).
   - `UPDATE factory_tenants SET status = 'stopped' WHERE factory_id = ?1;`
   - Evict every hot child sub-bot of `fid` (`shutdown_and_evict_bot`), invalidate `meta_factory_route(fid)`, and remove `active_factory_contexts(fid)`.
   - Keep the Mini App listener alive (or serve a scoped HTTP `403` / suspension notice page) so the factory owner sees clear renewal instructions instead of a broken DNS/502 error.
   - **CRITICAL PRESERVATION**: NEVER delete child `factory_paid_subscriptions` or sub-bot `bot.db` files on Layer 1 B2B expiry! When the factory owner renews their B2B plan, 1-click reactivation restores the factory and all unexpired child sub-bot subscriptions intact.
   - Insert an immutable platform audit entry: `INSERT INTO meta_factory_logs(factory_id, action, performed_by, created_at) VALUES (?1, 'expired', 'system', ?2)`.
3. **Layer 1 Owner Pre-Expiry Alerts (T-72h / T-24h / T+0h)**:
   - Send B2B renewal reminders exclusively to `meta_factories.owner_id` (and log to Meta-Platform Admin Feed), never to end-users or sub-bot owners inside that factory.

---

## 5. Custom Duration Parsing & Safe Day-Deduction Semantics

When factory owners grant or deduct paid days via inline keyboards or text prompts:

- **Unicode Digit Normalization**: Normalize localized Unicode decimal digits (Eastern Arabic `U+0660..U+0669`, Extended Arabic-Indic `U+06F0..U+06F9`) to ASCII `0..9`, reject negative signs (`-`), support unit suffixes (`d`/`w`/`m`/`y` and localized equivalents), and clamp durations strictly to `1..36500` days (`lifetime` handled explicitly as `100 * 365 * 86400` or `plan_tier = 'lifetime'`).
- **Smart Renewal Stacking**: Always extend from `MAX(existing_expires_at, now) + duration_secs` and reset `(reminder_sent_at = NULL, grace_notified_at = 0, expired_notified_at = NULL)` so renewed bots receive fresh notifications in the next cycle.
- **Atomic Deduction Outcomes (`DeductPaidOutcome`)**:
  - `new_expires_at > now`: update `expires_at` in place, reset reminder/grace flags if pushed back above 24h (`Reduced`).
  - `new_expires_at <= now`: finalize immediately (`RemovedImmediately`) via `finalize_expired_grace_subscription_state`, reverting music & custom rights cleanly.
  - Missing row for `(factory_id, tenant_id)`: return `NotFound` (`404`).

---

## 6. Verification Checklist

- [ ] `resolve_factory_subscription_context` resolves parent factory bot token, owner, and `factory_admins_scoped` strictly by `tenant.factory_id`.
- [ ] T-24h reminder, 72h grace start, and T+72h expiry copy all adapt dynamically to the owning factory's scoped `free_bots_enabled`.
- [ ] `403 Forbidden` / `400 chat not found` errors transition to terminal undeliverable (after optional same-factory parent-token retry) with zero infinite 60s retry loops (`TG-112`).
- [ ] Grace expiry snapshots durable `music_allowed`, reverts `custom_rights` in live memory, and honors `free_bots_enabled`.
- [ ] Layer 1 B2B factory expiration freezes ONLY that `factory_id` while preserving child `factory_paid_subscriptions` and `bot.db` files for 1-click renewal.
