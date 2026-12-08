# Telegram Bot API 10.x Cutting-Edge Features

This reference documents the breakthrough capabilities introduced in Telegram Bot API 10.0 and subsequent 10.x releases.

---

## 1. Guest Mode Architecture (`guest_message` & `answerGuestQuery`)

Bot API 10.0 introduced **Guest Mode**, a transformative architecture enabling bots to interact with chats **where the bot is NOT an active member**.

### How Guest Mode Operates:
1. When a user in a group, supergroup, or direct chat invokes a bot that supports guest mode, Telegram dispatches a guest query.
2. In the `User` object, `supports_guest_queries` indicates whether a user/bot can receive guest queries.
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
- `User.can_manage_bots: true`: Indicates in `getMe` that the bot is registered to create and manage other bots.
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

### 11.1 Key API Methods & Objects:
- **Sending Methods**:
  - `sendWidget`: Sends a new widget carrying raw UTF-8 HTML (max 32 KB raw, compressed by Telegram server to max 4 KB via zlib-9).
  - `sendSharedWidget`: Reuses an existing shared widget via `widget_id`.
- **Inline Query Support**:
  - `InputWidgetMessageContent`: For inline widget creation.
  - `InputSharedWidgetMessageContent`: For inline widget referencing.
- **Update Handling**:
  - `widget_query`: Emitted when interacting with original messages (carries `id`, `from`, `chat`, `message_id` or `inline_message_id`, `chat_instance`, `chat_type`, `data`, optional `widget_id`).
  - `shared_widget_query`: Emitted when interacting with forwarded copies of a shared widget (strictly carries `id`, `from`, `data`, `widget_id` with zero chat context leaks).
  - `answerWidgetQuery`: Responds to queries with optional text `data` (up to 1,024 bytes).
- **State Mutation Methods**:
  - `editMessageWidgetData`: Updates `chat_data` and/or `public_data` on an original message.
  - `editSharedWidgetData`: Updates `public_data` and `cache_time` across all global instances of a shared widget by `widget_id`.

For the exhaustive specification, TL schema, binary RFC 1950 packing rules, decompression traps, and production Rust code, consult [`widgets_and_message_media.md`](widgets_and_message_media.md).



