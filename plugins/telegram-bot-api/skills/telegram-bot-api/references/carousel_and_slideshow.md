# Deep Dive: Carousels & Slideshows Architecture (`sendRichMessage`)

This manual provides an exhaustive, production-grade architectural guide to horizontal Carousels (`InputRichBlockSlideshow` / `<tg-slideshow>`) and Collages (`InputRichBlockCollage` / `<tg-collage>`) in the Telegram Bot API (introduced in Bot API 10.2).

All specifications, limits, wire schemas, and constraints are strictly verified against the official Telegram Core API documentation via Context 7 MCP.

---

## 1. Architectural Foundations: Slideshow vs Collage vs Legacy MediaGroup

Telegram provides three distinct mechanisms for grouping media, each with its own UI rendering paradigm, technical limits, and protocol contracts:

| Dimension | Legacy Media Group (`sendMediaGroup`) | Rich Collage (`<tg-collage>`) | Rich Slideshow / Carousel (`<tg-slideshow>`) |
| :--- | :--- | :--- | :--- |
| **API Method** | `sendMediaGroup` | `sendRichMessage` | `sendRichMessage` |
| **UI Layout** | Dynamic mosaic grid (all media visible simultaneously) | Dynamic mosaic grid embedded in document flow | **Horizontal swipeable carousel with pagination dots & slide counter** |
| **Media Capacity** | **Strictly 2 to 10 items** | **Up to 50 items** | **Up to 50 items** |
| **Minimum Items** | 2 items (fails if 1 item is passed) | 1 item | 1 item |
| **Mixed Media Support** | Photos + Videos only (no mixing with audio or documents) | Photos + Videos + Animations | Photos + Videos + Animations |
| **Document Embedding** | Isolated message bubble; cannot coexist with tables, headers, or quotes | Can coexist with paragraphs, headings, tables, details, buttons | Can coexist with paragraphs, headings, tables, details, buttons |
| **Per-Slide Spoilers** | Supported via `has_spoiler` on `InputMedia` | Supported via Structured AST | **Supported via Structured AST (`has_spoiler: true`)** |
| **Caption Placement** | Attached to the first or last media item (max 1024 chars) | `<figcaption>` with optional `<cite>` credit | `<figcaption>` with optional `<cite>` credit |
| **Total Message Size** | Limited to standard message text length | **Up to 32,768 UTF-8 characters across 500 blocks** | **Up to 32,768 UTF-8 characters across 500 blocks** |

---

## 2. Hard Limits & Platform Constraints

Telegram Bot API enforces strict architectural thresholds for rich messages containing slideshows and collages:

1. **Media Attachment Capacity**:
   - A single rich message can contain **up to 50 media attachments** in total across all blocks.
   - This represents a **5x capacity expansion** over `sendMediaGroup` (which caps at 10 items).
2. **Total Block Budget**:
   - Up to **500 blocks** per message (including root blocks, nested blocks, list items, table rows, and slideshow slides).
3. **Nesting Depth Invariant**:
   - Up to **16 levels** of nested formatting and container blocks (e.g., `<details>` wrapping a `<tg-slideshow>`).
4. **Document Length**:
   - Up to **32,768 UTF-8 characters** across the entire message body.
5. **File Size Limits by Delivery Method**:
   - **`file_id`**: No size limits enforced during sending (file is already cached on Telegram CDN).
   - **HTTP/HTTPS URL**: 5 MB maximum for photos; 20 MB maximum for videos and animations.
   - **`multipart/form-data` upload**: 10 MB maximum for photos; 50 MB maximum for videos and animations.
6. **Individual Media Captions Rule**:
   - In both `InputRichBlockPhoto` and `InputRichBlockVideo`, the individual `caption` field is **officially ignored by Telegram** when placed inside a slideshow or collage.
   - The caption must be placed on the parent `InputRichBlockSlideshow.caption` (or `<figcaption>` in HTML mode).

---

## 3. The Dual Syntax Protocols: HTML vs Structured Blocks AST

Telegram supports two distinct modes for constructing rich carousels: **HTML Markup** and **Structured Blocks AST**.

### 3.1. Syntax A: HTML Tag Mode (`<tg-slideshow>`)

HTML mode is concise and human-readable, ideal for static templates or server-rendered layouts.

