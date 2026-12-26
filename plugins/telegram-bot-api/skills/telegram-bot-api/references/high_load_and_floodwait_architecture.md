# Deep Dive: Million-Scale High-Load Architecture & FloodWait Engineering

This manual provides the empirically verified, source-backed engineering standard for surviving **Telegram `FloodWait` / HTTP `429`** and scaling bots to **millions of concurrent users** across Bot API, self-hosted `tdlib/telegram-bot-api`, and hybrid MTProto runtimes.

Every threshold below explicitly distinguishes **official Telegram documentation** from **TDLib C++ source behavior** and **production engineering heuristics**.

---

## 1. Myths vs Verified Primary-Source Truth

| Common Myth | Verdict | Verified Primary-Source Reality |
| :--- | :--- | :--- |
| "Self-hosting `telegram-bot-api` removes or raises `429` flood limits." | **FALSE** | Flood limits are enforced server-side per bot on Telegram's datacenters. `levlam` (`tdlib/telegram-bot-api#677`): self-hosting does **not** affect request flood limits. |
| "Telegram rate-limits all bots sharing the same server IP address." | **FALSE** | `levlam` (`tdlib/telegram-bot-api#237`): there are **no IP-based flood limits** and no limit on active bots per server. One flooded bot does not trigger flood waits on sibling bots. *(Exception: opening too many raw TCP connections too fast to the same DC triggers MTProto transport error `-429`.)* |
| "A bot is capped at 30 messages/sec total, even when replying to users." | **FALSE** | Official `bots/faq` specifies `~30 msg/s` for **proactive bulk notifications**. Bots replying reactively to incoming user messages can sustain `1,000+ msg/s` (`grammy.dev/advanced/flood`). |
| "Hitting HTTP `429` gets your bot banned." | **FALSE** | Hitting `429` is normal flood control; **ignoring `retry_after`** and hammering Telegram during cooldown is what escalates penalties and risks bans. |
| "`forwardMessage` has the same broadcast limit as `sendMessage` / `copyMessage`." | **FALSE** | Forwarding 200k messages at `30/s` triggered `retry_after: 2282` (~38 min). `levlam` (`tdlib/telegram-bot-api#184`): *"Forwarding and sending messages is a different thing."* Always use `copyMessage` or `sendMessage` for broadcasts. |
| "Only busy bots or `send*` methods get `429`." | **FALSE** | Any method (including `getMe` and `getUpdates`) can return `429` — e.g. during Bot API server maintenance restarts, or `close` within the first 10 minutes of launch. |

---

## 2. Verified Rate-Limit & Timeout Matrix

> Exact internal flood algorithms are **deliberately undisclosed and dynamic** (dependent on payload, active user count, method class, and abuse signals). Treat all numbers below as **scheduling constraints**, never guaranteed throughput — always handle `429` regardless.

| Scope / Endpoint | Limit / Bound | Classification | Primary Source |
| :--- | :--- | :--- | :--- |
| **Single private chat** | Avoid `> 1 msg/s` (short bursts may pass before `429`) | Official guideline | `core.telegram.org/bots/faq` |
| **Single group / supergroup** | `≤ 20 msg/min` | Official limit | `core.telegram.org/bots/faq` |
| **Group message edits** | `~20 edits/min` per group | Empirical / subject to change | `grammy.dev/advanced/flood` |
| **Proactive bulk broadcast (free)** | `~30 msg/s` across all chats | Official limit | `core.telegram.org/bots/faq` |
| **Paid broadcast (`allow_paid_broadcast: true`)** | Up to **`1,000 msg/s`**; **`0.1 Stars`** per **successful** message **above** the free `30 msg/s` | Official spec | `core.telegram.org/bots/faq` |
| **Paid broadcast eligibility** | Enable in `@BotFather`; Bot API spec (`core.telegram.org/bots/api#paid-broadcasts`) states **`≥ 10,000 Stars`** balance while `core.telegram.org/bots/faq` cites **`≥ 100,000 Stars`** + **`≥ 100,000` MAU** (verify live status in `@BotFather`) | Official spec | `core.telegram.org/bots/api` & `bots/faq` |
| **Webhook simultaneous HTTPS connections (Cloud)** | `1–100` (default `40`) | Official spec | `setWebhook` |
| **Webhook simultaneous HTTPS connections (`--local`)** | Up to **`100,000`** | Official spec | `tdlib/telegram-bot-api` |
| **`getUpdates` batch size** | Up to `100` updates per call | Official spec | `getUpdates` |
| **`copyMessages` / `deleteMessages` / `forwardMessages`** | `1–100` message IDs per call (`copyMessages` requires strictly increasing order) | Official spec | `copyMessages` / `deleteMessages` |
| **`WidgetQuery` / `SharedWidgetQuery` ingress** | Max **`5 queries / 5 s`** per user across all widgets of the bot | Official spec | `WidgetQuery` (Bot API 10.4) |
| **`answerWidgetQuery` deadline** | Must answer within **`15 seconds`** (`0–1,024` bytes) | Official spec | `answerWidgetQuery` |
| **`editSharedWidgetData` / shared `public_data`** | At most **`1 edit / second`** (`cache_time` `5–3,600 s`, default `30 s`) | Official spec | `editSharedWidgetData` |
| **`answerPreCheckoutQuery` deadline** | Must answer within **`10 seconds`** | Official spec | `answerPreCheckoutQuery` |
| **Ephemeral message reply window** | Must reply within **`15 seconds`** with another ephemeral message | Official spec | `ReplyParameters` |
| **`logOut` cloud re-login cooldown** | Cannot log back into cloud `api.telegram.org` for **`10 minutes`** | Official spec | `logOut` |
| **`close` startup cooldown** | Returns HTTP **`429`** during the first **`10 minutes`** after launch | Official spec | `close` |
| **TDLib `NetQueryDelayer` wait clamp** | Clamped to **`[1 s, 1,209,600 s]`** (`1 s` to `14 days`) | C++ source | `td/telegram/net/NetQueryDelayer.cpp` |
| **MTProto file upload part size** | Multiple of `1,024 B`, divisor of `524,288 B` (`512 KB` optimal); `saveBigFilePart` for `> 10 MB` | Official spec | `core.telegram.org/api/files` |

