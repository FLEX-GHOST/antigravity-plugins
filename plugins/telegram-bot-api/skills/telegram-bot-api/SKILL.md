---
name: telegram-bot-api
version: 14.0.0
description: 'Offline Telegram Bot API 7.x-10.5 & MTProto Layer 233 Suite with 15-tool MCP 2025-11-25 server (2 ms boot, 6-shard Brotli-11 vault, 194 official methods, 426 types, 34 Mini Apps JS SDK tables, 29 Bot API 7.0-10.5 changelogs, 39 bibles, tdesktop iv.style h1-h6/table/button metrics, 8-mode payload validator), 35 reference manuals, and 68-rule tg_audit.py.'
license: MIT
---
# Telegram Bot API Universal Master Standard & Architecture Manual

This skill is the single source of truth for Telegram Bot API engineering, covering all architectural domains from low-RAM multi-tenant foundations to cutting-edge **Bot API 10.5** (released November 22, 2026) and MTProto Layer 233 widgets (verified directly against official `core.telegram.org/bots/api` specifications).

---

## 1. Quick Navigation: Offline MCP Server (`15` Tools) & `35` Dedicated Reference Manuals

Query live official schemas (`194` methods, `426` types, `34` Mini Apps JS SDK tables, `29` Bot API 7.0–10.5 changelogs) and validate payloads offline via the bundled zero-dependency **`telegram-bot-api` MCP server (`v14.0.0`, `2 ms` boot)** — or read any of the **35 specialized manuals** in [`references/`](references/) plus the **68-rule offline CLI auditor** in [`scripts/tg_audit.py`](scripts/tg_audit.py):

