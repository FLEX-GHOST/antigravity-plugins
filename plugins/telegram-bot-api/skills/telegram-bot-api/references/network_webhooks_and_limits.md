# Network, Webhooks, Rate Limits & File Pipelines Master Standard

This document details Telegram Bot API network architectures, Webhook security, FloodWait handling, rate limits, and file transmission protocols.

---

## 1. Webhooks vs Long Polling

Telegram provides two mechanisms for receiving updates:

| Feature | Webhooks (`setWebhook`) | Long Polling (`getUpdates`) |
| :--- | :--- | :--- |
| **Model** | Push: Telegram POSTs updates to your HTTPS server | Pull: Bot periodically requests updates from Telegram |
| **Latency** | Near-zero real-time delivery | Dependent on polling interval (typically 0-50s) |
| **Server Requirements** | Public IP/domain with valid SSL certificate | Outbound HTTPS connectivity only (no public IP required) |
| **Ports Supported** | Strictly **443, 80, 88, or 8443** | Any outbound port |
| **Scale Suitability** | High-throughput production bot factories | Local development, staging, or environments behind NAT |

---

## 2. Webhook Security & Verification (`secret_token`)

Never expose open webhook endpoints without cryptographic origin verification.

### 2.1 Setting the Secret Token:
When calling `setWebhook`:
- Pass `secret_token` (String, 1-256 characters, alphanumeric plus `_` and `-`).

```json
{
  "url": "https://api.example.com/webhook/tenant_42",
  "secret_token": "k98A_xL92_TelegramSecretToken_2026",
  "allowed_updates": ["message", "callback_query", "business_message"],
  "drop_pending_updates": true
}
```

### 2.2 Verification Header:
Telegram sends the secret token in the HTTP request header:
```http
X-Telegram-Bot-Api-Secret-Token: k98A_xL92_TelegramSecretToken_2026
```
- Reject any incoming request immediately with `HTTP 401 Unauthorized` if this header is missing or does not match in constant time.

### 2.3 Official Webhook Ingress Rules (`core.telegram.org/bots/webhooks` & `setWebhook`):
- **Allowed Source Subnets (firewall allowlist):** `149.154.160.0/20` and `91.108.4.0/22` *(re-check official webhooks guide if ranges expand)*.
- **Mandatory TLS:** `TLS 1.2+` strictly required on all supported ports (`443`, `80`, `88`, `8443`) with full intermediate certificate chain. Self-signed certs must be uploaded as `InputFile` in `setWebhook.certificate`.
- **`max_connections`:** `1–100` (default **`40`**) on cloud `api.telegram.org`, and up to **`100,000`** on a self-hosted local Bot API server (`--local`). Use `ip_address` to pin a fixed destination IP bypassing DNS.
- **Fast-ACK Rule:** Respond with `HTTP 200 OK` immediately (enqueue updates asynchronously in `< 20 ms`). Non-`2xx` responses trigger automatic retries from Telegram until Telegram drops the update after repeated failures.
- **Diagnostics (`getWebhookInfo` → `WebhookInfo`):** Monitor `pending_update_count` (inbound updates queued on Telegram), `last_error_date`, `last_error_message`, and `last_synchronization_error_date`.

---

## 3. Rate Limits & FloodWait Management

Telegram enforces strict rate-limiting boundaries across different scopes:

### 3.1 Universal Rate Limit Boundaries (`core.telegram.org/bots/faq`):
1. **Proactive Bulk Notifications (Free)**: `~30 messages/second` across all chats *(does not cap reactive replies to incoming user messages, which can exceed `1,000 msg/s`)*.
2. **Individual Private Chat**: Avoid `> 1 message/second` *(short bursts may pass before `429`)*.
3. **Group / Supergroup**: `≤ 20 messages/minute`.
4. **Paid High-Speed Broadcast (`allow_paid_broadcast: true`)**: Up to **`1,000 messages/second`** at **`0.1 Stars`** per **successful** message **above** the free `30 msg/s` *(failed sends are not charged)*. Requires enabling in `@BotFather` with **`≥ 100,000 Stars` balance** and **`≥ 100,000` monthly active users**.

> Exact internal flood algorithms are undisclosed and dynamic. Self-hosting `telegram-bot-api` does **not** raise flood limits, and there are **no IP-based flood limits** (`tdlib/telegram-bot-api#237`, `#677`).

