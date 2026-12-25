---
name: telegram-serverless-and-managed-bots
version: 15.0.0
description: 'Official Telegram Serverless (tgcloud V8 sandbox, Drizzle-like SQLite DB without FKs, cache/kv 64KB stores, tasks.enqueue up to 24h, UTC cron schedules, app<id>.tgcloud.ai Mini App endpoints), External Edge Webhooks (Cloudflare Workers ctx.waitUntil early-ACK), Managed Bots (can_manage_bots, KeyboardButtonRequestManagedBot, getManagedBotToken, replaceManagedBotToken, BotAccessSettings, setMySettings, BotFullInfo), AI Streaming Drafts (can_stop, stopped_message_generation), Guest Mode, Guard Bots (10s SLA), and Checklists.'
license: MIT
---
# Telegram Serverless (`tgcloud`), Edge Webhooks, Managed Bots & AI Agent Platform

> **Zero-Guesswork Workflow:** Query the bundled offline **`telegram-bot-api` MCP server (`v15.0.0`)** before writing code:
> - `query_telegram_docs(topicId="/telegram/serverless-and-edge", query="...")`
> - `query_telegram_docs(topicId="/telegram/bot-management-and-ai-platform", query="...")`
> - `lookup_telegram_spec(kind="serverless-sdk")`
> - `get_telegram_recipe(name="tgcloud", category="serverless")`
> - `validate_telegram_payload(mode="tgcloud-config", ...)`
> - `inspect_telegram_method(name="setMySettings")` / `getManagedBotToken` / `sendRichMessageDraft`

## 1. Official Telegram Serverless (`tgcloud`, CLI `v0.3.0`, Dec 8, 2026)
- **Strict Sandbox:** Plain `.js` inside `tgcloud/` (`schema.js`, `lib/` [nested allowed], `handlers/`, `endpoints/`, `tasks/` [flat]). Imports strictly from `'sdk'`/`'sdk/*'` and relative `.js` files inside `tgcloud/`. **NO npm packages, NO filesystem, NO Node `Buffer` (use `Uint8Array`), NO `setTimeout` (use `tasks.enqueue`), NO SQL foreign keys (`.references()`/`foreignKey()` throw and block deploy!).**
- **SQLite `db` + Two-Step Migrations:** `npx tgcloud push` deploys code atomically and **never** alters the live DB; run `npx tgcloud migrate` explicitly (`safe`, `warning`, `manual`, `undocumented`). Drops require `.deprecated('reason')` first. Raw SQL (`db.run`/`all`/`get`/`values`) skips mode conversion.
- **`cache` vs `kv`:** Key `1–128` chars `[A-Za-z0-9_.\-:/]`, JSON value `<= 64 KB` (no `null`/`undefined`/`NaN`/binary/`Map`/`Set`), `ttl` `1..2,592,000s` (30d). `cache` evicts LRU when full; `kv` persists indefinitely, supports `list`/`entries`/`{ consistent: true }`, and throws `LIMIT_EXCEEDED` when full. Use atomic `add`, `replace`, `incr`, `decr`, `compareAndSwap` (`{ bigint: true }` past `2^53 - 1`).
- **`tasks` & `schedules`:** `tasks.enqueue(name, input, { delay | at })` runs at-most-once (no auto-retry). **`at` is Unix SECONDS, NEVER `Date.now()` milliseconds** (max `24h` ahead). Broadcasts self-chain with cursor + `e.parameters.retry_after`. Cron schedules in `tgcloud.jsonc` use 5-field UTC cron; overlapping ticks skip; push `"schedules": {}` to clear.
- **Mini App Hosting & `endpoints/`:** Static build serves at `https://app<app_id>.tgcloud.ai/`. Never set `X-Frame-Options` or put static files under `/api/`. Front-end calls `Telegram.WebApp.Serverless.call('fn', input, cb)` with platform-verified `ctx.initData`; throw `new EndpointError(desc, params)` for client-safe errors.

## 2. External Edge Webhooks (Cloudflare Workers, Lambda, Vercel, Deno, Bun)
- Verify `X-Telegram-Bot-Api-Secret-Token` (constant-time) **before** JSON parse; never put bot token in URL path.
- Always **Early-ACK (`ctx.waitUntil` / queue)** and catch all background errors so slow handlers never trigger Telegram webhook retry storms.
- Pre-supply static `botInfo` to eliminate `getMe` cold-start RTT; deduplicate non-idempotent writes by `update_id`; use 0-RTT JSON response (`{"method":"deleteMessage",...}`) for single-action fast paths.

## 3. Native Managed Bots & Bot API 10.5 Platform Primitives
- **Bot Management (`9.6` -> `10.5`):** Enable via `setMySettings({ can_manage_bots: true })` or `@BotFather` Mini App. Spawn child bots via `https://t.me/newbot/{manager}/{suggested}?name=...`, `KeyboardButton.request_managed_bot` (Premium creators can suggest secondary suffixes `agent`/`ai`/`app`/`game`/`gay`), or Mini App `savePreparedKeyboardButton`.
- **Lifecycle:** Handle `Update.managed_bot` (`ManagedBotUpdated` fires on creation, token change, AND owner transfer!) + `Message.managed_bot_created`. Fetch/rotate tokens via `getManagedBotToken` / `replaceManagedBotToken`; restrict access (`<= 10` whitelisted IDs) via `setManagedBotAccessSettings`.
- **`BotFullInfo` vs `User` (10.5) & `callback_query_mode`:** `getMe` returns `BotFullInfo` (with `active_usernames`, `inline_query_placeholder`, `needs_inline_query_location`, `has_topic_sidebar`). `setMySettings` controls `callback_query_mode` (`"default" | "auto" | "inline"`) and `can_read_all_group_messages` (`true` disables privacy mode). Bulk owner invites: `https://t.me/botinvite/<bot_username>` (up to 10 users, `WriteAccessAllowed.inviter`).
- **AI Streaming Drafts, Guest Mode, Guard Bots & Checklists:** Stream with `sendMessageDraft` / `sendRichMessageDraft` (`can_stop: true`, `keep_on_stop`, handle `stopped_message_generation`, always persist final output before 30s expiry). Answer `guest_message` via `answerGuestQuery`; answer `ChatJoinRequest.query_id` within **10 seconds** via `sendChatJoinRequestWebApp` or `answerChatJoinRequestQuery`; manage Business Checklists (`1–30` tasks) via `sendChecklist`.

Full specifications: [`telegram_serverless_and_edge.md`](../telegram-bot-api/references/telegram_serverless_and_edge.md) · [`bot_management_and_ai_platform.md`](../telegram-bot-api/references/bot_management_and_ai_platform.md).
