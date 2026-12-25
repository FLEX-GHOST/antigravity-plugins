# Custom Emojis & In-Message Embedded Buttons Master Standard

This document is the authoritative reference for Telegram's inline custom emoji engine and in-message embedded buttons (`<tg-button-row>`, `<tg-button>`, `RichBlockButtons`, `RichMessageButton`).

---

## 1. In-Message Embedded Buttons (`<tg-button-row>` & `<tg-button>`)

Unlike traditional inline keyboards (`reply_markup.inline_keyboard`) which are pinned strictly to the bottom of a message, Bot API 10.x allows buttons to be embedded **directly inside the document body flow** alongside text, tables, and media.

### 1.1 HTML Tag Syntax
```html
<p>Choose an option below to proceed with your subscription:</p>

<tg-button-row align="center">
  <tg-button type="url" style="primary" url="https://t.me/examplebot?start=affiliate">
    <tg-emoji emoji-id="5368324170671202286">⭐</tg-emoji> Upgrade to Pro
  </tg-button>
  <tg-button type="callback_data" style="danger" data="cancel_order_42">
    Cancel Order
  </tg-button>
</tg-button-row>

<p>Or schedule a consultation for <tg-time unix="1774886400" format="wDT">Tomorrow</tg-time>:</p>

<tg-button-row align="left">
  <tg-button type="callback_data" style="link" data="schedule_consult">
    Schedule for <tg-time unix="1774886400" format="t">18:00</tg-time>
  </tg-button>
</tg-button-row>
```

---

## 2. In-Message Button Specifications (`RichMessageButton`)

### 2.1 Supported Button Styles (`style="..."`):
| Style | Visual Appearance | Permitted Button Types |
| :--- | :--- | :--- |
| `primary` | Dominant accent color fill (themed to client skin). | All button types |
| `success` | Positive green accent background fill. | All button types |
| `danger` | Red destructive accent background fill. | All button types |
| `link` | Borderless hyperlink appearance without container background. | **Allowed only for `callback_data` buttons!** |

### 2.2 Button Row Alignment (`align="..."` in `<tg-button-row>`):
- `align="left"`
- `align="center"` (Default)
- `align="right"`
- **Row Capacity**: 1 to 8 buttons per `<tg-button-row>` (`InputRichBlockButtons`).

### 2.3 Embedding Dynamic Entities INSIDE Buttons:
Telegram Bot API permits the `text` of a `RichMessageButton` to contain nested rich entities:
1. **Plain Text**
2. **Custom Emojis** (`<tg-emoji emoji-id="...">` or `RichTextCustomEmoji`)
3. **Dynamic Client-Side Timestamps** (`<tg-time unix="..." format="...">` or `RichTextDateTime`)

```html
<tg-button type="callback_data" style="success" data="renew_sub">
  Renew on <tg-time unix="1774886400" format="d">18.10.26</tg-time> <tg-emoji emoji-id="5368324170671202286">🚀</tg-emoji>
</tg-button>
```

### 2.4 Official Button Types Matrix (`core.telegram.org/bots/api`):
| `type="..."` | Required / Optional Attributes | Description |
| :--- | :--- | :--- |
| `url` | `url="https://..."` or `url="tg://user?id=..."` | Opens URL or Telegram user profile link. |
| `callback_data` | `data="..."` (`1–64` UTF-8 bytes) | Emits callback query to bot (only type supporting `style="link"`). |
| `web_app` | **`url="https://..."`** | Launches Telegram Mini App (private chats only). |
| `login_url` | **`url="https://..."`**, `forward-text`, `bot-username`, `request-write-access` | Telegram Login URL. |
| `switch_inline_query` | `query="..."` | Opens chat selector with inline query. |
| `switch_inline_query_current_chat` | `query="..."` | Inserts inline query into current chat input. |
| `switch_inline_query_chosen_chat` | `query="..."`, `allow-user-chats`, `allow-bot-chats`, `allow-group-chats`, `allow-channel-chats` | Opens filtered chat selector with inline query. |
| `copy_text` | `text="..."` | One-tap clipboard copy (`CopyTextButton`). |
| `disabled` | *(none)* | Inert disabled button (`DisabledButton`). |