### 3.2 FloodWait (`retry_after`) Protocol:
When a rate limit is exceeded, Telegram returns HTTP 429 Too Many Requests:
```json
{
  "ok": false,
  "error_code": 429,
  "description": "Too Many Requests: retry after 8",
  "parameters": {
    "retry_after": 8
  }
}
```

#### Production Handling Invariants:
1. **Inspect `parameters.retry_after` (JSON field, seconds):** Never regex `description`, and never coerce a missing `retry_after` to `0`.
2. **Coordinate Fleet-Wide Cooldowns:** Never rely solely on per-worker `sleep()` when multiple workers share a bot token — persist `max(current_deadline, now + retry_after + jitter)` atomically in Redis so sibling workers stop immediately.
3. **Additive-Only Jitter:** Always **add** randomized jitter (`+100 ms` to `+500 ms`), never subtract from Telegram's `retry_after`.
4. **Separate Timeouts from `429`:** A `429` is a confirmed rejection (safe to retry after cooldown). A network timeout leaves delivery **unknown** — do not enter the same automatic retry branch without reconciliation.
5. **For million-scale 3-tier queue architecture, Redis Lua GCRA/cooldown scripts, Little's Law concurrency math, TDLib `NetQueryDelayer` / MTProto `-429` internals, and local server sharding (`--filter`), consult [`high_load_and_floodwait_architecture.md`](high_load_and_floodwait_architecture.md).**

---

## 4. File Pipelines & Upload Boundaries

Telegram handles media uploads through three tiers:

| Method | Bandwidth Cost | Size Limit | Reliability |
| :--- | :--- | :--- | :--- |
| **`file_id` Reuse** | Zero bandwidth (points to cached file on Telegram DC) | N/A | **Fastest & Best Practice** |
| **Direct HTTP URL** | Telegram servers download the file directly from URL | 50 MB | Fast, relies on external host reliability |
| **Multipart Upload** | Client streams binary file to Bot API (`multipart/form-data`) | 50 MB (HTTP) / 2 GB (Local Server) | Full control over upload lifecycle |

### 4.1 File Size Boundaries:
- **Bot Download via `getFile`**: Capped at **20 MB**. Returns a `File` object containing `file_path`. The file is downloaded via `https://api.telegram.org/file/bot<token>/<file_path>`. The download link is guaranteed valid for **at least 1 hour**. For files larger than 20 MB, bots must use a local Bot API server or MTProto client.
- **Bot Upload via standard HTTP Bot API**: Capped at **50 MB**.
- **Bot Upload via Local Telegram Bot API Server (`--local`)**: Capped at **2 GB**.

### 4.2 Multipart `attach://` Boundary Standard:
When sending media groups or rich messages containing local files:
1. Reference the multipart part using `attach://<field_name>` in the JSON payload:
   ```json
   {
     "type": "photo",
     "media": "attach://photo_0"
   }
   ```
2. Attach the binary content as a multipart form part with key `photo_0` and filename `image.jpg`.

### 4.3 Broadcasting Bot Activity (`sendChatAction`)
Notifies the user that an asynchronous task is executing on the bot's server. Displays a native activity indicator (e.g. "typing...", "sending photo...") in the chat header for **5 seconds** or until a message arrives:

```json
{
  "chat_id": 123456789,
  "action": "typing"
}
```

#### The 11 Official `action` Types:
| Action String | Intended Media / User Status |
| :--- | :--- |
| `"typing"` | Composing a text message or AI generation draft |
| `"upload_photo"` | Uploading or processing an image / photo |
| `"record_video"` | Recording a video stream |
| `"upload_video"` | Uploading a video file |
| `"record_voice"` | Recording an audio / voice memo |
| `"upload_voice"` | Uploading an audio / voice file |
| `"upload_document"` | Uploading a document, ZIP, or general attachment |
| `"choose_sticker"` | Selecting an inline sticker or emoji animation |
| `"find_location"` | Querying geolocation or map coordinates |
| `"record_video_note"` | Recording a circular video note |
| `"upload_video_note"` | Uploading a circular video note |

> [!NOTE]
> `sendChatAction` supports `business_connection_id` and `message_thread_id` (forum topics). It is **not supported** in broadcast channels or channel direct messages.

---

## 5. The Complete Update Dispatch Architecture (All Update Types)

In Telegram Bot API, incoming events are delivered as an `Update` object containing `update_id` *(sequential positive integer; **note:** resets randomly if there are no new updates for `≥ 1 week`)* and **at most one** of the following **29** official event payloads:

