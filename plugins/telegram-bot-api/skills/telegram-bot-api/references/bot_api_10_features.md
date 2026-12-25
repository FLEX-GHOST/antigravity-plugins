# Telegram Bot API 10.x Cutting-Edge Features

This reference documents the breakthrough capabilities introduced in Telegram Bot API 10.0 through **Bot API 10.5** (released November 22, 2026).

---

## 1. Guest Mode Architecture (`guest_message` & `answerGuestQuery`)

Bot API 10.0 introduced **Guest Mode**, a transformative architecture enabling bots to interact with chats **where the bot is NOT an active member**.

### How Guest Mode Operates:
1. When a user in a group, supergroup, or direct chat invokes a bot that supports guest mode, Telegram dispatches a guest query.
2. In `BotFullInfo` (returned by `getMe` — split from `User` in Bot API 10.5), `supports_guest_queries` indicates whether the bot can receive guest queries.
3. Telegram delivers an incoming `Update` containing:
   - `guest_message`: An incoming message originating from a guest interaction.
   - `Message.guest_bot_caller_user`: User who invoked the guest query.
   - `Message.guest_bot_caller_chat`: The chat where the invocation took place.
   - `Message.guest_query_id`: Nonce identifying the query session.

### Answering Guest Queries (`answerGuestQuery`):
- **Method**: `POST /answerGuestQuery`
- **Parameters**:
  - `guest_query_id` (String, Required): ID of the guest query session.
  - `result` (InputRichMessage or standard message content): The generated response.
- **Return Type**: `SentGuestMessage` containing the message identifier and display status.

---

## 2. Bot-to-Bot Communication Protocol

Historically, Telegram Bot API completely isolated bots from each other to prevent recursive bot loops. Bot API 10.0 introduces controlled, opted-in inter-bot communication:

### Capabilities:
- **Direct Bot Messaging**: Bots can message other bots via their `@username` if both bots have enabled bot-to-bot communication in their settings.
- **Business Bot Replies**: Bots acting on behalf of a Telegram Business account can reply to other bots.
- **Access Configuration Methods**:
  - `getManagedBotAccessSettings`: Inspect permissions and restrictions.
  - `setManagedBotAccessSettings`: Configure bot communication rights.

---

## 3. Live Photos (`sendLivePhoto`)

Telegram now supports native iOS-style and Android Motion Photos, combining a high-resolution still image with an embedded short micro-video:

### Method:
- `POST /sendLivePhoto`

### Objects:
- `LivePhoto`: Represents a received live photo in `Message.live_photo`.
- `InputMediaLivePhoto`: Used in `sendMediaGroup` and `editMessageMedia`.
- `InputPaidMediaLivePhoto`: Sellable live photos via `sendPaidMedia`.

### Parameters:
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `chat_id` | `Integer` or `String` | **Yes** | Target chat ID or username. |
| `photo` | `InputFile` or `String` | **Yes** | The still photo component. |
| `video` | `InputFile` or `String` | **Yes** | The short video animation clip. |
| `caption` | `String` | Optional | Caption text. |
| `has_spoiler` | `Boolean` | Optional | Tap-to-reveal spoiler overlay. |

---

## 4. Modern Interactive Polls

Bot API 10.0 significantly overhauled the polls architecture:

### 4.1 Rich Media Inside Polls:
- Bots can now attach photos, videos, animations, stickers (`InputMediaSticker`), locations (`InputMediaLocation`), or venues (`InputMediaVenue`) to:
  1. The main poll question (`media`).
  2. The explanation displayed when a user fails a quiz (`explanation_media`).
  3. Individual poll options (`PollOption.media`).

### 4.2 Membership & Geolocation Restrictions:
- **`members_only: true`**: Only authenticated members of the chat can cast a vote (prevents outside forwarding brigade voting).
- **`country_codes: ["AE", "SA", "QA"]`**: Restricts voting eligibility strictly to users located within specified ISO country codes!

### 4.3 Single-Option Polls:
- The minimum number of options was decreased from 2 to **1** (allowing single-action confirmation polls and petition buttons).
- **Bot API 9.6 Quiz Breaking Change (`correct_option_ids`):** `sendPoll` and `Poll` replaced singular `correct_option_id` with array `correct_option_ids`.

