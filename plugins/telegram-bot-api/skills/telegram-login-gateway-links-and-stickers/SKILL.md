---
name: telegram-login-gateway-links-and-stickers
version: 16.0.0
description: >-
  Official Log In With Telegram OpenID Connect (oauth.telegram.org PKCE S256 + JWKS + COOP popup trap + EdDSA scope rule vs Legacy Widget SHA256 vs Mini App WebAppData HMAC), Official Telegram Gateway API OTP ($0.01/code, ttl 30-3600s refund, webhook HMAC), Complete Deep Links (t.me/tg:///tonsite://, 26 reserved subdomains, bare channel IDs), Stickers & Custom Emoji (.PNG/.WEBP/.TGS 60fps 64KB/.WEBM VP9 256KB zero-audio, 100x100, needs_repainting), StarRef Affiliates, Test DC, Special System Placeholder IDs (777000/1087968824/136817688), sender_chat FSM isolation, ChatMemberRestricted.is_member trap, and Basic->Supergroup migration.
license: MIT
---

# Telegram Login OIDC, Gateway API, Deep Links, Stickers/StarRef & System IDs / ChatMember Lifecycle

Use this skill whenever building web/mobile authentication ("Log In With Telegram" OIDC or Legacy Widget), phone OTP verification via Official Telegram Gateway API, deep link generators/parsers, sticker/custom-emoji pipelines, Stars Affiliate (`StarRef`) programs, Test Environment setups, or moderation/FSM handlers touching `sender_chat`, anonymous admins, linked channels, `ChatMember` states, or `migrate_to_chat_id`.

## 1. Zero-Guesswork Offline MCP Lookup
- `query_telegram_docs(topicId="/telegram/login-oidc-and-gateway", query="oauth.telegram.org PKCE JWKS COOP EdDSA gatewayapi ttl webhook")`
- `query_telegram_docs(topicId="/telegram/deep-links-stickers-affiliates", query="reserved subdomains TGS WEBM 100x100 StarRef test server")`
- `query_telegram_docs(topicId="/telegram/system-ids-and-member-lifecycle", query="777000 1087968824 136817688 sender_chat restricted is_member migrate_to_chat_id")`
- `lookup_telegram_spec(kind="auth-flows")` / `lookup_telegram_spec(kind="deep-links")` / `lookup_telegram_spec(kind="system-ids-stickers")`
- `get_telegram_recipe(name="oidc", category="web-auth-gateway")` / `get_telegram_recipe(name="gateway-api", category="web-auth-gateway")` / `get_telegram_recipe(name="sender-chat", category="bot-factory")`
- `validate_telegram_payload(mode="deep-link", url="https://t.me/example_bot?start=ref_123")`

## 2. Non-Negotiable Invariants
1. **Official "Log In With Telegram" OIDC & `COOP` Trap (TG-080, TG-082):**
   - Discovery: `https://oauth.telegram.org/.well-known/openid-configuration`; authorization: `/auth`; token: `/token`; JWKS: `/.well-known/jwks.json`. PKCE (`S256`) is supported; there is **no `UserInfo` endpoint** — extract claims directly from the verified `id_token` JWT.
   - `Cross-Origin-Opener-Policy: same-origin` breaks the `telegram-login.js` popup `postMessage` bridge — serve `Cross-Origin-Opener-Policy: same-origin-allow-popups` on login routes.
   - Asymmetric signing algorithms `EdDSA` / `ES256K` restrict `scope` strictly to `openid` (passing `profile` or `phone` fails).
2. **Never Confuse the Two Telegram HMAC Secrets (TG-081):**
   - **Legacy Login Widget & Gateway API Webhooks:** `secret_key = SHA256(token)`.
   - **Mini Apps `initData`:** `secret_key = HMAC_SHA256(key="WebAppData", msg=bot_token)` (or third-party zero-token Ed25519 `signature`).
3. **Official Telegram Gateway API (`gatewayapi.telegram.org`, TG-083):**
   - `$0.01`/code; `ttl` strictly `30..3600` seconds (undelivered/unread codes auto-refund); `code_length` `4..8`.
   - Verify delivery webhooks by computing `HMAC_SHA256(SHA256(api_token), X-Request-Timestamp + "\n" + raw_body)` in constant time.
4. **Deep Links, Stickers/Custom Emoji, StarRef & Test Environment (TG-088):**
   - Deep links use **bare positive MTProto IDs** (`t.me/c/<bare_id>/<msg>`, NEVER `-100`); `start`/`startgroup`/`startapp` payloads are strictly `1–64` chars `[A-Za-z0-9_-]`; `26` explicit reserved `<sub.t.me>` subdomains (`addemoji`..`www`) plus single letters are NOT rewritten to `t.me/<sub>`.
   - Stickers/Custom Emoji: static `.PNG`/`.WEBP` (`512px` / `100x100` emoji, `<= 512 KB`); animated `.TGS` (`512x512`, `<= 3s`, exact `60 FPS`, `<= 64 KB`); video `.WEBM` VP9 (`512px` / `100x100` emoji, `<= 3s`, `<= 30 FPS`, `<= 256 KB`, **ZERO audio track** `-an`); pack name ends in `_by_<bot_username>`; set `needs_repainting: true` for adaptive monochrome custom emoji.
   - `StarRef` affiliate programs are raise-only; lowering commission requires setting `commission_permille = 0` and waiting `24h` (`STARREF_AWAITING_END`).
   - Test Environment URL: `https://api.telegram.org/bot<TEST_TOKEN>/test/<METHOD>` (separate Test Ed25519 pubkey; flood limits NOT raised).
5. **Special Placeholder IDs, `sender_chat` & `ChatMember` State Machine (TG-084):**
   - **NEVER ban, mute, or key FSM state on placeholder system user IDs:** `777000` (Telegram Service / channel auto-forward), `1087968824` (`@GroupAnonymousBot`), `136817688` (`@Channel_Bot`). Inspect `message.sender_chat` (and `poll_answer.voter_chat`) BEFORE `from.id`!
   - `ChatMemberRestricted` (`status == "restricted"`) can represent a user who LEFT the chat (`is_member == false` — still restricted if they return). Always check `is_member`!
   - Handle `message.migrate_to_chat_id` atomically inside a single DB transaction (`UPDATE ... SET chat_id = new_id WHERE chat_id = old_id`) and update in-memory caches immediately.
