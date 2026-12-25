# Meta-Factory Governance: Hierarchical RBAC, Multi-Tier Billing, Smart Entitlements, Fairness & Offboarding

> **Scope:** Complete authorization, billing, quota enforcement, noisy-neighbor containment, suspension kill-switches, and zero-orphan cascading offboarding architecture for a 3-Tier Telegram Meta-Factory platform.

---

## 1. Hierarchical Non-Transitive RBAC (Zero Cross-Tenant Privilege Escalation)

The single most dangerous vulnerability in a "Factory of Factories" is **accidental transitive privilege inheritance** (`TG-090`) — where a Meta-Factory operator or Primary Factory admin inadvertently receives `is_sudo = true` inside a customer's Tenant Factory or its child Sub-Bots.

### 1.1 The Strict Non-Transitive Authority Matrix

| Caller Role | Meta-Fleet Control Plane | Own Primary Factory & Its Sub-Bots | Tenant Factory A & Its Sub-Bots | Tenant Factory B & Its Sub-Bots |
| :--- | :---: | :---: | :---: | :---: |
| **Meta-Platform Operator** | **Full** (create/suspend/renew/delete factories, global telemetry) | **Full** (only if explicitly owner of Primary) | **NONE inside bot chat** (`is_sudo = false`); lifecycle actions ONLY via Meta-Fleet API | **NONE inside bot chat** (`is_sudo = false`) |
| **Tenant Factory A Owner** | **NONE** (`401/403`) | **NONE** (`is_sudo = false`) | **Full** (manage A's admins, sub-bots, branding, subscriptions) | **NONE** (`is_sudo = false`, silent `404`) |
| **Tenant Factory A Admin** | **NONE** | **NONE** | **Scoped Permissions** (`factory_admins_scoped` JSON permissions for A only) | **NONE** |
| **Sub-Bot Owner (under A)** | **NONE** | **NONE** | **Own Sub-Bot Only** (cannot view sibling sub-bots in A) | **NONE** |

### 1.2 Mandatory RBAC Rules
1. **Factory Ownership Check Must Bind `factory_id`:**
   - Checking `user_id == bot.owner_id || user_id == factory.owner_id || is_factory_admin_scoped(factory_id, user_id)` MUST always resolve `factory` from the **current bot's `ctx.factory_id`** — NEVER against a global `PRIMARY_DEVELOPER_ID` or global `SUDO_LIST`!
2. **Primary System Factory Guardrails:**
   - Mark the platform's own default factory (`is_system_primary = true`) immutable against accidental self-suspension (`403 Forbidden`), subscription expiry, or hard deletion (`403 Forbidden`).
3. **Explicit Time-Boxed Support Impersonation (Optional Enterprise Pattern):**
   - If platform support ever needs to inspect a reseller's Mini App/dashboard to debug an issue, NEVER grant standing implicit sudo. Issue a first-class `impersonation_grant(grant_id, staff_actor, target_factory_id, reason, read_only, expires_at)` with hard max TTL (`<= 30 min`), visible banner notice, and dual-actor audit logging (`staff_actor` + `target_factory_id`).
4. **Silent `404 Entity Not Found` Across Boundaries:**
   - If Factory A's owner calls an endpoint with a `tenant_id` belonging to Factory B, return identical `404 Not Found` (never `403 Forbidden: belongs to another factory`, which leaks tenant existence).

---

## 2. Multi-Tier Subscriptions, Quotas & Smart Entitlement Retention

A Meta-Factory manages **two nested billing/subscription layers** plus **independent add-on capability entitlements**:

### 2.1 Tier 1 — Tenant Factory Subscriptions (`meta_factories`)
- **Plans:** `monthly`, `yearly`, `lifetime`, plus exact-days overrides (`set_exact_meta_factory_subscription`) and day additions/deductions (`renew_meta_factory_subscription`, rejecting negative deductions on `lifetime` plans).
- **Renewal Stacking Rule:** Always compute `base = max(current_expires_at, now)` before adding `additional_days * 86400` so early renewals never lose paid remaining days!
- **Atomic Quota Enforcement (`max_bots`):** Before inserting a new child bot into `factory_tenants`, verify `COUNT(*) WHERE factory_id = ?1 < meta_factories.max_bots` inside a single `BEGIN IMMEDIATE` transaction so concurrent creation bursts cannot exceed the tenant's plan limit.
- **Automated Expiry Sweeper (`check_and_expire_subscriptions`):** Runs periodically (e.g. every `60 s`) on the control plane ONLY: finds active non-lifetime factories where `subscription_expires_at <= now` and executes the **Soft Suspension Cascade** (Section 4.1).

### 2.2 Tier 2 — Sub-Bot Paid Subscriptions & Smart Add-On Retention (`TG-094`)
Individual sub-bots inside a Tenant Factory can have free vs paid tiers (`factory_paid_subscriptions`) PLUS independently granted capabilities (e.g., `music_allowed` / voice assistant access, `custom_rights`, `max_groups`).

- **The Classic Renewal Bug:** Storing `music_allowed` ONLY inside the ephemeral `factory_paid_subscriptions` row (which gets deleted or reset on expiry) causes two fatal production regressions:
  1. A user whose add-on was explicitly enabled loses it upon expiry+renewal, forcing manual re-activation every month.
  2. Defaulting `music_allowed = 1` on every renewal silently unlocks paid add-ons for users who were NEVER granted them!
- **The Smart Entitlement Retention Pattern (Canonical Fix):**
  - Persist durable add-on flags (e.g. `music_allowed INTEGER NOT NULL DEFAULT 0`) directly on the permanent `factory_tenants` row AND synchronize on explicit admin grant/revoke.
  - At runtime, effective capability is `is_paid_active(bot) && tenant.music_allowed == 1`.
  - When a paid subscription expires, effective access stops automatically because `is_paid_active` becomes `false` — **WITHOUT wiping `tenant.music_allowed`**.
  - When the subscription is renewed later:
    - Previously granted (`tenant.music_allowed == 1`) → **automatically resumes** with zero manual intervention!
    - Previously ungranted (`tenant.music_allowed == 0`) → **stays `0` (disabled)** until explicitly granted by the factory admin!
- **Scoped Expiry Notifications:** Pre-expiry warnings, grace-period alerts, and expiry notices MUST be dispatched strictly to `(bot.developer_id, parent_factory.owner_id)` using the **parent factory's bot token** — never via the primary factory's bot token and never to unrelated factory owners.

---

## 3. Noisy-Neighbor Containment & Fair-Share Scheduling

When 100+ Tenant Factories share one host or cell, a single viral tenant factory (or a single group flood inside one sub-bot) MUST NOT degrade latency for sibling factories:

1. **Three Isolated Concurrency Lanes (`ResourceGovernor`):**
   - **Lane 1 — Interactive Webhooks (`P0`/`P1`):** Callbacks, commands, moderation, payments — highest priority, bounded per host CPU.
   - **Lane 2 — Control Plane & Mini App HTTP (`PANEL_CONCURRENCY_LIMIT`):** Separate `Semaphore` (e.g. `256` permits) with instant `try_acquire_owned()` → `503 Service Unavailable` load-shedding so a dashboard spike NEVER starves Telegram webhooks.
   - **Lane 3 — Heavy Offloaded Work (`P2`/`P3`):** Broadcasts, media transcoding, FFmpeg/yt-dlp, bulk exports — strictly bounded semaphore + per-tenant cap.
2. **Per-Factory & Per-Bot Fair-Share Caps:**
   - Bound **concurrent in-flight webhook tasks per `factory_id`** (e.g. max `20–30%` of global webhook permits per single factory) and **per `bot_id`** so one hot factory enters backpressure while sibling factories keep `0 ms` dispatch latency.
   - Apply **Weighted Deficit Round-Robin (DRR)** or per-tier permit weights (`enterprise` > `pro` > `starter`) for background broadcast queues.
3. **Zero-Synthetic-Cap Interactive Telegram Policy:**
   - Keep interactive group replies at `0 ms` directly (never invent fake per-chat rate limits); isolate real HTTP `429 retry_after` strictly by `(bot_hash, bare_chat_id)` so a flood inside Tenant A's Bot 1 has zero effect on Tenant A's Bot 2 or Tenant B!

---

## 4. Instant Kill-Switch Suspension vs Cascading Hard Offboarding

### 4.1 Soft Suspension / Kill-Switch (`TG-096` — Reversible, Data Preserved)
Triggered by manual disable (`toggle_factory(is_active=false)`) or automated subscription expiry:
1. **Immediate Edge Cut:** Flip atomic `webhook::set_factory_active(factory_id, false)` so in-flight webhooks stop dispatching in `< 1 us`.
2. **Database State:** Set `meta_factories.is_active = 0` and mark all child bots `UPDATE factory_tenants SET status = 'stopped' WHERE factory_id = ?1`.
3. **Runtime & Network Teardown:**
   - Evict `active_factory_contexts.remove(factory_id)` and shut down/evict every child bot's hot `AppContext` & active voice/MTProto session.
   - Unregister `token_hash` and call `deleteWebhook(drop_pending_updates=true)` on every child bot AND the factory bot (so Telegram stops hammering your ingress for suspended tenants!).
   - Stop dedicated MiniApp listener (or let the active-tenant middleware serve clean `404` / suspension screen).
4. **1-Click Reactivation on Renewal:** Flip `is_active = 1` → mark child bots `running` → re-register `token_hash` + `setWebhook` + `setMyCommands` → restart dedicated listener if configured. Zero data lost!

### 4.2 Hard Offboarding / GDPR Purge (`TG-093` — Tombstone → Export → Cascade Purge → Attest)
Deleting a Tenant Factory MUST leave **zero orphaned sub-bots, zero lingering webhooks, zero leaked ports, zero leftover directories, and zero custom Cloudflare hostnames**:

| Phase | Mandatory Operation | Residual Risk if Missed |
| :--- | :--- | :--- |
| **1. Guard & Tombstone** | Reject protected primary factory (`403`); mark `status = 'deleting'` & write `factory_tombstones(factory_id, deleted_at)` | In-flight async jobs or retries resurrect deleted tenant |
| **2. Optional Export** | Run `VACUUM INTO` on tenant DBs & compute SHA-256 export digest before erasure | Irreversible accidental data loss |
| **3. Live Cut** | Flip `set_factory_active(false)`, stop dedicated MiniApp listener, evict `active_factory_contexts` | Zombie HTTP port or webhook processing |
| **4. Atomic DB Cascade** | Snapshot all child `(tenant_id, data_dir, token_ciphertext)`, then delete in one transaction: `custom_rights` → `paid_subscriptions` → `factory_tenants` → `scoped_settings` → `admins_scoped` → `subscription_channels_scoped` → `notification_users_scoped` → `meta_factories` | Orphan DB rows corrupt future counts or re-installs |
| **5. Platform Audit Attestation** | Write `meta_factory_logs(action='offboarded', performed_by, deleted_bots_count, export_sha256)` in **platform retention** | No compliance proof of erasure |
| **6. External & Disk Purge** | For every child bot + factory bot: shut down context, remove per-bot load lock, unregister `token_hash`, call `deleteWebhook(drop_pending_updates=true)`, delete Cloudflare Custom Hostname (if any), and `rm -rf factories/{factory_id}/` | Telegram keeps sending webhook traffic; disk fills with dead `.db` & media files |
| **7. Crypto-Shred (If Per-Tenant DEK)** | Destroy the tenant's wrapped `DEK` in KMS/keyring | Backups retain decryptable tokens |
