# Meta-Factory Owner Sovereignty, Scoped Admin RBAC, Ownership Transfer & IDOR Defense

> **Core Law:** Every Tenant Factory has its own sovereign owner (`meta_factories.owner_id`) and its own scoped admins (`factory_admins_scoped`). Authority NEVER flows sideways between sibling factories, NEVER leaks downward from the Meta-Platform into customer Sub-Bots, and NEVER leaks upward from a Sub-Bot owner to the parent Factory.

---

## 1. Sovereign Factory Owner Resolution (Zero Global Sudo Fallback)

In a single-factory bot, checking `user_id == config.developer_id || config.sudo.contains(&user_id)` works. In a **Meta-Factory**, leaving that global check active inside shared handlers is a **critical cross-tenant privilege escalation bug (`TG-090`)**!

### 1.1 Exact Owner & Admin Resolution Pipeline
```text
Incoming Request / Update inside context `ctx` (carrying immutable `factory_id`)
  │
  ├─ Step 1: Canonicalize `factory_id` (empty/"legacy" -> primary factory; else exact validated slug)
  │
  ├─ Step 2: Check `is_scoped_factory_owner(pool, factory_id, caller_id)`:
  │     • If `factory_id == PRIMARY_FACTORY_ID`: `caller_id == primary_owner_id`
  │     • Else: query `meta_factories WHERE factory_id = ?1` -> `mf.owner_id == caller_id`
  │     (NEVER fall back to `PRIMARY_OWNER_ID` when `factory_id != PRIMARY_FACTORY_ID`!)
  │
  ├─ Step 3: Check `is_factory_admin_scoped(pool, factory_id, caller_id)`:
  │     • Query `factory_admins_scoped WHERE factory_id = ?1 AND user_id = ?2`
  │     • Enforce granular JSON permissions (`can_manage_bots`, `can_manage_paid`, `can_broadcast`, `can_manage_force_sub`)
  │     • NEVER allow a factory admin to demote or remove `meta_factories.owner_id`!
  │
  └─ Step 4: For Sub-Bot Operations (`tenant_id`):
        • Fetch `(bot.factory_id, bot.owner_id, bot.installer_id)` from `factory_tenants`
        • HARD ASSERT: `bot.factory_id == request_factory_id` (else silent `404 Not Found`!)
        • Allow ONLY if: `is_scoped_factory_owner` OR `is_factory_admin_scoped` OR `caller_id == bot.owner_id`
```

### 1.2 Per-Factory Premium & Custom-Emoji Feature Resolution
Even subtle visual checks like "does the factory owner have Telegram Premium for custom button icons (`icon_custom_emoji_id`)?" MUST resolve against **`meta_factories.owner_id` for `ctx.factory_id`** — NEVER fall back to the Primary Factory's owner ID (`owner_is_tg_premium:{owner_id}` must resolve the **actual** owner of `ctx.factory_id`, returning `false` if missing)!

---

## 2. Preventing All 6 Multi-Tier IDOR & Cross-Tenant Attack Vectors

