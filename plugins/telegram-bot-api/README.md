<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Telegram Bot API Plugin Logo" />
</p>

# Telegram Bot API `10.5`, Serverless, MTProto Auth/Calls & 3-Tier Meta-Factory Intelligence (`v19.0.0`)

An isolated, zero-dependency Antigravity plugin providing the complete **Telegram Platform & 3-Tier Meta-Factory ("Factory of Factories") + 4-Layer Subscription Isolation + Multi-Factory Dunning/Expiry Alerts + 10-Day Idle Free-Bot Reclamation + Runtime Supervisors Suite**: **Bot API (7.x – 10.5, Nov 2026)**, **3-Tier White-Label SaaS Meta-Factories, Subscription Lifecycle & 10-Day Reclamation**, **Official Telegram Serverless (`tgcloud` Dec 2026)**, **MTProto Layer 233 Session/QR/Phone/SRP Auth & Group Calls/RTMP**, **Official "Log In With Telegram" OIDC & Gateway API**, **Deep Links, Stickers/Custom Emoji, `StarRef` Affiliates & Test DC**, **Special System IDs & `ChatMember` Lifecycle**, and **Zero-Disk Media Streaming**. Powered by a **zero-dependency Offline MCP `2025-11-25` server (`mcp/server.mjs`, `2 ms` cold boot)** backed by a **6-shard Brotli-11 vault**, **11 orthogonal progressive-disclosure skills**, an **always-on directive (`rules/AGENTS.md`)**, and a **120-rule offline CLI auditor (`tg_audit.py`)** — no API keys and no external npm packages required.

## What's Included

- **Offline MCP `2025-11-25` Server (`mcp/server.mjs` + `mcp/lib/*.mjs` + `mcp/vault/*.br`):**
  - **`15` Read-Only Tools** (rich editorial Markdown default + optional `format: "json"` `structuredContent`):
    - `resolve_telegram_topic` & `query_telegram_docs` — 4-Plane Hybrid RRF (`BM25F + Proximity + Trigram/Damerau + Exact k=60`) across **`64` canonical `/telegram/*` bibles** (`54` engineering manuals incl. 10 complete Meta-Factory, Subscription Isolation, Dunning Alerts, 10-Day Idle Reclamation & Runtime Supervisor bibles + `10` verbatim official Telegram docs)
    - `inspect_telegram_method` — Verbatim parameter/type schemas for all **`194` official Bot API 10.5 methods**
    - `inspect_telegram_type` — Verbatim field/union schemas for all **`426` official Bot API 10.5 types**
    - `inspect_telegram_webapp` — Verbatim **`34` official Mini Apps JS SDK tables** (`core.telegram.org/bots/webapps`)
    - `find_telegram_symbol` & `diff_telegram_versions` — Cross-vault search + **`29` official Bot API `7.0`–`10.5` changelogs**
    - `get_telegram_recipe` & `lookup_telegram_spec` — **`54` production recipes** across **`14` domains** + **`17` spec tables** (`reclamation-and-alerts`, `subscription-isolation`, `meta-factory-specs`, `heading-scale`, `serverless-sdk`, `media-limits`, `auth-flows`, `deep-links`, `system-ids-stickers`, `rich-block`, `rich-text`, `rich-html-tag`, `button-type`, `update-type`, `limit`, `error-code`, `mtproto-map`)
    - `validate_telegram_payload` — **`15`-mode deterministic validator & calculator** (`idle-reclamation`, `subscription-isolation`, `meta-factory-capacity`, `rich-html`, `rich-ast`, `widget-html` with real RFC 1950 zlib-9 compression, `callback-data`, `utf16-offsets`, `chat-id`, `stars-math`, `factory-budget`, `mtproto-range`, `tgcloud-config`, `phone-e164`, `deep-link`)
    - `glob_telegram_source` (`< 1 ms` zero-shard), `grep_telegram_source`, `read_telegram_source`, `audit_telegram_code`, `get_telegram_evidence`
  - **`65` Resources + `6` URI Templates + `15` Prompts + `completion/complete`**