## 4.4 Ephemeral Messages & Mini App Origin Protection (Bot API 10.2–10.5)

- **Mini App Same-Origin Enforcement (Bot API 10.2, active July 20, 2026):** Telegram switched on origin protection for all Mini Apps on **20 July 2026** — WebApp bridge methods invoked from a different origin fail unless the bot owner explicitly opts out in the `@BotFather` Mini App.
- **Unified `ephemeral_message_parameters` (Bot API 10.3 → 10.4 → 10.5):**
  - Replaced legacy top-level `receiver_user_id` and `callback_query_id` parameters across 13+ send methods (`sendMessage`, `sendRichMessage`, `sendPhoto`, `sendVideo`, etc.).
  - **Bot API 10.4 (Nov 9, 2026):** Bots can send an ephemeral reply to a `callback_query` in any chat (except channel direct-messages chats) by specifying `ephemeral_message_parameters.callback_query_id` **without** `receiver_user_id` (and `chat_id` becomes optional). Must be sent within **15 seconds** of the callback query.
  - **Bot API 10.5 (Nov 22, 2026):** Added `deleteEphemeralMessage` and `t.me/botinvite/<bot_username>` (allowing bot owners to invite up to 10 users at once to private chats with the bot, tracked via `WriteAccessAllowed.inviter`).
  - **Delivery Guarantee Warning (Official Docs):** Telegram explicitly warns *"It is not guaranteed that the ephemeral message will be received, especially if the user is offline."* Use ephemeral messages for transient per-user feedback, NOT for mission-critical durable audit logs or persistent admin panels.

---

## 5. Granular Reaction Management

Bots have full administrative control over reactions in groups and channels:

### Permissions:
- `ChatPermissions.can_react_to_messages`: Restricts/grants member reaction rights.

### Reaction Cleanup Methods:
- `deleteAllMessageReactions(chat_id, message_id)`: Removes all reactions from a message.
- `deleteMessageReaction(chat_id, message_id, user_id)`: Removes a specific user's reaction.
- `getChatAdministrators(chat_id, return_bots=true)`: New `return_bots` flag to explicitly inspect administrator bots.

---

## 6. Community Chat Joined Service Messages (`CommunityChatJoined`)

In Bot API 10.3, Telegram introduced support for community chat joins:
- Field: `Message.community_chat_joined`
- Object: `CommunityChatJoined`
- Dispatched as a service message when a user joins a chat directly originating from a Telegram community directory.

---

## 7. Video Server-Side Re-Encoding Gotcha (`message_id: 0`)

Introduced in Bot API 7.11:
- When a bot sends, copies, or forwards a video to a group or channel with a **sufficiently large audience**, Telegram may automatically schedule the message on the server while the video is being re-encoded into multiple resolutions.
- **Critical Invariant**: During this re-encoding phase, the returned `Message` object has:
  ```json
  { "message_id": 0 }
  ```
- Bots **cannot interact with, edit, or pin** this message until the server finishes processing and the message is actually delivered to the chat.

---

## 8. Personal Chat Messages Retrieval (`getUserPersonalChatMessages`)

Introduced in Bot API 10.0 for managed and business bots:
- Method: `getUserPersonalChatMessages`
- Enables authorized bots to inspect personal chat history within granted scope.
- Configured and guarded via `BotAccessSettings`, `getManagedBotAccessSettings`, and `setManagedBotAccessSettings`.

---

## 9. Native Managed Bots Architecture (Bot Factory API)

Telegram Bot API provides native multi-bot management capabilities, allowing a parent "Manager Bot" to spawn, inspect, rotate tokens, and supervise child bots:

### 9.1 Manager Bot Configuration:
- `BotFullInfo.can_manage_bots: true` *(moved from `User` in Bot API 10.5)*: Indicates in `getMe` that the bot is registered to create and manage other bots.
- Update `managed_bot`: Emitted whenever a child bot is created, its token rotated, or its owner updated.
- Object `ManagedBotUpdated`:
  - `user`: `User` who created/owns the child bot.
  - `bot`: `User` descriptor of the child bot.

