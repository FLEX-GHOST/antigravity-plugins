---
name: telegram-floodwait-and-webhooks
version: 14.0.0
description: >-
  Zero-synthetic-cap reactive HTTP 429 recovery, 0ms single-flight callback panel coalescing + PANEL_LAST_HASH dedup + #636 concurrent answerCallbackQuery unlock, mass broadcast GCRA, HTTP keepalive <= 50-55s (incl. undici keepAliveMaxTimeout & Go MaxIdleConnsPerHost), 0-RTT webhook delete, scoped Cloudflare WAF & Nginx proxy_intercept_errors off, 4-stage ingress gate, force-sub probe_started_at race guard, and Local Bot API (--local/--filter).
license: MIT
---

# Telegram FloodWait/429 Resilience, Panel Coalescing & Edge-Hardened Webhooks

Authoritative resilience and ingress standard eliminating artificial throttling stalls, callback click locks, keep-alive socket races, and silent webhook drops.

## 1. Non-Negotiable Execution Rules
- **Zero Synthetic Per-Chat Limits:** Send interactive commands and group replies immediately at `0 ms`. Honor ONLY real Telegram HTTP `429` integer `parameters.retry_after` strictly isolated per `(bot_hash, bare_chat_id)` with additive-only jitter. Reserve proactive GCRA (`~28–30 msg/s` or `1,000 msg/s` paid) strictly for mass outbound broadcasts. Never treat network timeouts identically to `429`.
- **0ms Single-Flight Panel Coalescing + `#636` Unlock:** ALWAYS execute `answerCallbackQuery` concurrently (`join!`) or BEFORE `editMessage*` (`tdlib/telegram-bot-api#636` blocks the user's next tap until answered!). Dedupe identical rendered panels with `PANEL_LAST_HASH`, batch SQL reads (zero N+1 loops), and swallow benign `"message is not modified"`.
- **HTTP Keep-Alive Parity (`<= 50–55s` vs `api.telegram.org` `nginx`):**
  - Rust: `pool_idle_timeout(Duration::from_secs(50..55))`
  - Go: `IdleConnTimeout: 50 * time.Second` + explicit `MaxIdleConnsPerHost: 64` (never `0`!)
  - Python: `aiohttp.TCPConnector(keepalive_timeout=50.0)` / `httpx.Limits(keepalive_expiry=50.0)`
  - Node `undici`: set **BOTH** `keepAliveTimeout: 50_000` AND `keepAliveMaxTimeout: 50_000`!
- **Edge & Webhook Survival:** Verify `X-Telegram-Bot-Api-Secret-Token` in constant time before JSON parse; scope Cloudflare WAF Skip strictly to `/webhook/` (`149.154.160.0/20`, `91.108.4.0/22`, operational `AS62041`/`AS44907`); set Nginx `proxy_intercept_errors off;` + `proxy_http_version 1.1; proxy_set_header Connection "";`; run 4-stage gate exempting `callback_query`, `inline_query`, `chosen_inline_result`, `pre_checkout_query`, `chat_member`, `my_chat_member`, `widget_query` from the 60s age gate; use 0-RTT `{"method":"deleteMessage",...}` on HTTP `200 OK` for in-memory lock violations.
- **Force-Sub & Local Server:** Guard `getChatMember` probes with `probe_started_at` so stale HTTP responses never overwrite fresher `chat_member` webhook events; negative-cache `ChannelInaccessible` for `60s`. In `--local` mode (`2 GB`), bind `127.0.0.1`, branch on `file_path.starts_with('/')`, and shard via `--filter=rem/mod` without ever double-routing one `bot_id`.

Consult MCP `query_telegram_docs(topicId="/telegram/reactive-429-and-panel-coalescing", ...)` and `get_telegram_recipe(category="floodwait"|"local-bot-api"|"security-edge", ...)`.
