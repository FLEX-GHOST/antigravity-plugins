# Priority-Tiered Dual-Scope GCRA Pacing & Coalesced Callback Panel Edit Engine

Production outbound traffic shaping, thundering-herd-free `429` recovery, single-flight interactive panel edit coalescing, and token-safe HTTP pool engineering for high-throughput single-bot and multi-tenant Telegram deployments.

---

## 1. Two-Tier Priority Bulkhead GCRA (Generic Cell Rate Algorithm)

Telegram enforces simultaneous rate limits on every bot token:
- **Per-group / supergroup:** ~`20 messages/minute` (~`1 msg / 3,000 ms` sustained, ~`19–20` burst window)
- **Per-private chat:** ~`1 message/second` (`~5–6` short burst)
- **Global per-bot:** ~`30 messages/second` (free tier)

A naive flat rate limiter allows noisy background/bulk traffic (games, automated announcements, rapid replies) to consume all 20/min slots in a busy group, starving critical admin moderation commands or button responses behind a 30-second FloodWait.

### 1.1 Asymmetric Burst-Headroom Bulkhead Parameters

Model each `(bot_hash, bare_chat_id)` and `(bot_hash)` with a **GCRA Theoretical Arrival Time (`TAT`)** and assign two outbound priority tiers sharing the same emission interval (`T`) while enforcing **asymmetric burst tolerance (`τ`)**:

| Scope | Emission Interval (`T`) | `Interactive` Burst Tolerance (`τ`) | `Background` Burst Tolerance (`τ`) | Reserved Interactive Headroom |
| :--- | :---: | :---: | :---: | :--- |
| **Group / Supergroup** | `3,050 ms` | `54,900 ms` (~19 instant sends) | `42,700 ms` (~15 instant sends) | **4 instant slots permanently reserved** for `Interactive` |
| **Private Chat** | `1,050 ms` | `5,250 ms` (~6 instant sends) | `3,150 ms` (~4 instant sends) | **2 instant slots permanently reserved** for `Interactive` |
| **Global Per-Bot** | `36 ms` (~27.7/s) | `900 ms` (~26 instant sends) | `900 ms` (shed at `max_wait`) | `max_wait` cap: `6,500 ms` (`Interactive`) vs `3,100 ms` (`Background`) |

### 1.2 Why This Eliminates Both 429s AND Admin Starvation

1. **Zero Local Latency Under Normal Load:** Because GCRA permits burst sends up to `τ` with `0 ms` artificial sleep, normal interactive messages fire immediately instead of artificially delaying every message by 3 seconds.
2. **Pre-Flight Headroom Shedding (`has_background_headroom`):** Low-priority background features inspect `chat_flood_until`, `chat_gcra_tat`, and `bot_global_gcra_tat` **before** running expensive DB queries or media rendering; if the projected wait exceeds `MAX_BACKGROUND_WAIT` (`3,100 ms`), shed early at zero cost.
3. **Anti-Thundering-Herd `429` TAT Push:** When Telegram returns HTTP `429` with `parameters.retry_after`:
   - Set `chat_flood_until[key] = max(existing, now + clamp(retry_after, 1, 60) + 150ms)` (additive jitter only).
   - **CRITICAL:** Simultaneously advance `chat_gcra_tat[key] = max(existing, flood_deadline + normal_burst_tol)`!
   - **Why:** If 12 queued tasks simply slept until `flood_deadline`, all 12 would wake at the exact same millisecond and immediately trigger a cascading second `429`. Pushing `TAT` to `flood_deadline + normal_burst_tol` forces every caller reserving a slot after the `429` to stagger out cleanly **one emission interval (`3,050 ms`) apart**!
4. **Non-Amplifying 429 Handling:**
   - For `Background` priority OR `retry_after > 5s`: record the cooldown and return the structured `429` response immediately (do NOT sleep inside the handler or amplify load).
   - For short `Interactive` `429` (`retry_after <= 5s`): reserve **one** staggered slot via `reserve_outbound_send_slot(...)` and retry once — never retry in an unbounded loop.

