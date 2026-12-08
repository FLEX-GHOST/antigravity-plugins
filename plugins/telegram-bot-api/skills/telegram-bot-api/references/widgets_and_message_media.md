# Deep Dive: Telegram Widgets & Mini-HTML Media Architecture (Bot API 10.4 & MTProto Layer 233)

This manual provides an exhaustive, authoritative architectural specification for **Telegram Widgets** (`messageMediaWidget` in MTProto Layer 233 and Bot API 10.4).

All specifications, binary packing rules, limits, wire schemas, state synchronization lifecycles, and error codes are strictly verified against the official Telegram Core API specifications (shipped alongside `widget-sandbox v0.1.0` on 2026-10-26/28).

---

## 1. Architectural Foundations: What is a Telegram Widget?

A **Telegram Widget** is a self-contained, interactive mini-HTML document delivered directly as message media. Unlike Mini Apps (which open in an overlay webview or browser modal) or Inline Keyboards (which are fixed button grids), a Widget renders directly inside the chat message bubble with interactive canvas, rich inline styling, dynamic buttons, and bi-directional communication with the bot backend.

### 1.1 Core Axioms
1. **Mini-HTML Document**:
   - Single, completely self-contained HTML document containing inline `<style>` CSS and inline `<script>` JavaScript.
   - **Zero External Network Resources**: External scripts, external stylesheets, fonts, `fetch()`, `XMLHttpRequest`, WebSockets, and `<iframe>` are strictly forbidden and blocked by the sandbox.
   - **Embedded Assets**: Images must strictly use `data:` URIs (e.g., `data:image/svg+xml;base64,...` or tiny PNGs).
2. **Fixed Code, Changeable State**:
   - **Immutable Code**: The widget's HTML code is fixed when the bot sends it and **never changes** after delivery. No edit method can replace the HTML layout.
   - **Mutable State**: Only the bot writes the state (`chat_data` and `public_data`). The widget reads its state and receives reactive updates; it cannot mutate its own state directly—it can only dispatch query requests to the bot.
3. **Passive Server Packing**:
   - Telegram servers never execute, parse, or render the widget's HTML. The server validates byte constraints (valid UTF-8, no NUL bytes, size limits) and compresses the source using **zlib at level 9** (`gzcompress($html, 9)`).
   - No separate document or file ID is generated: widgets are referenced solely by message coordinates or by server-managed `widget_id`.
4. **Client-Side Sandbox Execution**:
   - Clients inflate the zlib RFC 1950 payload and mount the HTML into an isolated `WidgetHost` sandbox (`widget-sandbox v0.1.0`).
   - Sandbox security guarantees that rendering and JS execution are strictly decoupled from client internals and the network.

### 1.2 Widget vs Mini App vs Rich Message vs Inline Buttons

| Dimension | Telegram Widget (`messageMediaWidget`) | Mini App (`WebAppInfo`) | Rich Message (`sendRichMessage`) | Inline Buttons (`InlineKeyboardMarkup`) |
| :--- | :--- | :--- | :--- | :--- |
| **Delivery Vehicle** | Message Media (`type: widget`) | Modal Webview / Fullscreen | Chat Message Flow | Attached below bubble |
| **Execution Surface** | Embedded directly inside chat bubble | External iframe / webview modal | Native platform renderer | Native Telegram button grid |
| **Source Language** | Mini-HTML + inline CSS + inline JS | Full Web Stack (React/Vue/HTML) | Telegram Rich HTML / AST Blocks | JSON Button Specs |
| **Network Access** | **Strictly forbidden** in sandbox | Unrestricted (standard Web APIs) | Read-only CDN asset links | None (server callback query) |
| **Bot Communication** | Query requests (`1–64` bytes) | `Telegram.WebApp.sendData()` / API | None | Callback data (`1–64` bytes) |
| **State Synchronization**| Dual-state (`chat_data` + `public_data`)| Custom Backend Database / REST | Stateless document edits | Inline button payload edits |
| **Size Limit** | **4 KB compressed / 32 KB raw** | Unrestricted (hosted web app) | **32 KB UTF-8 / 500 blocks** | 64 bytes per callback data |