#### Supported HTML Tags Inside Carousel
- `<img src="...">`: Photo slide.
- `<video src="...">`: Video or GIF animation slide.
- `<figcaption>`: Carousel caption container.
- `<cite>`: Embedded within `<figcaption>` to define attribution or photographer credit.

#### Media Source URLs
Media sources inside `src="..."` support two schemes:
1. **Public HTTPS URLs**: Direct web links (e.g. `src="https://example.com/slide1.jpg"`).
2. **Internal Media References**: `tg://` links paired with the `media` array in `InputRichMessage` (e.g. `src="tg://photo?id=slide1"`).

#### HTML Carousel Example
```html
<tg-slideshow>
  <img src="tg://photo?id=slide_1"/>
  <img src="tg://photo?id=slide_2"/>
  <video src="tg://video?id=slide_3"/>
  <figcaption>
    Summer 2026 Collection Highlights
    <cite>Photography by Studio Alpha</cite>
  </figcaption>
</tg-slideshow>
```

#### Parsing Rules & HTML Spoilers
- **Markdown Restriction**: Markdown formatting is **not** parsed inside block HTML tags other than `<details>`, `<tg-collage>`, and `<tg-slideshow>`. Within `<tg-slideshow>`, use HTML tags (`<b>`, `<i>`, `<a href="...">`, etc.) for caption styling.
- **HTML Spoiler Placement**: Spoilers on HTML carousel slides (`<img>` / `<video>`) must **not** be placed as inline HTML tag attributes (e.g. `<img has_spoiler>` is ignored). Instead, specify `"has_spoiler": true` within the corresponding item in the `rich_message.media` array attached to the payload (referencing `tg://photo?id=...`). In AST mode, `"has_spoiler": true` is placed directly on `InputRichBlockPhoto`.
- **Heading Scale with Carousel**: When combining a slideshow with headings in HTML mode (`<h1>`..`<h6>`), Telegram clients render distinct hierarchical font sizes (H1 largest down to H6 smallest), whereas AST headings may render at a fixed default size on some desktop clients.

---

### 3.2. Syntax B: Structured Blocks AST Mode (`InputRichBlockSlideshow`)

Structured Blocks mode provides full programmatic control, type safety, and unlocks native per-slide spoiler blurring.

#### Official JSON Schema
```json
{
  "chat_id": 123456789,
  "reply_parameters": {
    "message_id": 98765,
    "allow_sending_without_reply": true
  },
  "reply_markup": {
    "inline_keyboard": [
      [
        { "text": "Details", "callback_data": "item_details" }
      ]
    ]
  },
  "rich_message": {
    "blocks": [
      {
        "type": "slideshow",
        "blocks": [
          {
            "type": "photo",
            "photo": {
              "type": "photo",
              "media": "AgACAgIAAxkBAAI...",
              "has_spoiler": true
            }
          },
          {
            "type": "photo",
            "photo": {
              "type": "photo",
              "media": "AgACAgIAAxkBAAI...",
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

#### Why AST Mode is the Production Standard for Spoilers
- Each slide contains an `InputMediaPhoto` or `InputMediaVideo` object.
- By setting `"has_spoiler": true` on individual items, Telegram renders the native shimmering particle effect on that specific slide.
- Users can tap to reveal each slide independently while swiping through the 50-slide carousel.

#### Text Block Coexistence Rules (Paragraph vs Preformatted vs Blockquote)
1. **Preformatted Blocks (`InputRichBlockPreformatted`)**:
   - `pre` is a **top-level block** (`"type": "pre"`), NOT an inline `RichText` inside a paragraph.
   - Attempting to pass `{"type": "paragraph", "text": {"type": "pre", ...}}` fails immediately with `400 Bad Request: can't parse InputRichBlock: Unsupported rich text type`.
   - The correct schema:
     ```json
     {
       "type": "pre",
       "text": "code or monospace text",
       "language": "rust"
     }
     ```
   - When delivered, Telegram renders a native header with a one-tap copy button (`copy ⧉`) and fixed-width monospace typography.
2. **Block Quotations (`InputRichBlockBlockQuotation`)**:
   - `blockquote` wraps nested `blocks`:
     ```json
     {
       "type": "blockquote",
       "blocks": [
         {
           "type": "paragraph",
           "text": { "type": "bold", "text": "Quoted Content" }
         }
       ]
     }
     ```
