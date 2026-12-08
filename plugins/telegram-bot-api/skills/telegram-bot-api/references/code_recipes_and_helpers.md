# Production Code Recipes & Utilities (Rust, Python, TS)

Production-ready helpers, serializers, newline converters, and draft streaming controllers across Rust, Python, and TypeScript.

---

## 1. Rust Production Implementations

### 1.1 HTML Newline & Line-Break Converter for `sendRichMessage`
This utility transforms plain text or user template cards into compliant Rich HTML by converting raw newlines into `<br/>` without corrupting block containers:

```rust
pub fn prepare_rich_message_html(
    content: &str,
    is_caption_above: bool,
    slideshow_media_ids: &[&str],
) -> String {
    let mut html = String::with_capacity(content.len() + 128);

    // 1. Sanitize line breaks: rich parser collapses literal '\n' into ' '
    let sanitized_text = content.replace("\r\n", "<br/>").replace('\n', "<br/>");

    // 2. Build slideshow block if media IDs exist
    let slideshow_tag = if !slideshow_media_ids.is_empty() {
        let mut s = String::from("<tg-slideshow>");
        for id in slideshow_media_ids {
            s.push_str(&format!("<img src=\"tg://photo?id={}\"/>", id));
        }
        s.push_str("</tg-slideshow>");
        Some(s)
    } else {
        None
    };

    // 3. Assemble document with caption positioning
    if is_caption_above {
        html.push_str(&sanitized_text);
        if let Some(slideshow) = slideshow_tag {
            html.push_str(&slideshow);
        }
    } else {
        if let Some(slideshow) = slideshow_tag {
            html.push_str(&slideshow);
        }
        html.push_str(&sanitized_text);
    }

    html
}
```

### 1.2 MarkdownV2 Text Escaper
Escapes all 18 MarkdownV2 reserved characters in user-provided text outside of code/links:

