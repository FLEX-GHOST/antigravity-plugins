# sendRichMessage & sendRichMessageDraft Reference

This document provides the authoritative reference for the Telegram Bot API `sendRichMessage` and `sendRichMessageDraft` methods introduced in Bot API 10.x.

---

## 1. Overview & Architecture

Telegram Bot API introduces a dedicated rich messaging pipeline designed for rich document layouts, multi-block content, embedded media, and streaming AI drafts:

| Method | Purpose | Response Type | Lifetime |
| :--- | :--- | :--- | :--- |
| `sendRichMessage` | Sends a finalized, persistent rich message containing multi-block content, embedded slideshows, tables, interactive buttons, or collages. | `Message` | Persistent |
| `editMessageText` (`rich_message=...`) | Updates an existing rich message (text, blocks, tables, `<tg-button-row>` buttons) **in-place inside the same message** (omit `text`). | `Message` or `Boolean` (`inline_message_id`) | Persistent |
| `editEphemeralMessageText` (`rich_message=...`) | Updates an ephemeral rich message in-place (`deleteEphemeralMessage` removes it). | `Boolean` (`true`) | Ephemeral |
| `sendRichMessageDraft` | Streams an ephemeral, partial rich message draft to a user while content is being generated (e.g. LLM token streaming). | `Boolean` (`true`) | Ephemeral (auto-expires in ~30s or when replaced/stopped) |

---

## 2. `sendRichMessage` Specification

### HTTP Endpoint
- **Method**: `POST`
- **URL**: `https://api.telegram.org/bot<token>/sendRichMessage`
- **Content-Type**: `application/json` or `multipart/form-data`

### Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `chat_id` | `Integer` or `String` | **Yes** | Unique identifier for the target chat or username of the target channel/supergroup (`@channelusername`). |
| `rich_message` | `InputRichMessage` | **Yes** | The rich message payload to send. Can specify content via `html`, `markdown`, or direct `blocks`. |
| `business_connection_id` | `String` | Optional | Unique identifier of the business connection on behalf of which the message will be sent. Bot can send rich messages on behalf of a business account only if the corresponding user can send rich messages. |
| `message_thread_id` | `Integer` | Optional | Identifier of the forum topic thread (for forum supergroups and bots with topic mode enabled). |
| `direct_messages_topic_id` | `Integer` | Optional | Identifier of the direct messages topic to which the message will be sent; required if sent to a direct messages chat. |
| `ephemeral_message_parameters` | `EphemeralMessageParameters` | Optional | User-targeted ephemeral delivery parameters (`receiver_user_id?`, `callback_query_id?`, `replace_callback_query_message?`). When `callback_query_id` is passed without `receiver_user_id` (Bot API 10.4+), `chat_id` is optional and ignored. |
| `disable_notification` | `Boolean` | Optional | Sends the message silently. Users receive notification without sound. |

