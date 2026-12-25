# Multi-Tenant 100K+ Bot Factory & Stateless Webhook Automation

Authoritative architecture manual for hosting **thousands to 100,000+ registered Telegram bots** on a single Rust, Go, Python, or Node.js cluster with a strictly bounded active working set, sub-5ms webhook ACK latency, noisy-neighbor isolation, and cryptographic security. For the full cross-language blueprint (0-RTT delete fast-path, AEAD token vault, inode-verified SQLite migrations, lease-pinned LRU working sets, and verified Rust/Go/Python/Node recipes), see [`bot_factory_architecture_blueprint.md`](bot_factory_architecture_blueprint.md).

---

## 1. Zero-RAM Stateless Multiplexing (100K-Bot Scale)

Running 100,000 `getUpdates` long-polling loops exhausts file descriptors, ephemeral ports, CPU scheduling, and gigabytes of idle heap. Production bot factories use **one stateless HTTPS webhook gateway** multiplexing every tenant bot:

```text
Telegram DCs (149.154.160.0/20, 91.108.4.0/22)
        │  HTTPS POST /webhook/{tenant_key}
        │  Header: X-Telegram-Bot-Api-Secret-Token: <per-bot-secret>
        ▼
┌────────────────────────────────────────────────────────────────────┐
│ Edge Webhook Router (Axum 0.8 / Go net/http behind Nginx/Envoy)    │
│  1. Extract opaque `tenant_key` (NEVER raw bot token in URL logs!) │
│  2. Look up `(secret_hash, bot_id)` from bounded L1 LRU + SQLite/PG│
│  3. Constant-time verify `X-Telegram-Bot-Api-Secret-Token` -> 401  │
│  4. Check `SET tg:upd:{bot_id}:{update_id} 1 NX EX 86400`          │
│  5. Partition by `hash(bot_id, chat_id)` -> Bounded Channel/Stream │
│  6. Return HTTP 200 OK IMMEDIATELY (< 5 ms)                        │
└───────────────────────────────┬────────────────────────────────────┘
                                │
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│ Fair-Queued Worker Pool + Shared Global HTTP/2 Connection Pool     │
│  • Zero idle RAM per tenant (hydrate config on demand, LRU evict)  │
│  • ONE global `reqwest::Client` / `*http.Client` (10,000 idle pool)│
│  • Per-bot Redis cooldown gate (1 flooded bot NEVER stalls others) │
│  • Dead-tenant & 401/403 token-revoked auto-suspension             │
└────────────────────────────────────────────────────────────────────┘
```

### Core 100K-Scale Invariants
1. **Registered Tenants vs. Bounded Active Working Set:** Inactive bots consume **0 bytes of heap RAM** and **0 open DB file descriptors**. Store 100,000+ tenant configs and AEAD-encrypted tokens (`XChaCha20-Poly1305` / `AES-256-GCM`) on disk, while keeping a **strictly bounded, lease-pinned LRU active working set** in RAM derived dynamically from `MemAvailable` and `RLIMIT_NOFILE`.
2. **One Global HTTP Client Pool (`<= 50–55s` Idle Timeout):** All tenant bots talk to the exact same host (`https://api.telegram.org` or local `telegram-bot-api` cluster). Instantiate **ONE** shared `reqwest::Client` (`pool_idle_timeout(50s)`), Go `*http.Client` (`IdleConnTimeout: 50 * time.Second`, `MaxIdleConns: 256`, `MaxIdleConnsPerHost: 64` — never leave `MaxIdleConnsPerHost` at `0`!), Python `aiohttp`/`httpx` (`keepalive_timeout=50.0`), or Node `undici` (`keepAliveTimeout: 50_000, keepAliveMaxTimeout: 50_000`). Keeping idle timeout `< 60s` prevents stale-socket races against `api.telegram.org` `nginx` keepalive (`65–75s`). Never create an HTTP client per bot or per update!
3. **Domain-Separated Keyed HMAC Route Identifiers (No Token Leaks in Access Logs):** Derive webhook routes with a separate routing key (`HMAC_SHA256(K_route, "telegram-webhook-v1:" || token)`) instead of raw `<id>:<secret>` tokens or unkeyed SHA-256 in URLs where Nginx access logs and APM traces persist paths in plaintext — always paired with constant-time `X-Telegram-Bot-Api-Secret-Token` authentication!
4. **Noisy-Neighbor Isolation & Heavy Work Offloading:**
   - Every bot gets its own isolated reactive `429` cooldown map (`(bot_hash, bare_chat_id)`) for interactive chats, plus a per-bot GCRA token bucket (`tg:gcra:{bot_id}`) reserved strictly for outbound mass broadcasts.
   - Offload heavy external media downloads, audio fingerprinting, or transcoding behind a `Semaphore`-bounded background task **explicitly propagating tenant scope** so webhook workers never stall.
   - Enforce a **per-bot in-flight queue cap** (fair queuing / Deficit Round Robin): if one sub-bot gets hit with a 50,000-message spam burst, shed or throttle *only that bot's queue* without starving other tenants!
   - When Telegram returns `401 Unauthorized` (bot token revoked in `@BotFather`), automatically mark the tenant `status = 'revoked'` and stop dispatching queued jobs.

