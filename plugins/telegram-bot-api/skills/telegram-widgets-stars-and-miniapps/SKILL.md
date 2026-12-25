---
name: telegram-widgets-stars-and-miniapps
version: 14.0.0
description: >-
  Bot API 10.4 Layer 233 Mini-HTML Widgets (4KB RFC 1950 zlib-9 / 32KB raw zero-network sandbox, chat_data/public_data, TON WidgetQueryType), Telegram Stars (XTR) atomic idempotent checkout & refunds (<10s pre_checkout_query SLA), and Mini Apps JS SDK (inspect_telegram_webapp, HMAC-SHA256 & zero-token Ed25519 signature verification with unpadded base64url, July 2026 same-origin, DeviceStorage/SecureStorage).
license: MIT
---

# Telegram Layer 233 Widgets, Stars (`XTR`) Payments & Mini Apps Standard

Zero-guesswork specification for Telegram's monetization, embedded Mini-HTML widgets, and Mini Apps platforms.

## 1. Layer 233 Mini-HTML Widgets (`sendWidget` / `sendSharedWidget`)
- **Hard Size Limits:** `<= 32,768` raw UTF-8 bytes AND `<= 4,096` bytes compressed with **RFC 1950 zlib level 9** (never gzip or raw deflate!). Verify every widget before sending with MCP `validate_telegram_payload(mode="widget-html", html=...)`.
- **Zero-Network Sandbox:** No `fetch`, `XMLHttpRequest`, `WebSocket`, or `http(s)://` URLs — inline `data:` URIs and inline SVG only.
- **Immutable HTML, Mutable State:** Update state via `editMessageWidgetData` (`chat_data`) or `editSharedWidgetData` (`public_data`); note production `sendWidget` currently supports private chats only and cannot be copied via `copyMessage`.

## 2. Telegram Stars (`XTR`) Atomic Idempotent Payments
- **Invoice Rules:** `currency: "XTR"`, `provider_token: ""` (empty string), and **exact 1 `LabeledPrice`** item.
- **Two-Phase Handshake:** Answer `pre_checkout_query` in `< 10s` (`P0` priority lane) — **NEVER grant goods/credits inside `pre_checkout_query`!** Fulfill strictly on `successful_payment` guarded by an atomic `UNIQUE(telegram_payment_charge_id)` ledger.
- **Paid Broadcasts:** `allow_paid_broadcast` charges `0.1 XTR/msg` above `30 msg/s` (up to `1,000 msg/s`) — always enforce a hard Stars budget cap and size concurrency via `validate_telegram_payload(mode="stars-math", ...)`.

## 3. Mini Apps JS SDK & Cryptographic Verification
- **Ban `initDataUnsafe`:** Always verify raw `initData` server-side!
  - **Bot-owned backend (HMAC-SHA256):** `secret = HMAC_SHA256("WebAppData", bot_token)`, constant-time compare hex HMAC of sorted `k=v` (`data_check_string`).
  - **Third-party zero-token backend (Ed25519):** Verify `<bot_id>:WebAppData\n` + sorted `k=v` (excluding `hash` & `signature`) using Telegram's official Ed25519 public key and **unpadded base64url** (`URL_SAFE_NO_PAD` / `base64.RawURLEncoding`).
- **Live JS SDK Lookup:** Call MCP `inspect_telegram_webapp(query="BottomButton"|"DeviceStorage"|"SecureStorage"|"SafeAreaInset"|"BiometricManager")` for exact official methods and events from `core.telegram.org/bots/webapps`.
