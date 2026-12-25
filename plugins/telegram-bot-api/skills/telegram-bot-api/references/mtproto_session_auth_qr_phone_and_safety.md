# MTProto Session Management, QR Login, Worldwide Phone Auth, SRP 2FA & Anti-Ban Hygiene

> **Primary Sources:** Verbatim from `https://core.telegram.org/api/qr-login`, `https://core.telegram.org/api/auth`, `https://core.telegram.org/api/srp`, `https://core.telegram.org/api/passkeys`, and production MTProto user/assistant session management engineering.

---

## 1. Realistic & Stable `initConnection` Fingerprints (Session Survival)

Every MTProto client opens its session with `invokeWithLayer(initConnection(...))`. Telegram evaluates these parameters together with connection behavior to classify session legitimacy:

| Field | Production Guideline | Example (Modern Android Profile) |
| :--- | :--- | :--- |
| `api_id` / `api_hash` | Registered credentials matching client platform | App `api_id` + `api_hash` |
| `device_model` | Realistic hardware device model — **never empty, never default library name** | `"Samsung Galaxy S24"` / `"Samsung Galaxy S24 Ultra"` |
| `system_version` | Matching OS release / SDK level for that device | `"Android 14 (34)"` / `"SDK 35"` |
| `app_version` | Real released client version string | `"11.6.1"` / `"12.3.0"` |
| `system_lang_code` | OS locale **with region** for mobile profiles | `"en-US"` |
| `lang_code` | 2+ char ISO language code | `"en"` |
| `lang_pack` | Official platform pack (`"android"`, `"ios"`, `"tdesktop"`, `"macos"`, or `""` for custom clients) | `"android"` or `""` |

### Non-Negotiable Session Hygiene & Anti-Ban Laws
1. **Stability over randomization:** Bind ONE realistic device profile per session at login time and reuse it identically on every reconnect. Randomizing `device_model` or `system_version` across restarts is a primary trigger for `AUTH_KEY_UNREGISTERED` / `SESSION_REVOKED`.
2. **Strict single-owner lock per `.session` file:** Loading the exact same SQLite `.session` / auth key concurrently from two workers or processes causes Telegram to immediately invalidate the key with **`AUTH_KEY_DUPLICATED`**. Guard every session file with a single owner/mutex and clean up stale `-wal`/`-shm` sidecars before starting a fresh login.
3. **RAII cleanup for abandoned logins:** Store in-flight `PendingLogin` sessions in a TTL-bounded map (e.g. `600 s`) whose `Drop` implementation immediately aborts both the MTProto `runner` task and any QR background watcher task and calls `client.disconnect()`.
4. **Persist `PeerInfo` & `updates.getState` immediately upon authorization:** Right after `auth.signIn`, `auth.importLoginToken`, or `auth.checkPassword`, cache the authenticated `self` peer (`id`, `access_hash`, `is_self = true`) and call `updates.getState` to initialize `pts`/`qts`/`date`/`seq` before tearing down the onboarding client.
5. **Network & geographic consistency:** Pin 1 proxy per account for multi-account fleets (never hop countries mid-session). Audit active sessions via `account.getAuthorizations` and diagnose errors accurately:
   - `AUTH_KEY_DUPLICATED` -> two workers opened the same session simultaneously.
   - `AUTH_KEY_UNREGISTERED` / `SESSION_REVOKED` -> session terminated remotely or flagged by security check.
   - `PEER_FLOOD` -> temporary outgoing spam limit (account still alive).
   - `USER_DEACTIVATED_BAN` / `PHONE_NUMBER_BANNED` -> permanent account/number ban.

---

## 2. Worldwide Phone Number Normalization (E.164 + Local Trunk-`0` Formats)

Users routinely paste phone numbers using local trunk prefixes (`077...`, `078...`, `050...`, `89...`), Unicode Arabic-Indic/Persian numerals (`٠٧٨...`), spaces, dashes, or `00`/`011` exit prefixes. Normalize deterministically in 4 ordered stages before calling `auth.sendCode`:

