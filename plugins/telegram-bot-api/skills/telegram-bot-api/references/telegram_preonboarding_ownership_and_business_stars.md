# Telegram Pre-Onboarding, Installer-vs-Owner Sovereignty, Managed Bots & Recurring Stars/Business APIs

> **Scope**: Multi-tenant admin-provisioned pre-onboarding before a customer's first `/start`, immutable audit provenance (`installer_id`/`created_by`) vs canonical ownership (`owner_id`), CWE-863 privilege-retention defense, native user pickers (`KeyboardButtonRequestUsers` / `UsersShared`), deep-link claim token hardening, Bot API 9.6–10.5 Managed Bots (`KeyboardButtonRequestManagedBot`, `PreparedKeyboardButton`), recurring Telegram Stars subscriptions (`subscription_period = 2592000`), and Business Accounts (`BusinessBotRights`).

---

## 1. Immutable Audit Provenance (`installer_id`) vs Mutable Canonical Ownership (`owner_id`) (`TG-131`)

In multi-tenant Bot Factories, an administrator or factory owner frequently provisions a paid bot **on behalf of a customer** (`target_owner_id`). Mixing the installation actor with runtime ownership causes both personal-list contamination and **CWE-863 (Privilege Retention)** vulnerabilities.

### Canonical Two-Column Separation Rule (OWASP Multi-Tenant Standard)

| Column | Mutability | Purpose | Allowed in Personal "My Bots" / User Auth? |
| :--- | :--- | :--- | :--- |
| **`installer_id` (`created_by`)** | **Immutable** (audit trail) | Records who clicked "Install" for forensics, admin panels, and operator attribution (`Installer ID`). | **NEVER!** Including `OR installer_id = ?1` leaks every customer bot into the admin's personal "My Bots" list, inflates personal bot limits, and grants a demoted admin permanent shadow control/delete access (`TG-131`). |
| **`owner_id` (`current_owner_id`)** | **Mutable** (canonical owner) | Identifies the single active Telegram `user_id` who owns the bot (paired atomically with `factory_paid_subscriptions.developer_id`). | **ALWAYS.** All personal listings (`list_owned_for_factory`), user-level mutations (`delete_owned`), and Mini App `/app-api/bots` ownership checks MUST filter strictly by `owner_id` (and scoped `developer_id`). |

### Mandatory Lifecycle State Transitions

| Lifecycle Event | `installer_id` | `owner_id` & `paid.developer_id` | Factory Owner / Scoped Admin Access |
| :--- | :--- | :--- | :--- |
| Self-install by user `U` | `U` | `U` | Via `is_scoped_factory_owner` / `has_scoped_factory_panel_access` (Admin Panel) |
| Admin `A` provisions bot for customer `C` | `A` (audit only) | **`C`** (both `owner_id` & `developer_id`) | Admin Panel only — **ZERO** appearance in `A`'s personal "My Bots"! |
| Voluntary ownership transfer (`C -> D`) | Unchanged (or updated per policy) | Atomically updated to **`D`** inside `BEGIN IMMEDIATE` + route cache refresh | Admin Panel only; `C` immediately loses all personal & billing access (`TG-107`) |
| Admin `A` demoted to normal user | Unchanged | Unchanged (`C`) | **`A` loses ALL control immediately** because `installer_id` grants zero runtime privileges! |

---

## 2. Admin-Provisioned Pre-Onboarding (Before Customer's First `/start`) (`TG-132`, `TG-133`)

Official Telegram Bot API rules state:
- **Bots cannot initiate private conversations** (`403 Forbidden: bot can't initiate conversation with a user`).
- **`getChat(user_id)` fails with `400 Bad Request: chat not found`** if the user has never interacted with that specific bot.
- **HOWEVER, Telegram numeric `user_id`** (up to **52 significant bits** — store strictly as signed 64-bit `BIGINT` / SQLite `INTEGER`) is **globally immutable** even before the customer ever opens your factory bot!

### 3 Official Ways to Acquire `target_owner_id` Before First `/start`