| Manual | Scope & Core Topics | Direct Link |
| :--- | :--- | :--- |
| **1. Rich Message & Drafts** | `sendRichMessage`, `sendRichMessageDraft`, `sendMessageDraft`, streaming AI lifecycles, and `stopped_message_generation`. | [`send_rich_message.md`](references/send_rich_message.md) |
| **2. Rich Blocks & HTML Tags** | The 24 `InputRichBlock` types and all Rich HTML tags (`<tg-slideshow>`, `<tg-collage>`, `<details>`, `<table>`, `<aside>`, `<tg-map>`, `<tg-button>`, `<tg-thinking>`). | [`rich_blocks_and_tags.md`](references/rich_blocks_and_tags.md) |
| **3. Formatting & Escaping** | Standard HTML vs Rich HTML vs MarkdownV2 vs Legacy Markdown, escaping tables, nesting constraints, and line-break invariants. | [`html_vs_markdown_formatting.md`](references/html_vs_markdown_formatting.md) |
| **4. Visual Core Features** | `expandable_blockquote`, localized `<tg-time>` (`r|w?[dD]?[tT]?`), custom emoji `<tg-emoji>`, `message_effect_id`, `show_caption_above_media`, and `has_spoiler`. | [`modern_telegram_features.md`](references/modern_telegram_features.md) |
| **5. Custom Emojis & Buttons** | Inline custom emojis, `<tg-button-row>`, `<tg-button>`, monochrome repainting (`needs_repainting`), and buttons with embedded dates/emojis. | [`custom_emojis_and_in_message_buttons.md`](references/custom_emojis_and_in_message_buttons.md) |
| **6. Stars, Media & Gifts** | Telegram Stars (`XTR`), Paid Media (`sendPaidMedia`), Star Gifts (`sendGift`, `getOwnedGifts`, `convertGiftToStars`), and 1,000 msg/s Paid Broadcasts. | [`telegram_stars_and_gifts.md`](references/telegram_stars_and_gifts.md) |
| **7. Bot API 10.x Innovations** | `setMySettings`, `BotFullInfo` split, `t.me/botinvite/`, TON wallet cards/transfers, Chat Share Themes, Guest Mode, Inter-Bot Communication, Live Photos, Modern Polls, and Communities. | [`bot_api_10_features.md`](references/bot_api_10_features.md) |
| **8. Keyboards & Interactions** | Inline Keyboards (`copy_text`, `switch_inline_query`), Reply Keyboards (`request_users`, `request_chat`), removal, force replies, and UX rules. | [`keyboards_and_interactions.md`](references/keyboards_and_interactions.md) |
| **9. Business & Secretary Mode** | Secretary Mode, `business_connection_id`, 48-hour editing rule for account-owner messages, Star transfers, and deep links (`/start bizChat...`). | [`telegram_business_and_secretary.md`](references/telegram_business_and_secretary.md) |
| **10. Stories & Admin Rights** | Telegram Stories API (`postStory`, `editStory`, `StoryArea`), Chat Administrator Rights, and Forum Topic permissions. | [`stories_and_admin_rights.md`](references/stories_and_admin_rights.md) |
| **11. Inline Mode & Search** | Inline Mode lifecycle (`answerInlineQuery`), 13+ `InlineQueryResult` types, detached `InputMessageContent`, and Switch to PM / Mini App buttons. | [`inline_mode_and_search.md`](references/inline_mode_and_search.md) |
| **12. Payments & Passport** | Telegram Payments 2.0, Stars vs Fiat invoices, two-phase pre-checkout handshake, and Telegram Passport KYC encryption. | [`payments_and_passport.md`](references/payments_and_passport.md) |
| **13. Network, Webhooks & Limits**| Webhooks (`secret_token`, subnets, TLS 1.2+, `max_connections`), rate limits, FloodWait basics, all 29 `Update` types, and file limits (20MB/50MB/2GB). | [`network_webhooks_and_limits.md`](references/network_webhooks_and_limits.md) |
| **14. Mini Apps Modern Specs** | Fullscreen mode, Orientation Lock (`lockOrientation`), Device Safe Area (`safeAreaInset`), Home Screen icons, and BottomButton custom emojis. | [`mini_apps_modern_specs.md`](references/mini_apps_modern_specs.md) |
| **15. Quotes & Accent Colors** | Replies 2.0 (`ReplyParameters.quote`), vertical striped quote bars, chat `accent_color_id`, pattern emojis, and ephemeral messages. | [`replies_quotes_and_accent_colors.md`](references/replies_quotes_and_accent_colors.md) |
| **16. Subscriptions & Boosts** | Paid Star channel subscriptions (`createChatSubscriptionInviteLink`), organization verification (`verifyChat`, `verifyUser`), and boost level analytics. | [`subscriptions_verification_and_boosts.md`](references/subscriptions_verification_and_boosts.md) |
| **17. Code Recipes & SDKs** | Production implementations, data types, sanitizers, and streaming draft controllers in Rust, Python, and TypeScript. | [`code_recipes_and_helpers.md`](references/code_recipes_and_helpers.md) |
| **18. Commands, Menus & Batches**| All 7 `BotCommandScope` types, localized descriptions, `MenuButtonWebApp`, `copyMessages`, `forwardMessages`, and `sendDice`. | [`commands_menu_and_batch_actions.md`](references/commands_menu_and_batch_actions.md) |
| **19. Media, Albums & Location** | `sendMediaGroup` (2-10 items, `InputMedia`), `sendLocation` (indefinite live), `sendVenue`, `sendContact`, and `sendPoll` (quizzes). | [`media_albums_and_location.md`](references/media_albums_and_location.md) |
| **20. Chat Admin & Forum Topics** | Forum topics (`createForumTopic`, 6 icon colors), General topic lifecycle, `banChatMember` rules, and invite links with join requests. | [`chat_admin_and_forum_topics.md`](references/chat_admin_and_forum_topics.md) |
| **21. Games & High Scores** | HTML5 Games API (`sendGame`, `callback_game`), leaderboards (`setGameScore`, `getGameHighScores`), and in-app canvas delivery. | [`games_and_high_scores.md`](references/games_and_high_scores.md) |
| **22. Carousel & Slideshow** | Exhaustive architecture of Carousels (`<tg-slideshow>`, `InputRichBlockSlideshow`), Collages (`<tg-collage>`), 50-media limit, per-slide spoilers, `<figcaption>`, `<cite>`, swipe physics, mixed media, multipart uploads, and production SDK patterns. | [`carousel_and_slideshow.md`](references/carousel_and_slideshow.md) |
| **23. Widgets & Mini-HTML Media** | `messageMediaWidget` (Layer 233), Bot API 10.4 (`sendWidget`, `sendSharedWidget`, `widget_query`, `shared_widget_query`, `WidgetQueryType` TON queries), mini-HTML 4KB/32KB specs, zlib RFC 1950, and dual state. | [`widgets_and_message_media.md`](references/widgets_and_message_media.md) |
| **24. High-Load & FloodWait** | Million-scale 3-tier queue architecture, Redis Lua atomic cooldown & GCRA scripts, Bot API `429` vs TDLib `NetQueryDelayer` `420` vs MTProto `-429`, `getFile` `#755` media download limits, streaming draft throttling, Little's Law paid broadcasts + Stars cap, WAR session ordering, and `--filter` local server sharding. | [`high_load_and_floodwait_architecture.md`](references/high_load_and_floodwait_architecture.md) |
| **25. 100K-Bot Multi-Tenant Factory** | Stateless `/webhook/{tenant_key}` multiplexing, zero-RAM idle tenant hydration, single global HTTP/2 pool, noisy-neighbor isolation, `X-Telegram-Bot-Api-Secret-Token` constant-time auth, `--filter` Nginx sharding, and Mini App `initData` HMAC-SHA256 verification. | [`multi_tenant_100k_bot_factory.md`](references/multi_tenant_100k_bot_factory.md) |
| **26. Button Styling (Bot API 9.4+)** | Native `style` (`primary`/`success`/`danger`) + `icon_custom_emoji_id`, zero-loss converters, Premium emoji error isolation (strip ONLY emoji, NEVER `style`), `<tg-button-row>` vs `<p>`, and Zero Duplicate Emoji Exclusivity. | [`button_styling_and_botapi_94_plus.md`](references/button_styling_and_botapi_94_plus.md) |
| **27. Go & Rust FloodWait Recipes** | Production zero-panic Go 1.24–1.27 & Rust Edition 2024 implementations: atomic multi-bucket Redis Lua (`take_all_or_none.lua`), shared `AtomicU64`/`atomic.Int64` cooldown gate, Little's Law AIMD budget, fast-ACK webhooks, and `initData` verifier. | [`floodwait_go_and_rust_implementations.md`](references/floodwait_go_and_rust_implementations.md) |
| **28. Reactive 429 & 0ms Panel Coalescing** | Zero-synthetic-cap per-chat reactive 429 (reserving GCRA strictly for mass broadcasts), `0 ms` single-flight callback panel coalescing + `PANEL_LAST_HASH` zero-HTTP dedup, concurrent `answerCallbackQuery` unlock (`#636`), HTTP/1.1 `pool_idle_timeout <= 55s` against `api.telegram.org` `nginx`, and error-chain token redaction. | [`gcra_priority_pacing_and_panel_coalescing.md`](references/gcra_priority_pacing_and_panel_coalescing.md) |
| **29. Ultra-Low-RAM & Zero Cold-Start** | All-active worst-case memory architecture: `CompactMap` + `OnceLock` zero-byte optional caches, unified `(Option<V>, Instant)` unpoisoned negative caching, `/proc/meminfo`+`RLIMIT_NOFILE` dynamic hot budgets, SQLite `LOOKASIDE=0`/`SMALL_MALLOC`/`cache_size=-64`/`soft_heap_limit`, event-gated central sweeper + off-worker OS memory purge, lazy optional subsystems, and keyset boot pre-warming. | [`ultra_low_ram_hyperscale_and_zero_cold_start.md`](references/ultra_low_ram_hyperscale_and_zero_cold_start.md) |
| **30. Edge Hardening, Dedup & Isolation** | Cloudflare `Under Attack Mode` ASNs (`AS62041`/`AS44907`), Nginx `proxy_intercept_errors off` webhook survival, 16-worker UDS + `SO_REUSEPORT` + panel load shedder, 4-stage ingress gate (secret, negative hash cache, 60s age gate exempting interactive updates, post-activation watermark), sovereign 6-dimension isolation, canonical `chat_id`/`query_id`/anti-reaction `edit_fingerprint`, safe temporary kick (`until_date = now+35s`), prepared Mini App auth, and bot-scoped self-healing `file_id` cache. | [`webhook_edge_hardening_dedup_and_isolation.md`](references/webhook_edge_hardening_dedup_and_isolation.md) |
| **31. Local Bot API Server Ops & Migration** | Exact `tdlib/telegram-bot-api` flags (`--local` 2 GB/`file://`, `--http-ip-address`, `--http-stat-port`, `--filter=rem/mod`, `--log-max-file-size`), absolute local `file_path` handling, cloud→local (`logOut`) & zero-loss local→local (`deleteWebhook`→`close`→move `<bot_id>/`) migrations, and disk hygiene. | [`local_bot_api_server_ops_and_migration.md`](references/local_bot_api_server_ops_and_migration.md) |
| **32. Stars (`XTR`) Idempotent Payments** | Official `XTR` rules (`provider_token=""`, exact 1 `LabeledPrice`), 10-second `pre_checkout_query` `P0` SLA (never fulfill here!), atomic `UNIQUE(telegram_payment_charge_id)` fulfillment ledger, multi-use invoice replay defense, `refundStarPayment`, `editUserStarSubscription`, and 24h outage reconciliation. | [`stars_payments_idempotency_and_refund_architecture.md`](references/stars_payments_idempotency_and_refund_architecture.md) |
| **33. Mini Apps Ed25519 Auth & Storage** | Official third-party zero-`bot_token` Ed25519 `signature` verification (`<bot_id>:WebAppData\n`, official prod/test pubkeys, unpadded base64url trap in Go & Rust), `DeviceStorage`, `SecureStorage`, `CloudStorage`, and banning `initDataUnsafe`. | [`mini_apps_ed25519_third_party_auth_and_storage.md`](references/mini_apps_ed25519_third_party_auth_and_storage.md) |
| **34. Multi-Tenant Bot Factory Blueprint** | End-to-end first-shot multi-tenant Telegram Bot Factory manual for **Rust `1.101`, Go `1.26–1.27`, Python `3.13/3.14`, and TypeScript/Node `22/24`**: 4-level sovereign isolation, Linux/Nginx/Cloudflare scoped WAF + 0-RTT webhook delete fast-path, lease-pinned bounded SQLite working sets + inode-verified migrations, `XChaCha20-Poly1305` AEAD vault + keyed HMAC routing, MTProto receiver drop, rotating lock-free logger, live port probing, heavy work offloading, and dual stress verification. | [`bot_factory_architecture_blueprint.md`](references/bot_factory_architecture_blueprint.md) |
| **35. Interactive Rich UI, `h1`–`h6`, Tables & Buttons** | Verbatim Bot API 10.5 / Layer 233 / `tdesktop/iv/iv.style` guide: `h1`–`h6` exact font scale (`19px..14px` chat / `30px..15px` IV), all 3 in-message button patterns (`<tg-button-row>` `pageBlockButtonRow#6d640318`, inline `<p><tg-button>` `textButton#afc79cd6`, framed table-cell `<table bordered><tr><th><tg-button>`), all 9 official `<tg-button>` types, `<table bordered striped compact>`, `<details>`, `<blockquote><cite>`, `<footer>`, `is_rtl`, and live `editMessageText(rich_message)`. | [`rich_interactive_ui_and_buttons_cookbook.md`](references/rich_interactive_ui_and_buttons_cookbook.md) |