### 1.3 Reference Zero-Panic Rust Implementation

```rust
use ahash::RandomState;
use dashmap::DashMap;
use std::hash::{BuildHasher, Hash, Hasher};
use std::sync::OnceLock;
use std::time::{Duration, Instant};

const GROUP_INTERVAL: Duration = Duration::from_millis(3_050);
const GROUP_INTERACTIVE_BURST: Duration = Duration::from_millis(54_900);
const GROUP_BACKGROUND_BURST: Duration = Duration::from_millis(42_700); // Reserves 4 instant slots
const PRIVATE_INTERVAL: Duration = Duration::from_millis(1_050);
const PRIVATE_INTERACTIVE_BURST: Duration = Duration::from_millis(5_250);
const PRIVATE_BACKGROUND_BURST: Duration = Duration::from_millis(3_150);
const GLOBAL_INTERVAL: Duration = Duration::from_millis(36);
const GLOBAL_BURST: Duration = Duration::from_millis(900);
const MAX_INTERACTIVE_WAIT: Duration = Duration::from_millis(6_500);
const MAX_BACKGROUND_WAIT: Duration = Duration::from_millis(3_100);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OutboundPriority {
    Interactive,
    Background,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SendSlot {
    Ready,
    Wait(Duration),
    Shed { retry_after_secs: u64 },
}

pub struct DualScopeGcra {
    hasher: RandomState,
    chat_flood_until: DashMap<(u64, i64), Instant, RandomState>,
    chat_gcra_tat: DashMap<(u64, i64), Instant, RandomState>,
    bot_global_tat: DashMap<u64, Instant, RandomState>,
}

impl DualScopeGcra {
    pub fn new() -> Self {
        let h = RandomState::new();
        Self {
            hasher: h.clone(),
            chat_flood_until: DashMap::with_hasher_and_shard_amount(h.clone(), 8),
            chat_gcra_tat: DashMap::with_hasher_and_shard_amount(h.clone(), 8),
            bot_global_tat: DashMap::with_hasher_and_shard_amount(h, 8),
        }
    }

    pub fn bot_hash(&self, bot_numeric_id: &str) -> u64 {
        let mut h = self.hasher.build_hasher();
        bot_numeric_id.hash(&mut h);
        h.finish()
    }

    fn params(is_group: bool, priority: OutboundPriority) -> (Duration, Duration) {
        match (is_group, priority) {
            (true, OutboundPriority::Interactive) => (GROUP_INTERVAL, GROUP_INTERACTIVE_BURST),
            (true, OutboundPriority::Background) => (GROUP_INTERVAL, GROUP_BACKGROUND_BURST),
            (false, OutboundPriority::Interactive) => (PRIVATE_INTERVAL, PRIVATE_INTERACTIVE_BURST),
            (false, OutboundPriority::Background) => (PRIVATE_INTERVAL, PRIVATE_BACKGROUND_BURST),
        }
    }

    /// Record Telegram HTTP 429 and push TAT forward so waiters stagger out 1 emission interval apart.
    pub fn record_429(&self, bot_hash: u64, bare_chat_id: i64, is_group: bool, retry_after_secs: u64) {
        let now = Instant::now();
        let deadline = now + Duration::from_secs(retry_after_secs.clamp(1, 60)) + Duration::from_millis(150);
        let key = (bot_hash, bare_chat_id);

        self.chat_flood_until
            .entry(key)
            .and_modify(|cur| { if deadline > *cur { *cur = deadline; } })
            .or_insert(deadline);

        let (_, normal_burst) = Self::params(is_group, OutboundPriority::Interactive);
        let min_tat = deadline + normal_burst;
        self.chat_gcra_tat
            .entry(key)
            .and_modify(|cur| { if min_tat > *cur { *cur = min_tat; } })
            .or_insert(min_tat);
    }

    pub fn reserve(
        &self,
        bot_hash: u64,
        is_group: bool,
        bare_chat_id: i64,
        priority: OutboundPriority,
    ) -> SendSlot {
        let now = Instant::now();
        let (interval, burst) = Self::params(is_group, priority);
        let max_wait = match priority {
            OutboundPriority::Interactive => MAX_INTERACTIVE_WAIT,
            OutboundPriority::Background => MAX_BACKGROUND_WAIT,
        };
        let key = (bot_hash, bare_chat_id);

        let flood_deadline = self.chat_flood_until.get(&key).and_then(|v| {
            let dl = *v;
            (dl > now).then_some(dl)
        });
        if priority == OutboundPriority::Background {
            if let Some(dl) = flood_deadline {
                let rem = dl.saturating_duration_since(now);
                if rem > max_wait {
                    return SendSlot::Shed { retry_after_secs: rem.as_secs().max(1) };
                }
            }
        }

        // 1. Per-chat GCRA reservation
        let chat_wait = {
            let mut entry = self.chat_gcra_tat.entry(key).or_insert(now);
            let mut base = (*entry).max(now);
            if let Some(dl) = flood_deadline {
                let (_, normal_burst) = Self::params(is_group, OutboundPriority::Interactive);
                let min_base = dl + normal_burst;
                if base < min_base {
                    base = min_base;
                }
            }
            let send_at = base.checked_sub(burst).map_or(now, |t| t.max(now));
            let wait = send_at.saturating_duration_since(now);
            if wait > max_wait {
                return SendSlot::Shed { retry_after_secs: wait.as_secs().max(1) };
            }
            *entry = base + interval;
            wait
        };

        // 2. Per-bot global GCRA reservation
        let global_wait = {
            let mut entry = self.bot_global_tat.entry(bot_hash).or_insert(now);
            let base = (*entry).max(now);
            let send_at = base.checked_sub(GLOBAL_BURST).map_or(now, |t| t.max(now));
            let wait = send_at.saturating_duration_since(now);
            if wait > max_wait {
                return SendSlot::Shed { retry_after_secs: wait.as_secs().max(1) };
            }
            *entry = base + GLOBAL_INTERVAL;
            wait
        };

        let total = chat_wait.max(global_wait);
        if total.is_zero() { SendSlot::Ready } else { SendSlot::Wait(total) }
    }
}
```