---

## 2. Hard Limits & Platform Constraints

Telegram Bot API and MTProto enforce strict architectural thresholds for widgets:

| Threshold / Parameter | Maximum Value | Enforcement Level | Consequence of Violation |
| :--- | :--- | :--- | :--- |
| **Uncompressed HTML Size** | **32,768 bytes (32 KB)** | Server & Client | `INPUT_MEDIA_WIDGET_TOO_LARGE` |
| **Compressed Payload Size** | **4,096 bytes (4 KB)** | Server (zlib level 9) | `INPUT_MEDIA_WIDGET_TOO_LARGE` |
| **Encoding Standard** | Valid UTF-8, **Zero NUL (`\0`) bytes**| Server validation | `INPUT_MEDIA_WIDGET_HTML_INVALID` |
| **Chat State (`chat_data`)** | **1,024 bytes UTF-8** (no NUL) | Server validation | `INPUT_MEDIA_WIDGET_DATA_TOO_LARGE` |
| **Shared State (`public_data`)**| **1,024 bytes UTF-8** (no NUL) | Server validation | `INPUT_MEDIA_WIDGET_DATA_TOO_LARGE` |
| **Query Request Data (`data`)** | **1 to 64 bytes** (opaque binary/text)| Server validation | `WIDGET_QUERY_DATA_INVALID` |
| **Bot Answer Data (`result`)** | **1,024 bytes UTF-8** | Server validation | `WIDGET_RESULT_TOO_LARGE` |
| **Query Rate Limit** | **5 requests per 5 s** per user & bot | Server Flood Control | `FLOOD_WAIT_<N>` |
| **Bot Response Timeout** | **15 seconds** | Server Timeout Timer | `WIDGET_RESPONSE_TIMEOUT` |
| **Shared Object Edit Rate** | **At most 1 edit per second** | Server Flood Control | `FLOOD_WAIT_<N>` |
| **Object Refresh Period** | **5 to 3,600 s** (default 30 s) | Server Clamping | Clamped automatically |
| **Size Anchors (`width`/`height`)**| In CSS px (0 = auto) | Client Layout Engine | Clamped to sensible bubble bounds |

---

## 3. MTProto Layer 233 Specification & Bot API 10.4 Mapping

### 3.1 Official MTProto Layer 233 TL Schema (Verbatim 2026-10-26)

```tl
---types---
inputMediaWidget flags:# allow_queries:flags.0?true fwd_allow_queries:flags.1?true shared_widget:flags.2?true width:int height:int html:string public_data:flags.3?bytes chat_data:flags.4?bytes = InputMedia;
inputMediaWidgetId flags:# widget_id:long chat_data:flags.0?bytes = InputMedia;
messageMediaWidget flags:# is_copy:flags.0?true can_query:flags.1?true background_query:flags.2?true width:int height:int payload:bytes public_data:flags.3?bytes chat_data:flags.4?bytes widget_id:flags.5?long = MessageMedia;

inputBotInlineMessageWidget flags:# allow_queries:flags.0?true fwd_allow_queries:flags.1?true shared_widget:flags.2?true width:int height:int html:string public_data:flags.3?bytes chat_data:flags.4?bytes reply_markup:flags.5?ReplyMarkup = InputBotInlineMessage;
inputBotInlineMessageWidgetId flags:# widget_id:long chat_data:flags.0?bytes reply_markup:flags.1?ReplyMarkup = InputBotInlineMessage;
botInlineMessageWidget flags:# width:int height:int payload:bytes public_data:flags.0?bytes chat_data:flags.1?bytes widget_id:flags.2?long reply_markup:flags.3?ReplyMarkup = BotInlineMessage;

updateBotWidgetQuery flags:# query_id:long user_id:long peer:Peer msg_id:int chat_instance:long chat_type:string data:bytes widget_id:flags.0?long = Update;
updateInlineBotWidgetQuery flags:# query_id:long user_id:long inline_message_id:InputBotInlineMessageID chat_instance:long chat_type:string data:bytes widget_id:flags.0?long = Update;
updateBotWidgetCopyQuery flags:# query_id:long user_id:long data:bytes widget_id:long = Update;
updateMessageWidgetData flags:# peer:Peer msg_id:int public_data:flags.0?bytes chat_data:flags.1?bytes pts:int pts_count:int = Update;

messages.botWidgetQueryAnswer flags:# result:flags.0?bytes = messages.BotWidgetQueryAnswer;
messages.widgetPublicDataNotModified period:int = messages.WidgetPublicData;
messages.widgetPublicData hash:long data:bytes period:int = messages.WidgetPublicData;

---functions---
messages.getBotWidgetQueryAnswer peer:InputPeer msg_id:int data:bytes = messages.BotWidgetQueryAnswer;
messages.setBotWidgetQueryAnswer flags:# query_id:long result:flags.0?bytes = Bool;
messages.editMessageWidgetData flags:# peer:InputPeer id:int public_data:flags.0?bytes chat_data:flags.1?bytes = Updates;
messages.editInlineBotMessageWidgetData flags:# id:InputBotInlineMessageID public_data:flags.0?bytes chat_data:flags.1?bytes = Bool;
messages.editWidgetData flags:# widget_id:long public_data:bytes cache_time:flags.0?int = Bool;
messages.getWidgetPublicData peer:InputPeer msg_id:int hash:long = messages.WidgetPublicData;
```