1. **Unicode Digit Folding:** Map Arabic-Indic (`U+0660..U+0669`), Extended Persian (`U+06F0..U+06F9`), and Fullwidth (`U+FF10..U+FF19`) numerals to ASCII `0-9`, keeping only digits and an optional leading `+`.
2. **Explicit International Prefixes (`+`, `00`, `011`):**
   - Strip leading `+`, `00` (ITU international access), or `011` (NANP exit when remaining length >= 8 and not starting with `1`).
   - Match the 1-, 2-, or 3-digit ITU-T E.164 calling code across all **215+ country plans** (including Fragment anonymous numbers **`+888`**, NSN length 8–11).
   - **Critical `keep_leading_zero` exception:** Most countries drop trunk `0` after the country code (`+964 078... -> +96478...`), EXCEPT countries where leading `0` is part of the subscriber number: **Italy (`39`)**, **San Marino (`378`)**, **Côte d'Ivoire (`225`)**, **Benin (`229`)**, **Gabon (`241`)**, and **Congo (`242`)**.
3. **National Trunk-`0` Disambiguation (Length + Carrier Prefix):**
   Disambiguate overlapping local prefixes cleanly by **exact total length** before rejecting as ambiguous:
   - **11-digit national (`0` + 10 NSN):** `073..079` -> Iraq `+964` (e.g. `077`, `078`, `075`, `079`), `071`/`072` -> UK `+44`, `010`/`011`/`012`/`015` -> Egypt `+20`, `05X` -> Turkey `+90`, `09X` -> Iran `+98`, `03X` -> Pakistan `+92`.
   - **10-digit national (`0` + 9 NSN):** `077`/`078`/`079` -> Jordan `+962` (distinct from 11-digit Iraq!), `052` -> UAE `+971`, `050`/`053..059` -> Saudi Arabia `+966`, `070`/`071`/`073` -> Yemen `+967`, `093..099` -> Syria `+963`, `091`/`092` -> Libya `+218`, `06X` -> Morocco `+212`.
   - **9-digit national (`0` + 8 NSN):** `03`/`07`/`08` -> Lebanon `+961`.
   - **Bare local without trunk `0`:** `89XXXXXXXXX` (11 digits) -> Russia/Kazakhstan `+7`; `73..79XXXXXXXX` (10 digits) -> Iraq `+964`; `10/11/12/15XXXXXXXX` (10 digits) -> Egypt `+20`; `5XXXXXXXX` (9 digits, excluding `52`) -> Saudi `+966`.
4. **In-Bot Login Code Auto-Deletion Defense:**
   - Telegram automatically invalidates/deletes login codes pasted verbatim inside a Telegram chat message!
   - Instruct the user to separate digits with spaces (e.g. `1 2 3 4 5 6` — note modern Telegram codes are 5 or **6 digits**, read dynamically from `SentCodeType.length`) and strip all non-alphanumeric characters after folding Unicode digits.

---

## 3. Phone OTP Auth (`auth.sendCode`) & Modern Delivery Pitfalls

```tl
auth.sendCode#a677244f phone_number:string api_id:int api_hash:string settings:CodeSettings = auth.SentCode;
auth.resendCode#cae47523 flags:# phone_number:string phone_code_hash:string reason:flags.0?string = auth.SentCode;
auth.signIn#8d52a951 flags:# phone_number:string phone_code_hash:string phone_code:flags.0?string email_verification:flags.1?EmailVerification = auth.Authorization;
```

### Mandatory Edge-Case Handling
1. **`303 PHONE_MIGRATE_X`:** Immediately call `session.set_home_dc_id(X)` and re-invoke `auth.sendCode` on DC `X`.
2. **Future Auth Tokens (`codeSettings.logout_tokens`):** Store up to **20** `future_auth_token` values returned by `auth.logOut` / `auth.authorization`; passing them in `sendCode` can return `auth.sentCodeSuccess#2390fe44` directly (or `SESSION_PASSWORD_NEEDED` if 2FA is active) without sending any OTP!
3. **All 11 Official `auth.SentCodeType` Variants + `SentCodePaymentRequired`:**

