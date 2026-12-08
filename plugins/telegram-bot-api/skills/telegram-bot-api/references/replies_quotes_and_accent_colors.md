# Telegram Replies 2.0, Quote Anchoring & Chat Accent Colors Master Standard

This document details the Telegram Replies 2.0 architecture, quote-anchored replies, chat accent colors, background pattern emojis, and ephemeral user-targeted messages.

---

## 1. Replies 2.0 & Quote Anchoring (`ReplyParameters`)

Telegram allows bots to reply to specific text segments within messages, reply across different chats or forum topics, and link replies directly to checklist tasks or ephemeral sessions.

### 1.1 `ReplyParameters` Specification:

```json
{
  "message_id": 9842,
  "chat_id": -1001234567890,
  "allow_sending_without_reply": true,
  "quote": "Referenced excerpt from original text",
  "quote_parse_mode": "HTML",
  "quote_position": 12,
  "checklist_task_id": 1,
  "ephemeral_message_id": 42
}
```

### Complete Parameter Fields:

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `message_id` | `Integer` | Optional* | Identifier of the target message to reply to. *(Optional if `ephemeral_message_id` is specified).* |
| `chat_id` | `Integer` or `String` | Optional | Identifier of the target chat or channel. Allows **cross-chat and cross-topic replies**! |
| `allow_sending_without_reply` | `Boolean` | Optional | If `true`, the message will still be delivered even if the replied-to message was deleted. |
| `quote` | `String` | Optional | Quoted part of the message to be cited in the reply header (0-1024 characters). |
| `quote_parse_mode` | `String` | Optional | Parse mode for entities inside the quote (`HTML` or `MarkdownV2`). |
| `quote_entities` | `Array of MessageEntity`| Optional | Explicit entities in quote instead of parse mode. |
| `quote_rich_texts` | `Array of RichText` | Optional | **Bot API 10.4+**: Up to 32 quoted parts of a `RichMessage` (max 1,024 total chars). If non-empty, `quote`, `quote_parse_mode`, and `quote_entities` are ignored. Incoming quotes expose `TextQuote.rich_texts` (and `TextQuote.text` may be empty). |
| `quote_position` | `Integer` | Optional | Character offset (UTF-16 code units) of the quote in the original message. |
| `checklist_task_id` | `Integer` | Optional | **Bot API 9.2+**: Replies specifically to a task inside a checklist message. |
| `poll_option_id` | `String` | Optional | Persistent identifier of a specific poll option to reply to. |
| `ephemeral_message_id` | `Integer` | Optional | **Bot API 10.2+**: Replies to an ephemeral message visible only to a specific user (must be sent within 15 seconds as an ephemeral message). |

---

## 2. Visual Representation: Reply Quotes & Striped Bars

When Telegram renders a quoted reply:
```text
┌── Channel / Sender Name ───────────┐
│ Quoted text snippet from original  │
└────────────────────────────────────┘
Incoming response body text
Prompt message:
[ Option 1 ]  [ Option 2 ]  [ Option 3 ]
```

### Visual Components:
1. **The Vertical Striped Accent Bar**: Rendered along the left (or right in RTL) of the quote card. The colors and gradient pattern are governed by the chat's `accent_color_id`.
2. **The Quoted Text**: Extracted via `ReplyParameters.quote`. Clicking this quote in Telegram smoothly scrolls the chat to the exact original message and flashes the cited text.
3. **Background Pattern Emojis**: If the chat or user has assigned a `background_custom_emoji_id`, that custom emoji is tiled subtly as a watermark pattern across the reply header and link preview cards!

---

## 3. Chat Accent Colors & Profile Wallpapers

Introduced for boosted channels, supergroups, and Telegram Premium accounts:

### 3.1 Chat Name & Quote Accent Colors:
- **`ChatFullInfo.accent_color_id`** (Integer): Numerical identifier of the accent color applied to:
  - The chat's name in message headers.
  - The vertical colored bar on reply quotes.
  - Link preview borders and backgrounds.
- **`ChatFullInfo.background_custom_emoji_id`** (String): Unique identifier of the custom emoji sticker chosen by the chat as the repeating watermark pattern on reply headers and link previews.

