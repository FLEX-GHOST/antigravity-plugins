# Meta-Factory ("Factory of Factories") Hierarchical 3-Tier Telegram SaaS Architecture

> **Scope:** Complete first-shot architecture for building a **Meta-Factory** — a white-label SaaS platform that spawns, isolates, bills, routes, and operates **hundreds or thousands of autonomous Tenant Bot Factories**, each of which in turn spawns and manages **thousands of independent Sub-Bots** serving millions of Telegram groups and users inside a single ultra-low-RAM binary (with a deterministic horizontal sharding path to multi-node cells).

---

## 1. The 3-Tier Hierarchical Control & Data Plane Model

A single-tier Bot Factory manages `Factory -> Sub-Bots -> Chats`. A **Meta-Factory ("Factory of Factories")** introduces a strict **3-Tier Sovereign Hierarchy**:

```text
Tier 0 — Meta-Factory Platform Control Plane (System Operator)
  ├── Meta-Fleet Admin API & Dashboard (Global telemetry, tenant lifecycle, audit log)
  ├── Control-Plane DB (platform.db: meta_factories, factory_tenants, scoped_settings, paid_subs, admins_scoped, logs)
  ├── Shared Stateless Edge Ingress (Nginx/Cloudflare -> UDS / SO_REUSEPORT -> Webhook Multiplexer)
  └── Shared Immutable Assets (Command dictionaries, global HTTP/2 pool, ResourceGovernor semaphores)
        │
        ├── Tier 1 — Sovereign Tenant Factory A (factory_id = "acme-studio")
        │     ├── Dedicated Factory Bot (@AcmeFactoryBot, own token, own Mini App URL/Port/Domain)
        │     ├── Isolated Disk Root: factories/acme-studio/{config.yaml, data/, sub_bots/}
        │     ├── Isolated Branding Snapshot (Arc<BrandingSnapshot>: source_name, channels, photo, CTA links)
        │     ├── Isolated RBAC (owner_id + factory_admins_scoped WHERE factory_id = 'acme-studio')
        │     └── Tier 2 — Sub-Bots (bot_1001..bot_N)
        │           ├── Dedicated Bot DB: factories/acme-studio/sub_bots/bot_1001/bot.db (SQLite WAL)
        │           ├── Dedicated Optional Assistant Session: .../bot_1001/assistant.session
        │           └── Tier 3 — End-User Groups, Channels & Private Chats
        │
        └── Tier 1 — Sovereign Tenant Factory B (factory_id = "nova-bots")
              └── 100% Isolated Black Box — ZERO visibility into Factory A or Primary Factory
```

### Why Control-Plane DB + Per-Bot Data-Plane SQLite Wins at Scale
| Concern | Single Shared Monolith DB | Pure Database-Per-Factory Only | **Hybrid: Control-Plane DB + Per-Bot Data-Plane SQLite (Recommended)** |
| :--- | :--- | :--- | :--- |
| **Webhook Routing (`O(1)`)** | Fast | Requires scanning N DBs on boot | **Single keyset boot load (`LIMIT 500`) into RAM route map (`< 50 ms`)** |
| **Chat/Moderation Write Contention** | Severe lock contention across all bots | Contention across bots inside one factory | **Zero contention: each sub-bot owns a dedicated SQLite WAL file** |
| **Tenant Quota & Billing Sweeps** | Easy | Slow N-DB fan-out | **Single indexed query (`WHERE factory_id = ?1`) — zero idle bot DB opens!** |
| **GDPR / Tenant Hard Purge** | Slow multi-table scans + fragmentation | Fast | **Atomic control-plane delete + `rm -rf factories/{factory_id}/` (instant disk reclaim)** |
| **Online Per-Bot Export / Move** | Complex logical dump | Partial dump | **`VACUUM INTO` produces a self-contained portable `.db` file in one transaction** |

---

## 2. The 6-Dimension Sovereign Isolation Matrix

Every Tenant Factory MUST behave like an independent closed server (Sovereign Black Box). Never restrict isolation to only one layer:

1. **Database & Storage Isolation:**
   - Every control-plane table shared across factories (`factory_tenants`, `factory_admins_scoped`, `factory_paid_subscriptions`, `factory_scoped_settings`, `factory_subscription_channels_scoped`, `factory_bot_custom_rights`, `factory_notification_users_scoped`, `factory_broadcasts`) MUST include `factory_id TEXT NOT NULL` with composite primary keys `(factory_id, ...)` and indexed `WHERE factory_id = ?1` on **every** `SELECT`, `UPDATE`, and `DELETE` (`TG-089`).
   - Every sub-bot's operational tables (groups, ranks, locks, replies, stats, punishments) live in its own isolated SQLite file at `factories/{factory_id}/sub_bots/{bot_id}/bot.db`.
