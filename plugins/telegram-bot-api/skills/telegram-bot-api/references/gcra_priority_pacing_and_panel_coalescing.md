# Reactive Zero-Synthetic-Cap 429 Control, 0ms Callback Panel Coalescing & HTTP Pool Tuning

Exa-verified production outbound execution, strict per-chat `429` isolation, `0 ms` single-flight callback panel edit coalescing, concurrent `answerCallbackQuery` unlocking (`tdlib/telegram-bot-api#636`), and `api.telegram.org` `nginx` keep-alive pool engineering.

---

## 1. Zero-Synthetic-Cap Reactive 429 Architecture (Why Hardcoded Local Chat Caps Harm Production)

### 1.1 Verified Primary-Source Reality (`core.telegram.org` + `tdlib` + `levlam`)

Per official Telegram FAQ (`core.telegram.org/bots/faq`), TDLib maintainer clarifications (`tdlib/td#2592`, `#1062`, `#1331`, `#3034`; `tdlib/telegram-bot-api#648`, `#570`), and official bot framework guidance (`grammy.dev/advanced/flood`):

1. **Exact server-side limits are dynamic and unpublished:** The FAQ publishes high-level baselines (~1 msg/s per private chat, ~20 messages/min per group, ~30 msg/s for free bulk broadcasts, up to 1,000 msg/s with Paid Broadcasts), **not** an immutable method-by-method bucket specification.
2. **Sending & editing share per-chat limits:** `levlam` confirmed (`tdlib/td#2592`, `telegram-bot-api#648`) that `sendMessage`, `sendPhoto`, `editMessageText`, `editMessageCaption`, and `editMessageReplyMarkup` draw from the same per-chat messaging budget (`~20/min` in a group). `editMessageReplyMarkup` saves payload/CPU when text is unchanged, but is **NOT** a separate quota bypass.
3. **`answerCallbackQuery` has NO messaging quota:** `levlam` explicitly confirmed (`#648`, `#636`): *"You can call `answerCallbackQuery` without any limits, editing of the message in question is still subject to per chat limits."*
4. **Local artificial per-chat throttling is "useless and harmful":** Artificially delaying or shedding interactive/group requests locally to "guess" Telegram's dynamic bucket drops legitimate bursts while still requiring real `429` handling. Worse, pushing a local GCRA `TAT` to `flood_deadline + normal_burst` on a `35 s` Telegram `429` creates a **90-second self-inflicted blackout**!
5. **All flood limits are scoped — never pause the whole bot (`tdlib/td#1331`, `openclaw#219896`):** A `429` inside one busy supergroup MUST isolate **only `(bot_hash, bare_chat_id)`**, leaving every other group and private chat at `0 ms` full speed.
6. **Self-hosting Local Bot API Server does NOT lift server-side flood limits** (`tdlib/telegram-bot-api#570`).

### 1.2 Where Proactive Pacing DOES vs DOES NOT Belong

| Traffic Class | Policy | Rationale |
| :--- | :--- | :--- |
| **Interactive commands, group replies, panel edits** | **Zero synthetic local caps (`0 ms` immediate send)**; react strictly to REAL HTTP `429` `parameters.retry_after` per `(bot_hash, bare_chat_id)` | Zero fake local drops, zero artificial countdown toasts, full burst speed whenever Telegram permits it. |
| **During an ACTIVE real Telegram `429` on `(bot, chat)`** | `Interactive`: wait inline if `rem <= 4s`, otherwise return cleanly; `Background` chatter: yield cleanly (`0 ms`); `PanelEdit`: hold latest state and auto-flush at `retry_after + 120ms` | Honors Telegram's exact server deadline without amplifying load or jamming webhook workers for 30s+. |
| **Outbound mass broadcasts (`copyMessage` to 1,000–1,000,000 chats)** | **Proactive global token-bucket / GCRA** (`~28–30 msg/s` free, or AIMD capped under `1,000 msg/s` paid with hard Stars spend cap) | Intentional fan-out across thousands of distinct chats WILL deterministically hit the `30 msg/s` global broadcast ceiling if unpaced. |