### 9.2 Token Management Methods:
- `getManagedBotToken(user_id)`: Fetches the active authentication token for a managed child bot.
- `replaceManagedBotToken(user_id)`: Revokes the current token and returns a newly generated token string.

### 9.3 Access Control & Isolation (`BotAccessSettings`):
- `getManagedBotAccessSettings(user_id)`: Returns current `BotAccessSettings`.
- `setManagedBotAccessSettings(user_id, is_access_restricted, added_user_ids)`:
  - `is_access_restricted: true`: Restricts access to the bot strictly to its owner and up to 10 explicitly whitelisted `added_user_ids`.

---

## 10. Channel Direct Messages & Suggested Posts Protocol

Channels can feature a dedicated forum-like directory for direct messages, allowing users to privately message channel administrators in dedicated topics:

### 10.1 Channel Direct Messages:
- `ChatFullInfo.is_direct_messages: true`: Identifies that a chat is the direct messages directory of a channel.
- `ChatFullInfo.parent_chat`: Points to the corresponding parent channel.
- `direct_messages_topic_id`: Topic identifier within the direct messages directory.
- `DirectMessagesTopic`: Contains `topic_id` and `user` (the user who opened the inquiry topic).

### 10.2 Suggested Posts Workflow:
Users or bots can propose posts to be published to the channel:
- **`SuggestedPostParameters`**:
  - `price` (`SuggestedPostPrice`): Proposed payment in `"XTR"` (5 - 100,000 Telegram Stars) or `"TON"` (10,000,000 - 10,000,000,000,000 nanograms).
  - `send_date`: Proposed publish date (between 300s and 2,678,400s / 30 days in future).
- **Approval & Rejection**:
  - `approveSuggestedPost(chat_id, message_id, send_date)`: Requires `can_post_messages` administrator right.
  - `declineSuggestedPost(chat_id, message_id)`: Requires `can_manage_direct_messages` administrator right.
- **Paid Post Protection**:
  - `Message.is_paid_post: true`: Indicates a post that was published via paid suggestion. **Invariant: Such posts must not be deleted for 24 hours in order to receive the payment.**

---

## 11. Mini-HTML Widgets & Media Payloads (Bot API 10.4 & MTProto Layer 233)

Telegram Bot API 10.4 and MTProto Layer 233 introduce **Widgets** (`messageMediaWidget`), enabling bots to deliver self-contained interactive mini-HTML directly inside message bubbles:

### 11.1 Key API Methods & Objects (Official Nov 9, 2026 Spec):
- **Core Type**: `Widget` (`id?: String`, `width?: Integer`, `height?: Integer`, `html: String`, `public_data?: String`, `chat_data?: String`), attached as `Message.widget` and `ExternalReplyInfo.widget`.
- **Sending Methods**:
  - `sendWidget`: Sends a new widget carrying raw UTF-8 HTML (`1–32,768` bytes; max `4,096` bytes zlib-9 compressed). `width` is clamped `200..bubble_width`; `height` is clamped `50–600`.
  - `sendSharedWidget`: Reuses an existing shared widget via `widget_id: String`.
- **Production Restrictions**: Currently in production, widgets can be sent **only to private chats**, sent widgets automatically have **protected content** (non-forwardable), inline widgets cannot be sent in production, and widget messages **cannot be copied** using `copyMessage` or `copyMessages`. `can_send_other_messages` governs widget sending permissions.
- **Inline Query Support**:
  - `InputWidgetMessageContent`: For inline widget creation.
  - `InputSharedWidgetMessageContent`: For inline widget referencing.
- **Update Handling** *(rate limit: 5 queries / 5 s per user across all bot widgets)*:
  - `widget_query` (`WidgetQuery`): Emitted for original/inline messages (`id`, `from`, `chat?`, `message_id?`, `inline_message_id?`, `chat_instance`, `chat_type?`, `type: WidgetQueryType`, `data` 1–64 bytes, `widget_id?: String`).
  - `shared_widget_query` (`SharedWidgetQuery`): Emitted for forwarded copies of a shared widget (`id`, `from`, `type: WidgetQueryType`, `data`, `widget_id: String` — zero chat context leaked).
  - `WidgetQueryType` variants: `WidgetQueryTypeData` (`type: "data"`, optional `wallet_card: TonWalletCard`), `WidgetQueryTypeSignData` (`type: "sign_data"`, `wallet: WidgetQueryWallet`, `sign_data` signed for domain `bot<bot_id>`), `WidgetQueryTypeSentTransaction` (`type: "sent_transaction"`, `wallet: WidgetQueryWallet`, `msg_hash`).
  - `answerWidgetQuery`: Must be called within **15 seconds** with optional `data` (`0–1,024` bytes).
