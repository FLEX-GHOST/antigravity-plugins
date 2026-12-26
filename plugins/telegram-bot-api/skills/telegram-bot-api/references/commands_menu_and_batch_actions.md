# Telegram Bot Commands, Menu Buttons & Batch Message Operations

This reference documents the complete specification for Telegram Bot command scopes, localized metadata, bottom-left menu buttons, and high-efficiency batch message operations (`copyMessages`, `forwardMessages`, `deleteMessages`).

---

## 1. Bot Command Scopes & Dynamic Menus (`BotCommandScope`)

Telegram allows bots to define different command lists tailored to specific user contexts, chat types, or individual members:

### 1.1 The 7 Supported Scopes:

| Scope Object | Type Identifier | Target Context | Required Fields |
| :--- | :--- | :--- | :--- |
| `BotCommandScopeDefault` | `"default"` | Fallback command list for all users in all chats where no dedicated scope applies. | None |
| `BotCommandScopeAllPrivateChats` | `"all_private_chats"` | All private direct 1-on-1 chats with the bot. | None |
| `BotCommandScopeAllGroupChats` | `"all_group_chats"` | All standard groups and supergroups. | None |
| `BotCommandScopeAllChatAdministrators` | `"all_chat_administrators"` | All chat administrators across all groups and supergroups where the bot is present. | None |
| `BotCommandScopeChat` | `"chat"` | Specific group, supergroup, or channel chat. | `chat_id: Integer \| String` |
| `BotCommandScopeChatAdministrators` | `"chat_administrators"` | Administrators within one specific group or supergroup chat. | `chat_id: Integer \| String` |
| `BotCommandScopeChatMember` | `"chat_member"` | A single specific user within a designated group or supergroup. | `chat_id: Integer \| String`, `user_id: Integer` |

### 1.2 Changing Commands (`setMyCommands`):
- **Method**: `POST /setMyCommands`
- **Parameters**:
  - `commands`: Array of `BotCommand` (1 to 100 items). Each contains `command` (1-32 chars lowercase alphanumeric/underscore) and `description` (1-256 chars).
  - `scope`: `BotCommandScope` (Optional, defaults to `BotCommandScopeDefault`).
  - `language_code`: Two-letter ISO 639-1 language code (e.g., `"ar"`, `"en"`). If empty, applies to all users from the given scope without a dedicated language list.

---

## 2. Bot Profile Metadata & Avatar APIs (Bot API 6.6 – 10.5)

Bots can programmatically read and update their complete visible Telegram identity (name, short bio, empty-chat description, and profile photo) using their own bot token:

| Field | Read Method | Write Method | Hard Limit | Where Shown in Telegram |
| :--- | :--- | :--- | :---: | :--- |
| **Display Name** | `getMyName` | `setMyName` | **0–64 chars** | Chat list, header, search results, group member lists (distinct from immutable `@username`) |
| **Short Description (Bio / About)** | `getMyShortDescription` | `setMyShortDescription` | **0–120 chars** | Bot profile page & link preview card when sharing `t.me/<bot>` |
| **Description** | `getMyDescription` | `setMyDescription` | **0–512 chars** | "What can this bot do?" banner in empty private chats before pressing Start |
| **Profile Photo** *(Bot API 9.4+)* | `getUserProfilePhotos` | `setMyProfilePhoto` / `removeMyProfilePhoto` | Square JPG (`attach://`) or MPEG4 | Circular bot avatar across all chats & profile pages |

### 2.1 Localization Semantics (`language_code`)
- Every text getter/setter accepts an optional two-letter ISO 639-1 `language_code` (e.g., `"ar"`, `"en"`).
- Omitting `language_code` (or passing `""`) reads/writes the **global default** shown to all users without a dedicated locale override.
- Passing an empty text string (`""`) with a specific `language_code` removes that locale's dedicated override (falling back to the default).

### 2.2 Profile Photo Upload Invariants (`setMyProfilePhoto` — Bot API 9.4+, Feb 9, 2026)
- **`attach://` Multipart Mandatory (NEVER URL or `file_id`):** `InputProfilePhotoStatic` (`{"type":"static","photo":"attach://bot_profile_jpg"}`) MUST upload a fresh JPEG binary via `multipart/form-data`. Passing an `https://` URL or Telegram `file_id` fails with `400 Bad Request`. Animated avatars use `InputProfilePhotoAnimated` (MPEG4).
- **Avoid `400 PHOTO_CROP_SIZE_SMALL`:** Center-crop and scale uploaded photos client- or server-side to a `1:1` square JPEG (e.g., `640×640`, quality `0.92`) before uploading so Telegram's circular frame never distorts or rejects undersized images.
- **Immediate Removal:** Call `POST /removeMyProfilePhoto` (no parameters) to clear the bot's avatar.

