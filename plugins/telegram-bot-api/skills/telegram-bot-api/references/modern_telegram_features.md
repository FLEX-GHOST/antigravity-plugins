# Modern Telegram Bot API Features & Parameters Reference

This document details modern capabilities and parameters introduced across Telegram Bot API 7.x, 8.x, 9.x, and 10.x.

---

## 1. Expandable Blockquotes (`expandable_blockquote`)

Telegram allows long quotations to be initially rendered collapsed, revealing a client-side button ("Show more" / "Collapse") that users can tap to expand.

### Syntax Across Modes:
- **HTML**:
  ```html
  <blockquote expandable>
    Line 1 of expandable quote...<br/>
    Line 2 of expandable quote...<br/>
    Line 3...
  </blockquote>
  ```
- **MarkdownV2**:
  ```markdown
  **>Line 1 of expandable quote
  >Line 2 of expandable quote
  >Line 3 of expandable quote||
  ```
- **MessageEntity**:
  - `type`: `"expandable_blockquote"`
  - `offset`: character offset in UTF-16 code units
  - `length`: length in UTF-16 code units

### Rules & Invariants:
- Cannot be nested inside standard `blockquote` or another `expandable_blockquote`.
- Clients automatically show an expansion affordance if the content exceeds ~3-4 lines of rendered text.
- Inner text formatting (bold, italic, code, links) is preserved inside the expandable quote.

---

## 2. Dynamic Client-Side Date-Time Entities (`date_time` / `<tg-time>`)

Allows bots to deliver dates and timestamps that are **rendered in the recipient's local timezone and localized language**.

### Format Regex:
The `date_time_format` parameter or `format="..."` attribute **must adhere to the regular expression**:
```text
r|w?[dD]?[tT]?
```

### Control Characters:
| Character | Meaning | Example Output |
| :--- | :--- | :--- |
| `r` | Relative time from now (cannot be combined with others) | "in 15 minutes", "2 hours ago" |
| `w` | Localized day of the week | "Monday", "الاثنين" |
| `d` | Short numeric date | "18.10.26" |
| `D` | Long expanded date | "October 18, 2026" |
| `t` | Short time (hours:minutes) | "20:15" |
| `T` | Long time with seconds | "20:15:30" |

### Syntax Examples:
- **HTML (Standard & Rich)**:
  ```html
  <!-- Relative time -->
  <tg-time unix="1774886400" format="r">in 2 hours</tg-time>

  <!-- Day of week + Long date + Short time -->
  <tg-time unix="1774886400" format="wDT">Monday, October 18, 2026 at 20:15</tg-time>

  <!-- Short date and short time -->
  <tg-time unix="1774886400" format="dt">18.10.26 20:15</tg-time>
  ```
- **Fallback Content**: The inner text between `<tg-time>` and `</tg-time>` is displayed as a fallback on legacy clients or notification banners that do not support dynamic date rendering.

---

## 3. Custom Emoji Entities (`custom_emoji` / `<tg-emoji>`)

Allows verified custom animated or static emoji stickers to appear inline in message text and buttons.

### Syntax:
- **HTML**:
  ```html
  <tg-emoji emoji-id="5368324170671202286">🔥</tg-emoji>
  ```
- **MarkdownV2**:
  ```markdown
  ![🔥](tg://emoji?id=5368324170671202286)
  ```

### Critical Rules & Permissions:
1. **Fallback Content Mandatory**:
   The inner emoji between `<tg-emoji>` tags must be a valid Unicode emoji. It is shown instead of the custom emoji in push notifications or when forwarded by non-premium users.
2. **Bot Permissions Check**:
   Bots can send custom emojis **only if**:
   - The bot has purchased additional collectible usernames on **Fragment**, OR
   - The owner of the bot has an active **Telegram Premium** subscription (for direct messages sent to private, group, and supergroup chats).

---

## 4. Message Effects (`message_effect_id`)

Bots can attach full-screen celebratory animations and reaction effects to outgoing messages.

### Supported Methods:
Available on `sendMessage`, `sendPhoto`, `sendVideo`, `sendAnimation`, `sendAudio`, `sendDocument`, `sendSticker`, `sendMediaGroup`, `sendDice`, `sendInvoice`, etc.

### Request Body Field:
- `message_effect_id` (String, Optional): Unique identifier of the message effect to be added to the message.
- Standard Telegram effect IDs include:
  - `5104841245755180586` (🔥 Flame / Fire)
  - `5107584321108051014` (👍 Thumbs Up)
  - `5104858069142078847` (🎉 Party Popper / Confetti)
  - `5046509860389126442` (❤️ Heart)
  - `5104859013095357900` (💩 Poop)

```json
{
  "chat_id": 123456789,
  "text": "🎉 Congratulations on your promotion!",
  "message_effect_id": "5104858069142078847"
}
```

---

## 5. Caption Position Inversion (`show_caption_above_media`)

Allows bots to place the message caption **above** photos, videos, or animations rather than below.

### Supported Methods:
`sendPhoto`, `sendVideo`, `sendAnimation`, `copyMessage`, `editMessageCaption`.

### Request Field:
- `show_caption_above_media` (Boolean, Optional): Pass `true` if the caption must be shown above the message media.

```json
{
  "chat_id": 123456789,
  "photo": "https://example.com/banner.jpg",
  "caption": "<b>Breaking News Headline:</b>\nRead the full report below.",
  "parse_mode": "HTML",
  "show_caption_above_media": true
}
```

