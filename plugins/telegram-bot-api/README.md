<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Telegram Bot API Plugin Logo" />
</p>

# Telegram Bot API `10.5`, Telegram Serverless & Multi-Tenant Intelligence (`v15.0.0`)

An isolated, zero-dependency Antigravity plugin providing the complete **Telegram Bot API (7.x – 10.5, Nov 2026)**, **Official Telegram Serverless (`tgcloud` Dec 2026)**, **MTProto Layer 233**, **Telegram Mini Apps JS SDK**, **Zero-Disk Media Streaming**, and **Cross-Language Multi-Tenant Bot Factory Production Architecture** intelligence suite. Powered by a **zero-dependency Offline MCP `2025-11-25` server (`mcp/server.mjs`, `2 ms` cold boot)** backed by a **6-shard Brotli-11 vault**, **8 orthogonal progressive-disclosure skills**, an **always-on directive (`rules/AGENTS.md`)**, and a **78-rule offline CLI auditor (`tg_audit.py`)** — no API keys and no external npm packages required.

## What's Included

- **Offline MCP `2025-11-25` Server (`mcp/server.mjs` + `mcp/lib/*.mjs` + `mcp/vault/*.br`):**
  - **`15` Read-Only Tools** (rich editorial Markdown default + optional `format: "json"` `structuredContent`):
    - `resolve_telegram_topic` & `query_telegram_docs` — 4-Plane Hybrid RRF (`BM25F + Proximity + Trigram/Damerau + Exact k=60`) across **`45` canonical `/telegram/*` bibles** (`39` engineering manuals + `6` verbatim official Telegram docs: Serverless, Widgets, WebApps, Webhooks, Stars, Features)
    - `inspect_telegram_method` — Verbatim parameter/type schemas for all **`194` official Bot API 10.5 methods**
    - `inspect_telegram_type` — Verbatim field/union schemas for all **`426` official Bot API 10.5 types**
    - `inspect_telegram_webapp` — Verbatim **`34` official Mini Apps JS SDK tables** (`core.telegram.org/bots/webapps`)
    - `find_telegram_symbol` & `diff_telegram_versions` — Cross-vault search + **`29` official Bot API `7.0`–`10.5` changelogs**
    - `get_telegram_recipe` & `lookup_telegram_spec` — **`31` production recipes** across 11 domains + `11` spec tables (`heading-scale`, `serverless-sdk`, `media-limits`, `rich-block`, `rich-text`, `rich-html-tag`, `button-type`, `update-type`, `limit`, `error-code`, `mtproto-map`)
    - `validate_telegram_payload` — **`10`-mode deterministic validator & calculator** (`rich-html`, `rich-ast`, `widget-html` with real RFC 1950 zlib-9 compression, `callback-data`, `utf16-offsets`, `chat-id`, `stars-math`, `factory-budget`, `mtproto-range`, `tgcloud-config`)
    - `glob_telegram_source` (`< 1 ms` zero-shard), `grep_telegram_source`, `read_telegram_source`, `audit_telegram_code`, `get_telegram_evidence`
  - **`46` Resources + `6` URI Templates + `10` Prompts + `completion/complete`**
- **`8` Orthogonal Skills (`skills/`):**
  1. `telegram-bot-api` — Master index + 39 local reference manuals + 78-rule `tg_audit.py`
  2. `telegram-bot-api-mcp` — 15-tool offline MCP retrieval & 10-mode validation workflow
  3. `telegram-serverless-and-managed-bots` — Official Telegram Serverless (`tgcloud` V8/SQLite/KV/Cache/Tasks/Schedules/Endpoints), Cloudflare Workers early-ACK edge webhooks, Managed Bots (`getManagedBotToken`, `replaceManagedBotToken`, `setMySettings`, `BotFullInfo`), AI Streaming Drafts (`can_stop`), Guest Mode, Guard Bots (10s SLA), Checklists
  4. `telegram-media-caching-and-streaming` — `file_id` vs `file_unique_id`, token-revocation vs new-bot invalidation matrix, Cloud vs Local Bot API session isolation, Multi-Bot Shared Cache Channel + `copyMessage` + Single-Flight `Notify`, and Zero-Disk Loopback HTTP `206` Streaming (`upload.getFile` `512 KiB`, `FILE_MIGRATE 303`, `exportAuthorization`, `FILE_REFERENCE_EXPIRED`)
  5. `telegram-rich-ui-and-buttons` — `sendRichMessage`, live `editMessageText(rich_message)`, `h1`–`h6` typography scale, all 3 in-message button patterns (`<tg-button-row>`, inline `<p><tg-button>`, framed table-cell `<table bordered><tr><th><tg-button>`), all 9 `<tg-button>` types, `<table bordered striped compact>`, `<details>`, `tg-spoiler`, and 50-media carousels
  6. `telegram-bot-factory-hyperscale` — First-shot Rust/Go/Python/Node Multi-Tenant Bot Factory blueprint (6-dimension sovereign isolation, bounded lease-pinned SQLite working sets, `XChaCha20-Poly1305` AEAD vault + keyed HMAC routing, 0-RTT webhook delete, UDS/Nginx, rotating `15 MiB` logs)
  7. `telegram-floodwait-and-webhooks` — Zero-synthetic-cap reactive 429, 0ms panel coalescing + `PANEL_LAST_HASH` + `#636` unlock, keep-alive `<= 50–55s`, scoped Cloudflare WAF & Nginx `proxy_intercept_errors off`, force-sub `probe_started_at`, Local Bot API `--local`/`--filter`
  8. `telegram-widgets-stars-and-miniapps` — Layer 233 Mini-HTML widgets (`TelegramWidget` QuickJS profile, `4KB` zlib-9 / `32KB` raw, TON wallet), Stars (`XTR`) atomic idempotency, and Mini Apps HMAC / zero-token Ed25519 `signature` verification
- **Always-On Directive:** `rules/AGENTS.md`
- **Offline CLI Auditor:** `skills/telegram-bot-api/scripts/tg_audit.py` (**78 deterministic rules** for Rust, Go, Python, TypeScript, Rich HTML, and Nginx `.conf`)

## Quick CLI & Self-Test Usage

```bash
# Run offline 57-check MCP self-test (verifies 2 ms cold boot, zero-shard glob, all 15 tools)
node mcp/server.mjs --self-test

# Inspect official schemas, Serverless SDK, Media Streaming ranges, or validate configs
node mcp/server.mjs --cli inspect_telegram_method '{"name":"setMySettings"}'
node mcp/server.mjs --cli lookup_telegram_spec '{"kind":"serverless-sdk"}'
node mcp/server.mjs --cli validate_telegram_payload '{"mode":"mtproto-range","totalSize":10485760,"rangeHeader":"bytes=0-65535"}'
node mcp/server.mjs --cli validate_telegram_payload '{"mode":"tgcloud-config","kvKey":"state:42","kvTtl":3600,"taskDelay":600}'

# Run 78-rule offline static auditor on any Telegram bot/serverless/factory repo
python3 skills/telegram-bot-api/scripts/tg_audit.py /path/to/bot-repo --strict
```

## License

MIT