1. **Direct Numeric `user_id`** (`1234567890` or `tg://user?id=1234567890`):
   - Accept unconditionally as a valid `i64 > 0` without requiring `getChat(id)` to succeed!
   - Treat `getChat` username enrichment as best-effort optional metadata (defaulting `developer_username` to `""` until the customer's first `/start`).
2. **Native Telegram User Picker (`KeyboardButtonRequestUsers` -> `UsersShared` / `SharedUser`, `TG-135`)**:
   - Available in **private chats only**.
   - Fields: `request_id` (unique signed 32-bit int), `user_is_bot: false`, `max_quantity: 1..10` (default `1`), `request_name: true`, `request_username: true`, `request_photo: true`.
   - Returns a `users_shared` service message containing `SharedUser { user_id, first_name, last_name, username, photo }`.
   - Official Bot API caveat: *"The bot may not have access to the user and could be unable to use this identifier, unless the user is already known to the bot by some other means"* — meaning you **CAN** immediately persist `shared_user.user_id` as `owner_id`, and defer sending private DMs until the user taps `/start`!
3. **MTProto `contacts.resolveUsername`** (`@username` -> immutable 64-bit `user_id`):
   - Immediately convert `@username` into its immutable numeric `user_id` at install time and store **`owner_id` (INTEGER)** — **NEVER** bind ownership by mutable `@username` (`TG-132`), because users can change or release Telegram usernames at any time!

### Zero-Click Automatic Account Binding on First `/start` & Mini App Login

Because `factory_tenants.owner_id` and `factory_paid_subscriptions.developer_id` are already populated with the customer's immutable 64-bit `user_id` at provisioning time:
1. **Zero-Click Discovery**: The millisecond the customer sends `/start` to the factory bot (or opens the Mini App with HMAC-SHA256 / Ed25519-verified `initData.user.id`), `list_owned_for_factory(pool, factory_id, user_id)` **automatically** returns every bot pre-provisioned for them — zero claim code or manual support intervention needed!
2. **Opportunistic Profile Backfill on `/start`**: When the customer arrives on `/start`, refresh `cached_users` and backfill any empty `developer_username` in `factory_paid_subscriptions` using the live `message.from.username`.
3. **Real-Time Reachability via `my_chat_member`**: Subscribe explicitly to `my_chat_member` in `allowed_updates`. When a pre-provisioned customer starts/unblocks (`member`) or blocks (`kicked`) the factory bot, update their DM reachability state immediately instead of blindly firing `403` alerts.
4. **Hardened Deep-Link Claim Tokens (When Pre-Provisioning Without Known `user_id`, `TG-133`)**:
   - Format: `https://t.me/<factory_bot>?start=<token>` (reaches bot as `/start <token>`).
   - Official Telegram constraint: `1–64` chars strictly from `[A-Za-z0-9_-]` (`secrets.token_urlsafe(16)` = 22 chars; never include `=`, `&`, `?`, or spaces!).
   - Security invariants: accept strictly from **`chat.type == "private"`** (never groups!), enforce short TTL (e.g. `10–30 min`), consume **atomically once** (`UPDATE ... WHERE consumed_at IS NULL`), verify recipient binding if an intended `user_id` was recorded, and keep the action idempotent if the already-bound owner taps the same link twice.

---

## 3. Managed Bots & `PreparedKeyboardButton` (Bot API 9.6–10.5)

Official Telegram Bot API 9.6+ natively supports bot-factory creation flows without manual `@BotFather` token copy-pasting:
- Enable `can_manage_bots` via `@BotFather` Mini App or `setMySettings(can_manage_bots=true)`.
- **Reply Keyboard Creation (`KeyboardButtonRequestManagedBot`)**:
  - `request_id` (signed 32-bit int), `suggested_name`, `suggested_username`.
  - **`suggested_username` rule**: Must end with `"bot"`. If the creating user has **Telegram Premium**, it may also end with `"agent"`, `"ai"`, `"app"`, or `"game"` (assigned as a secondary username alongside an auto-assigned `*bot` primary username).
- **Direct Link Creation**: `https://t.me/newbot/{manager_bot_username}/{suggested_bot_username}[?name={suggested_bot_name}]`.
- **Mini App Native Pickers (`savePreparedKeyboardButton`)**: Returns `PreparedKeyboardButton` so Mini Apps can invoke native Telegram user/chat/managed-bot pickers (`WebApp.requestChat`, etc.).
- **Lifecycle Updates & Token APIs**: Listen for `managed_bot` (`ManagedBotUpdated`) and `message.managed_bot_created` (`ManagedBotCreated`); fetch/rotate tokens programmatically via `getManagedBotToken` and `replaceManagedBotToken`.

---

## 4. Telegram Stars Recurring Subscriptions & Business Accounts (`TG-134`)

### A. Recurring Telegram Stars Subscriptions (`createInvoiceLink`)

| Parameter / Field | Official Bot API Specification | Pitfall / Audit Rule |
| :--- | :--- | :--- |
| `currency` | Strictly `"XTR"` | Required for Stars subscriptions. |
| `provider_token` | `""` (empty string) or omitted | Non-empty `provider_token` returns HTTP `400` (`TG-042`). |
| `prices` | JSON array with **exactly 1** `LabeledPrice` | Max amount **`10,000` XTR** per subscription period (`TG-134`)! |
| `subscription_period` | Strictly **`2592000`** seconds (30 days) | Any other integer is rejected by Telegram (`TG-134`)! |
| `max_tip_amount` / `need_*` / `is_flexible` | Not supported / ignored for `XTR` | Omit shipping/tip params on Stars invoices. |
| Renewal signals (`SuccessfulPayment`) | `subscription_expiration_date`, `is_recurring`, `is_first_recurring` | Credit idempotently by `telegram_payment_charge_id`; cancel/restore via `editUserStarSubscription`. |

### B. Telegram Business Accounts (`BusinessBotRights` & Stars/Gifts)

Business bots receive `business_connection` updates carrying granular **`BusinessBotRights`** (replaced legacy `can_reply` boolean in Bot API 9.0):
- **Messaging rights**: `can_reply` (private chats with incoming messages within the **last 24 hours**), `can_read_messages` (`readBusinessMessage`), `can_delete_sent_messages`, `can_delete_all_messages` (`deleteBusinessMessages`).
- **Profile & Account rights**: `can_edit_name`, `can_edit_bio`, `can_edit_profile_photo` (`InputProfilePhoto`), `can_edit_username`, `can_manage_stories`.
- **Business Stars & Gifts**: `getBusinessAccountStarBalance` (`StarAmount`), `transferBusinessAccountStars`, `getBusinessAccountGifts` (`OwnedGiftRegular` / `OwnedGiftUnique`), `convertGiftToStars`, `upgradeGift`, and `createInvoiceLink(business_connection_id=...)` (Stars only).