### 2.3 Strict `setMyName` Rate-Limit Protection & Diff-Only Saves
- **Aggressive `setMyName` 429 Throttle:** Telegram heavily throttles `setMyName` frequency and returns `429 Too Many Requests: retry after N` even when re-submitting the exact same name.
- **Live Concurrent Fetch + Dirty-Input Guard + Diff-Only Save Pattern:**
  1. On opening a Bot Profile Editor (Mini App or Dashboard), prefill inputs immediately from local state and fire `getMyName` + `getMe` + `getMyShortDescription` + `getMyDescription` + `getUserProfilePhotos` concurrently (`tokio::join!` / `Promise.all`).
  2. Guard each editable input with a `dirty` flag so an in-flight async sync never clobbers text the user already started typing.
  3. Validate hard limits (`<= 64`, `<= 120`, `<= 512` Unicode chars) locally before touching Telegram.
  4. **Diff against the live baseline:** Only invoke `setMyName`, `setMyShortDescription`, or `setMyDescription` for fields that **actually changed**. Never blindly re-POST unchanged names!

### 2.4 Confirmed `ok == true` Non-Clobbering Invariant
- **Never mistake transient HTTP timeouts for empty profile fields!**
- Only treat `short_description: ""`, `description: ""`, or `photos: []` as genuinely empty (and only delete a cached local `avatar.jpg`) when Telegram explicitly responds `{"ok": true, ...}`.
- On network timeout or non-`ok` responses, serialize `null` for failed text fields and preserve any existing cached `avatar.jpg` URL so transient glitches never wipe a bot's displayed identity.

---

## 3. Chat Menu Buttons (`setChatMenuButton`)

Controls the dedicated persistent action button located in the bottom-left corner of the message input field:

### 3.1 Menu Button Variants:
1. **`MenuButtonDefault`**:
   - `type: "default"`
   - Uses the default behavior (opens the command list).
2. **`MenuButtonCommands`**:
   - `type: "commands"`
   - Explicitly displays the command list popup menu.
3. **`MenuButtonWebApp`**:
   - `type: "web_app"`
   - Launches an integrated Telegram Mini App directly from the text input field!
   - Fields:
     - `text` (String): Label on the button (e.g. "Open App", "Dashboard").
     - `web_app` (`WebAppInfo`): URL of the Mini App.

### 3.2 Setting the Menu Button:
```json
{
  "chat_id": 123456789,
  "menu_button": {
    "type": "web_app",
    "text": "Store Dashboard",
    "web_app": {
      "url": "https://example.com/miniapp"
    }
  }
}
```
*(If `chat_id` is omitted, the setting applies globally as the default menu button for all private chats).*

---

## 4. High-Efficiency Batch Message Operations

Telegram Bot API allows batch execution across multiple messages in a single HTTP request:

### 4.1 Batch Deletion (`deleteMessages`):
- **Method**: `POST /deleteMessages`
- **Parameters**:
  - `chat_id`: Target chat.
  - `message_ids`: Array of 1 to 100 message IDs from the same chat.
- **Behavior**: Skips messages that cannot be found or have already been deleted. Returns `true` on success.

### 4.2 Batch Copying (`copyMessages`):
- **Method**: `POST /copyMessages`
- **Parameters**:
  - `chat_id`: Destination chat.
  - `from_chat_id`: Source chat.
  - `message_ids`: Array of 1 to 100 message IDs specified in strictly increasing order.
  - `message_thread_id`: Target forum topic thread.
  - `direct_messages_topic_id`: Target direct messages topic in channel directory.
  - `remove_caption`: Boolean. When `true`, media messages are copied without their original captions.
  - `disable_notification` & `protect_content`: Boolean.
- **Key Characteristics**:
  - **No Forward Header**: Sent as fresh messages without "Forwarded from" headers.
  - **Album Preservation**: Grouped media albums are preserved in the destination chat!
  - **Restrictions**: Cannot copy service messages, invoices, giveaways, or paid media.

### 4.3 Batch Forwarding (`forwardMessages`):
- **Method**: `POST /forwardMessages`
- **Parameters**: `chat_id`, `from_chat_id`, `message_ids` (1-100 in increasing order).
- **Behavior**: Retains original forward attribution and album grouping.

