# Telegram Bot Management, Programmatic Settings & AI Agent Platform (Bot API 9.6–10.5)

> **Primary Sources:** Verbatim from `https://core.telegram.org/bots/api`, `https://core.telegram.org/bots/api-changelog`, and `https://core.telegram.org/bots/features` covering Bot API **9.6 (Apr 3, 2026)** through **10.5 (Nov 22, 2026)**.

---

## 1. Native Managed Bots Architecture (Bot API 9.6 → 10.5)

Telegram natively supports **Manager Bots** that allow users to create, configure, and delegate child bots without ever manually copying tokens out of `@BotFather`. Every managed child bot has **two parties**: the human user who created and owns it, and the **Manager Bot** that fetches its token and runs it through the standard Bot API.

### 1.1 Enabling Bot Management Mode
A bot can enable management of child bots in two ways:
1. `@BotFather` Mini App -> Bot Settings -> **Bot Management Mode**.
2. Programmatically via **`setMySettings`** (Bot API 10.5):
   ```json
   POST /bot<MANAGER_TOKEN>/setMySettings
   { "can_manage_bots": true }
   ```
Verify via `getMe` -> `BotFullInfo.can_manage_bots === true`.

### 1.2 Three Native Child-Bot Creation Flows

| Trigger | Where It Works | Format / Mechanism |
| :--- | :--- | :--- |
| **Creation Deep Link** | Anywhere (web, chat, channel, button URL) | `https://t.me/newbot/{manager_bot_username}/{suggested_username}?name={suggested_name}` (query `name` URL-encoded, optional) |
| **Reply Keyboard Button** | Private chats only (`ReplyKeyboardMarkup`) | `KeyboardButton.request_managed_bot`: `{ "request_id": 1001, "suggested_name": "Shop Helper", "suggested_username": "ShopHelperBot" }` |
| **Mini App Picker** | Inside Mini Apps (`Telegram.WebApp`) | Backend calls `savePreparedKeyboardButton` -> Mini App calls `WebApp.requestChat` / prepared button flow |

**Bot API 10.4 Secondary Username Suffixes (Telegram Premium Creators):**
- Normally `suggested_username` must end with `"bot"`.
- If the user creating the bot has Telegram Premium, `suggested_username` may also end with **`"agent"`**, **`"ai"`**, **`"app"`**, **`"game"`**, or **`"gay"`** (up to 2 owned bots). Telegram assigns that suffix as a **secondary username** and automatically generates a standard `*bot` primary username alongside it (`BotFullInfo.active_usernames` returns all active usernames).

### 1.3 Creation, Token Rotation & Ownership Transfer Signals

When a user confirms child-bot creation, Telegram notifies the Manager Bot via **two signals**:
1. **`Update.managed_bot`** (`ManagedBotUpdated { user: User, bot: User }`):
   - Emitted on **three lifecycle events**: (a) child bot created, (b) child bot token rotated/changed by owner, (c) child bot ownership transferred to another user!
   - Always include `"managed_bot"` in `setWebhook.allowed_updates`!
2. **`Message.managed_bot_created`** (`ManagedBotCreated { bot: User }`): Service message inside the private chat when created via `request_managed_bot`.

### 1.4 Token & Access-Control Methods

| Method | Parameters | Returns | Production Behavior |
| :--- | :--- | :--- | :--- |
| **`getManagedBotToken`** | `user_id: Integer` (child bot ID) | `String` (token) | Fetches the active Bot API token for the managed child bot. Call immediately upon receiving `Update.managed_bot` (creation OR token change!). |
| **`replaceManagedBotToken`** | `user_id: Integer` | `String` (new token) | Atomically revokes the child bot's current token and returns a new one without `@BotFather`. **Immediately update** AEAD vault, HMAC Mini App verification secret, and verify `getWebhookInfo`. |
| **`getManagedBotAccessSettings`** | `user_id: Integer` | `BotAccessSettings` | Returns `{ is_access_restricted: Boolean, added_users?: Array<User> }`. |
| **`setManagedBotAccessSettings`** | `user_id`, `is_access_restricted`, `added_user_ids?: Array<Integer>` | `True` | Restricts bot usage strictly to its owner + up to **10 whitelisted user IDs** (`added_user_ids` ignored when `is_access_restricted: false`). |
| **`getUserPersonalChatMessages`** | Authorized personal chat query (Bot API 10.0) | Messages | Retrieves personal chat history strictly within granted managed/business scope. |

### 1.5 Managed Bot Onboarding Pipeline (Zero-Downtime Factory Pattern)
1. Receive `Update.managed_bot` -> inspect `managed_bot.bot.id` and `managed_bot.user.id`.
2. Call `getManagedBotToken(user_id = managed_bot.bot.id)` with Manager Bot token.
3. Encrypt child token in tenant AEAD vault (`XChaCha20-Poly1305`), compute keyed HMAC webhook route token, and persist `(tenant_id, bot_id, owner_id)`.
4. Call `setMySettings` on the child bot (e.g. `can_join_groups`, `can_read_all_group_messages`, `has_topics_enabled`, `callback_query_mode`) and register its webhook via `setWebhook` with a fresh 32-byte `secret_token`.
5. If a subsequent `Update.managed_bot` arrives for an existing `bot_id`:
   - Re-call `getManagedBotToken(bot_id)` -> if token changed, atomically swap the encrypted token & Mini App HMAC key in memory without losing the tenant's SQLite DB or `file_id` cache (same `bot_id`!).
   - Compare `managed_bot.user.id` -> if owner changed, migrate tenant ownership record cleanly!