3. **Ordering & Media Inversion**:
   - **Media first (standard)**: `[slideshow_block, text_block]`.
   - **Text first (caption above media)**: `[text_block, slideshow_block]`.
4. **Top-Level Parameters Support**:
   - `sendRichMessage` natively accepts standard Telegram top-level fields:
     - `reply_parameters`: Direct reply threading without losing rich blocks.
     - `reply_markup`: Inline keyboards (`inline_keyboard`) attached directly below the rich message.

---

## 4. Media Resolution & Transport Strategies

### Strategy 1: Pre-uploaded Telegram `file_id` (Zero-Latency CDN Delivery)
The recommended architecture for production bot factories. Media is pre-uploaded to a private storage channel or bot inbox, and the cached `file_id` is reused:
- **Bandwidth**: 0 KB uploaded from the bot server.
- **Latency**: Sub-50ms dispatch.
- **Reliability**: Telegram does not need to download from an external web host.

### Strategy 2: Direct Public HTTPS URLs
Ideal for dynamically generated charts, cloud storage buckets (S3, Cloudflare R2), or external CDNs:
- Pass the full URL in `media` or HTML `src`.
- Telegram's backend fetches the file asynchronously.
- Maximum size: 5 MB for photos, 20 MB for videos.

### Strategy 3: Multipart Form-Data Upload (`attach://`)
Used when uploading files generated on-the-fly (e.g. image composites, PDFs converted to PNG slides):
- Media parameter is set to `"attach://part_name"`.
- The binary payload is attached in the HTTP multipart body with name `part_name`.
- In HTML mode, map the file via `InputRichMessageMedia`:
  ```json
  {
    "id": "slide1",
    "media": {
      "type": "photo",
      "media": "attach://slide1_bin"
    }
  }
  ```

---

## 5. Rich Layout Composition: Carousel Within Documents

Unlike legacy media messages, carousels in `sendRichMessage` can be freely combined with headings, text, tables, and interactive buttons:

```html
<h3>Quarterly Portfolio Review</h3>
<p>Below is the visual performance breakdown for Q3 across all target assets:</p>

<tg-slideshow>
  <img src="https://example.com/charts/january.jpg"/>
  <img src="https://example.com/charts/february.jpg"/>
  <img src="https://example.com/charts/march.jpg"/>
  <figcaption>
    Monthly Volatility Indices
    <cite>Source: Analytics Engine v4</cite>
  </figcaption>
</tg-slideshow>

<p>Summary of key metrics:</p>
<table>
  <tr><td><b>Metric</b></td><td><b>Target</b></td><td><b>Actual</b></td></tr>
  <tr><td>Active Users</td><td>100K</td><td>142K</td></tr>
  <tr><td>Conversion</td><td>3.5%</td><td>4.8%</td></tr>
</table>

<p>
  <tg-button type="url" url="https://analytics.example.com">Open Full Dashboard</tg-button>
</p>
```

---

## 6. Production Implementations

### 6.1. Rust (Strongly Typed AST — Direct Official Bot API)

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize)]
pub struct SendRichMessageRequest {
    pub chat_id: i64,
    pub rich_message: InputRichMessage,
}

#[derive(Debug, Serialize)]
#[serde(untagged)]
pub enum InputRichMessage {
    Blocks { blocks: Vec<InputRichBlock> },
    Html { html: String },
}

#[derive(Debug, Serialize)]
#[serde(tag = "type")]
pub enum InputRichBlock {
    #[serde(rename = "slideshow")]
    Slideshow {
        blocks: Vec<InputRichBlockMediaItem>,
        #[serde(skip_serializing_if = "Option::is_none")]
        caption: Option<RichBlockCaption>,
    },
    #[serde(rename = "paragraph")]
    Paragraph { text: RichText },
    #[serde(rename = "pre")]
    Preformatted {
        text: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        language: Option<String>,
    },
    #[serde(rename = "blockquote")]
    Blockquote {
        blocks: Vec<InputRichBlock>,
    },
}

#[derive(Debug, Serialize)]
#[serde(tag = "type")]
pub enum InputRichBlockMediaItem {
    #[serde(rename = "photo")]
    Photo { photo: InputMediaPhoto },
    #[serde(rename = "video")]
    Video { video: InputMediaVideo },
}

