# Meta-Factory 4-Layer Subscription Isolation & B2B2C Billing Ledger Architecture

> **Core Law:** In a Meta-Factory ("Factory of Factories"), the word "subscription" refers to **four completely distinct, non-overlapping isolation layers**. Conflating any two layers—or omitting `factory_id` / `tenant_id` / `token_scope_hash` at any boundary—causes catastrophic cross-factory data leaks, free-tier bypasses, or accidental cancellation of paying customers.

---

## 1. The 4 Distinct Subscription Planes (Zero-Overlap Boundary Matrix)

| Plane | Who Pays / Subscribes? | Primary Isolation Key | Storage Location | Runtime Enforcement Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Layer 1 — Platform → Factory (B2B Plan)** | Tenant Factory Owner (`owner_id`) rents a white-label Factory from the Meta-Platform | `factory_id` | `platform.db` → `meta_factories` | Gates the entire Tenant Factory bot, its Mini App, its `max_bots` quota, and all child Sub-Bots |
| **Layer 2 — Factory Forced-Join Channels & Subscribers** | End users must join **that specific Factory's** mandatory channels before creating/using bots there | `(factory_id, chat_id)` & `(token_hash, bare_channel_id, user_id)` | `platform.db` → `factory_subscription_settings_scoped`, `factory_subscription_channels_scoped`, `factory_notification_users_scoped` | Enforced strictly inside `factory_id`'s factory bot & Mini App — ZERO leakage into sibling factories |
| **Layer 3 — User → Sub-Bot Paid Subscription (B2C)** | A specific user inside Factory A pays to upgrade **one specific Sub-Bot** (`bot_1001`) inside Factory A | `(factory_id, tenant_id)` (NEVER bare `user_id` or bare `tenant_id`!) | `platform.db` → `factory_paid_subscriptions` + durable add-on flags on `factory_tenants` | Upgrades ONLY `bot_1001` inside Factory A; NEVER bleeds to User 1's free `bot_1002`, NEVER to User 2, NEVER to Factory B |
| **Layer 4 — Sub-Bot → End-User Group/Chat Subscriptions** | Group admins/members configure forced-sub channels or buy per-bot Stars perks inside one Sub-Bot | `(factory_id, bot_id, bare_chat_id, user_id)` | `factories/{factory_id}/sub_bots/{bot_id}/bot.db` | Strictly isolated inside that single Sub-Bot's SQLite DB & `BOT_SCOPE` memory namespace |

### Fundamental Entity Separation Rule (B2B2C SaaS Law)
Never collapse **Customer/Owner**, **Tenant/Factory**, **Bot Instance**, **Subscription Contract**, and **Feature Entitlement** into a single object:
- **Ownership** follows the user (`owner_id` / `developer_id`) within a specific `factory_id`.
- **Subscriptions & Entitlements** follow the specific **target resource** (`factory_id` for Layer 1; `(factory_id, tenant_id)` for Layer 3).
- **Telegram Stars (`XTR`) Custody Rule:** Per official Telegram Bot Payments architecture, Telegram Stars paid to a Tenant Factory's own bot (`@TenantFactoryBot`) settle directly into **that bot's creator balance** — the Meta-Platform does not custody or split a reseller's Stars automatically. Keep B2B Platform→Factory billing (Layer 1) on the Meta-Platform's own payment rail, and B2C Factory→User billing (Layer 3) strictly scoped per `(factory_id, bot_id)`.

---

## 2. Layer 2 Deep Dive — Isolating Per-Factory Forced-Subscription Channels & Subscribers