---

## 3. Custom Emojis Architecture (`<tg-emoji>` & `RichTextCustomEmoji`)

Custom emojis allow bots to render Telegram's rich animated and static emoji stickers directly inline.

### 3.1 Tag Syntax Across Modes:
- **HTML (Standard & Rich)**:
  ```html
  <tg-emoji emoji-id="5368324170671202286">🔥</tg-emoji>
  ```
- **MarkdownV2**:
  ```markdown
  ![🔥](tg://emoji?id=5368324170671202286)
  ```

### 3.2 Invariant 1: Mandatory Unicode Fallback
The inner text inside `<tg-emoji>...</tg-emoji>` **must be a valid Unicode emoji**.
- **Why**: Displayed in system push notifications, on wearable devices, in message previews, and when a message is forwarded by a user without Telegram Premium.
- Always use the matching emoji from the sticker's `emoji` metadata.

### 3.3 Invariant 2: Bot Authorization Requirements
Bots are permitted to send custom emojis **only under one of the following conditions**:
1. The bot has purchased one or more additional collectible usernames on **Fragment**, OR
2. The bot's owner has an active **Telegram Premium** subscription (for direct messages sent to private, group, and supergroup chats).

---

## 4. Adaptive Monochrome Repainting (`needs_repainting`)

When custom emoji stickers are authored with vector masks:
- The `Sticker.needs_repainting` property indicates whether the emoji automatically adopts the message text color:
  - In light theme: repaints to dark text color.
  - In dark theme: repaints to light/white text color.
  - In Telegram Premium status badges: repaints to badge accent color.
- Ensures adaptive visual integration that never clashes with custom user chat themes.

---

## 5. Inspection & Utility APIs for Custom Emojis

### 5.1 Batch Identifier Inspection (`getCustomEmojiStickers`)
- **Method**: `GET /getCustomEmojiStickers`
- **Parameters**: `custom_emoji_ids` (JSON Array of up to 200 IDs).
- **Response**: Array of `Sticker` objects containing dimensions, animation flags (`is_animated`, `is_video`), and `needs_repainting`.

### 5.2 Forum Topic Icons (`getForumTopicIconStickers`)
- **Method**: `POST /getForumTopicIconStickers`
- Retrieves the catalog of custom emojis available for any user to assign as forum topic avatars via `createForumTopic(icon_custom_emoji_id)`.

### 5.3 Sticker Set Custom Thumbnails (`setCustomEmojiStickerSetThumbnail`)
- Sets the designated custom emoji as the official preview thumbnail for a sticker pack.

---

## 6. Matrix: Where Custom Emojis Can Be Deployed

| Placement | Syntax / Field | Supported Since |
| :--- | :--- | :--- |
| **Message Text** | `<tg-emoji emoji-id="...">🔥</tg-emoji>` | Bot API 6.2+ |
| **In-Message Embedded Buttons** | Inside `<tg-button>` label | Bot API 10.3+ |
| **Mini App Bottom Buttons** | `BottomButton.iconCustomEmojiId` | Bot API 9.5+ |
| **Forum Topic Headers** | `createForumTopic.icon_custom_emoji_id` | Bot API 6.3+ |
| **Poll Questions & Options** | Inside poll text entities | Bot API 10.0+ |
| **One-Tap Clipboard Buttons** | In adjacent inline button text | Bot API 7.11+ |

---

## 7. Sticker Set & Custom Emoji Pack Creation Pipeline

Bots can author, host, and mutate custom emoji packs and sticker sets programmatically for users:

### 7.1 Authoring Methods & Lifecycle:
- **`uploadStickerFile(user_id, sticker, sticker_format)`**: Uploads a single `.WEBP`, `.PNG`, `.TGS`, or `.WEBM` file and returns a reusable `File` object.
- **`createNewStickerSet`**: Spawns a brand new pack.
  - `name`: Must end in `_by_<bot_username>` (1-64 characters).
  - `title`: Display name (1-64 characters).
  - `stickers`: Array of `InputSticker` (1-50 initial stickers).
  - `sticker_type`: `"custom_emoji"` (for inline emojis), `"regular"` (standard stickers), or `"mask"`.
  - `needs_repainting`: Pass `true` for vector/monochrome emojis to inherit theme colors.