### 3.2 Profile Accent Colors & Custom Wallpapers:
- **`ChatFullInfo.profile_accent_color_id`** (Integer): Accent color applied to the chat's profile header banner.
- **`ChatFullInfo.profile_background_custom_emoji_id`** (String): Custom emoji sticker chosen for the profile wallpaper pattern.
- **`ChatFullInfo.emoji_status_custom_emoji_id`** (String): Custom emoji set as the emoji status of the user or chat.
- **`ChatFullInfo.emoji_status_expiration_date`** (Integer): Expiration Unix timestamp for the active emoji status.
- **`ChatFullInfo.personal_chat`** (`Chat`): In private chats, references the user's linked personal channel displayed on their profile.
- **`ChatFullInfo.birthdate`** (`Birthdate`): In private chats, the user's date of birth (`day`, `month`, `year`).
- **`ChatFullInfo.is_direct_messages`** (Boolean): Indicates whether the chat is the direct messages forum directory of a parent channel.
- **`ChatFullInfo.parent_chat`** (`Chat`): For direct messages chats, contains descriptor information of the parent channel.
- **`ChatFullInfo.ton_wallet_card`** (`TonWalletCard`): **Bot API 10.4+**: Public TON wallet card displayed on the user's profile (`address`, `amount`, `stickers`, `background_nft_address?`).
- **`ChatFullInfo.share_theme`** (`ChatShareTheme`): **Bot API 10.4+**: Theme of the link-sharing screen (`ChatShareThemeEmoji` or `ChatShareThemeUniqueGift`). Retrieve available backdrops via `getChatShareThemeBackdrops`.


---

## 4. Ephemeral Messages Architecture (Bot API 10.2–10.4)

Bot API 10.2 introduced user-targeted ephemeral messages (replaced in 10.3 by `ephemeral_message_parameters: EphemeralMessageParameters` and relaxed in 10.4 for callback query replies):

### 4.1 Sending Ephemeral Messages (`ephemeral_message_parameters`):
Supported on `sendMessage`, `sendRichMessage`, `sendAnimation`, `sendAudio`, `sendContact`, `sendDocument`, `sendLivePhoto`, `sendLocation`, `sendPhoto`, `sendSticker`, `sendVenue`, `sendVideo`, `sendVideoNote`, and `sendVoice`:
- **`receiver_user_id`** (`Integer`, Optional in 10.4+): Target user who sees the message. Required unless replying ephemerally to a callback query; if omitted, `chat_id` is also optional and ignored.
- **`callback_query_id`** (`String`, Optional): Callback query ID. Passing `callback_query_id` **without** `receiver_user_id` sends an ephemeral reply directly to the user who pressed the button in any chat **except channel direct messages chats**. The bot must still call `answerCallbackQuery`.
- **`replace_callback_query_message`** (`Boolean`, Optional): Shows the ephemeral message in place of the original message (must be `false` for callback queries from existing ephemeral messages).

### 4.2 Editing & Deleting Ephemeral Messages:
- `editEphemeralMessageText`
- `editEphemeralMessageMedia`
- `editEphemeralMessageCaption`
- `editEphemeralMessageReplyMarkup`
- `deleteEphemeralMessage`

### 4.3 Bot Command Ephemerality:
- `BotCommand.is_ephemeral: true`: When a user invokes this command in a group, the command and the bot's response are ephemeral and visible only to that user.

---

## 5. UI Theme Color Variables (ThemeParams Reference)

For Telegram Mini Apps and web interfaces adjusting to the Telegram client's color palette:

| Semantic Variable | CSS Variable | Description |
| :--- | :--- | :--- |
| `bg_color` | `var(--tg-theme-bg-color)` | Main application background. |
| `text_color` | `var(--tg-theme-text-color)` | Primary body text color. |
| `hint_color` | `var(--tg-theme-hint-color)` | Secondary / placeholder text. |
| `link_color` | `var(--tg-theme-link-color)` | Hyperlink color. |
| `button_color` | `var(--tg-theme-button-color)` | Primary action button fill. |
| `button_text_color` | `var(--tg-theme-button-text-color)` | Text inside primary buttons. |
| `secondary_bg_color` | `var(--tg-theme-secondary-bg-color)`| Card / elevated surface background. |
| `header_bg_color` | `var(--tg-theme-header-bg-color)` | Modal / header top banner background. |
| `bottom_bar_bg_color` | `var(--tg-theme-bottom-bar-bg-color)`| Bottom navigation bar background. |
| `accent_text_color` | `var(--tg-theme-accent-text-color)` | Accent highlight text. |
| `section_bg_color` | `var(--tg-theme-section-bg-color)` | Grouped settings / list section fill. |
| `section_separator_color`| `var(--tg-theme-section-separator-color)`| Divider between list rows. |
| `destructive_text_color` | `var(--tg-theme-destructive-text-color)` | Error / destructive action text. |