### Built-In Offline CLI Auditor (`scripts/tg_audit.py` — 68 Rules)
```bash
python3 scripts/tg_audit.py /path/to/bot-repo --strict
```

---

## 2. Core Operational Pillars & Anti-Patterns Checklist

### Pillar 1: Formatting Pipelines & Mention Sanitization
- **Standard Messages (`sendMessage` with HTML)**: Only raw `\n` creates line breaks. Never send `<br>` (causes HTTP 400).
- **Rich Messages (`sendRichMessage`)**: The HTML parser follows web standards; literal `\n` collapses into a single space `" "`. You **must** convert newlines to `<br/>`.
- **Zero-Width Mention Sanitization**: Never emit empty mention tags `<a href="tg://user?id=..."></a>` when user names contain invisible code points (`\u{200B}`..`\u{200F}`, `\u{FEFF}`). Always filter invisible characters and fallback to `@username` or generic labels. Join mention lists via `.join()` rather than postfixing delimiters.

### Pillar 2: Low-RAM Architecture & Real-Time Presence Validation
- In high-density or multi-tenant bot runtimes: **NEVER use heavy MTProto session queries (`iter_participants`)** to sample members (inflates RAM with TL struct deserialization and long-lived TCP socket buffers).
- **Always use local embedded storage (SQLite / Key-Value cache)** combined with lightweight HTTP Bot API `getChatMember` / `getChatAdministrators` for deterministic, low-memory member sampling and presence tracking.
- **Dynamic Cache Invalidation**: When `getChatMember` reports `left`, `kicked`, or returns 400, immediately purge the user record from the local chat store to prevent ghost mentions.