```rust
pub fn escape_markdown_v2(text: &str) -> String {
    let mut out = String::with_capacity(text.len() + 16);
    for c in text.chars() {
        match c {
            '_' | '*' | '[' | ']' | '(' | ')' | '~' | '`' | '>' | '#' | '+' | '-' | '='
            | '|' | '{' | '}' | '.' | '!' | '\\' => {
                out.push('\\');
                out.push(c);
            }
            _ => out.push(c),
        }
    }
    out
}
```

### 1.3 `sendRichMessage` Wire Types in Rust
```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SendRichMessageRequest {
    pub chat_id: serde_json::Value,
    pub rich_message: InputRichMessage,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub business_connection_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message_thread_id: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub disable_notification: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SendRichMessageDraftRequest {
    pub chat_id: i64,
    pub draft_id: i64,
    pub rich_message: InputRichMessage,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message_thread_id: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub can_stop: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub keep_on_stop: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct InputRichMessage {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub html: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub markdown: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub blocks: Option<Vec<serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub media: Option<Vec<InputRichMessageMedia>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_rtl: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub skip_entity_detection: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InputRichMessageMedia {
    pub id: String,
    pub media: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RichMessageButton {
    pub text: serde_json::Value, // String or RichText AST
    #[serde(skip_serializing_if = "Option::is_none")]
    pub style: Option<String>, // "danger", "success", "primary", "link"
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub callback_data: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub web_app: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub login_url: Option<serde_json::Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub switch_inline_query: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub switch_inline_query_current_chat: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SuggestedPostParameters {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub price: Option<SuggestedPostPrice>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub send_date: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SuggestedPostPrice {
    pub currency: String, // "XTR" or "TON"
    pub amount: i64,      // Stars: 5..100,000 | TON nanograms: 10,000,000..10,000,000,000,000
}

```

### 1.4 Throttled AI Draft Streamer in Rust (Tokio)
```rust
use std::time::{Duration, Instant};

pub struct DraftStreamer<'a> {
    client: &'a reqwest::Client,
    bot_token: &'a str,
    chat_id: i64,
    draft_id: i64,
    last_sent: Instant,
    throttle_interval: Duration,
}

impl<'a> DraftStreamer<'a> {
    pub fn new(client: &'a reqwest::Client, bot_token: &'a str, chat_id: i64, draft_id: i64) -> Self {
        Self {
            client,
            bot_token,
            chat_id,
            draft_id,
            last_sent: Instant::now() - Duration::from_secs(1),
            throttle_interval: Duration::from_millis(300), // Max ~3 updates per second
        }
    }

    pub async fn update(&mut self, partial_html: &str, force: bool) -> Result<(), reqwest::Error> {
        if !force && self.last_sent.elapsed() < self.throttle_interval {
            return Ok(());
        }

        let payload = SendRichMessageDraftRequest {
            chat_id: self.chat_id,
            draft_id: self.draft_id,
            rich_message: InputRichMessage {
                html: Some(partial_html.replace('\n', "<br/>")),
                ..Default::default()
            },
            message_thread_id: None,
            can_stop: Some(true),
            keep_on_stop: Some(true),
        };

        let url = format!("https://api.telegram.org/bot{}/sendRichMessageDraft", self.bot_token);
        let _ = self.client.post(&url).json(&payload).send().await?;
        self.last_sent = Instant::now();
        Ok(())
    }
}

### 1.5 Canonical Telegram Entity & Username Resolution Protocol (Strict Zero-Fallback Standard)

#### 1.5.1 The Telegram Bot API Limitation & Root Cause
Per official Telegram Bot API specification for `getChat` (`https://core.telegram.org/bots/api#getchat` verified via Context 7):
- The `chat_id` parameter only accepts `@username` for **supergroups and channels**:
  > *"Unique identifier for the target chat or username of the target supergroup or channel in the format `@username`"*
- Calling `getChat?chat_id=@user_username` on a private user account returns `HTTP 400 Bad Request: chat not found`. Telegram Bot API does **not** provide any endpoint to resolve arbitrary private user accounts by username.

#### 1.5.2 Canonical Resolution via Telegram MTProto (`contacts.resolveUsername`)
In hybrid Bot API / MTProto architectures (e.g., using `grammers-client`), username resolution for user accounts must be executed directly via Telegram's MTProto protocol:
- Method: `client.resolve_username(&str) -> Result<Option<Peer>, InvocationError>`
- Resolves any Telegram entity (User, Channel, Group, Bot) globally.
- Once resolved, extract the bare integer ID via `peer.id().bare_id()`.

#### 1.5.3 Strict Zero-Fallback Invariant & Clean Implementation
In accordance with the **Absolute Zero-Fallback & Anti-Band-Aid Law** (`05-absolute-zero-fallback.md`):
- **NEVER** build cascading fallback ladders (e.g., checking multiple local DB tables in sequence, falling back to MTProto, then falling back to Bot API).
- Follow a **Single Canonical Execution Path**:
  1. If input is a numeric ID: parse directly (`parse::<i64>()`).
  2. If input is a username: call `resolve_username(clean)` directly.
  3. If Telegram resolves the peer: cache in local database (`save_cached_user`) and return the resolved `(id, username)`.
  4. If resolution fails: fail immediately and return `None` (log warning). No fallback ladders.

```rust
pub async fn resolve_target_owner(ctx: &Arc<AppContext>, text: &str) -> Option<(i64, String)> {
    let clean = text
        .trim()
        .strip_prefix("tg://user?id=")
        .unwrap_or_else(|| {
            let t = text.trim();
            t.strip_prefix("https://t.me/")
                .or_else(|| t.strip_prefix("http://t.me/"))
                .or_else(|| t.strip_prefix("t.me/"))
                .or_else(|| t.strip_prefix("telegram.me/"))
                .unwrap_or(t)
        })
        .trim_start_matches('@')
        .trim_matches('/')
        .trim();

    if clean.is_empty() {
        return None;
    }

    // Single canonical branch 1: Numeric Telegram ID
    if let Ok(id) = clean.parse::<i64>() {
        if id > 0 {
            let uname = factory_username_for_user(ctx, id).await.unwrap_or_default();
            return Some((id, uname));
        }
        return None;
    }

    // Single canonical branch 2: Canonical Telegram MTProto Username Resolution
    match tokio::time::timeout(
        std::time::Duration::from_secs(4),
        ctx.client.resolve_username(clean),
    ).await {
        Ok(Ok(Some(peer))) => {
            let uid = peer.id().bare_id().unwrap_or(0);
            if uid > 0 {
                let name = peer.name().unwrap_or("مستخدم").to_string();
                crate::bot::extractor::save_cached_user(&ctx.pool, uid, &name, &[clean.to_string()]).await;
                Some((uid, clean.to_string()))
            } else {
                None
            }
        }
        Ok(Ok(None)) => None,
        Ok(Err(err)) => {
            tracing::warn!("Telegram resolve_username error for @{}: {:?}", clean, err);
            None
        }
        Err(_) => {
            tracing::warn!("Telegram resolve_username timed out for @{}", clean);
            None
        }
    }
}
```

```

---

## 2. Python Production Implementations

### 2.1 Rich HTML Builder & Escaper
```python
import html
import re

def escape_html(text: str) -> str:
    """Escapes &, <, > for safe Telegram HTML embedding."""
    return html.escape(text, quote=False)

def prepare_rich_html(
    body_text: str,
    caption_above: bool = False,
    slideshow_ids: list[str] | None = None,
) -> str:
    """
    Transforms body text for sendRichMessage by replacing newlines with <br/>
    and embedding media slideshows with proper caption positioning.
    """
    sanitized = body_text.replace("\r\n", "<br/>").replace("\n", "<br/>")

    slideshow_tag = ""
    if slideshow_ids:
        slides = "".join(f'<img src="tg://photo?id={m_id}"/>' for m_id in slideshow_ids)
        slideshow_tag = f"<tg-slideshow>{slides}</tg-slideshow>"

    if caption_above:
        return f"{sanitized}{slideshow_tag}"
    return f"{slideshow_tag}{sanitized}"
```

### 2.2 MarkdownV2 Text Escaper
```python
import re

_MDV2_RE = re.compile(r"([_*\[\]()~`>#+\-=|{}.!\\])")

def escape_markdown_v2(text: str) -> str:
    """Escapes all 18 reserved Telegram MarkdownV2 characters."""
    return _MDV2_RE.sub(r"\\\1", text)
```

---

## 3. TypeScript / Node.js Production Implementations

### 3.1 Rich HTML Builder
```typescript
export interface PrepareRichHtmlOptions {
  bodyText: string;
  isCaptionAbove?: boolean;
  slideshowMediaIds?: string[];
}

export function prepareRichHtml(options: PrepareRichHtmlOptions): string {
  const { bodyText, isCaptionAbove = false, slideshowMediaIds = [] } = options;
  const sanitizedText = bodyText.replace(/\r?\n/g, "<br/>");

  let slideshowTag = "";
  if (slideshowMediaIds.length > 0) {
    const images = slideshowMediaIds
      .map((id) => `<img src="tg://photo?id=${encodeURIComponent(id)}"/>`)
      .join("");
    slideshowTag = `<tg-slideshow>${images}</tg-slideshow>`;
  }

  return isCaptionAbove
    ? `${sanitizedText}${slideshowTag}`
    : `${slideshowTag}${sanitizedText}`;
}
```

### 3.2 MarkdownV2 Escaper
```typescript
export function escapeMarkdownV2(text: string): string {
  return text.replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, "\\$1");
}
```