- **State Mutation Methods** *(shared `public_data` editable at most once per second)*:
  - `editMessageWidgetData`: Updates `chat_data` and/or `public_data` on an original or inline message.
  - `editSharedWidgetData`: Updates `public_data` and `cache_time` (`5–3,600` s, default `30`) across all global instances by `widget_id: String`.

For the exhaustive specification, TL schema, binary RFC 1950 packing rules, decompression traps, and production Rust code, consult [`widgets_and_message_media.md`](widgets_and_message_media.md).

---

## 12. Bot API 10.4 Platform Additions (November 9, 2026)

### 12.1 Ephemeral Replies to Callback Queries:
- Bots can send ephemeral replies to callback queries in any chat **except channel direct messages chats** by specifying `callback_query_id` **without** `receiver_user_id` inside `ephemeral_message_parameters`.
- Both `EphemeralMessageParameters.receiver_user_id` and `chat_id` on `sendMessage`, `sendRichMessage`, `sendAnimation`, `sendAudio`, `sendContact`, `sendDocument`, `sendLivePhoto`, `sendLocation`, `sendPhoto`, `sendSticker`, `sendVenue`, `sendVideo`, `sendVideoNote`, and `sendVoice` are now **optional**. When `receiver_user_id` is omitted, `chat_id` is ignored. The bot must still call `answerCallbackQuery`.

### 12.2 Quotes from Rich Messages:
- `TextQuote.rich_texts` (`Array<RichText>`): Populated when a quote is taken from a `RichMessage` (`TextQuote.text` may be empty).
- `ReplyParameters.quote_rich_texts` (`Array<RichText>`): Up to 32 quoted texts, max 1,024 total characters; when non-empty, `quote`, `quote_parse_mode`, and `quote_entities` are ignored.

### 12.3 Native TON Wallet Types & `AreaPosition` Rename:
- `TonWalletCard` (`address`, `amount`, `stickers: Array<TonWalletCardSticker>`, `background_nft_address?`), `TonNft`, `TonNftAttribute` — exposed via `ChatFullInfo.ton_wallet_card`.
- `TonWalletTransfer` (`transaction_id`, `peer_address`, `amount` negative for outgoing, `comment?`) — exposed via `Message.ton_wallet_transfer`.
- **Breaking Rename**: `StoryAreaPosition` was renamed to **`AreaPosition`** (shared across story areas and TON wallet card stickers).
- Added `RichTextTonAddress` and `MessageEntity` types `"ton_address"` and `"bank_card_number"`.

### 12.4 Chat Share Themes:
- `ChatShareTheme` (`ChatShareThemeEmoji` | `ChatShareThemeUniqueGift`), exposed via `ChatFullInfo.share_theme`.
- Supporting types: `EmojiType` (`EmojiTypeEmoji` | `EmojiTypeCustomEmoji`), `ChatShareThemeBackdrop`, `ChatShareThemeBackdrops`.
- Method: `POST /getChatShareThemeBackdrops` (no parameters) returns `ChatShareThemeBackdrops`.

### 12.5 Gifts, Verification, Paid Messages & Secondary Usernames:
- `getUniqueGift(name)`: Fetches `UniqueGift` by unique name.
- `deleteBusinessAccountGift(business_connection_id, owned_gift_id)`: Deletes an unlimited, non-refunded regular gift owned by a managed business account without receiving Stars (requires `can_convert_gifts_to_stars`).
- `verifyUser` / `verifyChat`: Added `custom_description_parse_mode` and `custom_description_entities`.
- `PaidMessagesWaived` (`Message.paid_messages_waived`): Empty service message when sender used a Stars-waiving link.
- **Secondary Bot Usernames**: Telegram Premium users can assign secondary usernames ending with `agent`, `ai`, `app`, `game`, or `gay` to up to 2 owned bots (suggestible in `KeyboardButtonRequestManagedBot.suggested_username`).
- **Private Bot Topic Deep Links**: `https://t.me/<bot_username>/<message_thread_id>` opens that topic strictly for the user who owns it.