### 1.4 Which Bot API Methods Must Be Paced?

Apply dual-scope GCRA pacing to all message-producing and message-mutating endpoints:
- `sendMessage`, `sendPhoto`, `sendVideo`, `sendAudio`, `sendDocument`, `sendAnimation`, `sendVoice`, `sendVideoNote`, `sendSticker`, `sendMediaGroup`, `sendLocation`, `sendVenue`, `sendContact`, `sendPoll`, `sendDice`, `sendRichMessage`, `copyMessage`, `copyMessages`, `forwardMessage`, `forwardMessages`, `editMessageText`, `editMessageCaption`, `editMessageReplyMarkup`, `editMessageMedia`.
- **Do NOT pace** read/ack/moderation endpoints (`answerCallbackQuery`, `answerPreCheckoutQuery`, `deleteMessage`, `banChatMember`, `getChatMember`) behind the 20/min group message bucket — `answerCallbackQuery` has an independent tight 10-second UX deadline.

---

## 2. Single-Flight, Revision-Ordered Callback Panel Edit Coalescer

When users tap inline keyboard buttons rapidly (e.g., toggling 8 settings switches in 1.5 seconds or paging a menu):
- Naive bots send 8 concurrent `editMessageText` / `editMessageReplyMarkup` HTTP requests.
- Requests arrive at Telegram out of order (rendering stale UI state), waste per-chat `20/min` quota, and trigger immediate `429 Too Many Requests`.

### 2.1 Architecture of the Coalesced `PanelEditSlot`

Key every interactive message panel by `(bot_hash: u64, bare_chat_id: i64, item_key: i64)` (where `item_key = msg_id` for regular messages or `-ephemeral_id` for ephemeral messages):