> [!TIP]
> In `sendRichMessage`, this is achieved natively and with greater flexibility by simply positioning the text paragraph before or after the `<tg-slideshow>` or `<tg-collage>` tag in the HTML string!

---

## 6. Media Spoilers (`has_spoiler`)

Allows obscuring photos, videos, and animations behind a shimmering tap-to-reveal spoiler overlay.

### Supported Methods:
`sendPhoto`, `sendVideo`, `sendAnimation`, `InputMediaPhoto`, `InputMediaVideo`, `InputMediaAnimation`.

### Request Field:
- `has_spoiler` (Boolean, Optional): Pass `true` if the photo/video must be covered with a spoiler animation.

```json
{
  "chat_id": 123456789,
  "photo": "https://example.com/surprise.jpg",
  "caption": "Tap to reveal the winner!",
  "has_spoiler": true
}
```

---

## 7. Telegram Stars & Paid Media (`sendPaidMedia`)

Bots can sell digital goods, exclusive photos, and premium content directly using Telegram Stars (`XTR`).

### `sendPaidMedia` Method:
- **`star_count`** (Integer, Required): Number of Telegram Stars that must be paid to buy access to the media.
- **`media`** (Array of `InputPaidMedia`, Required): Up to 10 photos/videos to be sold.
  - `InputPaidMediaPhoto`
  - `InputPaidMediaVideo`
- **`payload`** (String, Optional): Bot-defined data (1-128 bytes) returned in successful payment callbacks.
- **`show_caption_above_media`** (Boolean, Optional): Position caption above preview.

---

## 8. Ephemeral Message Parameters (`ephemeral_message_parameters`)

Allows bots to send user-targeted ephemeral messages visible only to a specific user (updated in Bot API 10.3–10.4):

### Field Specification (`EphemeralMessageParameters`):
- `receiver_user_id` (`Integer`, Optional): Target user ID. Required unless sending an ephemeral reply to a callback query; when omitted, `chat_id` is also optional and ignored.
- `callback_query_id` (`String`, Optional): Triggering callback query ID (not supported in channel direct messages chats). The bot must still invoke `answerCallbackQuery`.
- `replace_callback_query_message` (`Boolean`, Optional): Pass `true` to replace the original message with the ephemeral message (must be `false` for queries originating from ephemeral messages).

---

## 9. Message Reactions & Moderation (`setMessageReaction`)

Bots can programmatically set, modify, and remove reactions on messages in private chats, groups, and channels.

### 9.1 `setMessageReaction` Method
- `chat_id`: Target chat ID or `@username`.
- `message_id`: Target message ID (for media groups, reactions attach to the first non-deleted message).
- `reaction`: JSON array of `ReactionType` objects (up to 1 reaction for non-premium bots):
  - `ReactionTypeEmoji`: `{ "type": "emoji", "emoji": "🔥" }`
  - `ReactionTypeCustomEmoji`: `{ "type": "custom_emoji", "custom_emoji_id": "5368324170671202286" }` (allowed if already present or approved by admins).
  - `ReactionTypePaid`: `{ "type": "paid" }` (Telegram Stars reaction; cannot be set by bots).
- `is_big`: Pass `true` to play the large reaction animation.

### 9.2 Removing User Reactions (`deleteMessageReaction`)
- `deleteMessageReaction(chat_id, message_id, user_id?, actor_chat_id?)`: Removes a reaction from a message in a group or supergroup. Requires `can_delete_messages` administrator right.

### 9.3 Reaction Updates
- `message_reaction` (`MessageReactionUpdated`): Real-time update fired when an individual user adds, modifies, or removes a reaction (`old_reaction`, `new_reaction`).
- `message_reaction_count` (`MessageReactionCountUpdated`): Fired when reactions change anonymously in channels/supergroups, providing aggregated `ReactionCount` tallies.

---

## 10. Scheduled Giveaways & Telegram Star Prizes

Telegram supergroups and channels can host cryptographic giveaways distributing Telegram Premium subscriptions or Telegram Stars (`XTR`).

### 10.1 Giveaway Message Objects
- `Giveaway`: Message object detailing an active giveaway (`chats`, `winners_selection_date`, `winner_count`, `only_new_members`, `has_public_winners`, `prize_description`, `country_codes`, `prize_star_count`, `premium_subscription_month_count`).
- `GiveawayCreated`: Service message object posted when a giveaway is scheduled (`prize_star_count`).
- `GiveawayWinners`: Post-selection summary message (`giveaway_message_id`, `winners_selection_date`, `winner_count`, `winners`, `unclaimed_prize_count`, `was_refunded`, `prize_star_count`).
- `GiveawayCompleted`: Service message posted when all prizes are awarded without public winner profiles.

---

## 11. Profile Audio Resolution (`getUserProfileAudios` Real-Time Standard)

Telegram Bot API 9.4 introduced native support for profile audio.

### 11.1 Real-Time Resolution via `getUserProfileAudios`
- **Method**: `getUserProfileAudios` (`user_id = user_id`, `limit = 1`)
- **Return Object**: `UserProfileAudios` (`total_count`, `audios: Array<Audio>`)
- **Active Track**: The active song currently chosen/displayed on the profile is always placed at index 0 (`audios.first()`).
- **Zero Cache Lag**: Unlike `getChat` which is cached on Telegram Bot API datacenters for 30–60 seconds, `getUserProfileAudios` is evaluated directly without datacenter cache delay, reflecting changes in the exact same millisecond.