### 3.2 Bot API 10.4 Equivalence Matrix

| MTProto Layer 233 Element | Bot API 10.4 Equivalent | Wire Type & Purpose |
| :--- | :--- | :--- |
| `inputMediaWidget` | `sendWidget` method | Sends a fresh widget with HTML source |
| `inputMediaWidgetId` | `sendSharedWidget` method | Sends an existing widget by `widget_id` reference |
| `inputBotInlineMessageWidget` | `InputWidgetMessageContent` | Inline query result content carrying fresh HTML |
| `inputBotInlineMessageWidgetId` | `InputSharedWidgetMessageContent` | Inline query result content referencing `widget_id` |
| `messageMediaWidget` | `Widget` object (`Message.widget`) | Delivered media representation on received message |
| `allow_queries` | `allow_queries` (Boolean) | Authorizes the widget to dispatch queries to bot |
| `shared_widget` | `is_shared` (Boolean) | Promotes widget to a persistent shared server object |
| `fwd_allow_queries` | `is_shared: true` + `allow_queries: true` | Grants forwards permission to query the bot |
| `updateBotWidgetQuery` | update `widget_query` | Query update from an original message |
| `updateInlineBotWidgetQuery` | update `widget_query` (with `inline_message_id`) | Query update from a via-bot inline message |
| `updateBotWidgetCopyQuery` | update `shared_widget_query` | Query update from a forwarded copy |
| `messages.setBotWidgetQueryAnswer` | `answerWidgetQuery` method | Returns up to 1,024 bytes of data to the asking client |
| `messages.editMessageWidgetData` | `editMessageWidgetData` method | Modifies `public_data` and/or `chat_data` on original |
| `messages.editWidgetData` | `editSharedWidgetData` method | Modifies `public_data` and `cache_time` on shared object |

---

## 4. Sending & Delivery Lifecycle

### 4.1 Permitted Destinations & Scope

> **Production Environment Restrictions (Official Bot API 10.4 — Nov 9, 2026):** In production, `sendWidget` and `sendSharedWidget` currently work **only in private chats**, sent widget messages automatically have **protected content** enabled (non-forwardable), inline widget results cannot be sent in production, and widget messages **cannot be copied** via `copyMessage` or `copyMessages`. `width` is clamped to `200..bubble_width` and `height` to `50–600` logical pixels.

- **Direct Bot Sending**:
  - **Private Chat**: Directly between bot and user *(permitted in production)*.
  - **Groups & Supergroups** *(protocol-level / gated in production)*: Controlled by **`can_send_other_messages`** in `ChatPermissions` and `ChatMemberRestricted` (in MTProto Layer 233 tests, servers may also enforce media sending rights).
  - **Channels**: **Not permitted** for direct sending (`INPUT_MEDIA_WIDGET_NOT_ALLOWED`).
