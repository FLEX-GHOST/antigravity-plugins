# Meta-Factory Subscription Lifecycle State Machine, Scoped Notifications & Isolation Verification

> **Core Law:** Subscription state transitions in a multi-tier Meta-Factory MUST be **deterministic, idempotent across restarts, strictly scoped by `factory_id`, and non-destructive to durable add-on entitlements**.

---

## 1. Complete 5-State User Sub-Bot Subscription State Machine

Each paid Sub-Bot inside a Tenant Factory moves through five strictly guarded states (keyed by `(factory_id, tenant_id)`):

```text
  ┌──────────────────┐   now >= expires_at - 24h && reminder_sent_at IS NULL
  │  1. ACTIVE PAID  │ ───────────────────────────────────────────────────────► [Send 24h Pre-Expiry Notice]
  │  now < expires   │                                                          SET reminder_sent_at = now
  └────────┬─────────┘
           │ now >= expires_at
           ▼
  ┌──────────────────┐   grace_notified_at == 0 (e.g. PAID_GRACE_PERIOD_SECS = 72h / 3 days)
  │  2. GRACE PERIOD │ ───────────────────────────────────────────────────────► [Notify Dev + Parent Factory Owner]
  │  expires <= now  │   (Paid features remain active during grace window!)     SET grace_notified_at = now
  │  < expires+72h   │
  └────────┬─────────┘
           │ now >= expires_at + 72h (grace exhausted)
           ▼
  ┌──────────────────┐   1. Snapshot music_allowed back onto factory_tenants (durable retention!)
  │  3. FINALIZING   │   2. Delete/expire row in factory_paid_subscriptions
  │     EXPIRY       │   3. Suspend live runtime music/voice worker for tenant_id
  │                  │   4. Sync/disable paid custom_rights on runtime
  └────────┬─────────┘   5. Read parent factory's SCOPED free_bots_enabled(factory_id):
           │
           ├── free_bots_enabled(factory_id) == true  ──► [4a. FREE TIER] (bot keeps running without paid perks)
           └── free_bots_enabled(factory_id) == false ──► [4b. STOPPED]   (status='stopped', evict context!)
                                                                │
  ┌──────────────────┐   Admin/User renews inside factory_id:   │
  │  5. SMART RENEW  │ ◄────────────────────────────────────────┘
  │  (from ANY state)│   • base = MAX(current_expires_at, now); new_expires = base + duration
  └──────────────────┘   • Reset reminder_sent_at=NULL, grace_notified_at=0, expired_notified_at=NULL
                         • Read durable factory_tenants.music_allowed (1 -> stays 1; 0 -> stays 0!)
                         • If status was 'stopped' due to free_bots_enabled==false -> restore 'running'
                         • Sync SUB_BOT_ROUTES(is_paid=true, expires_at=new_expires) immediately
```

### Critical Edge Cases Handled by This State Machine
1. **Idempotent Restart Safety:** Because `reminder_sent_at` and `grace_notified_at` are persisted atomically via guarded `UPDATE ... WHERE tenant_id = ?1 AND reminder_sent_at IS NULL`, restarting the Meta-Factory mid-sweep NEVER spam-notifies users twice!
2. **Exact-Day Deduction (`deduct_paid_subscription_days_scoped`):**
   - Always scope lookup AND update by `WHERE factory_id = ?1 AND tenant_id = ?2`.
   - Reject `days <= 0` or already-expired subscriptions.
   - If `old_expires_at - days * 86400 <= now`: immediately execute expiry finalization (`DeductPaidOutcome::Expired`) rather than leaving a zombie negative timestamp.
   - If still active (`new_expires_at > now`): reset `reminder_sent_at = NULL`, `grace_notified_at = 0`, `expired_notified_at = NULL` so the shortened subscription still triggers fresh reminders at the new threshold!
3. **Grace-Aware Free-Bot Toggle (`set_free_tenants_status_scoped`):**
   - When Factory A turns OFF `free_bots_enabled` (paid-only mode), iterate ONLY `factory_tenants WHERE factory_id = 'acme'` and **exempt every bot where `is_paid_within_grace(expires_at, now) == true`**!
   - Never touch Factory B's free bots (`TG-089`) and never prematurely kill a bot inside its 72-hour grace window!

---

## 2. Scoped Subscription Notification Routing (`TG-108`)

One of the subtlest white-label leaks in a Meta-Factory is **sending expiry/renewal alerts using the Primary Factory's bot token or sending them to the Primary Factory's owner**!

### Exact Dual-Channel Notification Resolution (`resolve_factory_subscription_context`)
For every expiring/grace/expired Sub-Bot `(factory_id, tenant_id)`:
1. **Resolve Parent Factory Identity Strictly from `tenant.factory_id`:**
   - Look up `meta_factories WHERE factory_id = tenant.factory_id` (or Primary config ONLY if `tenant.factory_id == PRIMARY_FACTORY_ID`).
   - Extract:
     - `parent_factory_bot_token` (decrypted via tenant DEK)
     - `parent_factory_owner_id` (`mf.owner_id`)
     - `parent_factory_admin_ids` (`SELECT user_id FROM factory_admins_scoped WHERE factory_id = ?1`)
     - `parent_factory_branding` (`Arc<BrandingSnapshot>` for renewal contact links / support handle)