| Attack Vector | Vulnerable Pattern | Bulletproof Defense |
| :--- | :--- | :--- |
| **1. Cross-Factory Bot Hijack (Horizontal B2B IDOR)** | `/app-api/bots/action` looks up `SELECT * FROM factory_tenants WHERE tenant_id = ?1` without checking `factory_id` | Require `WHERE tenant_id = ?1 AND factory_id = ?2` (`req_factory_id` derived from verified host/path + signed `initData` for that factory's token!) |
| **2. Intra-Factory User Hijack (Horizontal B2C IDOR)** | User U2 submits User U1's `tenant_id` in `/app-api/bots/save-setting` inside the same Factory A | Verify `bot.factory_id == req_factory_id` AND (`bot.owner_id == verified_user.id` OR `has_scoped_factory_panel_access`) (`TG-104`) |
| **3. Cross-Factory `initData` Replay** | Valid Telegram `initData` signed by Factory A's bot token is replayed against `/app-api/*` with header `X-Factory-Id: factory-b` | Verify HMAC-SHA256 strictly using **`factory-b`'s bot token** AND key the verified-session cache by **`(factory_id, sha256(init_data))`** (`TG-105`) |
| **4. Cross-Factory Bot Listing Leak** | `list_owned(pool, user_id)` returns all bots owned by `user_id` across every factory | ALWAYS use `list_owned_for_factory(pool, factory_id, user_id)` filtering `AND factory_id = ?2` (`TG-106`) |
| **5. Stale Owner Retention After Bot Transfer** | `transfer_tenant_owner` updates `factory_tenants.owner_id` but forgets `factory_paid_subscriptions.developer_id` & `SUB_BOT_ROUTES` | Atomically update BOTH `factory_tenants` AND `factory_paid_subscriptions` (scoped by `factory_id`) in one `BEGIN IMMEDIATE` transaction + update `SUB_BOT_ROUTES` (`TG-107`) |
| **6. Factory Admin Escalation / Cross-Factory Admin Leak** | Using legacy unscoped `factory_admins(user_id PK)` table or letting Factory A admin edit Factory A's `owner_id` | Use exclusively `factory_admins_scoped(PRIMARY KEY(factory_id, user_id))`, reject edits targeting `mf.owner_id`, and allow ONLY `is_scoped_factory_owner` to add/remove factory admins! |

---

## 3. Atomic User-to-User Bot Ownership Transfer Inside a Factory (`TG-107`)

Transferring a Sub-Bot from User `U1` to User `U2` inside Factory A touches **four synchronized state locations**. Missing ANY one of them creates a split-brain security bug:

```sql
BEGIN IMMEDIATE;
-- 1. Verify bot belongs strictly to this factory_id (prevents cross-factory transfer!)
SELECT owner_id FROM factory_tenants
WHERE tenant_id = ?1 AND factory_id = ?2;

-- 2. Transfer durable bot ownership + installer record
UPDATE factory_tenants
SET owner_id = ?3, installer_id = ?3
WHERE tenant_id = ?1 AND factory_id = ?2;

-- 3. Transfer active paid subscription developer attribution in the SAME transaction!
UPDATE factory_paid_subscriptions
SET developer_id = ?3, developer_username = ?4, updated_at = ?5
WHERE tenant_id = ?1 AND factory_id = ?2;
COMMIT;
```
Immediately after `COMMIT`:
4. Call `update_sub_bot_route_owner(tenant_id, new_owner_id)` in memory AND evict/refresh `active_bot_contexts` so the old owner (`U1`) loses `is_sudo` inside the bot in `< 1 ms`, stops receiving expiry notices, and immediately disappears from `list_owned_for_factory(factory_id, U1)`!

---

## 4. Multi-Tenant Cache-Key Poisoning Prevention & CI Audit

Real-world multi-tenant SaaS outages routinely come from a **single missing tenant segment in a cache key** (e.g. caching `bot_settings:{key}` or `user_bots:{user_id}` without `factory_id` / `bot_id`).

### Mandatory Cache-Key Namespace Grammar
Every in-memory `HashMap`/`DashMap` or Redis key in a Meta-Factory MUST obey one of these exact prefixes:

| State Scope | Mandatory Key Tuple | Example |
| :--- | :--- | :--- |
| **Platform Global (Tier 0)** | `("platform", metric_name)` | `platform:fleet_uptime` |
| **Tenant Factory (Tier 1)** | `(factory_id, resource_key)` | `("acme", "free_bots_enabled")` |
| **Factory Admin / User View (Tier 1+User)** | `(factory_id, user_id, view_key)` | `("acme", 111222, "owned_bots")` |
| **Mini App Verified Session** | `(factory_id, sha256(init_data))` | `sha256("acme\0" || init_data)` |
| **Force-Sub Probe / Membership Cache** | `(token_scope_hash(bot_token), bare_channel_id, user_id)` | `(0x9f1a..., 2476704383, 555666)` |
| **Sub-Bot Runtime State (Tier 2)** | `(bot_id, bare_chat_id, key)` | `("bot_1001", 2476704383, "locks")` |
| **FloodWait / Panel Coalescer** | `(token_scope_hash(bot_token), bare_chat_id[, msg_id])` | `(0x4c2b..., 2476704383, 94203)` |

### OWASP Multi-Tenant Cache Rules
1. **Never embed raw secrets (bot tokens, `initData`, passwords) as plain cache keys** — hash them so metrics/debug dumps never leak credentials.
2. **Untrusted request headers (`X-Factory-Id`, `Host`, query params) MUST be validated against the cryptographic token/route binding BEFORE consulting or writing any cache.**
3. **Invalidate every cache scope deterministically on tenant/bot mutation** (e.g., on sub-bot deletion: purge route map, command activity map, user cache scope, daily event cache scope, custom rights cache, and photo files).