### 4.4 Single Message Copying vs Forwarding (`copyMessage` vs `forwardMessage`)
- **`copyMessage` (POST /copyMessage)**:
  - Duplicates any message (text, photos, stickers, custom emoji entities, media, documents, polls, voices) without a "Forwarded from" attribution header.
  - Returns `MessageId` of the newly created native message on success.
  - **Broadcast Exclusivity**: Standard broadcast commands (`broadcast_all`, `broadcast_groups`, `broadcast_private` / "إذاعة") must exclusively use `copyMessage`.
  - **Custom Emojis & Stickers Invariant**: `copyMessage` natively copies messages with custom emojis (`custom_emoji` entities) and stickers (static, animated, video, premium). Never switch to `forwardMessage` when a message contains custom emojis or stickers!
  - **Widget Exclusion (`Bot API 10.4+`)**: Messages containing HTML widgets **cannot** be copied with `copyMessage` or `copyMessages`.
- **`forwardMessage` (POST /forwardMessage)**:
  - Re-routes the original message with an explicit "Forwarded from [Sender]" link and header.
  - Strictly reserved for dedicated forward commands (`forward_broadcast_*` / "توجيه").

### 4.5 Broadcast with Pin (`pinChatMessage` Integration)
- **Method**: `POST /pinChatMessage`
- **Parameters**:
  - `chat_id`: Integer or String (target supergroup/group).
  - `message_id`: Integer (the ID returned from `copyMessage` or `sendMessage`).
  - `disable_notification`: Boolean (optional, defaults to `false`).
- **Multi-Tenant Pin Flow**:
  1. The bot dispatches the broadcast message to all active groups of the tenant (`groups WHERE is_active = 1`).
  2. Upon receiving `ok: true`, extracts `result.message_id`.
  3. Immediately calls `pinChatMessage` with `chat_id` and `message_id`.
  4. Preserves 100% strict tenant isolation: only the sub-bot's active groups are queried and pinned.



---

## 5. Interactive Dice & Outcome Ranges (`sendDice`)

Bots can transmit animated, physics-simulated dice and arcade games:

| Emoji | Supported Visual Game | Outcome Range | Winning Value / Jackpot |
| :--- | :--- | :--- | :--- |
| `🎲` | Six-Sided Die | 1 to 6 | 6 (Highest roll) |
| `🎯` | Darts | 1 to 6 | 6 (Center Bullseye) |
| `🏀` | Basketball | 1 to 5 | 4 or 5 (Successful basket) |
| `⚽` | Football / Soccer | 1 to 5 | 3, 4, or 5 (Goal scored) |
| `🎳` | Bowling | 1 to 6 | 6 (Strike - all pins down) |
| `🎰` | Slot Machine | 1 to 64 | 1 (BAR-BAR-BAR), 22 (Berry), 43 (Lemon), **64 (7-7-7 Jackpot)** |

### Dice Roll Invariants:
- The animation sequence and outcome value are generated entirely server-side by Telegram to guarantee verifiable randomness and prevent client-side tampering.
- The resulting integer is returned in `Message.dice.value`.

---

## 6. Real-Time Message Mutation & Editing Lifecycle

Bots can dynamically update existing chat messages or convert message types in-place:

### 6.1 `editMessageText`
Edits text or game messages.
- Target: `chat_id` + `message_id`, OR `inline_message_id`.
- Fields: `text` (1-4096 chars), `parse_mode`, `entities`, `link_preview_options`, `reply_markup`.

### 6.2 `editMessageMedia` (Replacing Text or Media In-Place)
Edits animation, audio, document, live photo, photo, or video messages — **or replaces an existing text / rich message with a media message**:
- `media`: An `InputMedia` object (`InputMediaPhoto`, `InputMediaVideo`, `InputMediaAnimation`, `InputMediaAudio`, `InputMediaDocument`, `InputMediaLivePhoto`).
- **Album Invariant**: If the target message is part of an album, it can only be edited to an audio for audio albums, a document for document albums, or a photo/video/live photo otherwise.
- **Inline Messages**: When editing an inline message, files cannot be uploaded via multipart; pass an existing `file_id` or HTTP URL.
- **Business 48h Rule**: Business messages not sent by the bot can only be edited within 48 hours of initial delivery.

### 6.3 `editMessageCaption` & `editMessageReplyMarkup`
- `editMessageCaption`: Updates only the caption of an existing media message (`caption` 0-1024 chars, `show_caption_above_media`).
- `editMessageReplyMarkup`: Dynamically swaps the inline keyboard (`reply_markup`) without touching message text or media (crucial for responsive pagination controls and toggle switches).

### 6.4 Stopping Active Polls (`stopPoll`)
- `stopPoll(chat_id, message_id, reply_markup?)`: Halts voting on an active native poll.
- Returns the final, finalized `Poll` object with definitive vote counts and chosen options.