| # | Update Field | Underlying Payload Object | Trigger Condition |
| :--- | :--- | :--- | :--- |
| 1 | `message` | `Message` | New incoming message of any kind (text, media, service). |
| 2 | `edited_message` | `Message` | A known message was edited by the sender. |
| 3 | `channel_post` | `Message` | New incoming message posted in a channel. |
| 4 | `edited_channel_post` | `Message` | A known message was edited in a channel. |
| 5 | `business_connection` | `BusinessConnection` | Bot was connected, updated, or disconnected from a Business account. |
| 6 | `business_message` | `Message` | New message received in a chat managed by the bot on behalf of a Business user. |
| 7 | `edited_business_message`| `Message` | A message was edited in a managed Business chat. |
| 8 | `deleted_business_messages`| `BusinessMessagesDeleted` | Messages were deleted in a managed Business chat. |
| 9 | `message_reaction` | `MessageReactionUpdated` | A user changed their reaction on a message. *(Must be explicitly requested in `allowed_updates`)*. |
| 10 | `message_reaction_count` | `MessageReactionCountUpdated` | Total reaction count on a message changed. *(Must be explicitly requested in `allowed_updates`)*. |
| 11 | `inline_query` | `InlineQuery` | User typed `@botquery` in any chat input. |
| 12 | `chosen_inline_result` | `ChosenInlineResult` | User picked a result from an inline query session. |
| 13 | `callback_query` | `CallbackQuery` | User pressed an inline keyboard button or rich button emitting callback data. |
| 14 | `shipping_query` | `ShippingQuery` | User initiated checkout with a flexible shipping invoice. |
| 15 | `pre_checkout_query` | `PreCheckoutQuery` | Two-phase checkout authorization (must respond within 10s via `answerPreCheckoutQuery`). |
| 16 | `purchased_paid_media` | `PaidMediaPurchased` | User bought access to paid media (`sendPaidMedia`) using Telegram Stars. |
| 17 | `poll` | `Poll` | State of a poll changed (votes cast or poll stopped). |
| 18 | `poll_answer` | `PollAnswer` | User voted in a non-anonymous poll. |
| 19 | `my_chat_member` | `ChatMemberUpdated` | The bot's own chat member status or administrator permissions changed in a chat. |
| 20 | `chat_member` | `ChatMemberUpdated` | Another chat member's status changed. *(Must be explicitly requested in `allowed_updates`)*. |
| 21 | `chat_join_request` | `ChatJoinRequest` | User requested to join a chat with administrator approval required (`join_by_request`). |
| 22 | `chat_boost` | `ChatBoostUpdated` | A user boosted the chat (increasing boost level). |
| 23 | `removed_chat_boost` | `ChatBoostRemoved` | A user's boost on the chat was removed or expired. |
| 24 | `guest_message` | `Message` | Bot API 10.0+: Message sent via Guest Mode in a chat the bot is not a member of. |
| 25 | `managed_bot` | `ManagedBotUpdated` | Bot API 9.6+: A child bot managed by the current manager bot was created, or its token/owner changed. |
| 26 | `subscription` | `BotSubscriptionUpdated` | Bot API 10.2+: A user's payment subscription changed. |
| 27 | `stopped_message_generation`| `MessageGenerationStopped` | Bot API 10.3+: User pressed the "Stop" button during `sendRichMessageDraft` / `sendMessageDraft`. |
| 28 | `widget_query` | `WidgetQuery` | Bot API 10.4+: Incoming query from an HTML widget in a message sent by or via the bot (`5 queries / 5 s` per user). |
| 29 | `shared_widget_query` | `SharedWidgetQuery` | Bot API 10.4+: Incoming anonymous query from a forwarded message with a shared widget (zero chat context). |

### Critical `allowed_updates` Registration Invariants:
1. **Omitted / Empty Setting**: Omitting `allowed_updates` delivers all update types **EXCEPT** `chat_member`, `message_reaction`, and `message_reaction_count`.
2. **Mandatory Explicit Inclusion**: If your bot monitors member joins/leaves (`chat_member`) or reacts to emoji taps (`message_reaction`), you **must explicitly declare them** in `setWebhook` or `getUpdates`:
   ```json
   {
     "allowed_updates": [
       "message",
       "callback_query",
       "chat_member",
       "message_reaction",
       "business_message",
       "managed_bot",
       "stopped_message_generation"
     ]
   }
   ```

