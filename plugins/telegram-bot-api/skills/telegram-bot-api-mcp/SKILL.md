---
name: telegram-bot-api-mcp
version: 19.0.0
description: >-
  Offline Telegram Bot API 10.5, Telegram Serverless (tgcloud), MTProto Layer 233 Auth/Calls, Telegram Login OIDC/Gateway & 3-Tier Meta-Factory ("Factory of Factories") + 4-Layer Subscription Isolation + Dunning/10-Day Idle Reclamation + Runtime Supervisors MCP 2025-11-25 6-shard 4-Plane Hybrid-RRF retrieval (2 ms cold boot, 194 verbatim official methods, 426 official types, 34 Mini Apps JS SDK tables, 29 Bot API 7.0-10.5 changelogs, 64 bibles, 54 recipes across 14 categories, 17 spec tables, 15-mode deterministic payload validator incl. idle-reclamation, subscription-isolation, meta-factory-capacity, phone-e164, deep-link, mtproto-range, tgcloud-config & RFC 1950 zlib-9 widget check, and 120-rule auditor).
license: MIT
---

# Telegram Bot API 10.5, Serverless, MTProto & Meta-Factory Offline MCP Workflow

Use the bundled zero-dependency **`telegram-bot-api` MCP server (`v19.0.0`, MCP `2025-11-25`)** whenever answering Telegram API questions, building a **3-Tier Meta-Factory ("Factory of Factories")**, **4-Layer Subscription/Ownership Isolation**, **Multi-Factory Dunning/Expiry Alerts**, **10-Day Inactive Free-Bot Reclamation**, or **Multi-Tenant Runtime Supervisors**, building Telegram Serverless (`tgcloud`) apps, implementing MTProto QR/Phone/SRP auth or Group Calls, integrating Telegram Login OIDC or Gateway API OTP, validating deep links or stickers, architecting media caching or zero-disk MTProto streaming, designing Rich Messages, building Multi-Tenant Bot Factories, or debugging FloodWait/429 — **never guess method parameters, type fields, `<tg-button>` attributes, heading sizes, auth flows, subscription isolation boundaries, idle reclamation rules, or limits from memory!**

## 1. The 15 Offline MCP Tools (`2 ms` Cold Boot · `6` Lazy Brotli-11 Shards)

| Step / Category | Tool | What It Returns (Rich Markdown Default · `format: "json"` Optional) |
| :--- | :--- | :--- |
| **1. Topic Resolve** | `resolve_telegram_topic` | 4-Plane Hybrid RRF (`BM25F + Proximity + Trigram/Damerau + Exact`) across `64` `/telegram/*` bibles |
| **2. Deep Docs** | `query_telegram_docs` | Token-budgeted (`6,000`–`16,000`) sections + auto cross-referenced methods, types & recipes |
| **3. Verbatim Schema** | `inspect_telegram_method` | Exact parameters, types, required flags & anchors for all **`194`** official Bot API 10.5 methods |
| **4. Verbatim Types** | `inspect_telegram_type` | Exact fields, optionality & union members for all **`426`** official Bot API 10.5 types |
| **5. Mini App SDK** | `inspect_telegram_webapp` | Exact `window.Telegram.WebApp` properties, methods & events (`34` official SDK tables) |
| **6. Symbol Lookup** | `find_telegram_symbol` | Cross-vault search across methods, types, rich blocks, updates, 39 error codes & 40 MTProto hex IDs |
| **7. Version Diffs** | `diff_telegram_versions` | Official Bot API `7.0` → `10.5` changelog (`29` releases verbatim) |
| **8. Recipes** | `get_telegram_recipe` | `54` copy-paste production recipes across `14` domains (`meta-factory` [16], `rich-ui`, `buttons`, `widgets`, `serverless`, `media-streaming`, `mtproto-auth`, `web-auth-gateway`, `floodwait`, `bot-factory`, `payments-stars`, `mini-apps`, `local-bot-api`, `security-edge`) |
| **9. Spec Tables** | `lookup_telegram_spec` | `17` spec tables: `reclamation-and-alerts`, `subscription-isolation`, `meta-factory-specs`, `heading-scale`, `rich-block`, `rich-text`, `rich-html-tag`, `button-type`, `update-type`, `serverless-sdk`, `media-limits`, `auth-flows`, `deep-links`, `system-ids-stickers`, `limit`, `error-code`, `mtproto-map` |
| **10. Deterministic Validator** | `validate_telegram_payload` | `15` modes: `idle-reclamation`, `subscription-isolation`, `meta-factory-capacity`, `rich-html`, `rich-ast`, `widget-html` (RFC 1950 zlib-9), `callback-data`, `utf16-offsets`, `chat-id`, `stars-math`, `factory-budget`, `mtproto-range`, `tgcloud-config`, `phone-e164`, `deep-link` |
| **11–13. Virtual Repo** | `glob_telegram_source` / `grep_telegram_source` / `read_telegram_source` | `< 1 ms` zero-shard discovery + regex grep + line-numbered reading across `65` virtual files |
| **14. Code Auditor** | `audit_telegram_code` | Offline deterministic static audit (mirrors `scripts/tg_audit.py` 120 rules) |
| **15. Vault Proofs** | `get_telegram_evidence` | Official spec snapshot counts, 6-shard Brotli-11 SHA-256 checksums, and runtime timings |

## 2. Standard 3-Call Zero-Guesswork Workflow
1. **Schema & Isolation Check:** Call `inspect_telegram_method` / `inspect_telegram_type` / `inspect_telegram_webapp` or `query_telegram_docs` to confirm exact wire fields and isolation invariants before writing code.
2. **Recipe & Constraints:** Call `get_telegram_recipe` or `lookup_telegram_spec` (e.g. `kind="reclamation-and-alerts"`, `kind="subscription-isolation"`, `kind="meta-factory-specs"`, `kind="auth-flows"`, `kind="deep-links"`, `kind="serverless-sdk"`, `kind="media-limits"`, `kind="heading-scale"`).
3. **Validate & Audit:** Run `validate_telegram_payload` (`idle-reclamation`, `subscription-isolation`, `meta-factory-capacity`, `phone-e164`, `deep-link`, `rich-html`, `widget-html`, `mtproto-range`, `tgcloud-config`, etc.) and `audit_telegram_code(strict=true)` before shipping!