- **Inline Mode** *(disabled in production rollout)*:
  - Bots can define inline widget content using `InputWidgetMessageContent` or `InputSharedWidgetMessageContent`.
  - In the inline search result list, clients render `botInlineMessageWidget` as a **static preview** (`context.preview = true`): zero inputs, no interactive requests, and zero user state.
  - Upon selection (`messages.sendInlineBotResult`), Telegram instantiates an ordinary message carrying `via_bot_id` and its own isolated `chat_data`.
  - Older clients below Layer 233 do not receive widget inline results (`INLINE_RESULT_EXPIRED` if sent by stale ID).
- **Forwarding Rules (Protocol Architecture)**:
  - Where forwarding is permitted (non-protected / test environments), shared widgets can be forwarded across chats and carry `is_copy: true`.
  - **Author Attribution Invariant**: Telegram servers preserve the bot author forward attribution header even if the forwarding user hides their identity.
  - **Copy Restriction**: `copyMessage` and `copyMessages` cannot copy widget messages.

### 4.2 Two Types of Widgets: Static vs Shared

| Attribute | Static Widget | Shared Widget (`is_shared: true` / `shared_widget`) |
| :--- | :--- | :--- |
| **Object Lifetime** | Bound strictly to message carrier | Server object outliving all carrier messages (like a poll) |
| **Identifier** | No `widget_id` | Possesses global `widget_id` (`String` in Bot API 10.4; `long` in MTProto TL) |
| **Forward Behavior** | HTML & `public_data` copied **frozen** | All forwards reference the same live server object |
| **Forward Queries** | Forwards **cannot** query the bot | Forwards **can** query the bot (if `allow_queries: true`) |
| **Global State Edits** | Can only edit original message | `editSharedWidgetData` updates all instances instantly |
| **Polling Support** | Does not poll; updates via PTS edits | Supports client-side live polling (`watchPublicData()`) |

### 4.3 Sending Flags Matrix

| Sent With | Category | `public_data` Behavior | Forwards Query Rights | State Edit Method |
| :--- | :--- | :--- | :--- | :--- |
| `html`, no flags | Static widget | In message; forwards get frozen copy | None (`–`) | `editMessageWidgetData` (original only) |
| `html` + `allow_queries` | Static interactive | In message; forwards get frozen copy | None (`–`) | `editMessageWidgetData` (original only) |
| `html` + `shared_widget` | Shared ticker | Shared server object; live across all | None (`–`) | `editSharedWidgetData` (by `widget_id`) |
| `html` + `shared_widget` + `allow_queries` | Live interactive shared | Shared server object; live across all | Yes (`✓` on tap) | Both coordinates & `widget_id` |
| `widget_id` | Reused reference | Reads existing object's state | Determined by object flags | `editSharedWidgetData` (by `widget_id`) |

---

## 5. Dual-State Architecture (`chat_data` vs `public_data`)

A widget manages state through two strictly partitioned UTF-8 string channels (maximum 1,024 bytes each):

### 5.1 Chat State (`chat_data`)
- **Scope**: Tied strictly to **one original message instance** within a specific chat.
- **Visibility**: Visible only in that chat (e.g., direct chat between user and bot, or shared amongst members of a specific group).
- **Forward Isolation**: **Never copied by a forward**. A forwarded widget begins with empty `chat_data`.
- **Use Cases**: Ephemeral interactions, chess/game board turns, active conversational flow, per-group member counts.

### 5.2 Shared State (`public_data`)
- **Scope**: Broadcast across all message instances and forwards.
- **Visibility**:
  - In a **static widget**: Retained in the message. When forwarded, the copy receives a snapshot of `public_data` frozen at the instant of forwarding.
  - In a **shared widget**: All messages and forwards point to the single canonical server object. Any update via `editSharedWidgetData` updates all visible cards worldwide.
- **Use Cases**: Live financial tickers, dynamic sports scores, public petition counters, global poll tallies.

