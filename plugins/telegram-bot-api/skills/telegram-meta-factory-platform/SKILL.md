---
name: telegram-meta-factory-platform
version: 18.0.0
description: >-
  Complete 3-Tier Telegram Meta-Factory ("Factory of Factories") white-label SaaS platform & 4-Layer Subscription/Ownership Isolation mastery: Control-Plane + Per-Bot SQLite WAL Data-Plane, 6-dimension sovereign isolation, Factory Owner sovereignty & non-transitive RBAC, per-factory forced-subscription channel isolation (UNIQUE(factory_id,chat_id) + token_scope_hash cache), per-factory per-user per-bot paid subscription isolation (5-state idempotent lifecycle: Active -> 24h Reminder -> 72h Grace -> Expired -> Smart Renewal retaining music_allowed, atomic dual-table ownership transfer, parent-factory-token notification routing, B2B2C Stars ledger), zero-downtime live provisioning & Managed Bots hybrid, Cloudflare Custom Hostnames / UDS / AddrInUse Mini Apps, IDOR & OWASP cache-poisoning defense, kill-switch vs GDPR tombstone offboarding, VACUUM INTO/Litestream backups, and KEK/DEK envelope key rotation.
license: MIT
---

# Telegram Meta-Factory ("Factory of Factories") & 4-Layer Subscription/Ownership Isolation Standard

Use this skill whenever designing, building, scaling, or auditing a **Meta-Factory ("Factory of Factories")**, **Tenant Factory**, **Factory Owner RBAC**, **Per-Factory Forced-Sub Channels**, or **Per-User Per-Bot Paid Subscriptions** inside a multi-tenant Telegram SaaS platform.

## 1. Zero-Guesswork Offline MCP Lookup
- `query_telegram_docs(topicId="/telegram/meta-factory-four-layer-subscriptions", query="4-layer subscription isolation factory_subscription_channels_scoped token_scope_hash factory_paid_subscriptions payment_ledger")`
- `query_telegram_docs(topicId="/telegram/meta-factory-owner-sovereignty", query="is_scoped_factory_owner IDOR list_owned_for_factory transfer_tenant_owner transfer_paid_subscription_developer cache key poisoning")`
- `query_telegram_docs(topicId="/telegram/meta-factory-subscription-lifecycle", query="5-state grace period reminder smart renewal music_allowed resolve_factory_subscription_context free_bots_enabled")`
- `query_telegram_docs(topicId="/telegram/meta-factory-architecture", query="3-tier control plane per-bot sqlite 6-dimension isolation Managed Bots cell sharding")`
- `query_telegram_docs(topicId="/telegram/meta-factory-provisioning", query="live provisioning Arc BrandingSnapshot Cloudflare custom hostnames initData AddrInUse")`
- `query_telegram_docs(topicId="/telegram/meta-factory-governance", query="non-transitive RBAC noisy neighbor kill-switch tombstone offboarding")`
- `query_telegram_docs(topicId="/telegram/meta-factory-observability", query="VACUUM INTO Litestream KEK DEK key rotation telemetry isolation watchdog")`
- `lookup_telegram_spec(kind="subscription-isolation")` / `lookup_telegram_spec(kind="meta-factory-specs")`
- `get_telegram_recipe(name="four-layer", category="meta-factory")` / `get_telegram_recipe(name="owner-transfer", category="meta-factory")`
- `validate_telegram_payload(mode="subscription-isolation", ...)` / `validate_telegram_payload(mode="meta-factory-capacity", ...)`