- **`addStickerToSet(user_id, name, sticker)`**:
  - **Emoji Sticker Sets**: Can hold up to **200 stickers**.
  - **Regular & Mask Sets**: Can hold up to **120 stickers**.
- **`replaceStickerInSet(user_id, name, old_sticker, sticker)`**: Atomically swaps an existing sticker with an updated graphic without losing pack links.

### 7.2 Format Requirements (`InputSticker.format`):
- `"static"`: `.WEBP` or `.PNG` image.
- `"animated"`: `.TGS` vector animation (Lottie format).
- `"video"`: `.WEBM` VP9 video with alpha channel (cannot be uploaded via HTTP URL, must use `multipart/form-data` or `file_id`).
- `emoji_list`: 1-20 Unicode fallback emojis associated with each sticker.
- `keywords`: 0-20 search tags (up to 64 chars total) for client-side search autocomplete.

---

## 8. In-Message & Inline Button Custom Emoji Invariants (`<tg-button-row>` & Zero Duplicate Emojis)

When constructing in-message embedded buttons (`<tg-button-row>`, `<tg-button>`) or inline keyboard buttons (`InlineKeyboardButton` / `RichMessageButton`):

### 8.1 The MTProto Constructor Mapping Law (`pageBlockButtonRow` vs `RichTextButton` / `textButton`)
- **Standalone Interactive Button Rows (`<tg-button-row>`):**
  Wrap 1–8 buttons in `<tg-button-row align="left|center|right"><tg-button ...>...</tg-button></tg-button-row>` to compile directly into MTProto `pageBlockButtonRow` containing `pageButton` items with optional `richButtonStyle` (`primary`, `success`, `danger`, `link`, or omitted for neutral). Use this for menus, dashboards, and action bars!
- **Inline Text Buttons Inside Prose (`<p>...<tg-button>`):**
  Placing `<tg-button ...>...</tg-button>` inside `<p>` compiles to `pageBlockParagraph` containing a `RichTextButton` (`textButton`) flowing inline inside the sentence (ideal for inline `style="link"` callbacks or `copy_text` pills inside text — NOT for standalone full-width button rows!).
- **Live In-Place Updates:**
  Update any sent rich message (including its `<tg-button-row>` buttons) inside the exact same message via **`editMessageText(chat_id, message_id, rich_message: InputRichMessage)`** (omitting `text`). See [`rich_interactive_ui_and_buttons_cookbook.md`](rich_interactive_ui_and_buttons_cookbook.md).
- **Embedded Custom Emojis in Buttons:**
  Inside `<tg-button>`, embed `<tg-emoji emoji-id="...">👑</tg-emoji>` immediately adjacent to the text label. Telegram compiles this as a `textConcat` containing `[textCustomEmoji, textPlain]`, rendering the custom emoji directly inside the button surface across official Telegram apps.

### 8.2 The Zero Duplicate Emoji Invariant (Custom Emoji Exclusivity Under Premium)
- **The Problem**: If a button contains both a custom emoji `<tg-emoji ...>💖</tg-emoji>` AND a Unicode fallback/normal glyph `♡`, official Telegram clients render both side-by-side (`[💖] ♡ 4`), which looks sloppy and redundant.
- **Architectural Exclusivity Rule**:
  - **When Premium / Sudo / Owner Premium is ACTIVE**:
    - Strip the normal/unicode glyph completely.
    - Render ONLY the custom emoji followed by the label/counter:
      `<tg-button type="callback_data" style="danger" data="IdLike_..."><tg-emoji emoji-id="5765017520612315383">💖</tg-emoji> 4</tg-button>`
      (or for standard keyboards: `icon_custom_emoji_id: "5765017520612315383"`, `text: "4"`).
  - **When Premium is INACTIVE**:
    - Render the standard clean unicode glyph:
      `<tg-button type="callback_data" style="danger" data="IdLike_...">♡ 4</tg-button>`
      (or for standard keyboards: `text: "♡ 4"` with `icon_custom_emoji_id: None`).
  - Never mix both within the same button configuration.