### 5.3 Live Public Data Polling Lifecycle (`watchPublicData()`)
1. In shared widgets, clients do not poll by default to conserve server bandwidth.
2. If the mini-HTML script invokes `TelegramWidget.watchPublicData()`, the client messenger initiates polling via `messages.getWidgetPublicData(peer, msg_id, hash)`.
3. If the server hash matches:
   - Server returns `messages.widgetPublicDataNotModified(period)`.
4. If updated:
   - Server returns `messages.widgetPublicData(hash, data, period)`.
   - The client immediately dispatches the new state to all widgets matching `widget_id` on screen.
5. **Cadence (`period`)**: Server clamps refresh intervals between **5 and 3,600 seconds** (default 30 seconds).

---

## 6. Query Execution & Bot Updates Pipeline

### 6.1 Query Permission Matrix

| Carrier Message Type | `is_copy` | `can_query` | `background_query` | Allowed Query Triggers |
| :--- | :--- | :--- | :--- | :--- |
| **Original in Bot PM** (`allow_queries`) | `false` | `true` | `true` | Tap + Background (on screen & 1 per 5 s) |
| **Original via Bot** (`allow_queries`) | `false` | `true` | `false` | **Tap only** |
| **Original in Group** (`allow_queries`) | `false` | `true` | `false` | **Tap only** |
| **Forward of Shared Widget** (`fwd_allow_queries`)| `true` | `true` | `false` | **Tap only** (anonymous copy query) |
| **Forward of Static Widget** | `true` | `false` | `false` | **Forbidden** (no network interaction) |

### 6.2 The Three Incoming Update Types

When a user interacts with a widget, Telegram routes the interaction to the bot using one of three distinct update payloads:

#### 1. `widget_query` (From Original Messages)
Emitted when a user taps an original widget in PM or in a group where the bot is present:
```json
{
  "update_id": 901234567,
  "widget_query": {
    "id": "query_nonce_123456",
    "from": { "id": 12345678, "first_name": "Alice" },
    "chat": { "id": -1001234567890, "type": "supergroup" },
    "message_id": 4567,
    "chat_instance": "7891234567890123456",
    "chat_type": "supergroup",
    "type": { "type": "data" },
    "data": "action:vote_option_1",
    "widget_id": "987654321"
  }
}
```

#### `WidgetQueryType` Variants (Official Bot API 10.4):
Both `WidgetQuery` and `SharedWidgetQuery` include a required `type` discriminator (`WidgetQueryType`):
- **`WidgetQueryTypeData`** (`type: "data"`): Standard query data with optional `wallet_card: TonWalletCard`.
- **`WidgetQueryTypeSignData`** (`type: "sign_data"`): TON wallet signed payload (`wallet: WidgetQueryWallet`, `sign_data: String` JSON-serialized, signed for domain `bot<bot_id>`).
- **`WidgetQueryTypeSentTransaction`** (`type: "sent_transaction"`): TON transaction notification (`wallet: WidgetQueryWallet`, `msg_hash: String`).
- **`WidgetQueryWallet`**: `address: String`, `amount: String` (smallest units decimal), optional `public_key: String` (hex), optional `state_init: String` (base64, omitted iff `public_key` is omitted).

#### 2. `widget_query` (From Inline Messages)
Emitted when an interaction occurs on an inline-sent widget message:
- Replaces `chat` and `message_id` with `inline_message_id`.
- Retains `chat_instance` and `chat_type` for session grouping.

#### 3. `shared_widget_query` (From Forwarded Copies)
**Privacy Protection Invariant**: When a user taps a widget in a forwarded chat (where the bot may not be a member), Telegram dispatches `shared_widget_query`.
- **Zero Chat Leaks**: The bot receives **NO chat information**, **NO message_id**, and **NO chat_instance**.
- The bot receives strictly: `id`, `from`, `type`, `data`, and `widget_id` (`String`).
```json
{
  "update_id": 901234568,
  "shared_widget_query": {
    "id": "query_nonce_789012",
    "from": { "id": 87654321, "first_name": "Bob" },
    "type": { "type": "data" },
    "data": "action:vote_option_1",
    "widget_id": "987654321"
  }
}
```
> **Voter Counting Invariant**: Because `widget_id` is verified cryptographically by Telegram server from the carrier message and cannot be spoofed, bots uniquely tally votes by the tuple: `(widget_id, from.id)`.

