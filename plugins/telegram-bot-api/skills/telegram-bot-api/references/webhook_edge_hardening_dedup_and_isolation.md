# Webhook Edge Hardening, Sovereign Multi-Tenant Isolation & Canonical Deduplication

Battle-tested edge networking, reverse-proxy/WAF survival, multi-tenant sovereign isolation, update deduplication, and safe moderation mechanics for production Telegram platforms.

---

## 1. Edge & Reverse-Proxy Survival (Cloudflare + Nginx + UDS Workers)

### 1.1 Cloudflare `Under Attack Mode` Compatibility (Scoped Custom WAF Rule)

Enabling Cloudflare **Under Attack Mode** challenges Telegram's webhook POSTs with JavaScript CAPTCHA (`403 Forbidden`), silently halting all bots.

**Production Fix (keeps origin IP hidden & avoids disabling WAF across the entire site):**
Prefer a **Cloudflare Custom WAF Rule** scoped strictly to `/webhook/` (rather than a broad IP Access **Allow** rule that bypasses WAF protections globally!):
- **Rule Expression:** `starts_with(http.request.uri.path, "/webhook/") and (ip.src in {149.154.160.0/20 91.108.4.0/22} or ip.src.asnum in {62041 44907})`
- **Action:** **Skip** (JS Challenge / Managed Challenge / Under Attack Mode).
- **Source Ranges vs. Operational ASNs:** `149.154.160.0/20` and `91.108.4.0/22` are Telegram's published webhook CIDR blocks (`core.telegram.org/bots/webhooks`, subject to change); **`AS62041`** & **`AS44907`** are operational RIPE NCC ASNs owned by `Telegram Messenger Inc` (not an official Telegram SLA). Neither replaces constant-time **`X-Telegram-Bot-Api-Secret-Token`** verification!

Verify live delivery immediately via:
```bash
curl -s "https://api.telegram.org/bot<TOKEN>/getWebhookInfo" | grep -o '"pending_update_count":[0-9]*'
# Healthy state: "pending_update_count":0 with no last_error_message
```

### 1.2 The Nginx `proxy_intercept_errors` Silent-Update-Loss Trap

When an Nginx virtual host serves both a Mini App / Web Dashboard and `/webhook/`, enabling global custom HTML error pages (`proxy_intercept_errors on; error_page 502 503 504 = /custom_error.html;`) **silently converts upstream `502`/`503`/`504` during rolling restarts into `200 OK` HTML pages** — tricking Telegram into thinking the update succeeded and permanently dropping user messages!

**Mandatory Nginx Isolation Pattern:**
```nginx
location @webhook_502 { return 502; }
location @webhook_503 { return 503; }
location @webhook_504 { return 504; }

location /webhook/ {
    proxy_intercept_errors off;          # CRITICAL: Never serve HTML 200 on upstream 5xx!
    error_page 502 =502 @webhook_502;
    error_page 503 =503 @webhook_503;
    error_page 504 =504 @webhook_504;
    proxy_pass http://webhook_upstream/webhook/;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_connect_timeout 3s;
    proxy_send_timeout 5s;
    proxy_read_timeout 10s;
}
```

### 1.3 High-Throughput Listener Topology & Panel Load Shedding

- **Multi-Worker UDS + `SO_REUSEPORT`:** Bind internal Unix Domain Socket workers (`/run/<service>/node_01..16.sock`) behind Nginx to eliminate TCP ephemeral source-port exhaustion on the single Nginx→localhost loopback hop and skip TCP loopback overhead (still consuming FDs and remaining single-host), paired with `SO_REUSEADDR`, `SO_REUSEPORT`, and high kernel accept backlog (`listen(262144)` matching `net.core.somaxconn`; tune `net.ipv4.tcp_max_syn_backlog` separately for incomplete SYNs).
- **Dedicated Tenant HTTP Port Probing & `AddrInUse` Auto-Migration:** When per-tenant Mini App / dashboard servers bind local ports, probe live OS availability with `TcpListener::bind` before allocation, and automatically migrate persisted ports on `ErrorKind::AddrInUse` so a single host port conflict never wedges a tenant.
- **0-RTT Synchronous Webhook Delete Fast-Path:** For in-memory lock violations verifiable without DB/network awaits, return `{"method":"deleteMessage","chat_id":...,"message_id":...}` directly in the HTTP `200 OK` webhook response body (saves one full outbound HTTPS roundtrip; strictly one Bot API call per update).
- **Isolate Panel/Mini App Routes from Webhook Ingress:** Wrap dashboard/Mini App API routers in a dedicated concurrency-shedding middleware (`semaphore.try_acquire_owned()` → `503 Service Unavailable` at e.g. `256` concurrent requests) so web traffic spikes can never exhaust webhook worker permits.
- **Self-Healing Local Health Watchdog:** Spawn an internal loopback watchdog probing `GET /webhook/health` every `20s` (with `2s` connect / `3s` total timeout):
  - At **3 consecutive failures**: trigger off-worker OS memory purge (`spawn_blocking(purge_memory_to_os)`).
  - At **5 consecutive failures**: log critical deadlock event and exit non-zero so `systemd` (`Restart=always`) replaces the wedged instance automatically.