## 2. The 4 Non-Overlapping Subscription & Ownership Planes (`TG-089..TG-108`)
1. **Layer 1 — Platform → Factory B2B Plan (`meta_factories`, `TG-089`, `TG-090`, `TG-096`):** Each Tenant Factory has its own sovereign `owner_id`, `plan_tier`, `subscription_expires_at`, `max_bots`, and `factory_admins_scoped(PRIMARY KEY(factory_id, user_id))`. Meta/Primary owners NEVER inherit automatic `is_sudo` inside customer Tenant Sub-Bots. Expiry/suspension of Factory A freezes ONLY Factory A and its child bots (preserving child paid-subscription rows intact for 1-click renewal) with zero blast radius to sibling factories.
2. **Layer 2 — Per-Factory Forced-Subscription Channels & Subscribers (`TG-099`, `TG-100`):** Isolate each factory's mandatory join-gate toggle (`factory_subscription_settings_scoped(factory_id PK)`), channels (`factory_subscription_channels_scoped` with **`UNIQUE(factory_id, chat_id)`**, NEVER global `UNIQUE(chat_id)`), and notification users (`PRIMARY KEY(factory_id, user_id)`). Key every runtime membership probe/cache by `(token_scope_hash(bot_token), bare_channel_id, user_id)` with `probe_started_at` monotonic guard so one factory's `ChannelInaccessible` or 429 cooldown never poisons another.
3. **Layer 3 — Per-Factory Per-User Per-Bot Paid Subscriptions (`TG-094`, `TG-101..TG-108`):**
   - Key paid subscriptions & durable add-on entitlements strictly by **`(factory_id, tenant_id)`** — NEVER by `user_id`/`developer_id` (so User U1 paying for Bot B1 inside Factory A NEVER upgrades U1's free Bot B2, NEVER bleeds to User U2, and NEVER leaks into Factory B!).
   - Canonicalize `tenant_id` (`bot_<id>`) everywhere; scope `list_owned_for_factory(factory_id, owner_id)` strictly by `factory_id`; enforce horizontal IDOR checks (`bot.factory_id == req_factory_id && (owner || scoped_admin)`) on every `/app-api/bots/*` endpoint; bind Mini App `initData` cache keys to `(factory_id, sha256(init_data))`.
   - **5-State Idempotent Lifecycle:** `ACTIVE` → `24h REMINDER` (`reminder_sent_at`) → `72h GRACE PERIOD` (`grace_notified_at`) → `EXPIRED` (snapshot `music_allowed` back onto `factory_tenants`, suspend live music, downgrade to free OR stop if `free_bots_enabled(factory_id) == false`) → `SMART RENEW` (`MAX(expires_at, now) + duration`, preserving `music_allowed == 1` without auto-enabling `0`!).
   - **Parent-Factory Notification Routing (`TG-108`):** Always dispatch expiry/grace notices using the **parent factory's own bot token & branding** strictly to `(bot.developer_id, parent_factory.owner_id, parent_factory_admins)` — NEVER via Primary Factory's token!
   - **Atomic Ownership Transfer (`TG-107`):** Update BOTH `factory_tenants(owner_id, installer_id)` AND `factory_paid_subscriptions(developer_id, developer_username)` inside ONE `BEGIN IMMEDIATE` transaction scoped by `factory_id` + update `SUB_BOT_ROUTES`.
4. **Layer 4 — Sub-Bot End-User & Stars Billing Ledger Isolation:** Each sub-bot's chat force-sub, ranks, and user data live in `factories/{factory_id}/sub_bots/{bot_id}/bot.db`; Telegram Stars (`XTR`) settle directly to each bot's creator balance and are tracked in an append-only ledger with `UNIQUE(factory_id, bot_id, telegram_payment_charge_id)` + `billing_idempotency_keys(factory_id, scope_key)`.
5. **Provisioning, Offboarding, Telemetry & Safe Backups (`TG-091..TG-093`, `TG-095`, `TG-097`, `TG-098`):** Confine slugs (`^[a-z0-9][a-z0-9_-]{1,47}$`) via `cap-std`/`os.Root`; share branding via `Arc<BrandingSnapshot>`; keep host `VmRSS`/global fleet counts strictly on Meta-Fleet Dashboard; offboard via Tombstone → Cascade DB → `deleteWebhook` → Listener Stop → `rm -rf` → Platform Attestation; back up live SQLite WAL strictly via `VACUUM INTO` + `PRAGMA integrity_check` or Litestream, and rotate `KEK`/`DEK` envelopes online.