---

## 2. Programmatic Bot Settings (`setMySettings`) & `BotFullInfo` Split (Bot API 10.5)

### 2.1 Breaking Schema Change: `getMe` -> `BotFullInfo`
In Bot API 10.5 (Nov 22, 2026), Telegram split bot-specific metadata out of `User` into **`BotFullInfo`**:
- **`User` retains ONLY:** `id`, `is_bot`, `first_name`, `last_name?`, `username?`, `language_code?`, `is_premium?`, `added_to_attachment_menu?`.
- **`BotFullInfo` (`getMe` return type) contains:** `id`, `is_bot`, `first_name`, `username?`, `active_usernames?`, `can_join_groups`, `can_read_all_group_messages`, `supports_guest_queries`, `supports_inline_queries`, `inline_query_placeholder?`, `needs_inline_query_location`, `can_connect_to_business`, `has_main_web_app`, `has_topics_enabled`, `allows_users_to_create_topics`, `has_topic_sidebar`, `can_manage_bots`, `supports_join_request_queries`.

### 2.2 Complete `setMySettings` Parameter Matrix (Omitted Fields Remain Unchanged)

| Parameter | Type | Effect |
| :--- | :--- | :--- |
| `supports_inline_queries` | `Boolean` | Enable/disable inline mode |
| `inline_query_placeholder` | `String` | Input placeholder after `@username` (`""` resets default) |
| `needs_inline_query_location` | `Boolean` | Request user location on every inline query |
| `inline_feedback_share_denominator` | `Integer` | Sampling denominator for `chosen_inline_result`: `1`, `10`, `100`, `1000`, or `0` (disable) |
| `can_join_groups` | `Boolean` | Allow/disallow adding bot to groups |
| `can_read_all_group_messages` | `Boolean` | **`true` disables privacy mode**; `false` enables privacy mode |
| `can_connect_to_business` | `Boolean` | Allow Telegram Business account connections |
| `can_manage_bots` | `Boolean` | Enable/disable Bot Management Mode |
| `supports_guest_queries` | `Boolean` | Allow Guest Mode invocations from chats the bot is not a member of |
| `supports_join_request_queries` | `Boolean` | Allow assigning bot as a chat Guard Bot for join request verification |
| `has_topics_enabled` | `Boolean` | Enable forum topic threads in private chats with the bot |
| `allows_users_to_create_topics` | `Boolean` | Let users create/delete topics in private chats with the bot |
| `has_topic_sidebar` | `Boolean` | Display private-chat topics in a dedicated sidebar |
| `can_communicate_with_bots` | `Boolean` | Opt in to direct bot-to-bot messaging (groups, private chats, business accounts) |
| `callback_query_mode` | `String` | `"default"` (`message` / `InaccessibleMessage`), `"auto"` (`inline_message_id` when message inaccessible), `"inline"` (always `inline_message_id`) |

### 2.3 Bot Owner Bulk Invites (Bot API 10.5)
- Link format: `https://t.me/botinvite/<bot_username>` lets the bot owner invite up to **10 users at once** to private chats with the bot.
- Invited users grant the bot immediate permission to message them; tracked via service message `WriteAccessAllowed.inviter` (`User`).

---

## 3. Native AI Agent Primitives: Streaming Drafts, Private Topics, Guest Mode & Bot-to-Bot

### 3.1 Streaming AI Replies (`sendMessageDraft` & `sendRichMessageDraft`)
- **Private chats only**, supporting `message_thread_id` for threaded AI conversations.
- **`draft_id` (required non-zero `Integer`):** Updating a draft with the **same `draft_id`** animates text/blocks smoothly in place; changing `draft_id` replaces without animation.
- **Thinking indicator:** Pass empty `text: ""` to `sendMessageDraft` to display native *"Thinking..."*, or include `<tg-thinking>` / `InputRichBlockThinking` inside `sendRichMessageDraft` (`<tg-thinking>` is **forbidden** in persistent `sendRichMessage`).
- **30-second ephemeral preview rule:** Drafts automatically expire after ~30s and are NOT permanent chat history — once generation finishes, **always call `sendMessage` or `sendRichMessage`** to persist the final output.
- **User cancellation (`can_stop` & `keep_on_stop`):**
  - Pass `can_stop: true` to show a native **Stop** button on the streaming draft.
  - Pass `keep_on_stop: true` to keep the partial preview briefly visible on screen while you persist it as a real message.
  - Listen for **`Update.stopped_message_generation`** (`MessageGenerationStopped { chat, message_thread_id?, draft_id }`) and trigger your LLM stream's `AbortController` / `CancellationToken` immediately!