---

## 2. Four-Stage Zero-Latency Webhook Ingress Gate

Execute these four cheap gates **in exact order** before touching any database or hydrating any tenant context, then return `HTTP 200 OK` in **`< 2 ms`**:

1. **Stage 1 — Constant-Time Secret Verification:** Compare `X-Telegram-Bot-Api-Secret-Token` using `subtle::ConstantTimeEq` / `subtle.ConstantTimeCompare` / `hmac.compare_digest` **before** parsing JSON. Return `401 Unauthorized` on mismatch.
2. **Stage 2 — Unpoisoned Negative Token-Hash Cache:** Check `NEGATIVE_TOKEN_HASH_CACHE` (`60s` TTL, `1,000` entry cap) for unknown/deleted `/webhook/{sha256_token}` paths → return `200 OK` immediately with zero DB load.
   - **Rule:** Clear the negative entry immediately on bot registration (`register_bot_token_hash`), and **NEVER** insert into the negative cache when a DB lookup fails with a transient error!
3. **Stage 3 — Message Age Gate (Exempting Interactive, Payment & Membership Updates):**
   - Extract `date` / `edit_date` from regular chat updates (`message`, `edited_message`, `channel_post`, `message_reaction`, `chat_join_request`).
   - Drop updates older than `WEBHOOK_MAX_MESSAGE_AGE_SECS` (`60s`) to prevent restart backlog stampedes.
   - **CRITICAL EXEMPTION:** **NEVER** apply the message age gate to `callback_query`, `inline_query`, `chosen_inline_result`, `pre_checkout_query`, `chat_member`, `my_chat_member`, or `widget_query` — callbacks/payments are live user interactions (`callback_query.message.date` is the original message creation timestamp, which may be weeks old!), and `chat_member`/`my_chat_member` maintain authoritative membership and bot-admin state.
4. **Stage 4 — Post-Activation Watermark (`upd_date < activation_ts`):**
   - Record `activation_ts` whenever a tenant or scope transitions from stopped → active.
   - Drop any incoming non-interactive update whose `upd_date < activation_ts` so re-enabling a suspended bot never replays hours of queued spam.

### 2.1 Dual-Lane `ResourceGovernor` Semaphores

Never mix interactive clicks, payments, or live membership state updates behind bulk group chatter in a single concurrency semaphore:
- `update_processing`: `(cpus * 128).clamp(512, 2048)` permits for regular chat messages, media, and moderation.
- `interactive_processing`: dedicated `256–512` permits exclusively for `callback_query`, `inline_query`, `chosen_inline_result`, `pre_checkout_query`, `chat_member`, `my_chat_member`, and `widget_query` so button clicks, checkout handshakes, and real-time force-sub updates remain instant even during massive group raid bursts!

### 2.2 Idempotent Webhook Registry Hash & Parallel Command Scope Setup

- Persist `sha256("{webhook_url}|{secret}|{token_hash}|vN")` per bot; skip `setWebhook` on restart whenever the hash matches (eliminates startup `setWebhook` `429` storms across thousands of bots!).
- Configure `BotCommandScope` in one parallel `tokio::join!` / `errgroup` burst (`deleteMyCommands` on `default` / `all_group_chats` / `all_chat_administrators` + `setMyCommands` on `all_private_chats`) when commands belong exclusively to private chats.

---

## 3. Sovereign Six-Dimension Multi-Tenant Isolation

Every multi-tenant host (supporting multiple isolated scopes/resellers/sub-bots inside one binary) must treat each tenant scope as an **Isolated Sovereign Black Box**:

