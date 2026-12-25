<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Telegram Bot API Plugin Logo" />
</p>

# Telegram Bot API `10.5` & Multi-Tenant Intelligence (`v14.0.0`)

An isolated, zero-dependency Antigravity plugin providing the complete **Telegram Bot API (7.x – 10.5, Nov 2026)**, **MTProto Layer 233**, **Telegram Mini Apps JS SDK**, and **Cross-Language Multi-Tenant Bot Factory Production Architecture** intelligence suite. Powered by a **zero-dependency Offline MCP `2025-11-25` server (`mcp/server.mjs`, `2 ms` cold boot)** backed by a **`295.6 KB` 6-shard Brotli-11 vault**, **6 orthogonal progressive-disclosure skills**, an **always-on directive (`rules/AGENTS.md`)**, and a **68-rule offline CLI auditor (`tg_audit.py`)** — no API keys and no external npm packages required.

## What's Included

- **Offline MCP `2025-11-25` Server (`mcp/server.mjs` + `mcp/lib/*.mjs` + `mcp/vault/*.br`):**
  - **`15` Read-Only Tools** (rich editorial Markdown default + optional `format: "json"` `structuredContent`):
    - `resolve_telegram_topic` & `query_telegram_docs` — 4-Plane Hybrid RRF (`BM25F + Proximity + Trigram/Damerau + Exact k=60`) across **`39` canonical `/telegram/*` bibles** (`399` chunks)
    - `inspect_telegram_method` — Verbatim parameter/type schemas for all **`194` official Bot API 10.5 methods**
    - `inspect_telegram_type` — Verbatim field/union schemas for all **`426` official Bot API 10.5 types**
    - `inspect_telegram_webapp` — Verbatim **`34` official Mini Apps JS SDK tables** (`core.telegram.org/bots/webapps`)
    - `find_telegram_symbol` & `diff_telegram_versions` — Cross-vault search + **`29` official Bot API `7.0`–`10.5` changelogs**
    - `get_telegram_recipe` & `lookup_telegram_spec` — **`23` production recipes** across 9 domains + verbatim `tdesktop/iv/iv.style` `h1`–`h6`/table/details/button typography metrics & MTProto Layer 233 hex constructors
    - `validate_telegram_payload` — **`8`-mode deterministic validator & calculator** (`rich-html`, `rich-ast`, `widget-html` with real RFC 1950 zlib-9 compression, `callback-data`, `utf16-offsets`, `chat-id`, `stars-math`, `factory-budget`)
    - `glob_telegram_source` (`< 1 ms` zero-shard), `grep_telegram_source`, `read_telegram_source`, `audit_telegram_code`, `get_telegram_evidence`
  - **`40` Resources + `6` URI Templates + `8` Prompts + `completion/complete`**
- **`6` Orthogonal Skills (`skills/`):**
  1. `telegram-bot-api` — Master index + 35 local reference manuals + 68-rule `tg_audit.py`
  2. `telegram-bot-api-mcp` — 15-tool offline MCP retrieval & validation workflow
  3. `telegram-rich-ui-and-buttons` — `sendRichMessage`, live `editMessageText(rich_message)`, `h1`–`h6` typography scale, all 3 in-message button patterns (`<tg-button-row>`, inline `<p><tg-button>`, framed table-cell `<table bordered><tr><th><tg-button>`), all 9 `<tg-button>` types, `<table bordered striped compact>`, `<details>`, `tg-spoiler`, and 50-media carousels
  4. `telegram-bot-factory-hyperscale` — First-shot Rust/Go/Python/Node Multi-Tenant Bot Factory blueprint (6-dimension sovereign isolation, bounded lease-pinned SQLite working sets, `XChaCha20-Poly1305` AEAD vault + keyed HMAC routing, 0-RTT webhook delete, UDS/Nginx, rotating `15 MiB` logs)
  5. `telegram-floodwait-and-webhooks` — Zero-synthetic-cap reactive 429, 0ms panel coalescing + `PANEL_LAST_HASH` + `#636` unlock, keep-alive `<= 50–55s`, scoped Cloudflare WAF & Nginx `proxy_intercept_errors off`, force-sub `probe_started_at`, Local Bot API `--local`/`--filter`
  6. `telegram-widgets-stars-and-miniapps` — Layer 233 Mini-HTML widgets (`4KB` zlib-9 / `32KB` raw), Stars (`XTR`) atomic idempotency, and Mini Apps HMAC / zero-token Ed25519 `signature` verification
- **Always-On Directive:** `rules/AGENTS.md`
- **Offline CLI Auditor:** `skills/telegram-bot-api/scripts/tg_audit.py` (**68 deterministic rules** for Rust, Go, Python, TypeScript, Rich HTML, and Nginx `.conf`)

## Quick CLI & Self-Test Usage

```bash
# Run offline 43-check MCP self-test (verifies 2 ms cold boot, zero-shard glob, all 15 tools)
node mcp/server.mjs --self-test

# Inspect any official Bot API 10.5 method or type directly from CLI
node mcp/server.mjs --cli inspect_telegram_method '{"name":"sendRichMessage"}'
node mcp/server.mjs --cli lookup_telegram_spec '{"kind":"heading-scale"}'
node mcp/server.mjs --cli validate_telegram_payload '{"mode":"widget-html","html":"<h1>Hi</h1>"}'

# Run 68-rule offline static auditor on any Telegram bot/factory repo
python3 skills/telegram-bot-api/scripts/tg_audit.py /path/to/bot-repo --strict
```

## License

MIT