### 1.3 Reference Zero-Synthetic-Cap Reactive Per-Chat Gate (Rust Edition 2024)

```rust
use ahash::RandomState;
use dashmap::DashMap;
use std::hash::{BuildHasher, Hash, Hasher};
use std::time::{Duration, Instant};

const MAX_REAL_FLOOD_INLINE_WAIT: Duration = Duration::from_secs(4);
const CHAT_FLOOD_MAX_ENTRIES: usize = 4_096;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OutboundPriority {
    Normal,
    BulkEntertainment,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SendSlot {
    Ready,
    Wait(Duration),
    Shed { retry_after_secs: u64 },
}

pub struct ReactiveFloodGate {
    hasher: RandomState,
    chat_flood_until: DashMap<(u64, i64), Instant, RandomState>,
}

impl ReactiveFloodGate {
    pub fn new() -> Self {
        let h = RandomState::new();
        Self {
            hasher: h.clone(),
            chat_flood_until: DashMap::with_hasher_and_shard_amount(h, 8),
        }
    }

    pub fn bot_hash(&self, bot_numeric_id: &str) -> u64 {
        let mut h = self.hasher.build_hasher();
        bot_numeric_id.hash(&mut h);
        h.finish()
    }

    /// Record ONLY a real server-side Telegram HTTP 429 retry_after deadline for one (bot, chat).
    /// Never extends other chats and never inflates synthetic GCRA TAT windows.
    pub fn record_real_429(&self, bot_hash: u64, bare_chat_id: i64, retry_after_secs: u64) {
        let now = Instant::now();
        let deadline = now + Duration::from_secs(retry_after_secs.clamp(1, 60)) + Duration::from_millis(100);
        let key = (bot_hash, bare_chat_id);
        if self.chat_flood_until.len() >= CHAT_FLOOD_MAX_ENTRIES && !self.chat_flood_until.contains_key(&key) {
            self.chat_flood_until.retain(|_, until| *until > now);
        }
        self.chat_flood_until
            .entry(key)
            .and_modify(|cur| {
                if deadline > *cur {
                    *cur = deadline;
                }
            })
            .or_insert(deadline);
    }

    pub fn flood_remaining(&self, bot_hash: u64, bare_chat_id: i64) -> Option<Duration> {
        let now = Instant::now();
        let key = (bot_hash, bare_chat_id);
        if let Some(entry) = self.chat_flood_until.get(&key) {
            if *entry > now {
                return Some(*entry - now);
            }
        } else {
            return None;
        }
        self.chat_flood_until.remove(&key);
        None
    }

    /// 0ms immediate pass whenever no real Telegram 429 is active for this exact (bot, chat).
    pub fn check_slot(&self, bot_hash: u64, bare_chat_id: i64, priority: OutboundPriority) -> SendSlot {
        if let Some(rem) = self.flood_remaining(bot_hash, bare_chat_id) {
            return match priority {
                OutboundPriority::Normal if rem <= MAX_REAL_FLOOD_INLINE_WAIT => SendSlot::Wait(rem),
                _ => SendSlot::Shed { retry_after_secs: rem.as_secs().max(1) },
            };
        }
        SendSlot::Ready
    }
}
```

### 1.4 Which Methods Use the Per-Chat Messaging Gate?

- Apply `ReactiveFloodGate` strictly to message creation/mutation endpoints (`sendMessage`, `sendPhoto`, `sendVideo`, `sendAudio`, `sendDocument`, `sendAnimation`, `sendVoice`, `sendVideoNote`, `sendSticker`, `sendMediaGroup`, `sendLocation`, `sendVenue`, `sendContact`, `sendPoll`, `sendDice`, `sendRichMessage`, `copyMessage`, `copyMessages`, `forwardMessage`, `forwardMessages`, `editMessageText`, `editMessageCaption`, `editMessageReplyMarkup`, `editMessageMedia`).
- **NEVER gate** `answerCallbackQuery`, `answerPreCheckoutQuery`, `deleteMessage`, `deleteMessages`, `banChatMember`, `unbanChatMember`, `restrictChatMember`, or `getChatMember` behind message-sending flood deadlines (`tdlib/td#1331`).