1. **Storage & Filesystem Isolation:** Every SQL query MUST filter by `WHERE scope_id = ?1`. Isolate per-bot data directories on disk; at 10K+ bots, optional **3-tier SHA-256 directory sharding** (`sub_bots/{h[0..2]}/{h[2..4]}/{h[4..6]}/{bot_id}/`) improves `ls`/`rsync`/backup operational ergonomics alongside ext4 HTree / XFS directory indexing.
2. **Task-Local Runtime Scope (`tokio::task_local!` / Go `context.Value` / Python `ContextVar` / Node `AsyncLocalStorage`):** Propagate `BOT_SCOPE: Arc<str>` and `CHAT_KIND` across every handler future AND explicitly across every spawned background task (`spawn_scoped`) so every helper builds collision-proof keys (`scoped_key(id) -> "{bot_id}:{id}"`, `scoped_pair(chat, user) -> "{bot_id}:{chat}:{user}"`). Remember in-process async locals guard against accidental mixing, not malicious in-process reads — always pair with explicit `WHERE scope_id = ?1` capabilities.
3. **Zero Cross-Tenant Authority:** An owner or admin of Tenant Scope A MUST be treated as an ordinary unprivileged user (`is_admin = false`) inside any bot belonging to Tenant Scope B.
4. **Silent Out-of-Scope Rejection:** Accessing a resource outside the caller's `scope_id` returns exact `Entity Not Found` with zero leakage of cross-tenant existence or apologetic details.
5. **Real Lock-Free Telemetry (Zero Fake/Synthetic Metrics):** Track lifecycle transitions with RAII drop guards (`RuntimeStartupGuard::activate() -> ActiveRuntimeGuard` automatically counts startup failures on early return; `RpcGuard` tracks per-tenant `in_flight`, `peak_in_flight`, `avg/max` latency and cleans up on bot eviction) plus fixed atomic latency buckets (`<1ms`, `<5ms`, `<25ms`, `<100ms`, `>=100ms`).
6. **Clean Tenant Teardown:** On stop/delete, atomically abort worker handle → evict context → close active media/voice sessions (bounded `2s` timeout) → flush WAL (`TRUNCATE`) → clear per-bot caches & RPC metrics → unregister token hash!

---

## 4. Canonical Multi-Layer Deduplication, Edit Fingerprinting & Safe Moderation

### 4.1 Bridging Bot API & MTProto IDs (`normalize_chat_id` & `canonicalize_query_id`)

- **Chat ID Canonicalization:** Bot API prefixes supergroups/channels with `-100` (`-1001234567890`) and basic groups with `-` (`-123456`), while MTProto uses bare positive IDs (`1234567890`). Normalize everywhere in caches, dedup maps, and SQL joins:
  ```rust
  #[inline]
  pub fn normalize_chat_id(chat_id: i64) -> i64 {
      if chat_id <= -1_000_000_000_000 { -1_000_000_000_000 - chat_id }
      else if chat_id < 0 { -chat_id }
      else { chat_id }
  }
  ```
- **Callback Query ID Canonicalization:** MTProto encodes `query_id` as signed `i64` while Bot API emits unsigned decimal `u64`. Parse as `i64` and cast `(i as u64).to_string()` so both paths deduplicate identically; fall back to a 3-second hash of `(bot_id, bare_chat_id, msg_id, user_id, data)` if `query_id` is absent.
- **Separate Dedup Namespaces (Bounded TTL + Cap + `shrink_to_fit`):**
  - `incoming` (`60s` TTL, `{bot}:{bare_chat}:{msg_id}`)
  - `edited` (`60s` TTL, distinct `e:` prefix including `edit_date` so edits never collide with original messages!)
  - `callback` (`30s` TTL)
  - `outbound` (`3s` TTL, hash of `(bot, bare_chat, reply_to, trimmed_text)` suppressing accidental double-replies)
  - `kick_guard` (`4s` TTL) & `kick_alert` (`15s` TTL) preventing duplicate moderation spam under rapid floods

### 4.2 Content-Fingerprint Anti-Reaction Edit Lock (`edit_fingerprint`)

**Critical Telegram Quirk:** Telegram delivers no-op updates (such as emoji reactions added to a message!) through the exact same `edited_message` / `MessageEdited` update path as real text/media edits.

- Maintain a bounded tenant-scoped cache `(bot_scope:chat:msg_id) -> (content_hash, edit_ts, Instant)` where `content_hash = hash(media_type_tag, media_id, text_len, text)`.
- Treat an update as a real edit **ONLY IF**:
  1. The message was previously observed in cache (unseen messages after a restart return `false` — reactions can NEVER trigger false deletions!), AND
  2. `current_edit_ts > prev_edit_ts`, AND
  3. `current_content_hash != prev_content_hash`.