---

## 3. FloodWait Internals Across All Three Protocol Layers

### 3.1 Layer A — Bot API HTTP `429` (`ResponseParameters`)
```json
{
  "ok": false,
  "error_code": 429,
  "description": "Too Many Requests: retry after 26",
  "parameters": {
    "retry_after": 26
  }
}
```
- **Contract Rule:** Read `body.parameters.retry_after` (optional integer in **seconds**). It is a JSON body field in `ResponseParameters`, **not** a guaranteed universal HTTP `Retry-After` header. Never regex-parse `description`.
- **Missing `retry_after` Rule:** Never coerce a missing/null/negative `retry_after` to `0` (causes instant spin-loop ban escalation). Fall back to bounded exponential backoff + hold for inspection.
- **Bucket Ambiguity Rule:** Telegram's `429` JSON response does **not** label which exact internal bucket tripped (per-chat vs per-group vs method-class vs global bot). Use conservative scope escalation: single-chat bursts gate that `chat_id` first; concurrent `429`s across distinct chats pause the bot-wide lane for `max(current_deadline, now + retry_after)`.

### 3.2 Layer B — MTProto `420 FLOOD` & TDLib `NetQueryDelayer` (`NetQueryDelayer.cpp`)
Inside TDLib (which powers both `api.telegram.org` and self-hosted `telegram-bot-api`), `NetQueryDelayer::delay` parses five `420` prefixes:
1. `FLOOD_WAIT_<X>` — standard method/peer/account cooldown of `X` seconds.
2. `SLOWMODE_WAIT_<X>` — chat slowmode active (`messages.sendMessage`, `sendMedia`, `sendMultiMedia`, `forwardMessages`, `sendInlineBotResult`).
3. `FLOOD_PREMIUM_WAIT_<X>` — upload/download speed cap on non-Premium user accounts after tens of GB transferred (`core.telegram.org/api/files`).
4. `TAKEOUT_INIT_DELAY_<X>` — cooldown before initiating a data export session via `account.initTakeoutSession`.
5. `2FA_CONFIRM_WAIT_<X>` — account security wait window.

Behavior verified in `td/telegram/net/NetQueryDelayer.cpp`:
- Parsed seconds are clamped strictly to `[1, 14 * 24 * 60 * 60]`.
- Zero-timeout transient retries double exponentially starting from `1 s`, capped at `60 s`.
- Once `query->total_timeout_ > query->total_timeout_limit_`, TDLib stops delaying internally and surfaces `429 Too Many Requests: retry after <timeout>` to the HTTP caller.
- Queries belonging to an `invokeAfter` chain fail after timeout expiry instead of stalling the chain indefinitely.

#### Additional Critical MTProto Codes (`core.telegram.org/api/errors`)
- **`303 SEE_OTHER` (`FILE_MIGRATE_X`, `PHONE_MIGRATE_X`, `NETWORK_MIGRATE_X`, `USER_MIGRATE_X`):** Redirect the call to datacenter `X`. Never retry on the wrong DC.
- **`406 AUTH_KEY_DUPLICATED`:** Opening parallel main TCP sessions / `session_id`s on a non-media DC using the same auth key **permanently invalidates the session** unless the server advertises `tmp_sessions > 1`. Dedicated **media DC file-transfer sessions** are explicitly exempt and **should** run in parallel.
- **`account.initTakeoutSession` (`invokeWithTakeout` + `invokeWithMessagesRange`):** Required for high-volume historical account exports to stay on Telegram's export quota path; wrap calls via `messages.getSplitRanges`.

### 3.3 Layer C — MTProto Transport Errors (`core.telegram.org/mtproto/mtproto-transports`)
When running over TCP transports, Telegram frames transport errors as a **signed 4-byte little-endian negative integer**:
- **`-429` (Transport Flood):** Too many TCP transport connections opened to the same IP in too short a window, OR container/service message limits exceeded. Causes immediate TCP disconnect and webhook stalls (seen in logs as `Error : 500 : MTProto error: -429`). Fix by reusing long-lived pooled DC connections and slashing request concurrency.
- **`-404`:** Auth key ID unknown on DC, malformed handshake, or packet length violation.
- **`-444`:** Invalid DC ID.
- **`-403`:** Transport-level forbidden (HTTP 403 equivalent).

---

## 4. Exact Outcome & Error Classification Matrix

Never collapse all failures into one generic retry loop.