### Pillar 3: Webhook Verification, FloodWait & Million-Scale Resilience
- Always protect webhook endpoints using constant-time `X-Telegram-Bot-Api-Secret-Token` validation and TLS 1.2+ on supported ports (`443`, `80`, `88`, `8443`), allowlisting `149.154.160.0/20` and `91.108.4.0/22`.
- **Fast-ACK & Per-Chat Ordering**: Enqueue updates to a broker partitioned by `chat_id` (prevents Write-After-Read session races) and return `HTTP 200 OK` immediately (`< 20 ms`). Never sleep for `retry_after` inside a webhook request.
- **Coordinated `429` Cooldowns**: Read `parameters.retry_after` (JSON integer, seconds — never regex `description`, never default missing values to `0`). Persist `max(current_deadline, now + retry_after + additive_jitter)` atomically across all workers via Redis Lua; never subtract jitter from Telegram's wait.
- **Timeouts ≠ `429`**: A `429` is a confirmed rejection; a network timeout leaves delivery **unknown** — do not auto-retry timeouts identically to `429`. Isolate `P0` (`pre_checkout_query`, `widget_query`, callbacks) from `P3` broadcasts. Self-hosting `telegram-bot-api` does **not** raise flood limits. Consult [`high_load_and_floodwait_architecture.md`](references/high_load_and_floodwait_architecture.md).