#[derive(Debug, Serialize)]
pub struct InputMediaPhoto {
    #[serde(rename = "type")]
    pub media_type: String, // "photo"
    pub media: String,      // file_id, URL, or "attach://..."
    #[serde(skip_serializing_if = "Option::is_none")]
    pub has_spoiler: Option<bool>,
}

#[derive(Debug, Serialize)]
pub struct InputMediaVideo {
    #[serde(rename = "type")]
    pub media_type: String, // "video"
    pub media: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub has_spoiler: Option<bool>,
}

#[derive(Debug, Serialize)]
pub struct RichBlockCaption {
    pub text: RichText,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub credit: Option<RichText>,
}

#[derive(Debug, Serialize)]
#[serde(tag = "type")]
pub enum RichText {
    #[serde(rename = "plain")]
    Plain { text: String },
}

pub async fn send_carousel_with_spoilers(
    client: &reqwest::Client,
    bot_token: &str,
    chat_id: i64,
    slides: Vec<(&str, bool)>, // (file_id, has_spoiler)
    caption_text: &str,
    credit_text: Option<&str>,
) -> Result<serde_json::Value, reqwest::Error> {
    assert!(slides.len() <= 50, "Slideshow exceeds 50-media limit");

    let media_blocks = slides
        .into_iter()
        .map(|(file_id, has_spoiler)| InputRichBlockMediaItem::Photo {
            photo: InputMediaPhoto {
                media_type: "photo".to_string(),
                media: file_id.to_string(),
                has_spoiler: Some(has_spoiler),
            },
        })
        .collect();

    let caption = Some(RichBlockCaption {
        text: RichText::Plain {
            text: caption_text.to_string(),
        },
        credit: credit_text.map(|c| RichText::Plain { text: c.to_string() }),
    });

    let payload = SendRichMessageRequest {
        chat_id,
        rich_message: InputRichMessage::Blocks {
            blocks: vec![InputRichBlock::Slideshow {
                blocks: media_blocks,
                caption,
            }],
        },
    };

    let url = format!("https://api.telegram.org/bot{}/sendRichMessage", bot_token);
    let res = client.post(&url).json(&payload).send().await?;
    res.json::<serde_json::Value>().await
}
```

---

### 6.2. Python (Asyncio + Aiohttp)

```python
import aiohttp
from typing import List, Optional, Tuple

async def send_carousel_html(
    session: aiohttp.ClientSession,
    bot_token: str,
    chat_id: int,
    image_urls: List[str],
    caption: str,
    credit: Optional[str] = None
) -> dict:
    assert len(image_urls) <= 50, "Carousels support up to 50 items"

    slides_markup = "".join(f'<img src="{url}"/>' for url in image_urls)
    credit_markup = f"<cite>{credit}</cite>" if credit else ""
    caption_markup = f"<figcaption>{caption}{credit_markup}</figcaption>" if caption else ""

    html_content = f"<tg-slideshow>{slides_markup}{caption_markup}</tg-slideshow>"

    url = f"https://api.telegram.org/bot{bot_token}/sendRichMessage"
    payload = {
        "chat_id": chat_id,
        "rich_message": {
            "html": html_content
        }
    }

    async with session.post(url, json=payload) as response:
        return await response.json()
```

---

### 6.3. TypeScript / Node.js (Fetch API)

```typescript
interface SlideItem {
  fileId: string;
  hasSpoiler?: boolean;
}

