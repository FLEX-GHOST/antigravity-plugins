---
name: telegram-bot-api
version: 10.5.1
description: >-
  Authoritative master standard for the Telegram Bot API (7.x through 10.5) and
  MTProto Layer 233. Use when building, refactoring, scaling, or debugging
  Telegram bots, FloodWait / HTTP 429 retry_after handling, million-scale
  high-load queues, local Bot API server sharding, setMySettings, BotFullInfo,
  webhooks, rich messages, streaming AI drafts, carousels, keyboards, Stars
  payments, TON wallet types, Business mode, guest mode, stories, inline
  search, Mini Apps, or mini-HTML widgets.
license: MIT
---

# Telegram Bot API Universal Master Standard & Architecture Manual

This skill is the single source of truth for Telegram Bot API engineering, covering all architectural domains from low-RAM multi-tenant foundations to cutting-edge **Bot API 10.5** (released November 22, 2026) and MTProto Layer 233 widgets (verified directly against official `core.telegram.org/bots/api` specifications).

---

## 1. Quick Navigation: The 24 Dedicated Reference Manuals

Exhaustive, production-grade documentation is organized across 24 specialized manuals in [`references/`](references/):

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
| **24. High-Load & FloodWait** | Million-scale 3-tier queue architecture, Redis Lua atomic cooldown & GCRA scripts, Bot API `429` vs TDLib `NetQueryDelayer` `420` vs MTProto `-429`, Little's Law paid broadcasts, WAR session ordering, and `--filter` local server sharding. | [`high_load_and_floodwait_architecture.md`](references/high_load_and_floodwait_architecture.md) |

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