---

## 2. Webhook Security & Lifecycle Matrix (`setWebhook` / `getWebhookInfo` / `deleteWebhook`)

### Mandatory Verification Sequence
1. **Network Allowlist (Cloud Bot API):** At Nginx/firewall layer, restrict public webhook ingress to Telegram's documented IP ranges: `149.154.160.0/20` and `91.108.4.0/22` (ports `443`, `80`, `88`, `8443` with TLS 1.2+).
2. **Constant-Time Secret Token Check:** Configure a 32–64 char cryptographically random `secret_token` (`[A-Za-z0-9_-]{1,256}`) in `setWebhook`. On every request, verify `X-Telegram-Bot-Api-Secret-Token` using `subtle::ConstantTimeEq` (Rust) or `subtle.ConstantTimeCompare` (Go) **before** parsing the JSON body. Reject mismatches immediately with `401 Unauthorized`.
3. **Body Size Cap:** Bound incoming webhook POST bodies (e.g., `256 KiB`–`1 MiB` via `DefaultBodyLimit::max` / `http.MaxBytesReader`) before JSON deserialization.
4. **Mutual Exclusion With Polling:** Always call `deleteWebhook` before invoking `getUpdates` (otherwise Telegram returns `409 Conflict`).
5. **Proactive `getWebhookInfo` Watchdog:** Periodically sample `pending_update_count`, `last_error_date`, `last_error_message`, and `last_synchronization_error_date` for high-value bots; alert if `pending_update_count` grows monotonically.

---

## 3. Sharding Self-Hosted `telegram-bot-api` for 100K Bots (`--filter` + Nginx)

Because each `tdlib/telegram-bot-api` process uses one main event-loop thread, run $N$ pinned shards (`--filter 0/N` .. `--filter (N-1)/N`) and route deterministically in Nginx by `bot_id % N`:

```nginx
# Map last digit (or Lua bot_id % 8) to deterministic local Bot API shard
map $uri $tg_shard {
    ~^/bot[0-9]*[08]:  127.0.0.1:8081;
    ~^/bot[0-9]*[19]:  127.0.0.1:8082;
    ~^/bot[0-9]*[2]:   127.0.0.1:8083;
    ~^/bot[0-9]*[3]:   127.0.0.1:8084;
    default            127.0.0.1:8081;
}

# For exact `bot_id % N` with arbitrary N (e.g. 8/16 shards), use OpenResty `set_by_lua_block`
# or a thin Go/Rust internal reverse proxy hashing `bot_id % N`!
# CRITICAL: NEVER route the same bot_id to two shards simultaneously!
```

---

## 4. Mini App (`initData`) Cryptographic HMAC-SHA256 Verification

Never trust `user.id`, `chat_id`, or `start_param` parsed from Telegram WebApp `initData` on the client side. Verify the cryptographic signature on the backend before issuing a session token:

1. Parse `initData` query parameters, extract `hash`, remove `hash` from the map.
2. Sort remaining `key=value` pairs lexicographically by key and join with `\n` (`data_check_string`).
3. Check `auth_date` freshness (reject stale payloads older than e.g. `300s`–`3600s` to prevent replay).
4. Compute `secret_key = HMAC_SHA256(key = "WebAppData", msg = bot_token)`.
5. Compute `expected_hash = hex(HMAC_SHA256(key = secret_key, msg = data_check_string))`.
6. Compare `expected_hash` against `hash` in **constant time** (`subtle.ConstantTimeCompare` / `subtle::ConstantTimeEq`).

---

## 5. Graceful Shutdown Without Dropping In-Flight Updates

On `SIGINT`/`SIGTERM`:
1. Stop accepting new webhook HTTP connections (return `503` if shutting down so Telegram retries cleanly after restart — NEVER return `200 OK` if the update was not safely enqueued!).
2. Drain all already-acknowledged bounded queues to completion under a shared deadline (`20s`).
3. Checkpoint SQLite (`PRAGMA wal_checkpoint(TRUNCATE)`) and flush Redis/Postgres pools before process exit.