export async function sendStructuredCarousel(
  botToken: string,
  chatId: number | string,
  slides: SlideItem[],
  captionText: string,
  creditText?: string
): Promise<Response> {
  if (slides.length > 50) {
    throw new Error("Carousels support a maximum of 50 media attachments.");
  }

  const blocks = [
    {
      type: "slideshow",
      blocks: slides.map((s) => ({
        type: "photo",
        photo: {
          type: "photo",
          media: s.fileId,
          has_spoiler: s.hasSpoiler ?? false,
        },
      })),
      caption: {
        text: { type: "plain", text: captionText },
        credit: creditText ? { type: "plain", text: creditText } : undefined,
      },
    },
  ];

  return await fetch(`https://api.telegram.org/bot${botToken}/sendRichMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      rich_message: { blocks },
    }),
  });
}
```

---

## 7. Diagnostics, Error States & Troubleshooting Matrix

| HTTP Code | Error Description | Root Cause | Technical Resolution |
| :--- | :--- | :--- | :--- |
| `400 Bad Request` | `WRONG_PARAMETER_COUNT` | More than 50 media items attached in a single message. | Slice candidate media slice to `slides[..50]`. Split excess media into subsequent rich messages. |
| `400 Bad Request` | `RICH_MESSAGE_HTML_INVALID` | Unclosed `<tg-slideshow>` tag or malformed `<figcaption>`. | Ensure every opening tag has an exact closing counterpart (`</tg-slideshow>`, `</figcaption>`). |
| `400 Bad Request` | `RICH_MESSAGE_PHOTO_INVALID`| Expired, animated, or restricted photo file_id in multi-photo carousel. | Ensure valid photo file_ids from `getUserProfilePhotos`. Do NOT construct fallback ladders. |
| `400 Bad Request` | `MEDIA_EMPTY` or `FILE_ID_INVALID` | Invalid `file_id` string or inaccessible remote URL. | Validate URL reachability and verify that `file_id` belongs to the sending bot (file_ids cannot be shared across bots). |
| `400 Bad Request` | `TAG_NOT_ALLOWED` | Using forbidden HTML tags (e.g. `<audio>`, `<script>`, or raw `<iframe>`) inside `<tg-slideshow>`. | Only `<img>`, `<video>`, `<figcaption>`, and `<cite>` are valid children of `<tg-slideshow>`. |
| `429 Too Many Requests`| `FLOOD_WAIT_X` | Exceeded chat rate limit (1 msg/s private chat, 30 msg/s broadcast). | Read `parameters.retry_after`, sleep asynchronously, and retry with exponential backoff and jitter. |
| `504 Gateway Timeout`  | `Gateway Timeout` | Upstream Telegram media server hangs trying to resolve expired profile photo `file_id` lacking modern `file_reference`. | Filter out legacy MTProto 1.0 profile photo file_ids (`len < 65` or containing `AwEj`) prior to dispatch. |

---

## 8. Absolute Zero-Fallback Law 

In accordance with strict production invariants, carousels and media delivery must enforce the following absolute rules:

1. **Total Ban on Fallbacks**:
   - NEVER create cascading fallback ladders (e.g. Try Rich Message -> on error Try Album -> on error Try Photo).
   - Code must execute its single canonical execution path. If a call fails, report the error directly at the failure site.
2. **Zero Verification Loops**:
   - NEVER execute pre-flight or post-failure verification loops (such as calling `getFile` on multiple media IDs) that introduce latency or slop.
3. **Root-Cause Payload Integrity**:
   - Construct the AST blocks or `sendPhoto` payloads strictly adhering to official Telegram Bot API schemas so the primary dispatch succeeds deterministically on the first attempt.

---

## 9. Profile Photo Slideshows & Telegram Gateway 504 Timeout Invariant

When building slideshow carousels using profile photos obtained from `getUserProfilePhotos`:

### 9.1 The Legacy File Reference Trap
- Telegram user profile photos uploaded years ago or from legacy accounts frequently retain older MTProto 1.0 `file_id` schemas.
- These legacy IDs are characteristically shorter (e.g. ~51 characters Base64 encoded, ~38 bytes decoded, containing legacy sub-type markers such as `AwEjAA`), whereas modern Telegram Bot API file IDs containing valid `file_reference` payloads exceed 65-80 characters (`AxUAA...`).
- When an expired or legacy `file_id` is supplied inside an AST `slideshow` block to `sendRichMessage`, Telegram's internal bot gateway attempts to fetch the file across datacenter storage nodes without a valid file reference.
- **The Failure Mode**: Telegram's upstream gateway server hangs for **60 full seconds** before failing with `504 Gateway Timeout`.

### 9.2 Zero-Latency Sanitization Invariant
To ensure single-request determinism and zero latency without executing blocking `getFile` HTTP roundtrips:
- **Instant In-Memory Filter**: When selecting candidate `file_id`s from `getUserProfilePhotos.photos`:
  ```rust
  if best_size.len() >= 65 && !best_size.contains("AwEj") {
      valid_photo_ids.push(best_size);
  }
  ```
- Any legacy photo lacking a modern file reference is excluded in 0 microseconds before constructing the payload.
- If multiple valid photos remain, dispatch the slideshow `sendRichMessage` directly. If only 1 valid photo remains, dispatch standard `sendPhoto`.



