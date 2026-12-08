# Telegram Inline Mode & Global Search Architecture

This document details the Telegram Inline Query engine, real-time search results, caching strategies, and chosen result feedback.

---

## 1. Inline Query Lifecycle

Inline mode allows users to invoke your bot in **any chat** (private, group, channel) by typing `@botusername query` into the text input field.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant TG as Telegram Client
    participant Bot as Bot Webhook / Long Polling

    User->>TG: Types "@mybot search query"
    TG->>Bot: Update { inline_query: { id, query, offset, chat_type } }
    Bot->>TG: answerInlineQuery(inline_query_id, results=[...], cache_time=300)
    TG-->>User: Renders scrollable popup gallery of results above keyboard
    User->>TG: Taps a result card
    TG->>TG: Sends the selected result into the chat
    opt If feedback enabled
        TG->>Bot: Update { chosen_inline_result: { result_id, query } }
    end
```

---

## 2. Answering Inline Queries (`answerInlineQuery`)

### Endpoint:
- `POST /answerInlineQuery`

### Parameters:
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `inline_query_id` | `String` | **Yes** | Unique identifier for the answered query. |
| `results` | `Array of InlineQueryResult`| **Yes** | Up to 50 results to display. |
| `cache_time` | `Integer` | Optional | Client-side cache lifetime in seconds (default: 300). Set to `0` for real-time/dynamic queries. |
| `is_personal` | `Boolean` | Optional | If `true`, results are cached only for this specific user rather than globally across users. |
| `next_offset` | `String` | Optional | Pagination offset token passed back to bot when user scrolls to bottom. |
| `button` | `InlineQueryResultsButton` | Optional | Button displayed above the inline results (e.g. "Switch to PM" or launch a Mini App). |

---

## 3. The 20 `InlineQueryResult` Types & Cached Variants

Telegram supports 20 distinct inline result types divided into external URL uploads and ultra-fast server-cached `file_id` references:

### 3.1 External URL Result Variants
1. **`InlineQueryResultArticle`**: Text articles with title, URL, description, and thumbnail. Requires `input_message_content`.
2. **`InlineQueryResultPhoto`**: Photos hosted externally (`photo_url`, `thumbnail_url`).
3. **`InlineQueryResultGif`**: Animated GIF files (`gif_url`, `thumbnail_url`).
4. **`InlineQueryResultMpeg4Gif`**: Silent H.264 video loops (`mpeg4_url`, `thumbnail_url`).
5. **`InlineQueryResultVideo`**: Full video clips with MIME type (`video_url`, `mime_type: "text/html" | "video/mp4"`).
6. **`InlineQueryResultAudio`**: MP3 audio files (`audio_url`, `performer`, `duration`).
7. **`InlineQueryResultVoice`**: OGG OPUS voice messages (`voice_url`).
8. **`InlineQueryResultDocument`**: Documents and files (`document_url`, `mime_type: "application/pdf" | "application/zip"`).
9. **`InlineQueryResultLocation`**: Static geolocation pins (`latitude`, `longitude`, `live_period`).
10. **`InlineQueryResultVenue`**: Physical venues (`latitude`, `longitude`, `title`, `address`, `foursquare_id`).
11. **`InlineQueryResultContact`**: Phone contacts (`phone_number`, `first_name`, `vcard`).
12. **`InlineQueryResultGame`**: HTML5 game previews (`game_short_name`).

### 3.2 Server-Cached Variants (`InlineQueryResultCached*`)
Cached variants reference an existing `file_id` on Telegram servers, eliminating upload bandwidth and providing instant rendering:
13. **`InlineQueryResultCachedPhoto`**: `photo_file_id`
14. **`InlineQueryResultCachedGif`**: `gif_file_id`
15. **`InlineQueryResultCachedMpeg4Gif`**: `mpeg4_file_id`
16. **`InlineQueryResultCachedSticker`**: `sticker_file_id`
17. **`InlineQueryResultCachedDocument`**: `document_file_id`, `title`, `description`
18. **`InlineQueryResultCachedVideo`**: `video_file_id`, `title`, `description`
19. **`InlineQueryResultCachedVoice`**: `voice_file_id`, `title`
20. **`InlineQueryResultCachedAudio`**: `audio_file_id`

---

## 4. `InputMessageContent` (Detaching Preview from Sent Content)

When a user taps an article result, the content delivered to the chat can differ completely from the card displayed in the popup list:

- **`InputTextMessageContent`**: Delivers rich text, links, or code blocks (`message_text`, `parse_mode`, `entities`, `link_preview_options`).
- **`InputLocationMessageContent`**: Sends a location or live location pin (`latitude`, `longitude`, `live_period`, `heading`, `proximity_alert_radius`).
- **`InputVenueMessageContent`**: Sends a structured venue address with Foursquare or Google place IDs.
- **`InputContactMessageContent`**: Sends a contact card (`phone_number`, `first_name`, `vcard`).
- **`InputInvoiceMessageContent`**: Sends an invoice directly into the chat (`title`, `description`, `currency`, `prices`).

---

## 5. Inline Context & Location Filtering

Telegram enriches the incoming `InlineQuery` update with environmental context:
- **`chat_type`**: The container where the inline query was triggered: `"sender"` (own saved messages), `"private"`, `"group"`, `"supergroup"`, or `"channel"`. This allows bots to restrict admin tools or group games from being queried in private chats.
- **`location`**: User coordinates (`latitude`, `longitude`) delivered if inline location is enabled for the bot via `@BotFather` (`/setinlinegeo`). Enables hyper-local search (e.g., nearest taxi, nearby restaurants).

---

## 6. Switch to PM & Mini App Button (`InlineQueryResultsButton`)

Bots can pin a primary call-to-action button at the very top of the inline results popup:
```json
{
  "text": "⚙️ Configure Bot Settings",
  "start_parameter": "setup_inline_prefs"
}
```
- Tapping this button redirects the user to a private chat with the bot, passing `/start setup_inline_prefs`.
- Can alternatively open a Telegram Mini App directly by providing `web_app: { "url": "https://app.example.com" }`.
