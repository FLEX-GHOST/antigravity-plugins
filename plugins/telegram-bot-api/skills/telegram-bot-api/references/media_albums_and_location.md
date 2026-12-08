# Media, Albums, Geolocation & Native Polls Master Reference

This manual provides authoritative, production-grade specifications for sending and managing multimedia, albums (`sendMediaGroup`), geolocation services, venues, contacts, and native polls in the Telegram Bot API (covering Bot API 7.x through 10.3).

---

## 1. Single Media Methods & Transport Invariants

Telegram supports sending media via 3 transport representations:
1. **Existing `file_id` (Recommended)**: Ultra-fast server-side reference to a file already hosted on Telegram.
2. **HTTP URL**: Telegram servers fetch the file directly from the public internet (max 20 MB).
3. **Multipart Upload (`multipart/form-data`)**: Direct binary stream from the bot runner (up to 50 MB for bots).

### 1.1 Single Media Method Matrix

| Method | Dedicated Field | Maximum Size | Key Specific Parameters |
| :--- | :--- | :--- | :--- |
| `sendPhoto` | `photo` | 10 MB (downloaded) | `has_spoiler`, `show_caption_above_media` |
| `sendAudio` | `audio` | 50 MB | `duration`, `performer`, `title`, `thumbnail` |
| `sendDocument` | `document` | 50 MB | `thumbnail`, `disable_content_type_detection` |
| `sendVideo` | `video` | 50 MB | `duration`, `width`, `height`, `thumbnail`, `supports_streaming`, `has_spoiler`, `show_caption_above_media` |
| `sendAnimation` | `animation` | 50 MB | `duration`, `width`, `height`, `thumbnail`, `has_spoiler`, `show_caption_above_media` (silent H.264/MPEG-4 or GIF) |
| `sendVoice` | `voice` | 50 MB | `duration` (must be OGG OPUS container) |
| `sendVideoNote` | `video_note` | 50 MB | `duration`, `length` (diameter 1..640px, rounded video, max 60s) |

---

## 2. Albums & Media Groups (`sendMediaGroup`)

`sendMediaGroup` groups 2 to 10 media items into a single, cohesive album layout.

### 2.1 The 5 `InputMedia` Types

```json
[
  {
    "type": "photo",
    "media": "attach://photo_1",
    "caption": "Album photo with spoiler",
    "has_spoiler": true,
    "show_caption_above_media": false
  },
  {
    "type": "video",
    "media": "BAACAgIAAxkBAAIB...",
    "supports_streaming": true,
    "has_spoiler": false
  }
]
```

| Type Name | Allowed Sibling Types | Key Modifiers |
| :--- | :--- | :--- |
| `InputMediaPhoto` | Can be mixed with `InputMediaVideo` and `InputMediaLivePhoto`. | `has_spoiler`, `show_caption_above_media` |
| `InputMediaVideo` | Can be mixed with `InputMediaPhoto` and `InputMediaLivePhoto`. | `duration`, `width`, `height`, `supports_streaming`, `has_spoiler` |
| `InputMediaLivePhoto` | Can be mixed with `InputMediaPhoto` and `InputMediaVideo` (Bot API 10.x). | `video_file_id`, `has_spoiler`, `show_caption_above_media` |
| `InputMediaAudio` | **Must ONLY be grouped with other `InputMediaAudio` files.** | `duration`, `performer`, `title`, `thumbnail` |
| `InputMediaDocument` | **Must ONLY be grouped with other `InputMediaDocument` files.** | `thumbnail`, `disable_content_type_detection` |

### 2.2 Album Constraints & Invariants
- **Count Boundary**: Strictly 2 to 10 items. Sending 1 item or >10 items returns HTTP 400 (`Bad Request: group must contain between 2 and 10 items`).
- **Album vs Carousel Limit**: Standard `sendMediaGroup` albums are strictly capped at **10 items**. For large swipeable carousels requiring **up to 50 media attachments** with per-item tap-to-reveal spoilers, use `sendRichMessage` (`<tg-slideshow>` or `InputRichBlockSlideshow`). Refer to [`carousel_and_slideshow.md`](carousel_and_slideshow.md) and [`send_rich_message.md`](send_rich_message.md).
- **Caption Consolidation**: Only the first media item's caption is displayed for the entire album in most Telegram clients; secondary captions are generally ignored or displayed as fallback tooltips.
- **Thread Routing**: Supports `message_thread_id` (forum topics) and `direct_messages_topic_id` (Bot API 10.x channel DMs).
- **Return Type**: On success, returns an `Array of Message` objects representing the individual messages composing the album.