---

## 2. 0ms Single-Flight Callback Panel Coalescer & Concurrency Unlock (`#636`)

### 2.1 Critical Callback Query Concurrency Rule (`tdlib/telegram-bot-api#636`)

`levlam` confirmed an essential Bot API server behavior:
> *"Bot API server will not send multiple concurrent callback queries from the same user to webhook. Bot doesn't receive new queries, because it didn't answer the previous query."*

**Mandatory Pattern:**
- ALWAYS execute `answerCallbackQuery` **in parallel with** (`tokio::join!`) or **immediately before** `editMessage*` — NEVER sequentially after slow DB/HTTP work!
- NEVER show artificial countdown popups (`"wait 29s..."`) inside `answerCallbackQuery`; acknowledge cleanly (`cb.answer().send()`) so Telegram immediately stops the button spinner and delivers the user's very next click!

### 2.2 Architecture of the `0 ms` Coalesced `PanelEditSlot` + `PANEL_LAST_HASH`

Key every interactive message panel by `(bot_hash: u64, bare_chat_id: i64, item_key: i64)` (where `item_key = msg_id` for regular messages or `-ephemeral_id` for ephemeral messages):

```text
Rapid Taps (click 1, 2, 3, 4, 5)
          │
          ├──► PANEL_LAST_HASH[key] ──► Exact same payload hash after completion? Skip in 0.001ms (0 HTTP calls!)
          ▼
   PanelEditSlot[key]
   ├── in_flight: bool        ──► Only ONE HTTP edit in flight per panel at any instant (fires in 0ms!)
   ├── last_revision: u64     ──► Drops stale renders (edit.revision < last_revision)
   ├── last_sent_hash: u64    ──► Suppresses no-op trailing edits locally (0 wasted HTTP calls!)
   ├── pending: Option<Edit>  ──► Clicks 2..5 overwrite intermediate drafts -> flushed in 0ms as 1 single final HTTP edit!
   └── Smart Merge Rule       ──► Markup-only edit preserves pending full text+markup edit!
```

### 2.3 Six Mandatory Panel Coalescing Invariants

1. **Zero Artificial Coalescing Sleep (`0 ms` Drain):** Click #1 fires **immediately** (`0 ms`). Any clicks arriving while click #1's HTTP round-trip (~80–250 ms) is in flight naturally coalesce inside `slot.pending`. The instant click #1 returns, flush `slot.pending` **immediately (`0 ms`)** — never add an artificial `25 ms` sleep!
2. **Post-Completion `PANEL_LAST_HASH` Dedup:** Retain `(payload_hash, Instant)` per `panel_key` (bounded `4,096` entries, `10 min` TTL) after each successful edit. If a subsequent click produces the exact same JSON payload, skip the HTTP request locally in `0.001 ms` (zero wasted quota and zero `"message is not modified"` round-trips!).
3. **Lightweight `editMessageReplyMarkup` for Same-Screen Toggles:** When toggling checkboxes/switches on an already-rendered panel whose text does not change, call `editMessageReplyMarkup` (skips caption detection and unchanged text serialization), while remembering it still shares Telegram's per-chat edit budget.
4. **Monotonic Revision Ordering & Smart Pending Merge (`merge_pending_panel_edit`):**
   - Reject stale renders (`edit.revision > 0 && edit.revision < slot.last_revision`).
   - If a full edit (`editMessageText`) is queued in `pending` and a markup-only edit (`editMessageReplyMarkup`) arrives next, copy the incoming `reply_markup` onto the pending full edit instead of dropping the text update! Apply the same merge when re-queueing a `429`-failed edit (`requeue_failed_panel_edit`).