| Constructor | Meaning | Correct Action |
| :--- | :--- | :--- |
| `SentCodeTypeApp#3dbb5986` | Code (`length` digits, often 5 or 6) sent to **Telegram Service Notifications** on existing sessions | Prompt user with `length`; show **QR Login** button because delivery can be delayed/suppressed on some numbers |
| `SentCodeTypeSms#c000bba2` | Standard SMS (`length` digits) | Prompt user for code |
| `SentCodeTypeEmailCode#f450f59b` | Sent to registered login email (`email_pattern`) | Display masked `email_pattern`, advise checking Spam folder |
| `SentCodeTypeFragmentSms#d9565c39` | Anonymous `+888` number code on `fragment.com` | Show `url` for wallet login to view code |
| `SentCodeTypeCall` / `FlashCall` / `MissedCall` | Voice call or caller-ID suffix (`prefix`, `length`) | Display instructions for caller digits |
| `SentCodeTypeSmsWord` / `SmsPhrase` | Word or phrase SMS (`beginning` hint) | Prompt for word/phrase |
| `SentCodeTypeFirebaseSms#9fd736` | **Official mobile apps ONLY** (Play Integrity / iOS push secret) | If `next_type` is present, **immediately auto-call `auth.resendCode`**; otherwise direct user to **QR Code Login** |
| `SentCodeTypeSetUpEmailRequired#a5491dea` | Account must link a login email first | Direct user to official app OR **QR Code Login** |
| `auth.sentCodePaymentRequired#f8827ebf` | High-cost SMS route requires Telegram Premium purchase in official app | Immediately abort OTP flow and direct user to **QR Code Login** |

---

## 4. QR Code Login Flow — Zero-Code Instant Auth (`core.telegram.org/api/qr-login`)

QR Login completely bypasses SMS walls (`SentCodePaymentRequired`, `FirebaseSms`), carrier filtering, and delayed service notifications, making it the **recommended primary login path** for assistant accounts and third-party clients.

```tl
auth.loginToken#629f1980 expires:int token:bytes = auth.LoginToken;
auth.loginTokenMigrateTo#68e9916 dc_id:int token:bytes = auth.LoginToken;
auth.loginTokenSuccess#390d5c5e authorization:auth.Authorization = auth.LoginToken;
updateLoginToken#564fe691 = Update;
---functions---
auth.exportLoginToken#b7e085fe api_id:int api_hash:string except_ids:Vector<long> = auth.LoginToken;
auth.acceptLoginToken#e894ad4d token:bytes = Authorization;
auth.importLoginToken#95ac5ce4 token:bytes = auth.LoginToken;
```

### Exact 5-Step State Machine
1. **Export Token:** Call `auth.exportLoginToken(api_id, api_hash, except_ids=[])`.
   - If `LoginToken::MigrateTo(dc_id, _)` returns on step 1, switch `home_dc_id = dc_id` and re-call `exportLoginToken`.
2. **Build URI & Render PNG Locally:**
   - Encode raw binary `token` with **unpadded `base64url`** (`URL_SAFE_NO_PAD`): `tg://login?token=<base64url>`.
   - Render QR matrix in-memory (Version 4-L fits `<= 78` bytes, Version 5-L fits `<= 106` bytes; add 4-module white quiet zone + 10x scale grayscale PNG) — zero external QR web APIs that would leak login tokens!
   - Send via `sendPhoto` to the admin with an expiry note (~30 seconds per token).
3. **Watch / Poll Until Scanned:**
   - On `updateLoginToken#564fe691` (or polling `auth.exportLoginToken` every 2–3 seconds):
     - If a new `LoginToken::Token` returns with a changed `token` (previous 30s token expired): generate a fresh PNG and replace the image smoothly in-place via `editMessageMedia`.
     - **If `LoginToken::MigrateTo(dc_id, mig_token)` returns (CRITICAL!):** The scanning phone's account resides on a different DC. Switch `session.set_home_dc_id(dc_id)` and invoke **`auth.importLoginToken(token = mig_token)`** on that DC!