---

## 3. Geolocation & Live Locations

### 3.1 Point on Map (`sendLocation`)

```json
{
  "chat_id": 123456789,
  "latitude": 37.774929,
  "longitude": -122.419416,
  "horizontal_accuracy": 15.5,
  "live_period": 3600,
  "heading": 180,
  "proximity_alert_radius": 50
}
```

| Parameter | Type | Range / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `latitude` | `Float` | -90.0 to 90.0 | Latitude coordinate. |
| `longitude` | `Float` | -180.0 to 180.0 | Longitude coordinate. |
| `horizontal_accuracy` | `Float` | 0 to 1500 meters | Radius of uncertainty. |
| `live_period` | `Integer` | 60 to 86400, or `0x7FFFFFFF` (`2147483647`) | Duration in seconds during which the location can be edited. Passing `0x7FFFFFFF` creates an indefinite live location. |
| `heading` | `Integer` | 1 to 360 degrees | Direction in which the user/device is moving. |
| `proximity_alert_radius` | `Integer` | 1 to 100000 meters | Triggers a proximity notification when approaching another member. |

### 3.2 Updating & Stopping Live Locations
- `editMessageLiveLocation`: Updates the latitude, longitude, heading, and accuracy of an active live location before `live_period` expires.
- `stopMessageLiveLocation`: Immediately halts location sharing and renders the last coordinates static.

---

## 4. Venues & Contacts

### 4.1 `sendVenue` (Structured Places)
Sends detailed location cards with third-party service identifiers:
- `latitude` & `longitude` (Required)
- `title` (Required, venue name)
- `address` (Required, physical street address)
- `foursquare_id` & `foursquare_type` (Optional Foursquare metadata)
- `google_place_id` & `google_place_type` (Optional Google Places directory metadata)

### 4.2 `sendContact` (Phone Contacts & vCards)
- `phone_number` (Required): Formatted phone number with international country code.
- `first_name` (Required): User's given name.
- `last_name` (Optional): User's surname.
- `vcard` (Optional): Standard vCard format payload (0-2048 bytes) enabling automatic import of emails, company titles, and avatars into native phonebooks.

---

## 5. Native Polls & Quizzes (`sendPoll`)

Telegram polls are interactive voting widgets evaluated server-side.

```json
{
  "chat_id": -1001234567890,
  "question": "What is the primary transport for Telegram webhooks?",
  "options": [
    { "text": "HTTP POST with JSON payload" },
    { "text": "HTTP GET query string" },
    { "text": "Raw TCP Socket stream" }
  ],
  "type": "quiz",
  "correct_option_id": 0,
  "explanation": "Telegram delivers all webhook updates via HTTPS POST with JSON body.",
  "is_anonymous": false,
  "open_period": 300
}
```

### 5.1 Parameter Reference

| Parameter | Type | Required | Constraints |
| :--- | :--- | :--- | :--- |
| `question` | `String` | **Yes** | 1 to 300 characters. |
| `question_parse_mode` | `String` | Optional | Custom emoji entities only (`<tg-emoji>`). |
| `options` | `Array of InputPollOption` | **Yes** | 2 to 10 options. Each option `text` is 1 to 100 characters. |
| `is_anonymous` | `Boolean` | Optional | Default `true`. If `false`, voter identities are visible. |
| `type` | `String` | Optional | `"regular"` (default) or `"quiz"`. |
| `allows_multiple_answers` | `Boolean` | Optional | Allowed only for `"regular"` polls. |
| `correct_option_id` | `Integer` | Optional | 0-based index. **Mandatory** when `type="quiz"`. |
| `explanation` | `String` | Optional | 0 to 200 characters displayed when user picks the wrong answer. |
| `open_period` | `Integer` | Optional | 5 to 600 seconds before the poll automatically closes. |
| `close_date` | `Integer` | Optional | Unix timestamp when the poll will close (5s to 600s in the future). |
| `is_closed` | `Boolean` | Optional | Pass `true` to immediately close poll on delivery. |

### 5.2 Real-Time Updates: `poll` vs `poll_answer`
- `poll`: Triggered whenever the vote tally, voter count, or closed status changes (anonymized state).
- `poll_answer`: Triggered when a user votes or retracts a vote in a **non-anonymous** poll (`user`, `poll_id`, `option_ids`).
