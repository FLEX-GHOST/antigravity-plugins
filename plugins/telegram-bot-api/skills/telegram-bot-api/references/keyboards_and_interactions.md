# Telegram Keyboards & Interactive Buttons Master Standard

This document details all keyboard specifications, button types, clipboard actions, user/chat pickers, and layout standards across the Telegram Bot API.

---

## 1. Inline Keyboards (`InlineKeyboardMarkup`)

Inline keyboards are attached directly underneath specific messages and travel with the message across forwards and edits.

### Object Specification:
- `InlineKeyboardMarkup`:
  - `inline_keyboard`: Array of Array of `InlineKeyboardButton` (a 2D grid of buttons).

### Complete `InlineKeyboardButton` Types (Mutually Exclusive per Button):

| Button Type | Target Field | Type | Description |
| :--- | :--- | :--- | :--- |
| **Callback Data** | `callback_data` | `String` (1-64 bytes) | Emits an incoming `CallbackQuery` update. Under **Bot API 10.5+**, `setMySettings.callback_query_mode` (`"default"` \| `"auto"` \| `"inline"`) controls whether bot-sent messages return `message` or `inline_message_id`. |
| **URL Navigation** | `url` | `String` | Opens HTTP(S) URL or Telegram deep link (`tg://user?id=...`, `https://t.me/...`). |
| **One-Tap Copy Text** | `copy_text` | `CopyTextButton` | **Bot API 7.11+**: Copies specified text (1-256 characters) directly to the user's clipboard upon clicking! |
| **Mini App (TWA)** | `web_app` | `WebAppInfo` | Launches a Telegram Mini App modal (`url: "https://..."`). |
| **Inline Query (Chat Select)**| `switch_inline_query` | `String` | Prompts user to select a chat and inserts `@bot username <query>`. |
| **Inline Query (Current Chat)**| `switch_inline_query_current_chat`| `String` | Inserts `@bot username <query>` directly in the current chat's input field. |
| **Inline Query (Targeted)** | `switch_inline_query_chosen_chat` | `SwitchInlineQueryChosenChat` | Filters eligible target chats (channels, groups, bots, users). |
| **OAuth Login** | `login_url` | `LoginUrl` | Telegram OAuth Login widget URL. |
| **Stars / Payment** | `pay` | `Boolean` | Always first button in first row of invoice messages. |
| **Game Launcher** | `callback_game` | `CallbackGame` | Launches Telegram HTML5 Game. **Invariant: Must strictly be the first button in the first row!** |
| **Disabled Button** | `disabled` | `Boolean` | **Bot API 10.3+**: Renders the button as disabled/inactive (`DisabledButton`). |

### 1.1 Keyboard-Level Direct Force Reply (`force_reply`):
Introduced in **Bot API 10.3**:
- Both `InlineKeyboardMarkup` and `ReplyKeyboardMarkup` now support the direct boolean field `force_reply: true`.
- Enables bots to immediately trigger client-side reply focus directly alongside an inline or reply keyboard without needing a separate `ForceReply` wrapper object!


---

## 2. One-Tap Clipboard Copy Button (`CopyTextButton`)

Introduced in Bot API 7.11, bots can provide buttons that copy text directly to the device clipboard without requiring the user to manually select text:

```json
{
  "inline_keyboard": [
    [
      {
        "text": "📋 Copy Referral Code",
        "copy_text": {
          "text": "REF-ALPHA-99482"
        }
      }
    ]
  ]
}
```

- Field: `text` (String, 1-256 characters).
- Clients immediately copy the text and display a brief system toast confirmation ("Copied to clipboard").

---

## 3. Custom Reply Keyboards (`ReplyKeyboardMarkup`)

Reply keyboards replace the standard software keyboard at the bottom of the user's screen.

### Object Specification:
```json
{
  "keyboard": [
    [
      { "text": "👤 Select Account Manager", "request_users": { "request_id": 1, "user_is_bot": false } },
      { "text": "📢 Select Broadcast Channel", "request_chat": { "request_id": 2, "chat_is_channel": true } }
    ],
    [
      { "text": "📱 Send Phone Number", "request_contact": true },
      { "text": "📍 Send Location", "request_location": true }
    ]
  ],
  "is_persistent": true,
  "resize_keyboard": true,
  "one_time_keyboard": false,
  "input_field_placeholder": "Choose an action from the menu..."
}
```

### Parameters:
- `resize_keyboard` (Boolean): Fits keyboard height compactly to button rows rather than occupying full software keyboard height.
- `one_time_keyboard` (Boolean): Automatically hides keyboard after a single tap.
- `is_persistent` (Boolean): Keeps keyboard visible even when the software keyboard is open or closed.
- `input_field_placeholder` (String, 1-64 characters): Placeholder text shown inside the message input field when this keyboard is active.

### Advanced Reply Buttons:
1. `request_users` (`KeyboardButtonRequestUsers`): Prompts the user to select one or multiple users/bots and sends their IDs to the bot in a `UsersShared` message.
2. `request_chat` (`KeyboardButtonRequestChat`): Prompts the user to select a group or channel meeting specific permission criteria and sends the chat ID in a `ChatShared` message.
3. `request_contact` (Boolean): Requests the user's verified phone number.
4. `request_location` (Boolean): Requests the user's current GPS coordinates.
5. `request_poll` (`KeyboardButtonPollType`): Prompts the user to create and send a poll (`regular` or `quiz`).
6. `request_managed_bot` (`KeyboardButtonRequestManagedBot`): Prompts the user to create a managed child bot. Since **Bot API 10.4**, `suggested_username` may also suggest Premium secondary bot username suffixes ending with `agent`, `ai`, `app`, `game`, or `gay` (up to 2 owned bots).

---

## 4. Keyboard Removal & Forcing Replies

### 4.1 Removing Reply Keyboards (`ReplyKeyboardRemove`)
```json
{
  "remove_keyboard": true,
  "selective": false
}
```
- Completely dismisses the persistent custom reply keyboard.
- `selective: true`: Targets only specific mentioned users in groups.

### 4.2 Forcing Replies (`ForceReply`)
```json
{
  "force_reply": true,
  "input_field_placeholder": "Enter your email address...",
  "selective": true
}
```
- Automatically triggers a reply interface on the user's client, directing their next typed message as an explicit reply to this bot message.

---

## 5. Native Button Styling & Layout Architecture

1. **One Dominant Action Per Matrix**: In inline keyboards, reserve primary actions for the top row or distinct full-width buttons. Secondary actions (e.g. "Back", "Cancel") belong on the bottom row.
2. **Text Conciseness**: Keep button labels short (1-3 words). Truncated labels degrade UX on small smartphone screens.
3. **Status Indicators**: Use consistent prefixes (e.g., `✅ Enabled`, `❌ Disabled`, `🔄 Refresh`) instead of dumping decorative raw emojis into button text.
