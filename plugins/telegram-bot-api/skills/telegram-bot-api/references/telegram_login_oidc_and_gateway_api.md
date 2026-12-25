# Telegram Login (OIDC + PKCE + Legacy Widget) & Telegram Gateway Verification API

> **Primary Sources:** Verbatim from `https://core.telegram.org/bots/telegram-login`, `https://core.telegram.org/widgets/login`, and `https://core.telegram.org/gateway/api` (including February 26, 2025 `ttl` auto-refund update).

---

## 1. Official "Log In With Telegram" — OpenID Connect (OIDC + PKCE)

Telegram provides a standards-compliant **OpenID Connect (Authorization Code Flow + PKCE `S256`)** provider alongside native **iOS (Swift)** and **Android (Kotlin/Java)** SDKs and the `telegram-login.js` web library.

### 1.1 Official OIDC Endpoints & Setup
- **Discovery URL:** `https://oauth.telegram.org/.well-known/openid-configuration`
- **Authorization Endpoint:** `https://oauth.telegram.org/auth`
- **Token Endpoint:** `https://oauth.telegram.org/token` (`POST`, `application/x-www-form-urlencoded`, HTTP Basic auth `base64(client_id:client_secret)`)
- **JWKS Endpoint:** `https://oauth.telegram.org/.well-known/jwks.json`
- **Setup in `@BotFather` Mini App:** Select Bot -> **Login Widget** -> register every allowed web origin (`https://example.com`) and exact OIDC `redirect_uri` (`https://example.com/auth/callback`) -> copy `Client ID` and `Client Secret`.

### 1.2 Scopes & ID Token Claims
Telegram returns **ALL requested user claims directly inside the signed `id_token` JWT** — there is **NO separate `UserInfo` endpoint** (configure libraries like Keycloak/Auth0/NextAuth to skip `userinfo` calls!).

| Scope | Required | Returned `id_token` Claims |
| :--- | :---: | :--- |
| `openid` | **Yes** | `sub`, `iss` (`"https://oauth.telegram.org"`), `aud` (your Bot ID string), `iat`, `exp` |
| `profile` | Optional | `id` (integer Telegram user ID), `name`, `given_name`, `family_name`, `preferred_username`, `picture` |
| `phone` | Optional | `phone_number`, `phone_number_verified: true` (user consent required — eliminates SMS verification costs!) |
| `telegram:bot_access` | Optional | Grants your bot permission to send direct messages to the user after login |

### 1.3 Signing Algorithms & Web3 Scope Restriction
Configured under `@BotFather -> Login Widget -> Advanced`:

| Algorithm | Allowed Scopes | Use Case |
| :--- | :--- | :--- |
| **`RS256`** *(default)* | All (`openid`, `profile`, `phone`, `telegram:bot_access`) | Standard OIDC web & identity brokers |
| **`ES256`** | All | Compact tokens, faster verification |
| **`EdDSA`** (Ed25519) | **`openid` ONLY** (`profile`/`phone` rejected!) | TON / Solana smart-contract & Web3 verification |
| **`ES256K`** (secp256k1) | **`openid` ONLY** (`profile`/`phone` rejected!) | Bitcoin / Ethereum smart-contract verification |

### 1.4 Web Library (`telegram-login.js`) & Critical COOP Header Trap
- Methods: `Telegram.Login.init({ client_id, scope: ['profile','phone','write'], lang, nonce }, cb)`, `Telegram.Login.open([cb])`, `Telegram.Login.auth(opts, cb)`.
- Callback returns `{ id_token, user }` (ALWAYS verify `id_token` signature + `iss`/`aud`/`exp`/`nonce` server-side via JWKS — never trust the decoded `user` object from the browser!).
- **CRITICAL COOP HEADER TRAP:** `telegram-login.js` communicates with a popup window. Serving `Cross-Origin-Opener-Policy: same-origin` **breaks Telegram Login completely**! Remove that header or set:
  ```http
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  ```

---

## 2. Cryptographic Verification Matrix: OIDC vs Legacy Login Widget vs Mini App vs Gateway

A top real-world security bug is mixing up the secret key derivation between Telegram's four auth/webhook surfaces. Follow this exact matrix:

