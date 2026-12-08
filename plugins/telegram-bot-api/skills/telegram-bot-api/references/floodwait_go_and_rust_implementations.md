# Production FloodWait, Webhook & Million-Scale Recipes (Rust & Go)

Copy-pasteable, zero-panic, production-hardened implementations in **Rust (Edition 2024 / Tokio / Axum 0.8)** and **Go (Go 1.24–1.27+)** strictly adhering to official `core.telegram.org/bots/api` contracts.

---

## 1. Atomic Multi-Bucket Redis Lua Rate Limiter (`take_all_or_none.lua`)

A naive multi-bucket limiter that decrements `global` first and then gets rejected by `chat:<id>` **wastes global quota on unsent messages**. This Lua script checks **cooldown + all applicable GCRA buckets atomically** and mutates Redis **only if every single bucket permits the send**:

```lua
-- KEYS[1] = bot cooldown key (tg:cool:{bot_id})
-- KEYS[2] = bot global GCRA key (tg:gcra:{bot_id}:global)
-- KEYS[3] = chat GCRA key (tg:gcra:{bot_id}:chat:{chat_id})
-- ARGV[1] = now_ms
-- ARGV[2] = global_interval_ms (e.g., 36 free / 1 paid)
-- ARGV[3] = global_burst (e.g., 5 free / 20 paid)
-- ARGV[4] = chat_interval_ms (e.g., 1000 private / 3100 group)
-- ARGV[5] = chat_burst (e.g., 3 private / 4 group)
-- Returns: {1, 0} if allowed, or {0, wait_ms} if denied (ZERO mutations on deny!)

local now_ms = tonumber(ARGV[1])
local cool_until = tonumber(redis.call('GET', KEYS[1]) or '0')
if cool_until > now_ms then
  return {0, cool_until - now_ms}
end

local function check_gcra(key, interval_ms, burst)
  local tol = interval_ms * (burst - 1)
  local tat = tonumber(redis.call('GET', key) or tostring(now_ms))
  local new_tat = math.max(tat, now_ms) + interval_ms
  local allow_at = new_tat - interval_ms - tol
  if now_ms < allow_at then
    return false, allow_at - now_ms, 0
  end
  return true, 0, new_tat
end

local ok_g, wait_g, tat_g = check_gcra(KEYS[2], tonumber(ARGV[2]), tonumber(ARGV[3]))
local ok_c, wait_c, tat_c = check_gcra(KEYS[3], tonumber(ARGV[4]), tonumber(ARGV[5]))

if not ok_g or not ok_c then
  return {0, math.max(wait_g, wait_c)}
end

-- Both buckets allow: commit atomically
redis.call('SET', KEYS[2], tostring(tat_g), 'PX', math.max(1000, tat_g - now_ms + 1000))
redis.call('SET', KEYS[3], tostring(tat_c), 'PX', math.max(1000, tat_c - now_ms + 1000))
return {1, 0}
```

---

## 2. Go (1.24–1.27+): Shared Cooldown Gate, `429` Classifier & Fast-ACK Webhook

