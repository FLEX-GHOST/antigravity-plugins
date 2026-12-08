<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Telegram Bot API Plugin Logo" />
</p>

# Telegram Bot API (`v10.5.1`)

An isolated, zero-dependency Antigravity plugin providing the complete **Telegram Bot API (7.x – 10.5)** and **MTProto Layer 233** master engineering standard. Ships **1 progressive-disclosure skill** backed by **24 specialized reference manuals** — no API keys, no MCP server, and no external runtime packages required.

## What's Included

- **Skill:** `telegram-bot-api` (`skills/telegram-bot-api/SKILL.md`)
- **Reference Manuals:** `24` modular domain specs inside `skills/telegram-bot-api/references/`
- **Context Footprint:** Minimal — only skill metadata loads by default; individual reference manuals are read on demand.

## Coverage Overview

| Domain | Reference Manuals | Highlights |
| :--- | :--- | :--- |
| **Rich Messaging & Drafts** | `send_rich_message.md`, `rich_blocks_and_tags.md`, `carousel_and_slideshow.md` | `sendRichMessage`, streaming AI drafts, 24 `InputRichBlock` types, 50-media `<tg-slideshow>` & `<tg-collage>` |
| **Formatting & Visuals** | `html_vs_markdown_formatting.md`, `modern_telegram_features.md`, `replies_quotes_and_accent_colors.md` | Standard HTML vs Rich HTML vs MarkdownV2, `<tg-time>`, `<tg-emoji>`, expandable quotes, spoilers, accents |
| **Bot API 10.x & Widgets** | `bot_api_10_features.md`, `widgets_and_message_media.md` | `setMySettings`, `BotFullInfo`, `t.me/botinvite/`, guest mode, Live Photos, TON wallet types, Chat Share Themes, Layer 233 widgets (4 KB zlib-9 / 32 KB UTF-8) |
| **Interactions & Menus** | `keyboards_and_interactions.md`, `custom_emojis_and_in_message_buttons.md`, `inline_mode_and_search.md`, `commands_menu_and_batch_actions.md` | Inline/reply keyboards, `copy_text`, `<tg-button-row>`, `BotCommandScope`, native `copyMessage` broadcasts |
| **Monetization & Business** | `telegram_stars_and_gifts.md`, `payments_and_passport.md`, `subscriptions_verification_and_boosts.md`, `telegram_business_and_secretary.md` | Telegram Stars (`XTR`), Paid Media, Star Gifts, Payments 2.0, Secretary mode, paid broadcasts |
| **Platform & Administration** | `mini_apps_modern_specs.md`, `stories_and_admin_rights.md`, `chat_admin_and_forum_topics.md`, `media_albums_and_location.md`, `games_and_high_scores.md` | Fullscreen Mini Apps, Stories API, forum topics, media groups, HTML5 games |
| **Reliability, Scale & SDKs** | `network_webhooks_and_limits.md`, `high_load_and_floodwait_architecture.md`, `code_recipes_and_helpers.md` | All 29 `Update` types, webhook fast-ACK, Redis Lua GCRA & atomic cooldowns, TDLib `NetQueryDelayer` / MTProto `-429`, Little's Law 1M+ broadcasts, `--filter` sharding, Rust / Python / TS recipes |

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