2. **Filesystem Confinement (`TG-091`):**
   - Strictly validate `factory_id` slugs against `^[a-z0-9][a-z0-9_-]{1,47}$` (ban `..`, `/`, `\`, NUL, uppercase drift, reserved system names).
   - Open all tenant files and directories via OS-confined root handles (`cap-std::fs::Dir` in Rust, `os.OpenRoot` in Go `>= 1.24.3`, resolved `Path.relative_to(root)` in Python/Node) so path traversal across `factories/` is mathematically impossible.
3. **Runtime Memory & Task-Local Context Isolation:**
   - Separate `ACTIVE_FACTORY_CONTEXTS` (Tier 1) and `ACTIVE_BOT_CONTEXTS` (Tier 2) maps behind lease-pinned LRU working-set caps sized dynamically from `/proc/meminfo` and `RLIMIT_NOFILE`.
   - Propagate `(factory_id, bot_id)` explicitly across every spawned async task (`BOT_SCOPE.scope(...)` / `AsyncLocalStorage.run(...)` / `contextvars.copy_context()` / Go `context.WithValue`).
   - Key ALL process-global caches (rate limiters, flood deadlines, callback coalescers, edit fingerprints) by `(bot_id, bare_chat_id)` — never bare `chat_id`.
4. **Authority & Control Isolation (Non-Transitive RBAC — `TG-090`):**
   - System/Meta-Factory owners have **ZERO** automatic `is_sudo` inside Reseller/Tenant Factory sub-bots.
   - Tenant Factory Owner A has **ZERO** authority inside Tenant Factory B's factory bot, sub-bots, or Mini App.
   - Any cross-tenant resource access MUST fail silently as **`404 Entity Not Found`** (zero existence disclosure, zero apologetic messages).
5. **Metrics, Telemetry & Notification Isolation (`TG-092`):**
   - Inside any Tenant Factory's Telegram panel or Mini App, display strictly that `factory_id`'s counts (`WHERE factory_id = ?1`). Never leak process-wide `VmRSS`, global sub-bot totals, or sibling tenant numbers.
   - Reserve global fleet metrics (`active_factories`, `total_sub_bots`, host CPU/RAM/Network) exclusively for the Meta-Fleet Admin Dashboard.
   - Subscription expiry reminders and operational alerts route strictly to `(bot_owner_id, parent_factory_owner_id)`.
6. **Frontend & Mini App Isolation:**
   - Every Mini App API request binds `(factory_id, verified_init_data_user_id)` and cryptographically verifies Telegram `initData` strictly against that specific `factory_id`'s bot token.

---

## 3. Canonical Control-Plane Schema & Boot Hydration

### 3.1 Core Meta-Factory Control-Plane Tables
- `meta_factories`: `factory_id PK`, `owner_id`, `bot_token_ciphertext` (AEAD wrapped!), `bot_username`, white-label fields (`source_name`, `source_channel`, `source_dev`, `source_photo`, `source_btn_name`, `updates_channel`, `updates_btn_name`, `buy_bot_url`, `buy_bot_btn_name`, `yt_btn_name`, `yt_btn_url`, `instant_install_url`), `plan_tier` (`monthly`|`yearly`|`lifetime`), `subscription_start`, `subscription_expires_at`, `is_active`, `max_bots`, `miniapp_port`, `status` (`active`|`suspended`|`deleting`), `created_at`, `updated_at`.
- `factory_tenants`: `tenant_id PK`, `factory_id NOT NULL` (indexed), `bot_user_id UNIQUE`, `bot_username`, `owner_id`, `token_ciphertext`, `data_dir`, `status` (`running`|`stopped`), `max_groups`, `primary_group_id`, `music_allowed` (persisted add-on entitlement!), `last_command_at`, `created_at`.
- `factory_admins_scoped`: `PRIMARY KEY (factory_id, user_id)`, `permissions_json`, `added_by`, `added_at`.
- `factory_scoped_settings`: `factory_id PK`, `enabled`, `free_bots_enabled`, `max_bots`, `about_text`, `updated_at`.
- `factory_paid_subscriptions`: `tenant_id PK`, `factory_id NOT NULL`, `bot_user_id UNIQUE`, `developer_id`, `months`, `started_at`, `expires_at`, `music_allowed`, `reminder_sent_at`, `grace_notified_at`, `expired_notified_at`.
- `factory_bot_custom_rights`: `tenant_id PK`, `factory_id NOT NULL`, `enabled`, per-bot white-label overrides for paid sub-bots.
- `meta_factory_logs`: platform-retained immutable audit trail (`id PK`, `factory_id`, `action`, `duration_days`, `performed_by`, `details_json`, `created_at`) — survives tenant purge for compliance!

### 3.2 Zero-Cold-Start Keyset Boot Hydration
Never run `SELECT * FROM factory_tenants` unbounded or `OFFSET` pagination on startup (which degrades quadratically at 100K+ rows). Warm in-memory route tables (`META_FACTORY_ROUTES` + `SUB_BOT_ROUTES` + `TOKEN_HASH_MAP`) via **keyset pagination** (`WHERE tenant_id > ?1 ORDER BY tenant_id ASC LIMIT 500`), decrypting only routing metadata while leaving every sub-bot's SQLite file **unopened (0 FDs, 0 KB SQLite page cache)** until first webhook traffic or bounded pre-warm.

---

## 4. Classic Token-Intake vs Native Managed Bots (`Bot API 9.6+` / `10.5`) Hybrid

A modern Meta-Factory supports **both** child-bot creation paths seamlessly:

| Dimension | Classic `@BotFather` Token Paste | **Native Managed Bots (`Bot API 9.6+` / `10.5`)** |
| :--- | :--- | :--- |
| **User Onboarding UX** | Multi-step copy/paste token from `@BotFather` | **1-tap native sheet**: `https://t.me/newbot/<factory_bot>/<suggested>?name=<brand>` or `KeyboardButtonRequestManagedBot` |
| **Token Delivery** | User pastes token into chat (requires immediate message delete) | Platform delivers `Update.managed_bot` (`{ user, bot }`) → factory calls `getManagedBotToken(user_id)` |
| **Token Rotation** | User must manually re-paste revoked token | Automatic `Update.managed_bot` notification + programmatic `replaceManagedBotToken` |
| **Access Control** | Bot code enforces whitelist | Native `setManagedBotAccessSettings` (owner + up to 10 whitelisted users) |
| **Prerequisite** | None | Enable `can_manage_bots: true` via `setMySettings` (10.5) on each Tenant Factory bot |

**Hybrid Best Practice:** Generate `instant_install_url = "https://t.me/newbot/<factory_bot_username>/{random}bot?name=<url_encoded_source_name>"` automatically during every Tenant Factory creation, register `"managed_bot"` in `setWebhook.allowed_updates`, and handle `Update.managed_bot` inside the Tenant Factory's scoped handler while still accepting manual token paste for existing bots!

---

## 5. Single-Node Zero-Fork Multiplexer vs Multi-Node Cell Sharding

### Stage A — Single-Process Multi-Tenant Multiplexer (`1` to `~500` Factories / `~50K` Bots)
- One native binary (`Rust`/`Go`) multiplexes **Meta-Factory API + All Tenant Factory Bots + All Sub-Bots + Mini Apps** over a single shared HTTP/2 `api.telegram.org` client pool, `16` internal Unix Domain Socket (`UDS`) worker listeners + `SO_REUSEPORT` (`backlog = 262144`), and a bounded lease-pinned LRU working set of active sub-bot SQLite connections.
- Memory footprint remains ~`150–400 MB` at rest and scales linearly with **active working set**, NOT total registered tenants on disk.

### Stage B — Horizontal Multi-Node Cell Sharding (`> 500` Factories or `> 100K` Active Bots)
- **The Pinned Single-Writer Law:** Because SQLite WAL requires a single writer host per `.db` file (never mount SQLite over NFS/EFS!), scale horizontally by partitioning `factory_id` across **Cell Pods** (`cell-01..cell-K`) using **consistent hashing on `factory_id`** at the edge gateway (Nginx/Envoy/Cloudflare Workers) plus a shared control-plane placement table (`factory_placement(factory_id PK, cell_id, epoch)`).
- Every webhook route carries the deterministic HMAC key mapped to `(cell_id, factory_id, bot_id)`. Moving a Tenant Factory between cells is a clean 4-step live migration: pause routes → `VACUUM INTO` snapshot + transfer `factories/{factory_id}/` → update `factory_placement` + `epoch` → resume routes on target cell!