### Pillar 4: Interactive Keyboards Standard
- Use `CopyTextButton` (`copy_text`) for one-tap clipboard copying of referral codes or keys.
- Keep inline button grids compact and use semantic text labels rather than unstyled emoji dumps.

### Pillar 5: Carousels & Slideshows Standard
- Use `<tg-slideshow>` (HTML) or `InputRichBlockSlideshow` (AST) for horizontal swipeable carousels supporting up to **50 media attachments** (5x of `sendMediaGroup`).
- For per-slide spoilers, use Structured Blocks AST (`has_spoiler: true`). For complete specs, consult [`carousel_and_slideshow.md`](references/carousel_and_slideshow.md).

### Pillar 6: Canonical Entity Resolution & Strict Zero-Fallback Standard
- **The Bot API `getChat` Boundary**: Per official Telegram Bot API specification (`https://core.telegram.org/bots/api#getchat` verified via Context 7), `chat_id=@username` is strictly reserved for channels and supergroups. Passing a user's `@username` returns `HTTP 400 Bad Request: chat not found`. Bot API has no endpoint to resolve arbitrary users by username.
- **Canonical Resolution via MTProto**: In hybrid architectures, resolve arbitrary usernames exclusively through Telegram MTProto (`client.resolve_username(clean)`).
- **Strict Zero-Fallback Invariant**:
  - Follow a single canonical execution path: parse numeric IDs directly (`parse::<i64>()`), or resolve usernames directly via MTProto.
  - **NEVER** construct fallback ladders or cascading retries across multiple database tables.
  - If resolution fails, fail fast and log the failure cleanly. Consult [`code_recipes_and_helpers.md`](references/code_recipes_and_helpers.md#15-canonical-telegram-entity--username-resolution-protocol-strict-zero-fallback-standard).

### Pillar 7: Native Broadcast Architecture (`copyMessage` Exclusivity)
- **Zero-Forwarding for Real Broadcasts**: Broadcast features (`broadcast_all`, `broadcast_groups`, `broadcast_private`) must use `copyMessage` exclusively.
- **Never Switch to `forwardMessage` for Custom Emojis or Stickers**: `copyMessage` fully preserves all message types, custom emojis, formatting entities, stickers, and media without creating a "Forwarded from" attribution header. *(Bot API 10.4 exception: HTML widget messages cannot be copied using `copyMessage` or `copyMessages`.)*
- **Forwarding Reservation**: `forwardMessage` is reserved exclusively for explicitly requested forward broadcast commands (`forward_broadcast_*` / "توجيه").

### Pillar 8: Widgets & Mini-HTML Media Architecture (Bot API 10.4 / Layer 233)
- **Strict Size Thresholds**: Mini-HTML must not exceed **32 KB (32,768 bytes)** raw UTF-8 and **4 KB (4,096 bytes)** when compressed via RFC 1950 zlib-9 (`gzcompress($html, 9)`). Exceeding either boundary causes immediate `INPUT_MEDIA_WIDGET_TOO_LARGE`.
- **Zero-Network Sandbox Boundary**: Embedded mini-HTML cannot access external resources, CDNs, or network APIs (`fetch`, WebSockets, `XMLHttpRequest`). Images must be inline `data:` URIs only.
- **Immutable Code, Mutable State**: Widget HTML source is immutable once dispatched. State updates are bot-controlled via `chat_data` (chat-scoped, never forwarded) and `public_data` (globally synchronized across all instances and forwards).
- **Production Delivery Constraints (Bot API 10.4 Final)**: In the production environment, `sendWidget` / `sendSharedWidget` currently operate in **private chats only**, auto-enable protected content (non-forwardable), inline widget results are disabled in production, and widget messages cannot be copied via `copyMessage`/`copyMessages`.
- **Query Types & Privacy**: Both `WidgetQuery` and `SharedWidgetQuery` carry `widget_id: String` and `type: WidgetQueryType` (`data` with optional `wallet_card`, `sign_data` signed for `bot<bot_id>`, or `sent_transaction` with `msg_hash`). Forwarded shared-widget interactions dispatch `shared_widget_query` containing strictly `(id, from, type, data, widget_id)`—with zero chat or message context leaked. Voter uniqueness is counted by `(widget_id, from.id)`.
- **Decompression Traps**: Payload uses RFC 1950 (zlib with 2-byte header and 4-byte Adler-32 trailer). Never decompress with raw deflate (RFC 1951) or gzip (RFC 1952). Consult [`widgets_and_message_media.md`](references/widgets_and_message_media.md).

### Pillar 9: Bot API 10.5 Breaking Invariants & Programmatic Settings
- **`BotFullInfo` Split (`getMe`)**: `getMe` returns **`BotFullInfo`**, NOT `User`. Bot-only flags (`can_join_groups`, `can_read_all_group_messages`, `supports_inline_queries`, `supports_guest_queries`, `can_manage_bots`, etc.) were **removed from `User`**. `BotFullInfo` also adds `active_usernames`, `inline_query_placeholder`, `needs_inline_query_location`, and `has_topic_sidebar`.
- **Programmatic Settings (`setMySettings`)**: Use exact parameter names (`supports_inline_queries`, `can_read_all_group_messages` where `true` **disables** privacy mode, `has_topics_enabled`, `has_topic_sidebar`, `callback_query_mode`: `"default" | "auto" | "inline"`, `inline_feedback_share_denominator`: `0 | 1 | 10 | 100 | 1000`). Unspecified parameters stay unchanged.
- **Callback Query Mode**: When `callback_query_mode` is `"auto"` or `"inline"`, `CallbackQuery` from bot-sent messages may deliver `inline_message_id` instead of `message`. Handle both shapes defensively.
- **Expandable Rich Blockquote AST**: `RichBlockExpandableBlockQuotation` and `InputRichBlockExpandableBlockQuotation` replaced `text` with `blocks` (`Array<RichBlock>` / `Array<InputRichBlock>`).
- **AreaPosition Rename (10.4)**: `StoryAreaPosition` was renamed to `AreaPosition` (shared with `TonWalletCardSticker`). Consult [`bot_api_10_features.md`](references/bot_api_10_features.md).

### Pillar 10: Zero-Synthetic-Cap Reactive 429 & 0ms Coalesced Callback Panel Edits
- **Zero Synthetic Per-Chat Limits (Telegram Official Guidance):** Per official Telegram guidance & TDLib maintainer clarifications (`tdlib/td#2592`, `#1062`, `#1331`, `tdlib/telegram-bot-api#648`), server-side flood controls are dynamic and unspecified — imposing artificial local per-chat caps or fake countdown popups drops legitimate bursts and degrades UX. Fire interactive commands and group replies at `0 ms` directly, and honor ONLY real Telegram HTTP `429` (`parameters.retry_after`) strictly isolated per `(bot_hash, bare_chat_id)`. Reserve proactive GCRA (`~28–30 msg/s` / paid `1,000 msg/s`) strictly for mass outbound broadcasts.
- **0ms Single-Flight Callback Panel Coalescing + Concurrency Unlock (`#636`):** Telegram Bot API will NOT deliver the next `callback_query` from the same user until `answerCallbackQuery` completes — ALWAYS execute `answerCallbackQuery` concurrently (`tokio::join!`) or before heavy edits. Collapse rapid button taps per `(bot_hash, bare_chat_id, msg_id)` behind a `0 ms` single-flight slot with monotonic revision ordering, `PANEL_LAST_HASH` zero-HTTP duplicate suppression, smart markup-into-full-edit merging, RAII `SlotReleaseGuard`, and silent `"message is not modified"` handling. Keep HTTP/1.1 `pool_idle_timeout <= 55s` against `api.telegram.org` (`nginx/1.30.7` keepalive boundary) and redact `/bot<id>:<secret>` across HTTP error chains. Consult [`gcra_priority_pacing_and_panel_coalescing.md`](references/gcra_priority_pacing_and_panel_coalescing.md).

### Pillar 11: Ultra-Low-RAM All-Active Hyperscale & Zero Cold-Start
- **All-Active Readiness**: Avoid per-tenant `DashMap::new()` shard overhead (use `RwLock<AHashMap>` + `OnceLock` lazy maps), share immutable config via `Arc`, size hot-context budgets dynamically from `/proc/meminfo` + `RLIMIT_NOFILE`, and harden per-tenant SQLite (`SQLITE_CONFIG_LOOKASIDE=0`, `SMALL_MALLOC=1`, `cache_size=-64`, `soft_heap_limit`).
- **Event-Gated Central Sweeper & Lazy Heavy Subsystems**: Replace per-bot timers with ONE cooperative central sweeper driven by atomic dirty/feature flags, offloading `sqlite3_release_memory`/`jemalloc` purge/`malloc_trim` to `spawn_blocking`. Never block context hydration on MTProto or voice handshakes. Consult [`ultra_low_ram_hyperscale_and_zero_cold_start.md`](references/ultra_low_ram_hyperscale_and_zero_cold_start.md).

### Pillar 12: Edge Survival, Sovereign Isolation & Canonical Deduplication
- **Cloudflare & Nginx Survival**: Allowlist `AS62041` & `AS44907` under Cloudflare Under Attack Mode; disable `proxy_intercept_errors` inside Nginx `location /webhook/` so 5xx never becomes a `200 OK` HTML page.
- **4-Stage Ingress Gate, Force-Sub Race Protection & Sovereign Isolation**: Enforce constant-time secret auth → unpoisoned negative token-hash cache → `60s` age gate (strictly exempting `callback_query`, `inline_query`, `chosen_inline_result`, `pre_checkout_query`, `chat_member`, `my_chat_member`, `widget_query`) → post-activation watermark, split across dual-lane `ResourceGovernor` semaphores. Protect live force-subscription caches with `probe_started_at` monotonic timestamps so stale `getChatMember` HTTP probes never overwrite fresher `chat_member` webhook events, plus a `60s` negative cache for `ChannelInaccessible`. Enforce strict tenant isolation (`WHERE scope_id = ?1`, task-local `BOT_SCOPE`, 3-tier SHA-256 disk sharding, zero cross-tenant authority, bot-scoped `file_id` caches).
- **Canonical Dedup & Safe Moderation**: Normalize `-100` chat IDs and `i64 as u64` callback query IDs; require `edit_date` + content fingerprint before acting on `edited_message` (reactions fire `edited_message`!); use `until_date = now + 35s` on temporary `banChatMember` kicks and `use_independent_chat_permissions: true` on `restrictChatMember`. Consult [`webhook_edge_hardening_dedup_and_isolation.md`](references/webhook_edge_hardening_dedup_and_isolation.md).