### 4.3 Safe Kick, Bulk Admin Concurrency, Prepared Mini App Auth & Self-Healing `file_id` Cache

- **Safe Temporary Kick:** Call `banChatMember` with `until_date = now + 35` (Telegram's minimum temporary ban window) followed by resilient `unbanChatMember(only_if_banned: true)` with 429 backoff. Even if `unbanChatMember` fails transiently, `until_date = now + 35` guarantees the user is automatically unbanned after 35 seconds instead of being permanently banned!
- **Independent Chat Permissions & Sliding-Window Bulk Admin:** Always pass `"use_independent_chat_permissions": true` in `restrictChatMember`, and cap bulk moderation loops (`bulk_unban` / `bulk_unrestrict`) via a `JoinSet` sliding window of `<= 25` concurrent tasks.
- **Prepared Multi-Tenant Mini App `initData` Verification:** Parse URL-decoding, `auth_date` (`|now - auth_date| <= 86400`), `user` JSON, and sorted `data_check_string` **once** into `PreparedInitData`, then run raw constant-time HMAC-SHA256 (`HMAC_SHA256("WebAppData", bot_token)`) across candidate tokens. Cache verified results keyed by `sha256(init_data)` for `min(300s, auth_date + 86400 - now)` in a bounded `8,192`-entry map.
- **Bot-Scoped Self-Healing Media `file_id` Cache:** Telegram `file_id`s are **strictly per-bot** — always prefix cache keys with `{bot_numeric_id}:{source_channel}:{msg_id}` (bounded `2,048` entries). If sending with a cached `file_id` fails, evict the stale key, retry once using the source URL/file, and store the newly returned `file_id`.
- **Safe Non-Regex `<tg-emoji>` Fallback Stripper:** When downgrading custom emoji HTML for bots without Premium emoji privileges, strip `<tg-emoji ...>inner</tg-emoji>` to `inner` in a single linear `O(N)` scan (`find("<tg-emoji")` → `find('>')` → `find("</tg-emoji>")`) with zero regex DoS risk, while keeping all other HTML tags and button `style` intact.

### 4.4 Real-Time Force-Subscription Race Protection (`getChatMember` + `chat_member`)

Force-subscription gates combining live `getChatMember` probes with real-time `chat_member` webhook events suffer two subtle production failure modes unless explicitly guarded:

1. **Out-of-Order Probe Overwrite Race:**
   - At `t = 0 ms`, an HTTP `getChatMember` probe starts while the user has not joined yet.
   - At `t = 35 ms`, the user joins the channel and Telegram pushes a live `chat_member` webhook event (`joined = true`, `updated_at = 35 ms`).
   - At `t = 80 ms`, the older HTTP `getChatMember` response returns `NotSubscribed` (`left`) — blindly writing it to the live cache would overwrite the newer `joined = true` state!
   - **Mandatory Fix:** Capture `let probe_started_at = Instant::now();` **before** dispatching the HTTP request and write via `record_channel_member_event_if_newer(..., probe_started_at)` (`if existing.updated_at > observed_at { return; }`).
2. **Repeated Probing of Broken/Unprivileged Channels (`ChannelInaccessible`):**
   - `getChatMember` only works reliably for other users when the bot is an administrator in the target channel. If a channel returns `member list is inaccessible`, `chat not found`, `bot was kicked`, or `not enough rights`, hammering `getChatMember` on every group message floods logs and wastes sockets.
   - **Mandatory Fix:** Maintain a bounded `60s` negative cache `INACCESSIBLE_CHANNELS` (`(token_hash, api_chat) -> Instant`, max `512` entries) that short-circuits to `ChannelInaccessible` with zero HTTP calls, and **immediately clear** the entry when any live `chat_member` event arrives for that channel (e.g., right after the owner promotes the bot to admin!).
3. **Exact `restricted` Member Semantics & Single-Flight:**
   - Treat `creator`, `administrator`, `member`, and (`restricted && is_member == true`) as subscribed; never rely on status string alone for `restricted`.
   - Coalesce concurrent `getChatMember` lookups for the same `(token_hash, channel, user_id)` behind a single-flight `watch::channel` leader so simultaneous messages from the same user fire only **1** HTTP call.
   - Never cache HTTP `429` or transport errors as `NotSubscribed` — distinguish confirmed non-membership from transient unknown state.