- **`11` Orthogonal Skills (`skills/`):**
  1. `telegram-bot-api` — Master index + 54 local reference manuals + 120-rule `tg_audit.py`
  2. `telegram-bot-api-mcp` — 15-tool offline MCP retrieval & 15-mode validation workflow
  3. `telegram-meta-factory-platform` — Complete 3-Tier "Factory of Factories", 4-Layer Subscription Isolation, Multi-Factory Dunning/Expiry Alerts (T-24h / 72h grace / final expiry via parent factory token + terminal `403` outbox + Layer 1 B2B 30s expiry guard), 10-Day Inactive Free-Bot Reclamation (60s RAM throttle, keyset `idx_factory_tenants_idle`, Day 8/9/10 cadence, 4-step anti-race barrier), Runtime Supervisors (dual-lane `ResourceGovernor`, `MemAvailable` LRU, webhook activation fencing, unpoisoned negative token-hash cache, `edit_fingerprint`, safe orphan reconciler), live provisioning, Cloudflare Custom Hostnames, GDPR tombstone offboarding, `VACUUM INTO`/Litestream & `KEK`/`DEK` rotation
  4. `telegram-mtproto-auth-and-voice-calls` — MTProto `initConnection` (`Samsung Galaxy S24`), single-owner `.session` lock (`AUTH_KEY_DUPLICATED`), QR Login (`exportLoginToken` -> `MigrateTo` -> `importLoginToken` + dual SRP-6a 2FA), worldwide E.164 + local trunk-`0` phone parser, `FirebaseSms`/`SentCodePaymentRequired`, Passkeys, Group Calls/RTMP Stream Mode & Voice Assistant ban auto-recovery
  5. `telegram-login-gateway-links-and-stickers` — Official "Log In With Telegram" OIDC (`oauth.telegram.org`, PKCE, JWKS, `COOP: same-origin-allow-popups`, `EdDSA` scope rule, Legacy Widget vs Mini App HMAC), Gateway API (`$0.01`/code, `ttl` `30..3600s`, webhook HMAC), Deep Links (`26` reserved subdomains), `.TGS`/`.WEBM`/`100x100` custom emoji, `StarRef`, Test DC, placeholder IDs (`777000`/`1087968824`/`136817688`), `sender_chat`, `is_member`, `migrate_to_chat_id`
  6. `telegram-serverless-and-managed-bots` — Official Telegram Serverless (`tgcloud` V8/SQLite/KV/Cache/Tasks/Schedules/Endpoints), Cloudflare Workers early-ACK edge webhooks, Managed Bots (`getManagedBotToken`, `replaceManagedBotToken`, `setMySettings`, `BotFullInfo`), AI Streaming Drafts (`can_stop`), Guest Mode, Guard Bots (10s SLA), Checklists
  7. `telegram-media-caching-and-streaming` — `file_id` vs `file_unique_id`, token-revocation vs new-bot invalidation matrix, Cloud vs Local Bot API session isolation, Multi-Bot Shared Cache Channel + `copyMessage` + Single-Flight `Notify`, and Zero-Disk Loopback HTTP `206` Streaming (`upload.getFile` `512 KiB`, `FILE_MIGRATE 303`, `exportAuthorization`, `FILE_REFERENCE_EXPIRED`)
  8. `telegram-rich-ui-and-buttons` — `sendRichMessage`, live `editMessageText(rich_message)`, `h1`–`h6` typography scale, all 3 in-message button patterns (`<tg-button-row>`, inline `<p><tg-button>`, framed table-cell `<table bordered><tr><th><tg-button>`), all 9 `<tg-button>` types, `<table bordered striped compact>`, `<details>`, `tg-spoiler`, and 50-media carousels
  9. `telegram-bot-factory-hyperscale` — First-shot Rust/Go/Python/Node single-tier Multi-Tenant Bot Factory blueprint (6-dimension sovereign isolation, bounded lease-pinned SQLite working sets, `XChaCha20-Poly1305` AEAD vault + keyed HMAC routing, 0-RTT webhook delete, UDS/Nginx, rotating `15 MiB` logs)
  10. `telegram-floodwait-and-webhooks` — Zero-synthetic-cap reactive 429, 0ms panel coalescing + `PANEL_LAST_HASH` + `#636` unlock, keep-alive `<= 50–55s`, scoped Cloudflare WAF & Nginx `proxy_intercept_errors off`, force-sub `probe_started_at`, Local Bot API `--local`/`--filter`
  11. `telegram-widgets-stars-and-miniapps` — Layer 233 Mini-HTML widgets (`TelegramWidget` QuickJS profile, `4KB` zlib-9 / `32KB` raw, TON wallet), Stars (`XTR`) atomic idempotency, and Mini Apps HMAC / zero-token Ed25519 `signature` verification
- **Always-On Directive:** `rules/AGENTS.md`
- **Offline CLI Auditor:** `skills/telegram-bot-api/scripts/tg_audit.py` (**120 deterministic rules** for Rust, Go, Python, TypeScript, Rich HTML, and Nginx `.conf`)

## Quick CLI & Self-Test Usage

```bash
# Run offline 112-check MCP self-test (verifies 2 ms cold boot, zero-shard glob, all 15 tools)
node mcp/server.mjs --self-test

# Validate 10-Day Idle Reclamation, 4-Layer Subscription Isolation, or Meta-Factory Capacity
node mcp/server.mjs --cli validate_telegram_payload '{"mode":"idle-reclamation","factoryId":"acme","senderTokenScope":"parent-factory","lastActivityAt":1800000000,"now":1800700000,"currentWarnStage":0,"isPaid":false}'
node mcp/server.mjs --cli validate_telegram_payload '{"mode":"subscription-isolation","callerFactoryId":"acme","targetFactoryId":"nova","callerUserId":1001,"action":"manage-paid"}'
node mcp/server.mjs --cli lookup_telegram_spec '{"kind":"reclamation-and-alerts"}'

# Run 120-rule offline static auditor on any Telegram bot/serverless/MTProto/meta-factory repo
python3 skills/telegram-bot-api/scripts/tg_audit.py /path/to/bot-repo --strict
```

## License

MIT
