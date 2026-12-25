---
name: telegram-bot-api-mcp
version: 14.0.0
description: >-
  Offline Telegram Bot API 10.5 & MTProto Layer 233 MCP 2025-11-25 6-shard 4-Plane Hybrid-RRF retrieval (2 ms cold boot, 194 verbatim official methods, 426 official types, 34 Mini Apps JS SDK tables, 29 Bot API 7.0-10.5 changelogs, 39 bibles, 23 recipes, tdesktop iv.style h1-h6/table/button metrics, 8-mode deterministic payload validator incl. real RFC 1950 zlib-9 widget compression, and 68-rule auditor).
license: MIT
---

# Telegram Bot API 10.5 Offline MCP Retrieval & Validation Workflow

Use the bundled zero-dependency **`telegram-bot-api` MCP server (`v14.0.0`, MCP `2025-11-25`)** whenever answering Telegram API questions, designing Rich Messages, building Multi-Tenant Bot Factories, debugging FloodWait/429, or verifying payloads — **never guess method parameters, type fields, `<tg-button>` attributes, heading sizes, or limits from memory!**

## 1. The 15 Offline MCP Tools (`2 ms` Cold Boot · `6` Lazy Brotli-11 Shards)

| Step / Category | Tool | What It Returns (Rich Markdown Default · `format: "json"` Optional) |
| :--- | :--- | :--- |
| **1. Topic Resolve** | `resolve_telegram_topic` | 4-Plane Hybrid RRF (`BM25F + Proximity + Trigram/Damerau + Exact`) across `39` `/telegram/*` bibles |
| **2. Deep Docs** | `query_telegram_docs` | Token-budgeted (`6,000`–`16,000`) sections + auto cross-referenced methods, types & recipes |
| **3. Verbatim Schema** | `inspect_telegram_method` | Exact parameters, types, required flags & anchors for all **`194`** official Bot API 10.5 methods |
| **4. Verbatim Types** | `inspect_telegram_type` | Exact fields, optionality & union members for all **`426`** official Bot API 10.5 types |
| **5. Mini App SDK** | `inspect_telegram_webapp` | Exact `window.Telegram.WebApp` properties, methods & events (`34` official SDK tables) |
| **6. Symbol Lookup** | `find_telegram_symbol` | Cross-vault search across methods, types, rich blocks, updates, error codes & Layer 233 hex IDs |
| **7. Version Diffs** | `diff_telegram_versions` | Official Bot API `7.0` → `10.5` changelog (`29` releases verbatim) |
| **8. Recipes** | `get_telegram_recipe` | `23` copy-paste production recipes (`rich-ui`, `buttons`, `widgets`, `floodwait`, `bot-factory`, `payments-stars`, `mini-apps`, `local-bot-api`, `security-edge`) |
| **9. Spec Tables** | `lookup_telegram_spec` | Instant lookup: `heading-scale`, `rich-block`, `rich-text`, `rich-html-tag`, `button-type`, `update-type`, `limit`, `error-code`, `mtproto-map` |
| **10. Deterministic Validator** | `validate_telegram_payload` | `8` modes: `rich-html`, `rich-ast`, `widget-html` (real RFC 1950 zlib-9), `callback-data`, `utf16-offsets`, `chat-id`, `stars-math`, `factory-budget` |
| **11–13. Virtual Repo** | `glob_telegram_source` / `grep_telegram_source` / `read_telegram_source` | `< 1 ms` zero-shard discovery + regex grep + line-numbered reading across `40` virtual files |
| **14. Code Auditor** | `audit_telegram_code` | Offline deterministic static audit (mirrors `scripts/tg_audit.py` 68 rules) |
| **15. Vault Proofs** | `get_telegram_evidence` | Official spec snapshot counts, 6-shard Brotli-11 SHA-256 checksums, and runtime timings |

## 2. Standard 3-Call Zero-Guesswork Workflow
1. **Schema Check:** Call `inspect_telegram_method` / `inspect_telegram_type` / `inspect_telegram_webapp` to confirm exact wire field names before writing JSON or structs.
2. **Recipe & Constraints:** Call `get_telegram_recipe` or `lookup_telegram_spec` (e.g. `kind="heading-scale"` or `kind="button-type"`).
3. **Validate & Audit:** Run `validate_telegram_payload` (e.g. `mode="rich-html"` or `mode="widget-html"`) and `audit_telegram_code(strict=true)` before shipping!