---

## 13. Bot API 10.5 Release (November 22, 2026)

### 13.1 Programmatic Bot Settings (`setMySettings`):
- **Method**: `POST /setMySettings` — updates bot settings programmatically; omitted parameters remain unchanged. Returns `True` on success.

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `supports_inline_queries` | `Boolean` | Optional | Enable (`true`) or disable (`false`) inline mode. |
| `inline_query_placeholder` | `String` | Optional | Placeholder shown after the bot's username (`""` resets to default). |
| `needs_inline_query_location` | `Boolean` | Optional | Request user location on every inline query. |
| `inline_feedback_share_denominator` | `Integer` | Optional | Chosen inline result sampling denominator: `1`, `10`, `100`, `1000`, or `0` to stop feedback. |
| `can_join_groups` | `Boolean` | Optional | Allow adding the bot to groups. |
| `can_read_all_group_messages` | `Boolean` | Optional | **`true` disables privacy mode**; `false` enables privacy mode. |
| `can_connect_to_business` | `Boolean` | Optional | Allow connecting the bot to Telegram Business user accounts. |
| `can_manage_bots` | `Boolean` | Optional | Allow creating and controlling managed child bots. |
| `supports_guest_queries` | `Boolean` | Optional | Allow guest queries from chats the bot is not a member of. |
| `supports_join_request_queries` | `Boolean` | Optional | Allow processing chat join request queries. |
| `has_topics_enabled` | `Boolean` | Optional | Enable forum topic mode in private chats with the bot. |
| `allows_users_to_create_topics` | `Boolean` | Optional | Allow users to create/delete topics in private chats with the bot. |
| `has_topic_sidebar` | `Boolean` | Optional | Show private-chat topics in a sidebar. |
| `can_communicate_with_bots` | `Boolean` | Optional | Allow inter-bot communication in groups, private chats, and business accounts. |
| `callback_query_mode` | `String` | Optional | `"default"` (always `message`, using `InaccessibleMessage` when inaccessible), `"auto"` (`inline_message_id` when inaccessible), or `"inline"` (always `inline_message_id`). |

### 13.2 Breaking Split: `BotFullInfo` vs `User` (`getMe`):
- `getMe` now returns **`BotFullInfo`** instead of `User`.
- **`User` now retains ONLY**: `id`, `is_bot`, `first_name`, `last_name?`, `username?`, `language_code?`, `is_premium?`, `added_to_attachment_menu?`.
- **`BotFullInfo` fields**:
  - Core: `id`, `is_bot` (`True`), `first_name`, `username?`, **`active_usernames?`** (`Array<String>`, new in 10.5).
  - Settings: `can_join_groups`, `can_read_all_group_messages`, `supports_guest_queries`, `supports_inline_queries`, **`inline_query_placeholder?`** (new), **`needs_inline_query_location`** (new), `can_connect_to_business`, `has_main_web_app`, `has_topics_enabled`, `allows_users_to_create_topics`, **`has_topic_sidebar`** (new), `can_manage_bots`, `supports_join_request_queries`.

### 13.3 Bot Owner Bulk Invites (`t.me/botinvite/`):
- Bot owners can invite up to **10 users at once** to private chats with the bot via `https://t.me/botinvite/<bot_username>`; the bot gains permission to message invited users.
- Service message field `WriteAccessAllowed.inviter` (`User`, optional) identifies the bot owner who granted access via invite.

### 13.4 Breaking Rich Block AST Update:
- In both `RichBlockExpandableBlockQuotation` and `InputRichBlockExpandableBlockQuotation`, the field **`text`** was replaced with **`blocks`** (`Array<RichBlock>` / `Array<InputRichBlock>`), allowing arbitrary nested blocks inside `<blockquote expandable>`.