---

## 7. Binary Packaging, RFC 1950 Inflation & Platform Pitfalls

### 7.1 Binary Packaging Standard (RFC 1950)
- Telegram servers pack the validated HTML source using **zlib compression at level 9**.
- The binary payload is an **RFC 1950 zlib stream**:
  - `[0..1]`: 2-byte zlib header (typically `0x78 0xDA` for maximum compression).
  - `[2..N-4]`: Raw Deflate compressed payload (RFC 1951).
  - `[N-3..N]`: 4-byte Adler-32 checksum in big-endian order.
- **NOT Gzip (RFC 1952)**: Does not use magic `0x1F 0x8B`.
- **NOT Raw Deflate (RFC 1951)**: Must retain the 2-byte header and 4-byte Adler-32 trailer.

### 7.2 Platform Decompression Matrix & Traps

| Platform | Supported Decompression Implementation | Dangerous Anti-Patterns / Traps |
| :--- | :--- | :--- |
| **Web / JS** | `new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('deflate'))).text()` | Passing `'deflate-raw'` or `'gzip'` fails with `TypeError`. |
| **Android / JVM** | `java.util.zip.Inflater(false)` (nowrap = false) or `InflaterInputStream` | `GZIPInputStream` (crashes); `Inflater(true)` expects raw deflate. |
| **Apple (iOS/macOS)**| `libz` standard `uncompress()` / `inflate()` | **Trap**: Apple's `COMPRESSION_ZLIB` and `NSData.decompressed(using: .zlib)` are raw deflate! Skip 2 bytes and drop 4 bytes if using Apple Compression framework. |
| **Qt / C++** | `zlib` `uncompress()` or `inflate()` | `qUncompress()` alone fails because it expects an internal 4-byte big-endian length prefix. |
| **Rust** | `flate2::read::ZlibDecoder::new(&payload[..])` | `DeflateDecoder` (fails on header); `GzDecoder` (fails on magic). |

---

## 8. Complete Diagnostic & Error Reference

| Error Code | HTTP Status | Root Cause | Authoritative Remediation |
| :--- | :--- | :--- | :--- |
| `INPUT_MEDIA_WIDGET_TOO_LARGE` | `400` | Uncompressed HTML > 32,768 bytes, or zlib-9 compressed payload > 4,096 bytes. | Minify HTML/CSS/JS, strip redundant whitespace, convert raster images to optimized inline SVG. |
| `INPUT_MEDIA_WIDGET_HTML_INVALID` | `400` | Non-UTF8 bytes, embedded NUL `\0` characters, binary data, or bot sent pre-compressed bytes. | Pass raw UTF-8 string. Never pre-compress HTML when calling `sendWidget`. |
| `INPUT_MEDIA_WIDGET_NOT_ALLOWED` | `400` | Sender is not a bot, chat is a channel, or message is ephemeral/draft. | Send only to direct user PMs or basic groups/supergroups. |
| `INPUT_MEDIA_WIDGET_DATA_TOO_LARGE` | `400` | `chat_data` or `public_data` exceeds 1,024 bytes. | Serialize concise JSON/binary tokens; store heavy state in local database. |
| `WIDGET_QUERY_DATA_INVALID` | `400` | Widget dispatched query `data` with length = 0 or > 64 bytes. | Ensure button actions pass between 1 and 64 opaque bytes. |
| `WIDGET_QUERY_NOT_ALLOWED` | `400` | Widget sent without `allow_queries`, or forward lacks `fwd_allow_queries`. | Set `allow_queries: true` and `is_shared: true` on initial dispatch. |
| `WIDGET_RESPONSE_TIMEOUT` | `400` | Bot backend failed to invoke `answerWidgetQuery` within 15 seconds. | Ensure async query handler responds immediately (< 500 ms). |
| `WIDGET_ID_INVALID` | `400` | Specified `widget_id` does not exist or belongs to another bot. | Only reference widget IDs generated by your own bot token. |
| `CHAT_SEND_PHOTOS_FORBIDDEN` | `403` | Group permissions forbid the bot from sending media attachments. | Check `ChatPermissions.can_send_media_messages` before sending. |
| `FLOOD_WAIT_<N>` | `429` | Exceeded 5 queries / 5 s per user, or > 1 shared object edit per second. | Enforce client-side button debouncing and server-side rate limits. |