### 2.1 Composite Schema Rules (Why `UNIQUE(chat_id)` Is a Bug!)
```sql
CREATE TABLE IF NOT EXISTS factory_subscription_settings_scoped (
  factory_id TEXT PRIMARY KEY,
  enabled    INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS factory_subscription_channels_scoped (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  factory_id  TEXT NOT NULL,
  chat_id     INTEGER NOT NULL,
  title       TEXT NOT NULL,
  username    TEXT NOT NULL DEFAULT '',
  invite_link TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL,
  UNIQUE(factory_id, chat_id)   -- CRITICAL: NEVER UNIQUE(chat_id) globally!
);

CREATE TABLE IF NOT EXISTS factory_notification_users_scoped (
  factory_id TEXT NOT NULL,
  user_id    INTEGER NOT NULL,
  name       TEXT NOT NULL DEFAULT '',
  username   TEXT NOT NULL DEFAULT '',
  joined_at  INTEGER NOT NULL,
  PRIMARY KEY (factory_id, user_id)
);
```
- **Why `UNIQUE(factory_id, chat_id)` instead of `UNIQUE(chat_id)`:** Two independent resellers (Factory A and Factory B) may legitimately add the same public announcement/partner channel to their own force-sub lists, or independently manage metadata without colliding or overwriting each other's rows!
- **Scoped Deletes & Updates (`TG-099`):** Deleting a mandatory channel MUST execute `DELETE FROM factory_subscription_channels_scoped WHERE factory_id = ?1 AND id = ?2` — NEVER `WHERE id = ?1` alone (which lets Factory A delete Factory B's mandatory channel via numeric ID guessing!).
- **Independent On/Off Toggle:** Toggling force-sub ON inside Factory A writes strictly to `factory_subscription_settings_scoped(factory_id = 'acme', enabled = 1)` and never enables or disables force-sub inside Factory B or the Primary Factory.

### 2.2 Zero-Poisoning Runtime Force-Sub Cache Isolation (`TG-100`)
When verifying whether `user_id` is subscribed to `channel_id` via `getChatMember` or live `chat_member` webhooks:
1. **Key EVERY In-Memory Map by `(token_scope_hash(bot_token), canonical_bare_channel_id(channel_id), user_id)`:**
   - Factory A's bot may be an administrator in Channel X (getting accurate membership status + `chat_member` webhooks), while Factory B's bot is NOT an admin in Channel X (`ChannelInaccessible`).
   - Keying `LIVE_CHANNEL_EVENTS`, `IN_FLIGHT_PROBES`, `BOT_PROBE_GATES` (per-bot concurrency semaphore + HTTP 429 cooldown), and `INACCESSIBLE_CHANNELS` (60s negative cache) strictly by `token_scope_hash(bot_token)` prevents Factory B's `ChannelInaccessible` failure or rate-limit cooldown from poisoning Factory A!
2. **Never Put Raw Bot Tokens in Cache Keys:** Hash the token into a fixed `u64` / keyed digest (`token_scope_hash`) so logs, dumps, and diagnostics never expose raw secrets.
3. **Monotonic Race Guard (`probe_started_at`):** Record `observed_at = Instant::now()` BEFORE calling `getChatMember`, and discard the write if a fresher `chat_member` webhook event arrived while the HTTP request was in flight (`existing.updated_at > observed_at`).
4. **Canonical `is_active_member_status`:** Treat `creator`, `administrator`, `member`, AND `(restricted && is_member == true)` as subscribed; treat `left`, `kicked`, and `(restricted && is_member == false)` as NOT subscribed.

---

## 3. Layer 3 Deep Dive — Isolating User Paid Subscriptions Inside Every Factory

Consider three concurrent scenarios inside a live Meta-Factory:
- **Scenario 1 (Inter-Factory Isolation):** User `U1` owns Bot `B1` in Factory A (`acme`) AND Bot `B3` in Factory B (`nova`).
  - Upgrading `B1` in Factory A MUST NEVER affect `B3` in Factory B.
  - Factory A's admin calling `list_paid_subscriptions_for_factory("acme")`, `count_paid_subscriptions_for_factory("acme")`, `deduct_paid_subscription_days_scoped(tid, "acme", days)`, or `set_paid_subscription_music_allowed_scoped(tid, "acme", true)` MUST filter strictly by `WHERE factory_id = 'acme'` (`TG-101`).
  - If Factory A's admin passes `B3`'s `tenant_id` (belonging to Factory B) to activate, renew, deduct, cancel, or toggle add-ons, the control plane MUST verify `tenant.factory_id == caller_factory_id` and fail immediately with silent **`404 Entity Not Found`**!
- **Scenario 2 (Intra-Factory Inter-User Isolation):** Inside Factory A, User `U1` owns paid Bot `B1` and User `U2` owns free Bot `B2`.
  - `U1`'s subscription, custom rights (`factory_bot_custom_rights`), group limit (`max_groups`), primary group lock (`primary_group_id`), and `music_allowed` grant apply strictly to `B1` — ZERO spillover to `U2`'s `B2`.
  - When `U2` opens Factory A's Mini App (`list_owned_for_factory("acme", U2)`), `U2` sees ONLY `B2`, and attempting any action on `B1` fails with silent `404`!
- **Scenario 3 (Intra-Factory Multi-Bot Isolation for the SAME User):** Inside Factory A, User `U1` owns **two** bots: `B1` (paid + music allowed) and `B2` (free, music not allowed).
  - Because paid subscriptions and durable add-on flags are keyed strictly by **`(factory_id, tenant_id)`** — NEVER by `(factory_id, owner_id)` (`TG-102`) — `B1` runs with paid entitlements + music while `B2` remains cleanly on the free tier with zero cross-bot privilege bleed!

### 3.1 Canonical Bot ID Normalization Invariant (`TG-103`)
Always canonicalize `tenant_id` (`bot_<bot_user_id>`) at the edge before EVERY insert, lookup, update, or cache insertion. Never store mixed bare (`"123456789"`) and prefixed (`"bot_123456789"`) keys in `factory_paid_subscriptions` or `SUB_BOT_ROUTES`—mixed keys create split-brain billing where a bot appears paid in one table and free in the route cache!

---

## 4. Layer 4 Deep Dive — Append-Only Stars/Billing Ledger & Idempotency Keys

Whenever bots inside a Meta-Factory accept **Telegram Stars (`XTR`)** or external payment webhooks to activate Layer 1 (Factory) or Layer 3 (Sub-Bot) subscriptions:

```sql
CREATE TABLE IF NOT EXISTS payment_ledger (
  id                         INTEGER PRIMARY KEY AUTOINCREMENT,
  factory_id                 TEXT NOT NULL,
  bot_id                     TEXT NOT NULL,          -- factory bot_id (Layer 1) or sub-bot tenant_id (Layer 3)
  payer_user_id              INTEGER NOT NULL,
  target_tenant_id           TEXT NOT NULL DEFAULT '',
  currency                   TEXT NOT NULL,          -- 'XTR' | 'USD' | ...
  amount_minor               INTEGER NOT NULL,       -- integer Stars or cents (NEVER float!)
  telegram_payment_charge_id TEXT NOT NULL,
  provider_payment_charge_id TEXT NOT NULL DEFAULT '',
  plan_snapshot_json         TEXT NOT NULL,          -- immutable price/duration snapshot at purchase time
  status                     TEXT NOT NULL,          -- 'settled' | 'refunded'
  created_at                 INTEGER NOT NULL,
  UNIQUE(factory_id, bot_id, telegram_payment_charge_id)
);

CREATE TABLE IF NOT EXISTS billing_idempotency_keys (
  factory_id   TEXT NOT NULL,
  scope_key    TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status_code  INTEGER NOT NULL,
  response_json TEXT NOT NULL,
  expires_at   INTEGER NOT NULL,
  PRIMARY KEY (factory_id, scope_key)
);
```
1. **Zero Double-Credit on Webhook Replay:** Insert into `payment_ledger` inside the same `BEGIN IMMEDIATE` transaction that extends `expires_at`; a duplicate `successful_payment` delivery hits `UNIQUE(factory_id, bot_id, telegram_payment_charge_id)` and returns an idempotent no-op!
2. **Refund Reconciliation:** When `refundStarPayment` succeeds, mark the ledger row `status = 'refunded'` (never `DELETE` ledger rows!) and recompute the target subscription's effective expiration from remaining non-refunded settled grants.
3. **Zero Cross-Factory Ledger Visibility:** Factory A's billing analytics query strictly `WHERE factory_id = 'acme'`; Factory B's revenue and charge IDs remain invisible.