### Success Response
Returns a standard Telegram [`Message`](https://core.telegram.org/bots/api#message) object on success.

---

## 3. `sendRichMessageDraft` Specification (Streaming & AI Completions)

`sendRichMessageDraft` is designed for low-latency streaming of partial responses (such as AI generation). It creates an interactive, animated draft in the chat interface that updates smoothly without polluting chat history.

### HTTP Endpoint
- **Method**: `POST`
- **URL**: `https://api.telegram.org/bot<token>/sendRichMessageDraft`
- **Content-Type**: `application/json`

### Parameters

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `chat_id` | `Integer` | **Yes** | Unique identifier for the target private chat (drafts are private-chat only). |
| `draft_id` | `Integer` | **Yes** | Non-zero integer uniquely identifying the draft. Sequential updates with the **same `draft_id` are animated**. Changing `draft_id` replaces the draft abruptly. |
| `rich_message` | `InputRichMessage` | **Yes** | The partial message content to stream. (Direct uploads of new binary files or external URL file uploads are not supported in drafts). |
| `message_thread_id` | `Integer` | Optional | Unique identifier for the target message thread. |
| `can_stop` | `Boolean` | Optional | When `true`, displays a "Stop" button to the user. If clicked, the bot receives an update of type `stopped_message_generation`. |
| `keep_on_stop` | `Boolean` | Optional | When `true`, retains the draft in chat if stopped by user. (Note: Draft still disappears after a short timeout or when a real message arrives; call `sendRichMessage` to persist). |

### Response
Returns `true` on success (`{ "ok": true, "result": true }`).

---

## 3.1 `sendMessageDraft` Specification (Plain/Formatted Text Streaming)

In addition to rich message drafts, Bot API provides `sendMessageDraft` for standard text streaming:

### Endpoint:
- `POST /sendMessageDraft`

### Parameters:
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `chat_id` | `Integer` | **Yes** | Target private chat ID. |
| `draft_id` | `Integer` | **Yes** | Non-zero integer uniquely identifying the draft. Sequential updates with same ID are smoothly animated. |
| `text` | `String` | Optional | Text to stream (0-4096 characters). **Passing an empty string shows a native "Thinking..." animated placeholder!** |
| `parse_mode` | `String` | Optional | `HTML` or `MarkdownV2`. |
| `entities` | `Array of MessageEntity` | Optional | Explicit entities instead of `parse_mode`. |
| `can_stop` | `Boolean` | Optional | Displays a "Stop" button. Emits `stopped_message_generation` update if clicked. |
| `keep_on_stop` | `Boolean` | Optional | Retains draft on user stop. |

---

## 4. `InputRichMessage` Payload Structure

An `InputRichMessage` object represents the content of a rich message or draft.

```json
{
  "html": "string",
  "markdown": "string",
  "blocks": [ /* array of InputRichBlock */ ],
  "media": [
    {
      "id": "photo_0",
      "media": {
        "type": "photo",
        "media": "attach://photo_0"
      }
    }
  ],
  "is_rtl": false,
  "skip_entity_detection": false
}
```

### Fields

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `html` | `String` | Optional* | Rich HTML string defining message content. (See `references/rich_blocks_and_tags.md`). |
| `markdown` | `String` | Optional* | Rich Markdown string defining message content. |
| `blocks` | `Array of InputRichBlock` | Optional* | Explicit AST of structured blocks. |
| `media` | `Array of InputRichMessageMedia` | Optional | Media attachments referenced in `html` or `markdown` via URI schemes: `tg://photo?id=...`, `tg://video?id=...`, `tg://document?id=...`, and `tg://audio?id=...`. |
| `is_rtl` | `Boolean` | Optional | Pass `true` if the rich message must be rendered Right-to-Left (essential for Arabic, Persian, Hebrew layouts). |
| `skip_entity_detection` | `Boolean` | Optional | Pass `true` to skip automatic detection of entities (URLs, email addresses, @usernames, hashtags, cashtags, bot commands, or phone numbers) in the text. |

### 4.1 Rich Message Hard Limits & Capacities (Official Telegram Spec)

Unlike standard bot messages which have strict 4,096-character and 10-media boundaries, `sendRichMessage` operates on an enterprise scale:

| Boundary / Metric | Standard Bot API (`sendMessage` / `sendMediaGroup`) | Rich Messages (`sendRichMessage`) |
| :--- | :--- | :--- |
| **Media Attachments Capacity** | Maximum **10 items** in `sendMediaGroup` album | **Up to 50 media attachments in total** per message (in slideshows, collages, inline embeds) |
| **Max Blocks Count** | N/A | **Up to 500 blocks** (including nested blocks, slideshow slides, table rows, details) |
| **Nesting Depth** | 1-2 levels | **Up to 16 levels** of nested formatting and blocks |
| **Message Text Length** | 4,096 UTF-8 characters | **Up to 32,768 UTF-8 characters** (including custom emoji alt text and formulas) |
| **Table Structure** | N/A | **Up to 20 columns** per table |

---

### 5. Media Resolution Scheme & Spoilers (`InputRichMessageMedia`)

In rich messages, media elements (images, videos, animations, documents) are decoupled from the text layout and referenced via URI IDs (`tg://photo?id=...`, `tg://video?id=...`):

```json
{
  "rich_message": {
    "html": "<tg-slideshow><img src=\"tg://photo?id=card_front\"/><img src=\"tg://photo?id=card_back\"/><video src=\"tg://video?id=demo_vid\"/></tg-slideshow><b>VIP Card Details</b>",
    "media": [
      {
        "id": "card_front",
        "media": {
          "type": "photo",
          "media": "https://example.com/front.jpg",
          "has_spoiler": true
        }
      },
      {
        "id": "card_back",
        "media": {
          "type": "photo",
          "media": "attach://back_file",
          "has_spoiler": false
        }
      },
      {
        "id": "demo_vid",
        "media": {
          "type": "video",
          "media": "BAACAgIAAxkBAAIB...",
          "supports_streaming": true,
          "has_spoiler": true
        }
      }
    ]
  }
}
```

### 5.1 Media Spoilers (`has_spoiler`) & Delivery Modes:
- **HTML Mode (`<tg-slideshow>` and `<img>`)**:
  - In HTML mode, media items are referenced via `tg://photo?id=...` or `tg://video?id=...`.
  - Spoilers are attached via the `rich_message.media` array elements: specify `"has_spoiler": true` inside the media descriptor object (e.g., `{"id": "photo_0", "media": {"type": "photo", "media": file_id, "has_spoiler": true}}`).
  - Telegram clients apply the blur/shimmering tap-to-reveal spoiler overlay across both single images and `<tg-slideshow>` carousels.
  - Heading font scaling: Using HTML mode (`<h1>`..`<h6>`) guarantees visible font size scaling (H1 largest down to H6 smallest) on official clients, avoiding the fixed-size issue seen in raw AST blocks on some desktop clients.
- **Structured Blocks Mode (`InputRichBlockSlideshow`)**:
  - To send a swipeable carousel with shimmering tap-to-reveal spoilers via AST, pass `"has_spoiler": true` inside each `InputRichBlockPhoto` within the slideshow block.
  - When using structured blocks, paragraph text must be formatted using native `RichText` objects (`{ "type": "bold", "text": "..." }`, `{ "type": "code", "text": "..." }`, `{ "type": "blockquote", ... }`) rather than raw HTML tags (`<b>`), preventing literal tag echoes and ensuring clean line breaks.
- **Dedicated Carousel Deep-Dive**: For exhaustive coverage of carousel limits (50 media items), `<figcaption>`, `<cite>`, swipe physics, mixed video/photo items, and multipart uploads, see [`carousel_and_slideshow.md`](carousel_and_slideshow.md).

### 5.2 Supported Media Types in `InputRichMessageMedia`:
- `photo` (`InputMediaPhoto`): Supports `has_spoiler: Boolean`, `show_caption_above_media: Boolean`.
- `video` (`InputMediaVideo`): Supports `duration`, `width`, `height`, `supports_streaming: Boolean`, `has_spoiler: Boolean`.
- `animation` (`InputMediaAnimation`): Supports `duration`, `width`, `height`, `has_spoiler: Boolean`.
- `audio` (`InputMediaAudio`): Supports `duration`, `performer`, `title`, `thumbnail`.
- `document` (`InputMediaDocument`): Supports `thumbnail`, `disable_content_type_detection`.
- `voice` (`InputMediaVoiceNote`): Supports `duration`.

### 5.3 Example: Slideshow Carousel with Spoilers via Structured Blocks
```json
{
  "chat_id": 123456789,
  "rich_message": {
    "blocks": [
      {
        "type": "slideshow",
        "blocks": [
          {
            "type": "photo",
            "photo": {
              "type": "photo",
              "media": "FILE_ID_1",
              "has_spoiler": true
            }
          },
          {
            "type": "photo",
            "photo": {
              "type": "photo",
              "media": "FILE_ID_2",
              "has_spoiler": true
            }
          }
        ]
      },
      {
        "type": "paragraph",
        "text": {
          "type": "bold",
          "text": "Card Title\nSubtitle Description"
        }
      }
    ]
  }
}
```

---

## 6. End-to-End AI Streaming Lifecycle Protocol

When implementing generative AI / LLM responses using `sendRichMessageDraft`:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Bot as Bot Server
    participant TG as Telegram Bot API

    User->>Bot: /ask Explain quantum computing
    Bot->>TG: sendRichMessageDraft(draft_id=42, html="<tg-thinking>Thinking...</tg-thinking>", can_stop=true)
    TG-->>User: Displays animated "Thinking..." indicator + Stop button

    loop Stream chunks (every 250-500ms)
        Bot->>TG: sendRichMessageDraft(draft_id=42, html="Quantum computing uses <b>qubits</b>...", can_stop=true)
        TG-->>User: Smoothly animates incoming draft text
    end

    alt User clicks "Stop"
        TG->>Bot: Update { stopped_message_generation }
        Bot->>TG: sendRichMessage(chat_id, rich_message={ html: "Generation stopped.<br/>[Partial text]" })
    else Generation completes successfully
        Bot->>TG: sendRichMessage(chat_id, rich_message={ html: "<b>Quantum Computing:</b><br/>..." })
        TG-->>User: Persists final message in chat history; draft automatically dissolves
    end
```

### Critical Rules for Drafts:
1. **Never use `draft_id = 0`**: It must be a positive non-zero integer.
2. **Rate-limit draft updates**: Do not send draft calls on every single token. Throttle to 3-4 updates per second (every 250-350ms) to avoid HTTP 429 FloodWait.
3. **Drafts are non-persistent**: Drafts automatically disappear if not finalized. Always call `sendRichMessage` once generation ends.