| Observed Result | Delivery Certainty | Exact Worker Action |
| :--- | :--- | :--- |
| **`200 OK` (`ok: true`)** | Confirmed delivered | Persist `result.message_id`, mark job complete, never re-enqueue. |
| **`429` with valid `parameters.retry_after >= 0`** | Confirmed rejected | Atomically extend shared deadline `max(cur, now + retry_after + additive_jitter)`. Release job back to delayed queue. **Do not hold HTTP webhook open.** |
| **`429` missing/invalid `retry_after`** | Confirmed rejected | Do **not** assume `0 s`. Pause lane with bounded backoff (e.g. `5 s → 60 s`) and alert. |
| **Network timeout / TCP reset / lost response** | **UNKNOWN** | **NEVER enter the `429` blind retry branch.** The server may have already sent the message. Route to uncertain-outcome / reconciliation state to prevent duplicate messages or invoices. |
| **`500` / `502` / `503` / `504`** | Usually rejected (verify for non-idempotent ops) | Retry with bounded exponential backoff (e.g. `3 s` base, capped at `1 h` for batch jobs; short cap for interactive replies) + jitter. |
| **`403 Forbidden: bot was blocked by the user`** | Permanently failed | Mark user `is_blocked = true` / deactivate in DB immediately; never retry. |
| **`403 Forbidden: user is deactivated`** / **`bot was kicked`** | Permanently failed | Deactivate recipient/chat record; drop from broadcast cursor. |
| **`400 Bad Request: chat not found`** | Permanently failed | Purge/archive unreachable chat record. |
| **`400` with `parameters.migrate_to_chat_id`** | Permanently failed on old ID | Atomically update stored `chat_id` (`i64`, up to 52 significant bits) to `migrate_to_chat_id`, then retry once on the new supergroup ID. |
| **`400 Bad Request: message thread not found`** | Failed (topic deleted) | Recreate forum topic atomically (`UPDATE ... WHERE topic_id IS NULL`), persist new `message_thread_id`, retry once. |
| **`400 Bad Request: message is not modified`** | Idempotent no-op | Treat as success; drop retry. |
| **`400` malformed HTML / payload too big / invalid markup** | Permanently failed | Send to dead-letter queue (DLQ); fix payload template — never retry verbatim. |

---

## 5. Million-Scale 3-Tier Bot Architecture

```text
Telegram DCs (149.154.160.0/20, 91.108.4.0/22)
        │  HTTPS POST (TLS 1.2+, X-Telegram-Bot-Api-Secret-Token)
        ▼
┌────────────────────────────────────────────────────────────────────┐
│ Tier 1: Stateless Edge Webhook Ingesters (Nginx / Rust / Go)       │
│  1. Verify secret_token in constant time (reject 401/403)          │
│  2. Deduplicate update_id (Redis SET NX EX)                        │
│  3. Push raw Update to broker partitioned by hash(chat_id)         │
│  4. Return HTTP 200 OK IMMEDIATELY (< 20 ms)                       │
└───────────────────────────────┬────────────────────────────────────┘
                                │
        ┌───────────────────────┴───────────────────────┐
        ▼                                               ▼
┌──────────────────────────────┐        ┌────────────────────────────┐
│ Tier 2: Partitioned Workers  │        │ PgBouncer (Transaction     │
│ (Kafka / NATS / Redis Stream)│◄──────►│ mode) + Postgres Primary / │
│ Per-chat sequential ordering │        │ Read Replicas + Redis TTL  │
│ (Zero WAR session hazards)   │        └────────────────────────────┘
└──────────────┬───────────────┘
               │ Enqueue OutboundJob with priority (P0..P3) + expiry_ts
               ▼
┌────────────────────────────────────────────────────────────────────┐
│ Tier 3: Priority-Laned Outbound Dispatcher (Shared Redis Gates)    │
│  P0: pre_checkout_query (10s), widget_query (15s), callback ack    │
│  P1: Interactive user replies & command responses                  │
│  P2: Transactional notifications (receipts, alerts, OTPs)          │
│  P3: Bulk broadcasts (keyset cursor, allow_paid_broadcast option)  │
│  Gates: [Bot Gate] -> [Chat Gate] -> [Job Gate / TTL / Lease]      │
│  Transport: HTTP Keep-Alive pool -> api.telegram.org / local API   │
└────────────────────────────────────────────────────────────────────┘
```

### Critical Invariants Across Tiers

1. **Webhook Head-of-Line Protection:** Cloud `api.telegram.org` caps simultaneous webhook connections at `100` (default `40`). If your handler waits `2 s` calling a DB or LLM before returning `200 OK`, peak ingress collapses to `50 updates/sec` (`100 / 2`). Returning `200 OK` in `10 ms` yields **`~10,000 updates/sec`** on the exact same `100` connections (`Little's Law: Throughput = Connections / Latency`).
2. **Never Use Inline Webhook Replies for Tracked/Critical Sends:** Answering a Bot API call inside the HTTP `200` webhook response saves one RTT **only** for trivial one-shot replies — you completely lose the returned `Message` object (`message_id`), delivery status, and `429 retry_after`.
3. **Eliminate Write-After-Read (WAR) Session Races:** Telegram delivers webhook updates from the **same chat sequentially** (`grammy.dev/advanced/scaling`), but an unpartitioned worker pool destroys that ordering:
   - Worker 1 reads Alice's session (`step=1`) for Message A.
   - Worker 2 reads Alice's session (`step=1`) for Message B.
   - Worker 1 writes `step=2`; Worker 2 overwrites with `step=1_b` (silent data loss).
   - **Fix:** Partition queue consumers by `chat_id` (or `session_key`, e.g. `Kafka` partition key / `grammY sequentialize()` / per-chat Redis mutex with short lease), keeping **different chats 100% parallel**.
4. **Atomic Lazy Initialization:** For one-time resource creation (e.g. creating a forum topic or user row under double-tap bursts), resolve races in SQL via `INSERT ... ON CONFLICT DO NOTHING` followed by `UPDATE sessions SET topic_id = $1 WHERE id = $2 AND topic_id IS NULL RETURNING id`.
5. **Deduplicate on `update_id` (Not Strictly Forever):** Telegram retries failed/timed-out webhook POSTs. Deduplicate with a bounded TTL (`SET tg:upd:{bot_id}:{update_id} 1 NX EX 86400`). **Caveat (`Update` spec):** if a bot receives zero updates for `≥ 1 week`, Telegram resets `update_id` to a random value — never enforce a permanent `update_id > max_seen` monotonic filter across idle weeks without a reset window.
6. **Priority Isolation (`P0` Never Behind `P3`):** A 1M-user broadcast in `P3` must never delay a `pre_checkout_query` (`10 s` hard expiry), `answerWidgetQuery` (`15 s` hard expiry), or interactive `/start`. Use separate queues with strict priority polling and reserve dedicated capacity headroom for `P0`/`P1`.
7. **Job Expiry Recheck:** Before executing a delayed job after a long `retry_after`, verify `now < job.expires_at`. Drop stale typing actions, expired inline notifications, or superseded draft edits rather than flooding users with obsolete messages.