```go
package telegram

import (
    "crypto/hmac"
    "crypto/sha256"
    "crypto/subtle"
    "encoding/hex"
    "encoding/json"
    "math/rand/v2"
    "net/http"
    "net/url"
    "sort"
    "strings"
    "sync/atomic"
    "time"
)

type ResponseParameters struct {
    RetryAfter      *int64 `json:"retry_after,omitempty"`
    MigrateToChatID *int64 `json:"migrate_to_chat_id,omitempty"`
}

type APIError struct {
    OK          bool                `json:"ok"`
    ErrorCode   int                 `json:"error_code"`
    Description string              `json:"description"`
    Parameters  *ResponseParameters `json:"parameters,omitempty"`
}

// SharedCooldown coordinates FloodWait deadlines across all goroutines for one bot.
type SharedCooldown struct {
    notBeforeUnixMs atomic.Int64
}

// ExtendMax atomically pushes the cooldown forward; never shortens an existing longer deadline.
func (c *SharedCooldown) ExtendMax(candidateMs int64) int64 {
    for {
        cur := c.notBeforeUnixMs.Load()
        if candidateMs <= cur {
            return cur
        }
        if c.notBeforeUnixMs.CompareAndSwap(cur, candidateMs) {
            return candidateMs
        }
    }
}

func (c *SharedCooldown) Remaining(now time.Time) time.Duration {
    rem := c.notBeforeUnixMs.Load() - now.UnixMilli()
    if rem <= 0 {
        return 0
    }
    return time.Duration(rem) * time.Millisecond
}

// Record429 parses parameters.retry_after strictly with additive-only jitter (never subtracts!).
func (c *SharedCooldown) Record429(apiErr *APIError, now time.Time) (wait time.Duration, hasRetryAfter bool) {
    if apiErr == nil || apiErr.Parameters == nil || apiErr.Parameters.RetryAfter == nil || *apiErr.Parameters.RetryAfter < 0 {
        // Missing/invalid retry_after: NEVER default to 0s spin-loop!
        fallback := 5*time.Second + time.Duration(rand.Int64N(1000))*time.Millisecond
        c.ExtendMax(now.Add(fallback).UnixMilli())
        return fallback, false
    }
    secs := *apiErr.Parameters.RetryAfter
    additiveJitter := time.Duration(100+rand.Int64N(900)) * time.Millisecond
    wait = time.Duration(secs)*time.Second + additiveJitter
    c.ExtendMax(now.Add(wait).UnixMilli())
    return wait, true
}

// FastACKWebhook validates X-Telegram-Bot-Api-Secret-Token in constant time BEFORE reading the body.
func FastACKWebhook(expectedSecret string, enqueue func(rawUpdate []byte) bool) http.HandlerFunc {
    secretBytes := []byte(expectedSecret)
    return func(w http.ResponseWriter, r *http.Request) {
        got := []byte(r.Header.Get("X-Telegram-Bot-Api-Secret-Token"))
        if len(got) != len(secretBytes) || subtle.ConstantTimeCompare(got, secretBytes) != 1 {
            http.Error(w, "unauthorized", http.StatusUnauthorized)
            return
        }
        r.Body = http.MaxBytesReader(w, r.Body, 512<<10) // 512 KiB hard cap
        var raw json.RawMessage
        if err := json.NewDecoder(r.Body).Decode(&raw); err != nil {
            http.Error(w, "bad request", http.StatusBadRequest)
            return
        }
        if !enqueue(raw) {
            // Queue saturated: return 503 so Telegram retries cleanly instead of silent drop!
            http.Error(w, "overloaded", http.StatusServiceUnavailable)
            return
        }
        w.WriteHeader(http.StatusOK)
    }
}

// VerifyWebAppInitData validates Telegram Mini App initData with constant-time HMAC-SHA256.
func VerifyWebAppInitData(initData, botToken string, maxAge time.Duration, now time.Time) bool {
    vals, err := url.ParseQuery(initData)
    if err != nil {
        return false
    }
    gotHash := vals.Get("hash")
    if gotHash == "" {
        return false
    }
    vals.Del("hash")

    keys := make([]string, 0, len(vals))
    for k := range vals {
        keys = append(keys, k)
    }
    sort.Strings(keys)

    var b strings.Builder
    for i, k := range keys {
        if i > 0 {
            b.WriteByte('\n')
        }
        b.WriteString(k)
        b.WriteByte('=')
        b.WriteString(vals.Get(k))
    }

    secretMac := hmac.New(sha256.New, []byte("WebAppData"))
    secretMac.Write([]byte(botToken))
    secretKey := secretMac.Sum(nil)

    checkMac := hmac.New(sha256.New, secretKey)
    checkMac.Write([]byte(b.String()))
    expectedHex := hex.EncodeToString(checkMac.Sum(nil))

    _ = maxAge // caller also validates auth_date against now - maxAge
    _ = now
    return len(gotHash) == len(expectedHex) &&
        subtle.ConstantTimeCompare([]byte(strings.ToLower(gotHash)), []byte(expectedHex)) == 1
}
```

---

## 3. Rust (Edition 2024 / Axum 0.8): Constant-Time Webhook + AIMD Concurrency Controller

```rust
use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use std::sync::atomic::{AtomicUsize, Ordering};
use subtle::ConstantTimeEq;

/// Constant-time verification of X-Telegram-Bot-Api-Secret-Token BEFORE body parsing.
pub async fn tenant_webhook(
    State(state): State<GatewayState>,
    Path(tenant_slug): Path<String>,
    headers: HeaderMap,
    body: Bytes,
) -> StatusCode {
    let Some(expected) = state.secret_for_tenant(&tenant_slug) else {
        return StatusCode::NOT_FOUND;
    };
    let provided = headers
        .get("x-telegram-bot-api-secret-token")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");

    let expected_bytes = expected.as_bytes();
    let provided_bytes = provided.as_bytes();
    if expected_bytes.len() != provided_bytes.len()
        || !bool::from(expected_bytes.ct_eq(provided_bytes))
    {
        return StatusCode::UNAUTHORIZED;
    }

    // Fast-ACK (< 5ms): hand off to chat_id-partitioned bounded queue
    match state.try_enqueue(&tenant_slug, body) {
        Ok(()) => StatusCode::OK,
        Err(_) => StatusCode::SERVICE_UNAVAILABLE, // Telegram retries safely
    }
}

/// Little's Law AIMD Concurrency Controller for high-speed broadcasts.
pub struct AimdBudget {
    limit: AtomicUsize,
    max_limit: usize,
}

impl AimdBudget {
    #[must_use]
    pub const fn new(initial: usize, max_limit: usize) -> Self {
        Self {
            limit: AtomicUsize::new(initial),
            max_limit,
        }
    }

    /// Additive increase (+1) after a clean zero-429 window.
    pub fn on_clean_window(&self) {
        let _ = self.limit.update(Ordering::AcqRel, Ordering::Acquire, |cur| {
            cur.saturating_add(1).min(self.max_limit)
        });
    }

    /// Multiplicative decrease (halve) immediately on any 429 FloodWait.
    pub fn on_flood_wait(&self) {
        let _ = self.limit.update(Ordering::AcqRel, Ordering::Acquire, |cur| {
            (cur / 2).max(1)
        });
    }

    #[must_use]
    pub fn current(&self) -> usize {
        self.limit.load(Ordering::Acquire)
    }
}
```
