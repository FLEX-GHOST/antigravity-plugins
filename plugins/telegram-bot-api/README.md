<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Telegram Bot API Plugin Logo" />
</p>

# Telegram Bot API (`v13.0.0`)

An isolated, zero-dependency Antigravity plugin providing the complete **Telegram Bot API (7.x – 10.5, Nov 2026)**, **MTProto Layer 233**, and **Cross-Language Multi-Tenant Bot Factory Production Architecture** master engineering standard. Ships an **always-on directive (`rules/AGENTS.md`)**, **1 progressive-disclosure skill** backed by **34 Exa-verified reference manuals**, and a **62-rule multi-language offline CLI auditor (`tg_audit.py`)** — no API keys, no MCP server, and no external runtime packages required.

## What's Included

- **Always-On Directive:** `rules/AGENTS.md` (Multi-tenant Bot Factory blueprint for Rust/Go/Python/TS, zero-synthetic-cap reactive per-chat 429, 0ms single-flight callback coalescing + `PANEL_LAST_HASH` dedup + `#636` concurrent `answerCallbackQuery`, 0-RTT webhook delete fast-path, HTTP keep-alive tuning including `undici` `keepAliveMaxTimeout`, AEAD token vault + keyed HMAC routing, lease-pinned bounded SQLite working sets, force-sub `probe_started_at` race safety, heavy-command offloading with scope propagation, lock-free rotating logs, live MiniApp port probing, scoped Cloudflare WAF & Nginx `proxy_intercept_errors off`, Local Bot API ops, Stars idempotent checkout, and Ed25519 Mini App auth)
- **Skill:** `telegram-bot-api` (`skills/telegram-bot-api/SKILL.md`)
- **Reference Manuals:** `34` modular domain specs inside `skills/telegram-bot-api/references/`
- **Offline CLI Auditor:** `skills/telegram-bot-api/scripts/tg_audit.py` (62 deterministic rules for Rust, Go, Python, TypeScript, and Nginx `.conf` files)
- **Context Footprint:** Minimal — only skill metadata loads by default; individual reference manuals are read on demand.

## Coverage Overview

| Domain | Reference Manuals | Highlights |
| :--- | :--- | :--- |
| **Rich Messaging & Drafts** | `send_rich_message.md`, `rich_blocks_and_tags.md`, `carousel_and_slideshow.md` | `sendRichMessage`, streaming AI drafts, 24 `InputRichBlock` types, 50-media `<tg-slideshow>` & `<tg-collage>` |
| **Formatting & Visuals** | `html_vs_markdown_formatting.md`, `modern_telegram_features.md`, `replies_quotes_and_accent_colors.md` | Standard HTML vs Rich HTML vs MarkdownV2, `<tg-time>`, `<tg-emoji>`, expandable quotes, spoilers, accents |
| **Bot API 10.x & Widgets** | `bot_api_10_features.md`, `widgets_and_message_media.md` | `setMySettings`, `BotFullInfo`, `t.me/botinvite/`, guest mode, Live Photos, TON wallet types, Chat Share Themes, Layer 233 widgets (4 KB zlib-9 / 32 KB UTF-8) |
| **Interactions & Menus** | `keyboards_and_interactions.md`, `custom_emojis_and_in_message_buttons.md`, `inline_mode_and_search.md`, `commands_menu_and_batch_actions.md` | Inline/reply keyboards, `copy_text`, `<tg-button-row>`, `BotCommandScope`, native `copyMessage` broadcasts |
| **Monetization & Business** | `telegram_stars_and_gifts.md`, `payments_and_passport.md`, `stars_payments_idempotency_and_refund_architecture.md`, `subscriptions_verification_and_boosts.md`, `telegram_business_and_secretary.md` | Telegram Stars (`XTR`), 10s `pre_checkout_query` SLA, atomic `telegram_payment_charge_id` idempotent ledger, multi-use invoice replay defense, `refundStarPayment`, Paid Media, Star Gifts, Secretary mode |
| **Platform & Administration** | `mini_apps_modern_specs.md`, `mini_apps_ed25519_third_party_auth_and_storage.md`, `stories_and_admin_rights.md`, `chat_admin_and_forum_topics.md`, `media_albums_and_location.md`, `games_and_high_scores.md` | Fullscreen Mini Apps, zero-token third-party Ed25519 `signature` verification (Go/Rust), `DeviceStorage`/`SecureStorage`, Stories API, forum topics, media groups, HTML5 games |
| **Reliability, Scale, Bot Factory & SDKs** | `bot_factory_architecture_blueprint.md`, `network_webhooks_and_limits.md`, `high_load_and_floodwait_architecture.md`, `multi_tenant_100k_bot_factory.md`, `gcra_priority_pacing_and_panel_coalescing.md`, `ultra_low_ram_hyperscale_and_zero_cold_start.md`, `webhook_edge_hardening_dedup_and_isolation.md`, `local_bot_api_server_ops_and_migration.md`, `button_styling_and_botapi_94_plus.md`, `floodwait_go_and_rust_implementations.md`, `code_recipes_and_helpers.md` | First-shot cross-language Multi-Tenant Bot Factory blueprint (Rust `1.101`, Go `1.26–1.27`, Python `3.13/3.14`, Node `22/24`), 0-RTT synchronous webhook delete fast-path, AEAD `XChaCha20-Poly1305` token vault + keyed HMAC routing, lease-pinned bounded SQLite working sets + inode-verified migrations, all 29 `Update` types, `<2 ms` fast-ACK webhooks, scoped Cloudflare WAF & Nginx `proxy_intercept_errors off`, Local Bot API Server (`--local`/`--filter`/zero-loss migrations), 4-stage ingress gating, zero-synthetic-cap reactive per-chat 429 + proactive broadcast GCRA, 0ms coalesced panel edits + `PANEL_LAST_HASH` + `#636` unlock, `pool_idle_timeout <= 55s` & `undici` `keepAliveMaxTimeout`, force-sub `probe_started_at` race safety, heavy-command offloading with scope propagation, lock-free rotating logs, live MiniApp port probing, and Bot API 9.4+ `style` |

## Core Architectural Pillars

1. **Formatting Pipelines:** `\n` for standard HTML `sendMessage`, `<br/>` for `sendRichMessage`, plus zero-width mention sanitization.
2. **Low-RAM Presence Validation:** Embedded SQLite/KV caching paired with lightweight `getChatMember` invalidation instead of heavy MTProto `iter_participants`.
3. **Million-Scale & Coordinated FloodWait:** Fast-ACK webhooks (`< 20 ms`), `chat_id`-partitioned workers (zero WAR races), `P0`–`P3` priority lanes, atomic Redis `MAX` `retry_after` cooldowns with additive-only jitter, timeout isolation, and `--filter` local server sharding.
4. **Canonical Entity Resolution:** Direct numeric ID parsing or single-path MTProto username resolution with strict zero-fallback fail-fast semantics.
5. **Native Broadcasts:** `copyMessage` exclusivity to preserve formatting, stickers, and custom emojis without forward attribution headers *(note: widget messages cannot be copied via `copyMessage` / `copyMessages`)*.
6. **Sandboxed Mini-HTML Widgets:** Strict 32 KB raw / 4 KB RFC 1950 zlib-9 bounds, zero network access, dual `chat_data` / `public_data` state, `WidgetQueryType` (including TON wallet queries), and string `widget_id`.
7. **Bot API 10.5 Breaking Invariants:** `getMe` returns `BotFullInfo` (stripped from `User`), `setMySettings` manages 15 bot flags including `callback_query_mode`, and expandable rich block quotations use `blocks` instead of `text`.

## License

MIT