```text
Rapid Taps (rev 1, 2, 3, 4)
          │
          ▼
   PanelEditSlot[key]
   ├── in_flight: bool        ──► Only ONE HTTP edit in flight per panel at any instant
   ├── last_revision: u64     ──► Drops stale renders (edit.revision < last_revision)
   ├── pending: Option<Edit>  ──► Latest unsent state overwrites intermediate drafts
   └── Smart Merge Rule       ──► Markup-only edit preserves pending full text+markup edit!
```

### 2.2 Five Mandatory Panel Coalescing Invariants

1. **Monotonic Revision Ordering:** Assign an incrementing `revision: u64` per panel state change. Reject any incoming edit with `revision > 0 && revision < slot.last_revision`.
2. **Smart Pending Merge (`merge_pending_panel_edit`):**
   - If a full edit (`editMessageText`) is queued in `pending` and a markup-only edit (`editMessageReplyMarkup`) arrives next, do **NOT** overwrite the full edit! Instead, copy the incoming `reply_markup` onto the pending full edit and advance `revision = max(prev, incoming)`.
   - Apply the exact same rule in reverse when re-queueing a `429`-failed full edit behind a newer markup-only edit (`requeue_failed_panel_edit`).
3. **`25 ms` Micro-Coalescing Window:** After an in-flight edit completes and another `pending` edit is waiting, wait `25 ms` before draining so back-to-back button bursts collapse into a single final Telegram API call.
4. **RAII `SlotReleaseGuard`:** Wrap the drainer task in a `Drop` guard that removes `panel_key` from `PANEL_EDIT_SLOTS` if the task panics or is cancelled — otherwise `in_flight` stays permanently `true` and the panel freezes forever.
5. **Bounded Deferred `429` Retries + Benign Error Suppression:**
   - On `429`, call `record_429(...)`, re-queue the edit via `requeue_failed_panel_edit`, and retry after `clamp(retry_after, 1, 60) + 200ms` (max `4` deferred attempts).
   - Silently suppress HTTP 400 `"message is not modified"` (benign idempotent state) — never log it as a warning or error.

---

## 3. Outbound HTTP Pool Tuning & Recursive Token Redaction

### 3.1 HTTP/1.1 Keep-Alive Pool vs Single-Socket HTTP/2 HOL Blocking

- Against a **local Bot API server** (`http://127.0.0.1:8081`, `< 0.3 ms` loopback) or high-concurrency multi-tenant cloud bursts where packet loss can stall an entire single multiplexed HTTP/2 TCP connection (**TCP Head-of-Line Blocking**), a shared HTTP/1.1 connection pool with `TCP_NODELAY` often yields superior p99 tail latency:
  - `http1_only()` (when benchmarking proves H2 HOL stalls under high concurrency or against HTTP/1.1 local `telegram-bot-api`)
  - `tcp_nodelay(true)`
  - `pool_max_idle_per_host(256)`
  - `pool_idle_timeout(Duration::from_secs(180))` (keeps TLS sockets warm across idle gaps so first-message latency stays low!)
  - `tcp_keepalive(Duration::from_secs(15))`
  - `connect_timeout(Duration::from_secs(3))`
  - `timeout(Duration::from_secs(12))`
- **Always share ONE global HTTP client** across all tenant bots — never instantiate a client per bot or per request.
- Support transparent local Bot API loopback via a single boot-time env var (`LOCAL_BOT_API_URL`, defaulting to `https://api.telegram.org`) inside `telegram_api_url(token, method)` and `telegram_file_url(token, file_path)`.

### 3.2 Mandatory Error-Chain Bot Token Redaction (`sanitize_token_from_text`)

HTTP client libraries (such as `reqwest::Error`, Go `url.Error`, `httpx`/`aiohttp` exceptions) embed the **full request URL** — including `/bot<id>:<secret>/method` — inside error messages and nested `.source()` causes! Logging `%err` directly leaks bot tokens into journald/Datadog/Sentry!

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
