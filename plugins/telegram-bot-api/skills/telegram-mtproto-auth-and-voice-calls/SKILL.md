---
name: telegram-mtproto-auth-and-voice-calls
version: 16.0.0
description: >-
  MTProto Layer 233 session management, QR Code Login (exportLoginToken -> MigrateTo -> importLoginToken -> SRP-6a 2FA), worldwide E.164 & local trunk-0 phone normalization (Unicode digits, keep_leading_zero countries, Fragment +888, Iraq/Jordan/Egypt/Saudi/UAE/UK disambiguation), stable device initConnection fingerprints (Samsung Galaxy S24), AUTH_KEY_DUPLICATED & SentCodePaymentRequired/FirebaseSms defense, Passkeys, Group Calls / Voice Chats / RTMP Livestreams, and Voice Assistant ban auto-recovery.
license: MIT
---

# MTProto Session Auth, QR Login, Worldwide Phone E.164 & Group Calls / Voice Assistant Recovery

Use this skill whenever implementing userbot/assistant MTProto login flows (`AssistantSettingsMenu` pattern), QR Code authentication, worldwide international & local phone normalization, 2FA SRP-6a verification, anti-ban session hygiene, or Telegram Group Calls / Voice Chats / RTMP Livestreams.

## 1. Zero-Guesswork Offline MCP Lookup
- `query_telegram_docs(topicId="/telegram/mtproto-session-auth", query="initConnection Samsung Galaxy S24 QR MigrateTo importLoginToken SRP")`
- `query_telegram_docs(topicId="/telegram/group-calls-and-rtmp", query="Stream Mode getGroupCallStreamRtmpUrl unbanChatMember CHANNEL_PRIVATE")`
- `get_telegram_recipe(name="qr-login", category="mtproto-auth")` / `get_telegram_recipe(name="worldwide-e164", category="mtproto-auth")` / `get_telegram_recipe(name="stable-device", category="mtproto-auth")` / `get_telegram_recipe(name="voice-assistant", category="mtproto-auth")`
- `lookup_telegram_spec(kind="auth-flows")`
- `validate_telegram_payload(mode="phone-e164", phone="07701234567")`

## 2. Non-Negotiable MTProto Auth & Session Survival Rules
1. **Stable Realistic `initConnection` Profile (TG-079):** Bind ONE realistic hardware/OS profile per session (e.g. `device_model: "Samsung Galaxy S24"`, `system_version: "Android 14 (34)"`, `app_version: "11.6.1"`, `system_lang_code: "en-US"`, `lang_code: "en"`) and reuse it identically on every reconnect. Randomizing fingerprints across restarts triggers `AUTH_KEY_UNREGISTERED` / `SESSION_REVOKED`.
2. **Single-Owner `.session` Locking (TG-085):** Never open the same SQLite `.session` / auth key concurrently from two workers or processes — Telegram instantly invalidates the session with `AUTH_KEY_DUPLICATED`. Clean stale `-wal`/`-shm` sidecars before starting a fresh login, persist `PeerInfo(is_self=true)` and `updates.getState` immediately after auth, and guard abandoned logins with TTL + RAII `Drop` task cancellation.
3. **QR Login Complete DC-Migration + Dual 2FA State Machine (TG-086, TG-087):**
   - Call `auth.exportLoginToken#b7e085fe` -> encode raw `token` with **unpadded `base64url`** (`tg://login?token=<token>`) -> render PNG locally (never send tokens to external QR web APIs!).
   - On `LoginToken::MigrateTo#68e9916(dc_id, token)`: switch `home_dc_id = dc_id` and call **`auth.importLoginToken#95ac5ce4`** on the target DC.
   - Catch **`SESSION_PASSWORD_NEEDED`** on **BOTH** `auth.exportLoginToken` AND `auth.importLoginToken`, then invoke `account.getPassword` + SRP-6a (`PBKDF2-HMAC-SHA512` 100,000 iterations) via `auth.checkPassword`.
4. **Worldwide Phone Normalization & Modern OTP Pitfalls (TG-087):**
   - Fold Arabic-Indic (`U+0660..0669`), Persian (`U+06F0..06F9`), and Fullwidth (`U+FF10..FF19`) numerals first; handle `+`, `00`, `011`; preserve trunk `0` for `39` (IT), `378` (SM), `225` (CI), `229` (BJ), `241` (GA), `242` (CG); disambiguate local trunk-`0` by exact length + carrier prefix (e.g. 11-digit `073..079` -> `+964` IQ vs 10-digit `077..079` -> `+962` JO).
   - Handle `303 PHONE_MIGRATE_X`, `SentCodeTypeFirebaseSms` (official mobile apps only -> auto `auth.resendCode` if `next_type`, else QR), `auth.sentCodePaymentRequired` (Premium SMS wall -> QR), `future_auth_token` (max 20), and space-separated code entry (`1 2 3 4 5 6`) to prevent Telegram auto-deleting login codes sent in chat.
   - Passkeys (`auth.initPasskeyLogin`/`finishPasskeyLogin`) require RP ID `telegram.org` (official apps only).
5. **Group Calls, RTMP & Voice Assistant Ban Auto-Recovery:**
   - Listener threshold automatically switches clients to chunked Stream Mode (`inputGroupCallStream`) past ~30 channel / ~1,000 supergroup listeners; fetch RTMP ingest via `phone.getGroupCallStreamRtmpUrl#5af4c73a` + `phone.createGroupCall(rtmp_stream=true)`.
   - Before joining a voice chat, always probe live `getChatMember(chat_id, assistant_id)`: if `kicked` and the bot holds `can_restrict_members`, automatically `unbanChatMember(only_if_banned=true)` and re-invite/rejoin; if banned mid-playback (`chat_member` webhook or `CHANNEL_PRIVATE`/`CHAT_WRITE_FORBIDDEN`), terminate the voice pipeline cleanly and emit an actionable notice.