### 3.2 Private Chat Topics & Deep Links
- Enable via `setMySettings({ has_topics_enabled: true, allows_users_to_create_topics: true, has_topic_sidebar: true })`.
- Manage with `createForumTopic`, `editForumTopic`, `deleteForumTopic`.
- Direct link to a user's private topic (Bot API 10.4): `https://t.me/<bot_username>/<message_thread_id>` (opens strictly for the user who owns that topic).

### 3.3 Guest Mode & Bot-to-Bot Multi-Agent Delegation (Bot API 10.0)
- **Guest Mode:** A bot with `supports_guest_queries: true` can be summoned in chats **it is NOT a member of**. Incoming update arrives in `Update.guest_message` with `Message.guest_bot_caller_user`, `Message.guest_bot_caller_chat`, and `Message.guest_query_id`. Reply with **`answerGuestQuery(guest_query_id, result)`** -> returns `SentGuestMessage`.
- **Bot-to-Bot Communication:** When both bots enable `can_communicate_with_bots: true`, bots can message each other directly via `@username` and Business Bots can reply to other bots, enabling coordinator -> specialist agent pipelines.

---

## 4. Guard Bots (Join Request Queries), Business Checklists, Communities & Ephemeral Replies

### 4.1 Guard Bots & Join Request Mini App Gate (Bot API 10.1–10.5)
1. Enable `setMySettings({ supports_join_request_queries: true })`. Chat admins assign the bot (`ChatFullInfo.guard_bot`).
2. Incoming `Update.chat_join_request` carries **`ChatJoinRequest.query_id`** (when acting as guard bot).
3. **Hard 10-Second SLA:** When `query_id` is present, you MUST call either:
   - **`answerChatJoinRequestQuery(chat_join_request_query_id, result)`** where `result` is `"approve"`, `"decline"`, or `"queue"` (pass to human admins), OR
   - **`sendChatJoinRequestWebApp(chat_join_request_query_id, web_app_url)`** to launch an interactive Mini App verification screen (receives `WebAppInitData.chat_join_request_query_id`), then finalize via `answerChatJoinRequestQuery`.
4. Outside guard-bot queries, bots with `can_invite_users` have a **5-minute window** via `ChatJoinRequest.user_chat_id` to message the applicant before calling `approveChatJoinRequest` / `declineChatJoinRequest`.

### 4.2 Ephemeral Messages & Callback Overlays (Bot API 10.3–10.5)
- Send private in-group messages visible only to one user via `ephemeral_message_parameters: EphemeralMessageParameters` across 14 send methods (`sendMessage`, `sendRichMessage`, `sendPhoto`, `sendVideo`, `sendDocument`, etc.).
- **Bot API 10.4 callback shortcut:** Specify `ephemeral_message_parameters: { callback_query_id }` **without** `receiver_user_id` (and omit `chat_id`) within **15 seconds** of the tap (works in all chats except channel direct-messages chats; still call `answerCallbackQuery`).
- Edit in place via `editEphemeralMessageText`, delete via `deleteEphemeralMessage` (Bot API 10.5). **Caveat:** Telegram does NOT guarantee ephemeral delivery if the target user is offline — never rely on ephemeral messages for durable audit logs.

### 4.3 Checklists, Communities, Channel Direct Messages & Suggested Posts
- **Business Checklists:** `sendChecklist(business_connection_id, chat_id, checklist: InputChecklist)` (title `1–255` chars, `1–30` tasks in `InputChecklistTask`; editable via `editMessageChecklist`; completion events arrive in `ChecklistTasksDone` / `ChecklistTasksAdded`).
- **Communities (Bot API 10.3):** Group multiple chats/channels/bots (`Community`, `CommunityChatAdded`, `CommunityChatJoined`, `CommunityChatRemoved`).
- **Channel Direct Messages & Suggested Posts:** `ChatFullInfo.is_direct_messages`, `parent_chat`, `direct_messages_topic_id`. Proposed posts carry `SuggestedPostParameters` (`price` in `"XTR"` `5..100,000` or `"TON"` `10^7..10^13` nanograms; `send_date` `300s..30d` ahead). Approve with `approveSuggestedPost` (`can_post_messages`) or decline with `declineSuggestedPost` (`can_manage_direct_messages`). **Hard Payout Invariant:** Published `Message.is_paid_post === true` posts **MUST NOT be deleted for 24 hours** to receive payout.
- **Live Photos, TON Cards & Share Themes (Bot API 10.0–10.4):** `sendLivePhoto` (`photo` + `video`), `ChatFullInfo.ton_wallet_card` (`TonWalletCard`, `AreaPosition` renamed from `StoryAreaPosition`), `Message.ton_wallet_transfer`, `MessageEntity` types `"ton_address"` & `"bank_card_number"`, `getChatShareThemeBackdrops`, `getUniqueGift`, and `deleteBusinessAccountGift`.