4. **Handle 2FA (`SESSION_PASSWORD_NEEDED`):**
   - **TRAP:** `SESSION_PASSWORD_NEEDED` can be thrown by **EITHER** the second `auth.exportLoginToken` **OR** `auth.importLoginToken`! Catch it in BOTH places, invoke `account.getPassword`, store the `PasswordToken`, and transition the user to the 2FA password step.
5. **Finalize (`LoginToken::Success`):**
   - Extract `auth.Authorization`, persist `PeerInfo(is_self=true)` and `updates.getState`, save assistant metadata to the tenant's isolated DB, and notify the active music/assistant worker to hot-reload.

---

## 5. Two-Factor Authentication (SRP-6a) & Passkey Login

### 5.1 SRP-6a Verification (`core.telegram.org/api/srp`)
- Algorithm: `passwordKdfAlgoSHA256SHA256PBKDF2HMACSHA512iter100000SHA256ModPow`.
- Hash chain: `H(x) = SHA256(x)`, `SH(d, s) = H(s | d | s)`, `PH1 = SH(SH(password, salt1), salt2)`, `PH2 = SH(PBKDF2_HMAC_SHA512(PH1, salt1, 100000), salt2)`.
- Verify `p` is a safe 2048-bit prime (`2^2047 < p < 2^2048`) and `g` (`2..7`) satisfies quadratic reciprocity mod `p` (e.g. `p mod 8 == 7` for `g = 2`). All integers serialized big-endian padded to 256 bytes.
- Compute `M1 = H(H(p) XOR H(g) | H(salt1) | H(salt2) | g_a | g_b | k_a)` and send `InputCheckPasswordSRP { srp_id, A: g_a, M1 }` to `auth.checkPassword`.
- Sensitive post-login RPCs (ownership transfer, payments) may return `PASSWORD_MISSING`, `PASSWORD_TOO_FRESH_%d` (changed < 24h ago), `SESSION_TOO_FRESH_%d` (session < 24h old), or `PASSWORD_HASH_INVALID`. On `InvalidPassword`, keep the `PasswordToken` alive so the user can retry cleanly without restarting the whole login.

### 5.2 Passkey Login (`core.telegram.org/api/passkeys`)
- WebAuthn-based passwordless login: `auth.initPasskeyLogin#518ad0b7(api_id, api_hash)` -> `auth.passkeyLoginOptions` -> platform WebAuthn assertion -> parse `user_handle` (`"%d:%lld"` -> `userDcId:userId`) -> send `auth.finishPasskeyLogin#9857ad07` to `userDcId` (populating `from_dc_id` + `from_auth_key_id` iff `userDcId != initDcId`).
- **Official App Constraint:** Telegram strictly requires RP ID `telegram.org`, so **third-party/unofficial MTProto clients cannot register or authenticate passkeys** — use QR Login instead.

---

## 6. In-Bot Assistant Settings Control Panel Pattern

A production multi-tenant `AssistantSettingsMenu` enforces four guards in order:
1. **Owner/Sudo isolation:** Reject non-sudo callers for that specific `tenant_id` (`is_sudo`).
2. **Entitlement & suspension gates:** Verify paid tier and check tenant-level `music_blocked` suspension flag before displaying session actions.
3. **Live status inspection:** Distinguish three clear states: `has_session == false` (unlinked), `is_authorized == true` (valid session on disk, lazy-unconnected), and `is_ready == true` (actively connected in voice pool).
4. **Atomic teardown on delete:** Deleting a session removes `.session` (+ `-wal`/`-shm`) and cached avatar, deletes `assistant_account_*` keys from the tenant's isolated DB, disconnects the live MTProto worker synchronously, and triggers a clean subsystem reload without affecting any other tenant.