5. **RAII `SlotReleaseGuard`:** Wrap every in-flight edit and drainer task in a `Drop` guard that removes `panel_key` from `PANEL_EDIT_SLOTS` on panic/cancellation so a panel can never stay permanently locked.
6. **Silent Auto-Recovery on Real Telegram `429` + Benign Suppression:**
   - If Telegram returns a real HTTP `429`, call `record_real_429(...)`, re-queue the latest merged state, and silently flush it after `clamp(retry_after, 1, 60) + 120ms` (max `4` deferred attempts) with zero annoying user popups.
   - Silently suppress HTTP 400 `"message is not modified"` (never warn/error).

---

## 3. Outbound HTTP Pool Tuning (`api.telegram.org` `nginx` Keep-Alive Trap) & Token Redaction

### 3.1 HTTP/1.1 Keep-Alive Pool vs `api.telegram.org` (`nginx/1.30.7`) & `hyper#2136`

Cloud `https://api.telegram.org` terminates TLS behind **`nginx`** (default `keepalive_timeout` ~`65s–75s`). Setting a Rust `reqwest`/`hyper` HTTP/1.1 client's `pool_idle_timeout` to `90s` (default) or `180s` (`> nginx keepalive_timeout`) creates a classic stale-socket race (`hyperium/hyper#2136`): the client pulls an idle socket from the pool just as `nginx` sends `FIN`, failing requests with `IncompleteMessage: connection closed before message completed` or spurious timeouts!

| Deployment Target | Upstream Idle Timeout | Safe Client `pool_idle_timeout` | Recommended Pool Settings |
| :--- | :---: | :---: | :--- |
| **Cloud `https://api.telegram.org`** | `nginx` (~`65s–75s`) | **`50s–55s`** (strictly `< 60s`!) | `http1_only()`, `tcp_nodelay(true)`, `pool_max_idle_per_host(256)`, `tcp_keepalive(15s)`, `connect_timeout(3s)`, `timeout(12s)` |
| **Local `telegram-bot-api` (`127.0.0.1:8081`)** | C++ `IDLE_TIMEOUT = 500s` | **`120s–300s`** (strictly `< 500s`) | Same shared HTTP/1.1 pool (`< 0.3 ms` loopback RTT, eliminates H2 single-socket TCP HOL stalls) |

- **Always share ONE global HTTP client** across all tenant bots — never instantiate a client per bot or per request.
- Support transparent local Bot API loopback via a single boot-time env var (`LOCAL_BOT_API_URL`, defaulting to `https://api.telegram.org`) inside `telegram_api_url(token, method)` and `telegram_file_url(token, file_path)`.

### 3.2 Mandatory Error-Chain Bot Token Redaction (`sanitize_token_from_text`)

HTTP client libraries (`reqwest::Error`, Go `url.Error`, `httpx`/`aiohttp` exceptions) embed the **full request URL** — including `/bot<id>:<secret>/method` — inside error messages and nested `.source()` causes! Logging `%err` directly leaks bot tokens into journald/Datadog/Sentry!

Always wrap every HTTP error through a deterministic URL token redactor before logging:

```rust
pub fn sanitize_token_from_text(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut rest = input;
    while let Some(idx) = rest.find("/bot") {
        let after_bot = &rest[idx + 4..];
        let digits = after_bot.bytes().take_while(|b| b.is_ascii_digit()).count();
        if digits > 0 && after_bot.as_bytes().get(digits) == Some(&b':') {
            let after_colon = &after_bot[digits + 1..];
            let secret = after_colon
                .bytes()
                .take_while(|b| b.is_ascii_alphanumeric() || *b == b'_' || *b == b'-')
                .count();
            if secret > 0 {
                out.push_str(&rest[..idx + 4 + digits + 1]);
                out.push_str("<redacted>");
                rest = &after_colon[secret..];
                continue;
            }
        }
        out.push_str(&rest[..idx + 4]);
        rest = after_bot;
    }
    out.push_str(rest);
    out
}
```

- Walk the full `err.source()` chain through `sanitize_token_from_text`, emitting structured booleans (`timeout`, `connect`, `status`) with zero raw token bytes.
- Never log `bot_token = %token` in `429` warnings either — log only the numeric bot ID (`token.split(':').next()`) or hashed scope ID.