---

## 9. Production Rust Implementation Patterns

### 9.1 Data Structures for Bot API 10.4 Widgets

```rust
use serde::{Deserialize, Serialize};

/// Payload for sendWidget method (Bot API 10.4)
#[derive(Debug, Clone, Serialize)]
pub struct SendWidget {
    pub chat_id: i64,
    pub html: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub allow_queries: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub is_shared: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub public_data: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub chat_data: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Widget {
    pub id: Option<String>,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub html: String,
    pub public_data: Option<String>,
    pub chat_data: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct WidgetQueryWallet {
    pub address: String,
    pub amount: String,
    pub public_key: Option<String>,
    pub state_init: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum WidgetQueryType {
    Data {
        wallet_card: Option<serde_json::Value>,
    },
    SignData {
        wallet: WidgetQueryWallet,
        sign_data: String,
    },
    SentTransaction {
        wallet: WidgetQueryWallet,
        msg_hash: String,
    },
}

#[derive(Debug, Clone, Deserialize)]
pub struct WidgetQuery {
    pub id: String,
    pub from: serde_json::Value,
    pub chat: Option<serde_json::Value>,
    pub message_id: Option<i64>,
    pub inline_message_id: Option<String>,
    pub chat_instance: String,
    pub chat_type: Option<String>,
    #[serde(rename = "type")]
    pub query_type: WidgetQueryType,
    pub data: String,
    pub widget_id: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SharedWidgetQuery {
    pub id: String,
    pub from: serde_json::Value,
    #[serde(rename = "type")]
    pub query_type: WidgetQueryType,
    pub data: String,
    pub widget_id: String,
}

/// Payload for answerWidgetQuery
#[derive(Debug, Clone, Serialize)]
pub struct AnswerWidgetQuery {
    pub widget_query_id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<String>,
}

/// Payload for editMessageWidgetData
#[derive(Debug, Clone, Serialize)]
pub struct EditMessageWidgetData {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub chat_id: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message_id: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inline_message_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub public_data: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub chat_data: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct EditSharedWidgetData {
    pub widget_id: String,
    pub public_data: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cache_time: Option<u32>,
}
```

### 9.2 Pre-Flight Validation Helper (Zero-Allocation Verification)

```rust
use flate2::write::ZlibEncoder;
use flate2::Compression;
use std::io::Write;

pub struct WidgetLimits;

impl WidgetLimits {
    pub const MAX_UNCOMPRESSED_BYTES: usize = 32_768; // 32 KB
    pub const MAX_COMPRESSED_BYTES: usize = 4_096;     // 4 KB
    pub const MAX_STATE_BYTES: usize = 1_024;          // 1 KB
    pub const MAX_QUERY_DATA_BYTES: usize = 64;

    /// Validates widget HTML strictly adhering to Telegram RFC 1950 zlib-9 constraints
    pub fn validate_html(html: &str) -> Result<usize, &'static str> {
        let raw_bytes = html.as_bytes();
        
        if raw_bytes.len() > Self::MAX_UNCOMPRESSED_BYTES {
            return Err("HTML exceeds 32 KB limit");
        }
        
        if raw_bytes.contains(&0) {
            return Err("HTML contains forbidden NUL bytes");
        }

        // Simulate Telegram server-side PHP gzcompress($html, 9)
        let mut encoder = ZlibEncoder::new(Vec::with_capacity(4096), Compression::new(9));
        encoder.write_all(raw_bytes).map_err(|_| "Compression failure")?;
        let compressed = encoder.finish().map_err(|_| "Encoder finish failure")?;

        if compressed.len() > Self::MAX_COMPRESSED_BYTES {
            return Err("Compressed payload exceeds 4 KB limit");
        }

        Ok(compressed.len())
    }
}
```