---

## 6. Distributed Cooldown & Rate-Limiting Implementations

> **Why `tokio::time::sleep(retry_after)` inside a single worker fails at scale:** With 50 workers sharing 1 bot token, Worker #1 sleeping for 25 s does nothing to Workers #2–#50, which keep firing requests during the cooldown and force Telegram to multiply `retry_after`.

### 6.1 Three-Gate Scheduling Model
1. **Bot Gate:** Shared fleet-wide cooldown key + global outbound pace (Redis atomic Lua).
2. **Chat Gate:** Per-destination pacing (`1 msg/s` private chat, `20 msg/min` group chat — detected via `chat_id < 0`).
3. **Job Gate:** Atomic ownership lease + saved `not_before_ms` + `expires_at_ms` + `attempts <= max_attempts`.

### 6.2 Redis Lua: Atomic Monotonic Cooldown Extension (`MAX` Deadline)
A naive `GET` → `SET` loses updates when two workers record `retry_after: 5` and `retry_after: 45` concurrently. Always compute `MAX` atomically inside Redis using **additive-only jitter** (never shorten Telegram's wait):

```lua
local key = KEYS[1]
local candidate_ms = tonumber(ARGV[1])
local now_ms = tonumber(ARGV[2])

local current_ms = tonumber(redis.call('GET', key) or '0')
local next_ms = math.max(current_ms, candidate_ms)
local ttl_ms = math.max(1000, next_ms - now_ms + 5000)

redis.call('SET', key, tostring(next_ms), 'PX', ttl_ms)
return next_ms
```

### 6.3 Redis Lua: Atomic GCRA (Generic Cell Rate Algorithm) Limiter
GCRA enforces exact rate + burst using a **single Redis key** storing the Theoretical Arrival Time (`tat_ms`), avoiding sliding-window sorted-set memory overhead across millions of chats:

```lua
local key = KEYS[1]
local now_ms = tonumber(ARGV[1])
local emission_interval_ms = tonumber(ARGV[2])
local burst_capacity = tonumber(ARGV[3])

local delay_tolerance_ms = emission_interval_ms * (burst_capacity - 1)
local tat_ms = tonumber(redis.call('GET', key) or tostring(now_ms))
local new_tat_ms = math.max(tat_ms, now_ms) + emission_interval_ms
local allow_at_ms = new_tat_ms - emission_interval_ms - delay_tolerance_ms

if now_ms >= allow_at_ms then
  local ttl_ms = math.max(1000, new_tat_ms - now_ms + 1000)
  redis.call('SET', key, tostring(new_tat_ms), 'PX', ttl_ms)
  return {1, 0}
end

return {0, allow_at_ms - now_ms}
```
Recommended GCRA parameters:
- **Global free broadcast lane:** `emission_interval_ms = 36` (`~27.7 msg/s` safety margin under `30/s`), `burst_capacity = 5`.
- **Global paid broadcast lane:** `emission_interval_ms = 1` (`1,000 msg/s` ceiling, dynamically governed by Little's Law & AIMD), `burst_capacity = 20`.
- **Private chat (`chat_id > 0`):** `emission_interval_ms = 1000` (`1 msg/s`), `burst_capacity = 3`.
- **Group / supergroup (`chat_id < 0`):** `emission_interval_ms = 3100` (`~19.35 msg/min` safely under `20/min`), `burst_capacity = 4`.

### 6.4 Rust Production Classifier & Shared Cooldown Gate (`tokio` + `serde`)

```rust
use serde::Deserialize;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

#[derive(Debug, Deserialize)]
pub struct TelegramErrorBody {
    pub ok: bool,
    pub error_code: u16,
    pub description: Option<String>,
    pub parameters: Option<TelegramResponseParams>,
}

#[derive(Debug, Deserialize)]
pub struct TelegramResponseParams {
    pub retry_after: Option<u64>,
    pub migrate_to_chat_id: Option<i64>,
}

#[derive(Debug, PartialEq, Eq)]
pub enum SendOutcome {
    Delivered,
    FloodWait { wait_ms: u64, deadline_ms: u64 },
    FloodWaitMissingHeader,
    MigrateChat { new_chat_id: i64 },
    PermanentDeactivate,
    PermanentDrop,
    TransientServerError,
    UncertainTimeout,
}

pub struct SharedCooldown {
    not_before_ms: AtomicU64,
}

impl SharedCooldown {
    pub fn new() -> Self {
        Self {
            not_before_ms: AtomicU64::new(0),
        }
    }

    pub fn extend_deadline(&self, candidate_ms: u64) -> u64 {
        self.not_before_ms.fetch_max(candidate_ms, Ordering::AcqRel).max(candidate_ms)
    }

    pub fn remaining_ms(&self, now_ms: u64) -> u64 {
        self.not_before_ms.load(Ordering::Acquire).saturating_sub(now_ms)
    }
}

pub fn now_unix_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or(Duration::ZERO)
        .as_millis() as u64
}

pub fn classify_error(body: &TelegramErrorBody, received_at_ms: u64, jitter_ms: u64) -> SendOutcome {
    if body.error_code == 429 {
        return match body.parameters.as_ref().and_then(|p| p.retry_after) {
            Some(secs) => {
                let wait_ms = secs.saturating_mul(1_000).saturating_add(jitter_ms);
                SendOutcome::FloodWait {
                    wait_ms,
                    deadline_ms: received_at_ms.saturating_add(wait_ms),
                }
            }
            None => SendOutcome::FloodWaitMissingHeader,
        };
    }

    if let Some(new_chat_id) = body.parameters.as_ref().and_then(|p| p.migrate_to_chat_id) {
        return SendOutcome::MigrateChat { new_chat_id };
    }

    let desc = body.description.as_deref().unwrap_or("").to_ascii_lowercase();
    if body.error_code == 403
        || desc.contains("user is deactivated")
        || desc.contains("chat not found")
        || desc.contains("bot was blocked")
        || desc.contains("bot was kicked")
    {
        return SendOutcome::PermanentDeactivate;
    }

    if body.error_code == 400 && desc.contains("message is not modified") {
        return SendOutcome::Delivered;
    }

    if body.error_code >= 500 {
        return SendOutcome::TransientServerError;
    }

    SendOutcome::PermanentDrop
}
```

### 6.5 TypeScript (`BullMQ` / `grammY`) Coordinated Backoff Notes
- Use `@grammyjs/auto-retry` **only** inside background queue workers (never inside synchronous webhook handlers with unbounded `maxDelaySeconds`, or you starve Telegram's 100 webhook connections).
- Pair `autoRetry({ maxRetryAttempts: 3, maxDelaySeconds: 5 })` on interactive lanes, and move long `retry_after` waits into a delayed queue (`worker.rateLimit(retryAfter * 1000)` in BullMQ so **every** worker consuming that bot's queue pauses together!).
- Use `sequentialize((ctx) => ctx.chat?.id.toString())` from `@grammyjs/runner` before `session()` to eliminate per-chat WAR races.

---

## 7. Broadcast Engineering at 1M–10M Users

### 7.1 Throughput & Telegram Stars Cost Math (1,000,000 Successful Recipients)

| Mode | Sustained Rate | Total Duration (1M Users) | Billable Messages (`> 30/s`) | Stars Cost (`0.1 XTR/msg`) |
| :--- | :--- | :--- | :--- | :--- |
| **Free Broadcast** | `28–30 msg/s` | **`~9.26 – 9.92 hours`** | `0` | `0 XTR` |
| **Paid Broadcast (`allow_paid_broadcast: true`)** | `500 msg/s` | **`~33.3 minutes`** | `940,000` (`1M - 30×2000`) | **`94,000 XTR`** |
| **Paid Broadcast (`allow_paid_broadcast: true`)** | `1,000 msg/s` (max) | **`~16.7 minutes`** | `970,000` (`1M - 30×1000`) | **`97,000 XTR`** *(upper bound `100,000 XTR`)* |

- **Billing Rule (`core.telegram.org/bots/faq`):** Failed sends (e.g. `403 bot blocked`, `400 user deactivated`) are **not charged**. Eligibility requires **`≥ 100,000 XTR` balance** and **`≥ 100,000 MAU`** enabled in `@BotFather`.

### 7.2 Little's Law Concurrency Sizing + AIMD Pacing
For high-speed paid broadcasts, compute exact in-flight concurrency instead of spawning thousands of blind tasks:

$$C = \text{Target RPS} \times \text{Mean RTT (seconds)}$$

- Example (`grammy.dev/advanced/flood`): if mean `sendMessage` RTT = **`57 ms` (`0.057 s`)**, reaching `1,000 msg/s` requires **`C ≈ 57` concurrent in-flight calls**.
- **AIMD Controller (Additive Increase / Multiplicative Decrease):**
  - While `429` rate is `0` over a 5 s window: increment concurrency `C = min(C_max, C + 1)`.
  - On **any** `429`: immediately pause new dispatches until shared `not_before_ms`, and halve `C = max(1, floor(C / 2))`. This prevents 500 already-queued in-flight calls from piling onto a tripped limiter.

### 7.3 Million-Row Database Scanning & Resumability
- **Ban `OFFSET` Pagination:** `SELECT user_id FROM users LIMIT 1000 OFFSET 900000` forces O(N²) full index scans. Always use **keyset (cursor) pagination**:
  ```sql
  SELECT user_id
  FROM users
  WHERE is_active = true AND is_blocked = false AND user_id > $1
  ORDER BY user_id ASC
  LIMIT 1000;
  ```
- **Pre-Upload Media Once:** Before broadcasting photo/video/document payloads to 1M users, upload **once** to a private staging channel (or `messages.uploadMedia` in MTProto), capture the `file_id`, and broadcast using the `file_id` (zero multipart bandwidth per recipient).
- **Use `copyMessage`, Not `forwardMessage`:** Avoids stricter forward anti-spam flood buckets (`#184`) and removes forward attribution headers. *(Exception: HTML widget messages cannot be copied via `copyMessage`/`copyMessages`.)*
- **Continuous Dead-User Pruning:** Listen to `my_chat_member` updates in private chats (fired automatically whenever a user blocks or unblocks your bot!) AND mark `is_blocked = true` on `403` responses. Skipping 30–50% dead accounts cuts 1M-user broadcast time by hours!
- **Resumable Checkpoints:** Persist `(campaign_id, last_cursor_user_id, sent_ok, failed_blocked, failed_other, status)` every batch so a crash or deploy resumes cleanly without double-messaging already-reached users.

- **Paid Broadcast Spend Circuit-Breaker (Mandatory):** Because `allow_paid_broadcast: true` bills `0.1 XTR` per successful message above `30/s` (up to `100,000 XTR` for 1M users), ALWAYS enforce an application-level **max Stars budget cap per campaign** (`spent_tenths_xtr < campaign_max_tenths_xtr`) and require explicit opt-in per broadcast job — a runaway retry loop with `allow_paid_broadcast: true` can drain your bot's entire Stars balance in minutes! *(Note: `core.telegram.org/bots/faq` specifies `≥ 100,000 XTR` & `≥ 100,000 MAU` eligibility while `bots/api` mentions `≥ 10,000 XTR` minimum balance — treat `@BotFather` / `bots/faq` as governing.)*

### 7.4 `getFile` Media Download Flood & `-429` Quota (`tdlib/telegram-bot-api#755`)
Verified by `levlam` (Jan 2026): Telegram enforces an **overall media download volume/rate quota per bot token** — routing `getFile` across proxies or self-hosting local Bot API does **not** raise it. High-volume voice/video-note bots hitting `15–20+` concurrent `getFile` downloads/sec trigger `Session:2:download#0 ... MTProto error: -429`!
- **Mitigations:**
  1. **Deduplicate on `file_unique_id`:** Never download the same forwarded media twice — cache processed results keyed by `file_unique_id`.
  2. **Lazy Download Only:** Download media strictly when user intent requires it (not speculatively on every incoming group photo/voice).
  3. **Dedicated Media Semaphore:** Cap concurrent `getFile` / file transfers per bot token (`<= 8–10` workers) separately from text `sendMessage` lanes so media `-429` never stalls chat replies.
  4. **Local `--local` Zero-Copy Path:** On local `telegram-bot-api --local`, read the downloaded `file_path` directly from NVMe instead of re-fetching over HTTP.

### 7.5 Streaming AI Drafts (`sendMessageDraft` / `sendRichMessageDraft`) Throttle & Fallback
Streaming LLM tokens directly to Telegram without debouncing causes instant per-chat `429` bans!
- **Debounce Interval (`draft_throttle_ms`):** Coalesce LLM token chunks and push drafts at most every **`400–800 ms`** per `(chat_id, draft_id)` with strictly monotonic revision counters (drop superseded chunks!).
- **Bot API 10.x Draft Lifecycle:** Pass a non-zero `draft_id`, `can_stop: true` (shows a Stop button emitting `stopped_message_generation` update), and `keep_on_stop` if partial output should remain visible; remember drafts are ephemeral 30-second previews that MUST be finalized via `sendMessage` / `sendRichMessage`.
- **Automatic `TEXTDRAFT_PEER_INVALID` Fallback:** If a chat rejects drafts, pin that `chat_id` in cache to the `editMessageText` fallback (debounced `>= 1,000–1,500 ms` in private chats, `>= 3,500 ms` in groups!). Suppress `sendChatAction(typing)` (deferred `400 ms`, re-pinged every `4 s`) immediately upon first visible draft/chunk.

### 7.6 TDLib `NetQueryDelayer.cpp` Exact Retry Branches
Verified directly from `td/telegram/net/NetQueryDelayer.cpp`:
- `500 WORKER_BUSY_TOO_LONG_RETRY` -> fixed `1 s` retry delay (never immediate `0 s` spin).
- `420 FLOOD_SKIP_FAILED_WAIT` -> fixed `1 s` retry delay.
- `-503` without `need_resend_on_503_` -> translated to `502 Bad Gateway` immediately to prevent infinite flood loops.
- `420 FLOOD_PREMIUM_WAIT_<X>` -> separately notifies upload vs download speed limiters while clamping wait to `[1 s, 14 days]`.
- For production multi-bucket atomic Redis Lua (`take_all_or_none.lua`) and complete **Go + Rust** FloodWait/Webhook/AIMD implementations, see [`floodwait_go_and_rust_implementations.md`](floodwait_go_and_rust_implementations.md).

---

## 8. Self-Hosted Local Bot API Server (`tdlib/telegram-bot-api`) Production Guide

`api.telegram.org` runs the **exact same C++ `telegram-bot-api` binary** behind **Nginx** for TLS termination and file serving (`tdlib/telegram-bot-api#236`). If you do not need `> 50 MB` uploads, `> 20 MB` downloads, `> 100` webhook connections, HTTP internal webhooks, or lower DC-local RTT, prefer `api.telegram.org` (`#449`).

### 8.1 Verified CLI Flags (`telegram-bot-api/telegram-bot-api.cpp`)

| Flag | Purpose | Production Tuning Notes |
| :--- | :--- | :--- |
| `--api-id` / `--api-hash` | Mandatory Telegram API credentials (or `TELEGRAM_API_ID` / `TELEGRAM_API_HASH`) | Obtain at `https://my.telegram.org`. |
| `--local` | Enables local-mode extensions | Unlimited download, `2,000 MB` upload, `file://` URI uploads, HTTP webhook URLs, any port/local IP, `max_webhook_connections` up to `100,000`, absolute local `file_path` on `getFile`. |
| `-p, --http-port` | HTTP listening port (default `8081`) | Bind privately with `--http-ip-address 127.0.0.1`; front with Nginx for HTTPS. |
| `-s, --http-stat-port` | HTTP runtime statistics endpoint | Bind privately via `--http-stat-ip-address 127.0.0.1`. Scrape for Prometheus/alerts. |
| `--filter <rem>/<mod>` | Allow only bots where `bot_user_id % mod == rem` (`rem < mod`) | **Horizontal sharding primitive** for multi-core / multi-node bot factories (`0/8`..`7/8`). |
| `--max-webhook-connections` | Default max simultaneous webhook connections per bot | Override per bot via `setWebhook(max_connections=...)` up to `100,000` in `--local`. |
| `-c, --max-connections` | Sets `RLIMIT_NOFILE` (max open file descriptors) | Prevents `Bad Request: bad webhook: Failed to create a socket` (`#601`). Also raise OS `LimitNOFILE` in systemd/Docker! |
| `--cpu-affinity` / `--main-thread-affinity` | 64-bit CPU mask for process / single main event-loop thread | Pin each `--filter i/N` shard to its own dedicated physical core. |
| `-d, --dir` | Persistent working directory (one subdir per bot user ID) | Store on fast NVMe SSD; **required** for zero-loss migration. |
| `-f, --files-dir` / `-t, --temp-dir` | Auxiliary files & HTTP temp upload directories | Isolate temp/media storage to avoid filling root filesystem. |
| `--proxy http://host:port` | Outgoing HTTP proxy for webhook deliveries | Useful in egress-controlled VPC topologies. |
| `-l, --log` / `--log-max-file-size` | Log file path and auto-rotation byte threshold | Always configure rotation on high-traffic instances. |
| `-v, --verbosity` / `--memory-verbosity` | Disk verbosity & ring-buffer memory verbosity (default `3`) | Use `-v3` temporarily to diagnose slow requests (`[total flood:...]`, `Session:` wait states, `#254`). |
| `-u, --username` / `-g, --groupname` | Drop privileges after raising `RLIMIT_NOFILE` | Always run unprivileged in production. |

### 8.2 Multi-Core Sharding & Single-Bot Rule
- Each `telegram-bot-api` process runs **1 main event-loop thread**. For multi-bot platforms (hundreds/thousands of sub-bots), launch `N` processes with `--filter 0/N` .. `--filter (N-1)/N` and route `/bot<id>:<token>/...` in Nginx by `<id> % N`.
- **Single-Bot Uniqueness Invariant:** **Never** log the same bot token into two Bot API servers simultaneously — update delivery becomes non-deterministic and updates are dropped.
- **DC Proximity:** Check which Telegram DC (`DC1`–`DC5`) hosts your bot and deploy your local Bot API server in the nearest region (cuts `200 ms+` cross-region RTT to single-digit ms, `#237`).

### 8.3 Zero-Update-Loss Server Migration Runbook
- **Cloud `api.telegram.org` → Local Server:** Call `logOut` on `api.telegram.org`, then switch endpoint immediately. *(You cannot return to cloud `api.telegram.org` for 10 minutes.)*
- **Local Server A → Local Server B (Zero Lost Updates):**
  1. Call `deleteWebhook` on Server A (prevents auto-relaunch on restart).
  2. Call `close` on Server A *(returns `429` if called within the first 10 minutes after launch)*.
  3. Move the bot's subdirectory `<working_dir>/<bot_user_id>/` from Server A to Server B.
  4. Start routing requests and call `setWebhook` on Server B.

### 8.4 Critical Observability Metrics (`--http-stat-port` & `getWebhookInfo`)
- `rss` / `rss_peak` & `buffer_memory` — detects upload/queue memory pressure early.
- `active_webhook_connections`, `active_requests`, `active_network_queries` — spikes indicate slow downstream webhook ACKs or upstream MTProto queuing.
- `response_count_ok` vs `response_count_error` — spike in error ratio signals `429` storm or broken template.
- `pending_update_count` (from `getWebhookInfo`) — tracks **inbound** updates waiting on Telegram to hit your webhook (**not** your outbound send queue). Also monitor `last_error_date`, `last_error_message`, and `last_synchronization_error_date`.

---

## 9. Connection, Payload & Memory Optimizations

1. **HTTP Keep-Alive & TLS Session Reuse:** Never create a new HTTP client per request. Use a single long-lived `reqwest::Client` / `aiohttp.ClientSession` / `undici.Pool` / `net/http.Transport` with explicit `pool_max_idle_per_host` sized to `~1.5× C` (your concurrency target), connect timeout (`3–5 s`), and response timeout (`15–30 s` for sends; longer for multipart uploads).
2. **Aggressive `allowed_updates` Filtering:** Subscribe strictly to the update types your bot handles. Omitting unnecessary `edited_message`, `channel_post`, or `chat_member` events eliminates massive JSON parsing and queue volume.
3. **Bot API 10.5 `callback_query_mode` Payload Reduction:** Call `setMySettings(callback_query_mode="auto")` or `"inline"` so high-volume inline-keyboard button presses deliver a compact `inline_message_id` instead of serializing massive full `Message` JSON objects on every click.
4. **Event-Driven Local/Redis Caching (`#237`):** `levlam` notes that unnecessary `getChat` / `getChatMember` / message-fetch storms are the #1 self-inflicted cause of `420 FLOOD_WAIT`. Cache chat metadata and admin/member statuses in Redis/SQLite with TTL, and invalidate on incoming `my_chat_member`, `chat_member`, and `400/403` errors.
5. **Batch Methods Over Single-Item Loops:** Use `deleteMessages` (up to 100 IDs), `copyMessages` (up to 100 IDs), `forwardMessages` (up to 100 IDs), and `sendMediaGroup` (2–10 items) / `<tg-slideshow>` (up to 50 media in 1 rich message) instead of spamming individual calls.

---

## 10. Pre-Production Chaos & Acceptance Tests

Run live integration checks strictly against Official Telegram Test DC (`/bot<TEST_TOKEN>/test/<METHOD>`) or an isolated staging bot, paired with deterministic pure-state unit tests on your rate-limiter/classifier (never intentionally flood Telegram production):

1. **Multi-worker cooldown race:** Two workers sharing one bot token receive `429 retry_after: 10` on Worker A — verify Worker B dispatches **zero** requests until `t + 10 s + jitter`.
2. **Monotonic deadline ordering:** Worker A receives `retry_after: 30`, then an in-flight response on Worker B arrives with `retry_after: 5` — verify shared deadline stays at `t + 30 s` (never shortened).
3. **Restart persistence:** Kill and restart worker processes mid-cooldown — verify resumed workers still honor Redis `not_before_ms`.
4. **Missing `retry_after`:** Return `429` with empty `parameters` — verify worker applies bounded fallback backoff instead of a `0 ms` spin loop.
5. **Lost response / timeout isolation:** Verify transport timeout errors flag `UncertainTimeout` in the delivery state machine instead of blindly resending duplicate messages.
6. **Per-chat WAR ordering:** Fire 10 simultaneous webhook POSTs for the same `chat_id` — verify sequential execution and zero lost session updates while distinct `chat_id`s run concurrently.
7. **Priority starvation test:** Enqueue 50,000 `P3` broadcast jobs, then inject a `P0` `pre_checkout_query` — verify `P0` dispatches in `< 100 ms`.
8. **Expiry cancellation:** Queue a job with `expires_at = now + 5 s`, trigger `retry_after: 15` — verify the job is discarded after cooldown without sending stale data.

---

## 11. Official Telegram-Native Flood Elimination Primitives (Bot API 10.5 — Strictly Zero Artificial Limits)

Per official Telegram guidance (`core.telegram.org/bots/faq`, `tdlib/td/td/telegram/net/NetQueryDelayer.cpp`, `grammy.dev/advanced/flood`, and `@levlam` on `tdlib/telegram-bot-api#1/#516/#523/#677`): **never invent synthetic per-chat rate limits, artificial sleeps, or arbitrary concurrency caps.** Always send requests at full speed (`0 ms`) and rely exclusively on **official Telegram Bot API primitives** plus pure reactive `parameters.retry_after` handling:

1. **Official `allow_paid_broadcast: true` (`core.telegram.org/bots/api#paid-broadcasts`, Bot API 7.11–10.5):**
   - Raises global multi-chat broadcast throughput from `~30 msg/s` up to **`1,000 msg/s`** (`0.1 Telegram Stars` per **successfully delivered** message above the free `30 msg/s`).
   - Supported across `sendMessage`, `copyMessage`, `sendPhoto`, `sendVideo`, `sendAnimation`, `sendAudio`, `sendDocument`, `sendPaidMedia`, `sendSticker`, `sendVideoNote`, `sendVoice`, `sendLocation`, `sendVenue`, `sendContact`, `sendPoll`, `sendDice`, `sendInvoice`, `sendGame`, and `sendMediaGroup`.
   - **Official Eligibility Note:** Bot API spec (`core.telegram.org/bots/api#paid-broadcasts`) states `>= 10,000 Stars` balance; `core.telegram.org/bots/faq` cites `>= 100,000 Stars` + `>= 100,000` MAU (verify live eligibility in `@BotFather`).
   - **Scope Truth:** Accelerates global fan-out across distinct users/chats; it does **not** bypass the `~20 msg/min` ceiling inside a single group chat (`@levlam` `#516`, `#523`).
2. **Official `@BotSupport` Limit Increases (`tdlib/telegram-bot-api#1`):**
   - Bots granted higher server-side limits by `@BotSupport` retain those limits transparently on both cloud `api.telegram.org` and self-hosted Local Bot API servers (`@levlam` confirmed limits live strictly server-side on Telegram DCs).
3. **Official Ephemeral Replies (`ephemeral_message_parameters`, Bot API 10.3–10.5, July–Nov 2026):**
   - Send private ephemeral responses inside public groups visible **only** to the triggering user via `ephemeral_message_parameters: { callback_query_id }` (or `{ receiver_user_id }` when the bot is a chat admin) + optional `replace_callback_query_message: true`, and update them via `editEphemeralMessageText` / `editEphemeralMessageMedia` / `editEphemeralMessageCaption` / `editEphemeralMessageReplyMarkup`.
   - Keeps public group timelines clean and reduces unnecessary group-wide sends while respecting the 15-second ephemeral reply window (`ReplyParameters.ephemeral_message_id`).
4. **Official Multi-Item Batching & Streaming Methods (Cutting API Call Count 10×–100×):**
   - **`deleteMessages(chat_id, message_ids[1..100])`:** Purge raids/spam in 1 request instead of 50–100 separate `deleteMessage` calls.
   - **`copyMessages` / `forwardMessages` (`1..100` strictly ascending IDs)** & **`sendMediaGroup` (`2..10` items)** / **`sendRichMessage` `<tg-slideshow>` (`<= 50` media):** Deliver albums and multi-message copies in a single call.
   - **`sendMessageDraft` / `sendRichMessageDraft` (Bot API 9.3–10.5):** Official streaming primitive so live output never burns `editMessageText` send quota (`@levlam` `#523` explicitly confirmed editing a message counts identically to sending a new message).
   - **Direct Webhook HTTP `200 OK` Response (`Making requests when getting updates`):** Return `{"method":"deleteMessage",...}` or `{"method":"answerCallbackQuery",...}` directly in the webhook response body for 0-RTT execution.
5. **Pure Reactive `ResponseParameters.retry_after` & `migrate_to_chat_id` (Zero Synthetic Caps):**
   - Send interactive commands and group replies immediately at `0 ms` with **zero** artificial delays or invented caps ("useless and harmful" per Telegram).
   - When Telegram itself returns HTTP `429`, read the exact integer `parameters.retry_after` computed by TDLib's `NetQueryDelayer.cpp` (`clamp(sec, 1, 14 days)`) and honor that exact window strictly isolated per `(bot_hash, bare_chat_id)` — hitting `429` does not ban a bot; ignoring `retry_after` does.
   - When Telegram returns `400` with `parameters.migrate_to_chat_id`, atomically update the stored `chat_id` (`i64`) and retry once on the new supergroup ID.
6. **Log Severity Hygiene (`429` ≠ Fatal Server `ERROR`):**
   - Log reactive Telegram `429` deferrals and per-chat cooldown windows at `WARN` (or `DEBUG` for bulk shedding) with explicit `bot_id` and `chat_id` fields so telemetry cleanly separates rate-limit backpressure from genuine `400/401/403/5xx` errors.