2. **Message 1 — To the Sub-Bot's Owner (`subscription.developer_id`):**
   - Send via the **Sub-Bot's own token** (falling back ONLY to `parent_factory_bot_token` if the user blocked the sub-bot? No — follow single canonical path: send via sub-bot token for in-bot alerts or parent factory bot token for factory alerts, displaying strictly `parent_factory_branding` renewal link — NEVER Primary Factory branding!).
3. **Message 2 — To the Parent Factory's Owner & Scoped Admins:**
   - Send strictly via **`parent_factory_bot_token`** to `[parent_factory_owner_id] ∪ parent_factory_admin_ids` with a factory-scoped inline quick-renew button (`callback_data` carrying `tenant_id`, whose callback handler STILL enforces `tenant.factory_id == ctx.factory_id`!).
   - **ZERO messages sent to the Meta-Platform operator or to any sibling factory's owner/admins!**

---

## 3. Tier-1 Factory Expiry vs Tier-2 User Sub-Bot Expiry Interaction

| Event | Effect on Factory A (`acme`) | Effect on Factory A's Paid Sub-Bots (`B1`) | Effect on Factory B (`nova`) & Its Bots |
| :--- | :--- | :--- | :--- |
| **Factory A's Tier-1 B2B plan expires** | `meta_factories.is_active = 0`; Factory A webhook & Mini App return `404`/suspended | `B1` status set to `stopped` & context evicted, **BUT `B1`'s `factory_paid_subscriptions` row & `music_allowed` are PRESERVED intact!** | **ZERO impact** (100% isolated) |
| **Factory A's Tier-1 B2B plan is renewed** | `meta_factories.is_active = 1`; webhook & Mini App restored | `B1` automatically returns to `running` with its paid subscription & `music_allowed` intact! | **ZERO impact** |
| **User U1's Tier-2 Sub-Bot `B1` expires inside active Factory A** | Factory A stays active | `B1` enters 72h grace → downgrades to free (or stops if Factory A has `free_bots_enabled=false`), retaining `factory_tenants.music_allowed` for future smart renewal | **ZERO impact** on Factory A's User U2 (`B2`) or on Factory B |

---

## 4. Mandatory Automated Isolation Test Matrix (CI Verification Gate)

Before shipping any Meta-Factory release, run automated integration tests asserting EVERY row below:

1. **Inter-Factory Data Isolation:** Create `factory-a` (owner `1001`, sub-bot `bot_a1` owned by `2001`) and `factory-b` (owner `1002`, sub-bot `bot_b1` owned by `2001` — *same user ID across two factories!*). Assert:
   - `list_owned_for_factory("factory-a", 2001)` returns ONLY `[bot_a1]` (never `bot_b1`).
   - `list_paid_subscriptions_for_factory("factory-a")` returns ZERO rows from `factory-b`.
   - `deduct_paid_subscription_days_scoped("bot_b1", "factory-a", 5)` returns `None` / `404` and leaves `bot_b1` untouched.
2. **Inter-Factory Force-Sub Isolation:** Enable force-sub + add channel `-100555` in `factory-a`; keep disabled in `factory-b`. Assert:
   - `get_factory_subscription_enabled_scoped("factory-b") == false`.
   - `list_subscription_channels_scoped("factory-b")` is empty.
   - `delete_subscription_channel_scoped("factory-b", factory_a_chan_row_id)` returns `false` and leaves `factory-a`'s channel intact.
3. **Intra-Factory Multi-User & Multi-Bot Isolation:** Inside `factory-a`, User `2001` owns `bot_a1` (paid + `music_allowed=1`) and `bot_a2` (free + `music_allowed=0`); User `2002` owns `bot_a3` (paid + `music_allowed=0`). Assert:
   - `bot_a1` is paid & music allowed; `bot_a2` is NOT paid & music NOT allowed; `bot_a3` is paid & music NOT allowed.
   - User `2002` attempting to modify `bot_a1` receives `404`.
4. **Smart Renewal Retention:** Expire both `bot_a1` (`music_allowed=1`) and `bot_a3` (`music_allowed=0`) past grace → run `cleanup_expired_paid_subscriptions` → renew both for 1 month. Assert:
   - `bot_a1` automatically restores `music_allowed == true`!
   - `bot_a3` stays `music_allowed == false` (never accidentally unlocked)!
5. **Non-Transitive Authority & Ownership Transfer:**
   - Assert Meta-Owner (`999`) calling `is_scoped_factory_owner("factory-a", 999)` returns `false`.
   - Transfer `bot_a1` from `2001` to `2003` inside `factory-a`: assert `factory_tenants.owner_id == 2003`, `factory_paid_subscriptions.developer_id == 2003`, `list_owned_for_factory("factory-a", 2001)` no longer contains `bot_a1`, and `list_owned_for_factory("factory-a", 2003)` contains `bot_a1`.
6. **Zero-Orphan Offboarding:** Delete `factory-a` → assert `factory-a` rows across all 8 control-plane tables are `0`, `factory-b` rows are 100% untouched, `meta_factory_logs` retains the `offboarded` audit entry, and `factories/factory-a/` is removed.