| Surface | Secret Key Derivation | Signed Payload (`data_check_string`) | Verification |
| :--- | :--- | :--- | :--- |
| **New Telegram Login (OIDC)** | Public key fetched from `https://oauth.telegram.org/.well-known/jwks.json` | Standard JWT (`RS256`/`ES256`/`EdDSA`/`ES256K`) | Verify JWT signature + `iss == "https://oauth.telegram.org"` + `aud == client_id` + `exp` + `nonce` |
| **Legacy Login Widget** (`core.telegram.org/widgets/login`) | **`SHA256(bot_token)`** (raw 32 bytes!) | Sorted `key=value` joined by `\n` (excluding `hash`) | Constant-time compare `hex(HMAC_SHA256(data_check_string, SHA256(bot_token))) == hash` + check `auth_date` |
| **Mini App `initData` (HMAC)** | **`HMAC_SHA256("WebAppData", bot_token)`** (raw 32 bytes!) | Sorted URL-decoded `key=value` joined by `\n` (excluding `hash`) | Constant-time compare `hex(HMAC_SHA256(data_check_string, key)) == hash` + check `auth_date` |
| **Mini App `initData` (Third-Party Ed25519)** | Official Telegram Ed25519 pubkey (no `bot_token`!) | `"<bot_id>:WebAppData\n" + sorted_kv` (excluding `hash` & `signature`) | Verify **unpadded base64url** `signature` with Ed25519 pubkey |
| **Telegram Gateway Webhook Report** | **`SHA256(gateway_api_token)`** (raw 32 bytes!) | `X-Request-Timestamp + "\n" + raw_post_body` | Constant-time compare `hex(HMAC_SHA256(payload, SHA256(api_token))) == X-Request-Signature` + check timestamp freshness |

---

## 3. Official Telegram Gateway API (`https://gatewayapi.telegram.org/`)

Telegram Gateway delivers OTP verification codes directly inside Telegram for **`$0.01` per delivered code** (up to 50x cheaper than SMS), with **automatic fee refunds** whenever a code is not delivered or read within `ttl` — and testing to your own phone number is always free.

### 3.1 Authentication & Envelope
- Endpoint: `https://gatewayapi.telegram.org/<METHOD_NAME>` (`GET` or `POST`; JSON, form-urlencoded, or query string).
- Auth header: `Authorization: Bearer <gateway_token>` (or `access_token` param).
- Response: `{ "ok": true, "result": ... }` or `{ "ok": false, "error": "ACCESS_TOKEN_INVALID" }`.

### 3.2 Complete 4-Method Reference

| Method | Parameters | Billing & Semantics |
| :--- | :--- | :--- |
| **`checkSendAbility`** | `phone_number` (E.164, required) | Pre-checks if phone can receive Telegram OTP. Free if user cannot receive codes; charges 1 message credit if reachable and returns `request_id` (passing that `request_id` once to `sendVerificationMessage` is free!). |
| **`sendVerificationMessage`** | `phone_number` (E.164, req), `request_id?`, `sender_username?` (verified channel you own), `code?` (4–8 digits), `code_length?` (`4..8`, Telegram generates code), `callback_url?` (HTTPS `0–256B`), `payload?` (`0–128B` internal), `ttl?` (**`30..3,600` sec**) | Sends OTP in Telegram. **Auto-refund invariant:** If message is not delivered/read within `ttl`, fee is automatically refunded (`RequestStatus.is_refunded = true`). |
| **`checkVerificationStatus`** | `request_id` (req), `code?` | Verifies Telegram-generated OTP (`verification_status.status == "code_valid"`) or reports conversion stats when using custom `code`. |
| **`revokeVerificationMessage`** | `request_id` (req) | Best-effort revocation; **will NOT remove** a message already delivered or read. |

### 3.3 Status Enums & Webhook Delivery Reports
- **`DeliveryStatus.status`:** `sent` | `delivered` | `read` | `expired` | `revoked`.
- **`VerificationStatus.status`:** `code_valid` | `code_invalid` | `code_max_attempts_exceeded` | `expired`.
- **Webhook retries:** `callback_url` receives `POST` with `RequestStatus` JSON + `X-Request-Timestamp` + `X-Request-Signature`. Must return HTTP `200`; non-`200` retries up to **10 times** with exponential backoff before dropping.
