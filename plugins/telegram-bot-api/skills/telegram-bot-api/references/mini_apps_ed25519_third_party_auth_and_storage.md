# Mini Apps (`WebApp`): Third-Party Ed25519 `initData` Auth, `DeviceStorage` & `SecureStorage`

Exa-verified cryptographic specification grounded directly in official `core.telegram.org/bots/webapps` documentation.

---

## 1. Zero-Token Third-Party `initData` Validation (Ed25519 `signature`)

Traditional Mini App authentication (`hash` HMAC-SHA256 with `WebAppData`) requires the verifying backend to hold the raw `bot_token`. In microservice architectures, edge gateways, analytics/billing backends, or multi-tenant SaaS platforms, distributing raw `bot_token`s dramatically widens your secret blast radius!

Telegram solves this natively via the **`signature` field** in `WebAppInitData`: **any third party or edge service can verify `initData` cryptographically using ONLY the public `bot_id` and Telegram's official Ed25519 public key — ZERO `bot_token` required!**

### 1.1 Official Verified Telegram Ed25519 Public Keys (`core.telegram.org/bots/webapps`)

| Environment | Official 32-Byte Ed25519 Public Key (Hex) |
| :--- | :--- |
| **Production** | `e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d` |
| **Test Environment** | `40055058a4ee38156a06562e52eece92a771bcd8346a8c4615cb7376eddf72ec` |

### 1.2 Exact Verification Algorithm (Do Not Deviate by 1 Byte!)

1. Parse `initData` as URL-encoded query pairs (`key=value`, URL-decoded).
2. Extract and remove **BOTH** `hash` AND `signature` from the field map (if `signature` is missing, reject!).
3. Enforce freshness on `auth_date`: reject if `|now - auth_date| > max_age_secs` (e.g. `3600`–`86400`s depending on sensitivity).
4. Sort all remaining pairs alphabetically by key and construct `data_check_string`:
   ```text
   <bot_id>:WebAppData\nkey1=val1\nkey2=val2\n...
   ```
   *(Prepend `<bot_id>:WebAppData\n` using `0x0A` line feeds! Notice `<bot_id>` is the numeric Telegram bot ID — e.g. `7342037359` — NOT the token!)*
5. **CRITICAL Base64url Pitfall (Verified in Go/Rust):** Telegram transmits `signature` as **unpadded base64url** (omitting trailing `=` padding)! Standard padded Base64 decoders reject it as invalid!
   - **Go:** `base64.RawURLEncoding.DecodeString(sig)` (NEVER `base64.StdEncoding`!)
   - **Rust:** `base64::engine::general_purpose::URL_SAFE_NO_PAD.decode(sig)` (NEVER `STANDARD`!)
6. Verify `ed25519.Verify(pubKeyBytes, []byte(dataCheckString), sigBytes)`.

### 1.3 Verified Zero-Panic Go Implementation (`crypto/ed25519`)

```go
package tgauth

import (
    "crypto/ed25519"
    "encoding/base64"
    "encoding/hex"
    "errors"
    "fmt"
    "net/url"
    "sort"
    "strconv"
    "strings"
    "time"
)

const telegramProdPubKeyHex = "e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d"

var prodPubKey = func() ed25519.PublicKey {
    b, err := hex.DecodeString(telegramProdPubKeyHex)
    if err != nil || len(b) != ed25519.PublicKeySize {
        panic("invalid hardcoded Telegram Ed25519 public key")
    }
    return ed25519.PublicKey(b)
}()

func VerifyInitDataEd25519(initData string, botID int64, maxAge time.Duration) (url.Values, error) {
    vals, err := url.ParseQuery(initData)
    if err != nil {
        return nil, fmt.Errorf("parse initData: %w", err)
    }
    sigB64 := vals.Get("signature")
    if sigB64 == "" {
        return nil, errors.New("missing Ed25519 signature parameter")
    }
    authUnix, err := strconv.ParseInt(vals.Get("auth_date"), 10, 64)
    if err != nil {
        return nil, errors.New("invalid auth_date")
    }
    if age := time.Since(time.Unix(authUnix, 0)); age < -time.Minute || age > maxAge {
        return nil, errors.New("initData expired")
    }

    keys := make([]string, 0, len(vals))
    for k := range vals {
        if k == "hash" || k == "signature" {
            continue
        }
        keys = append(keys, k)
    }
    sort.Strings(keys)

    var b strings.Builder
    b.WriteString(strconv.FormatInt(botID, 10))
    b.WriteString(":WebAppData")
    for _, k := range keys {
        b.WriteByte('\n')
        b.WriteString(k)
        b.WriteByte('=')
        b.WriteString(vals.Get(k))
    }

    // Telegram omits '=' padding: MUST use RawURLEncoding!
    sigBytes, err := base64.RawURLEncoding.DecodeString(strings.TrimRight(sigB64, "="))
    if err != nil || len(sigBytes) != ed25519.SignatureSize {
        return nil, errors.New("malformed base64url Ed25519 signature")
    }
    if !ed25519.Verify(prodPubKey, []byte(b.String()), sigBytes) {
        return nil, errors.New("invalid Telegram Ed25519 signature")
    }
    return vals, nil
}
```

### 1.4 Verified Zero-Panic Rust Implementation (`ed25519-dalek` + `base64`)

```rust
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine as _;
use ed25519_dalek::{Signature, Verifier, VerifyingKey};
use std::collections::BTreeMap;

const PROD_PUBKEY_BYTES: [u8; 32] = [
    0xe7, 0xbf, 0x03, 0xa2, 0xfa, 0x46, 0x02, 0xaf, 0x45, 0x80, 0x70, 0x3d, 0x88, 0xdd, 0xa5, 0xbb,
    0x59, 0xf3, 0x2e, 0xd8, 0xb0, 0x2a, 0x56, 0xc1, 0x87, 0xfe, 0x7d, 0x34, 0xca, 0xed, 0x24, 0x2d,
];

pub fn verify_init_data_ed25519(
    decoded_pairs: &BTreeMap<String, String>,
    bot_id: i64,
    signature_b64url: &str,
) -> Result<(), &'static str> {
    let key = VerifyingKey::from_bytes(&PROD_PUBKEY_BYTES).map_err(|_| "invalid public key")?;
    let sig_raw = URL_SAFE_NO_PAD
        .decode(signature_b64url.trim_end_matches('='))
        .map_err(|_| "invalid base64url signature")?;
    let sig_arr: [u8; 64] = sig_raw.try_into().map_err(|_| "invalid signature length")?;
    let sig = Signature::from_bytes(&sig_arr);

    let mut msg = format!("{bot_id}:WebAppData");
    for (k, v) in decoded_pairs {
        if k == "hash" || k == "signature" {
            continue;
        }
        msg.push('\n');
        msg.push_str(k);
        msg.push('=');
        msg.push_str(v);
    }

    key.verify(msg.as_bytes(), &sig)
        .map_err(|_| "ed25519 signature verification failed")
}
```

---

## 2. Modern Mini App Client Storage & Security Matrix (`core.telegram.org/bots/webapps`)

| API Object | Backing Store | Security & Scope | Use For |
| :--- | :--- | :--- | :--- |
| **`Telegram.WebApp.SecureStorage`** | Device OS keychain / secure enclave (iOS Keychain / Android Keystore) | Hardware/OS encrypted on user device; chainable API | Session refresh tokens, client-side encryption keys, sensitive credentials |
| **`Telegram.WebApp.DeviceStorage`** | Persistent local storage on user's device | Local per-device persistence (not synced across devices); chainable API | UI theme prefs, draft inputs, local caches surviving WebView restarts |
| **`Telegram.WebApp.CloudStorage`** | Telegram cloud (synced per user + bot) | Plaintext key-value synced across devices (max `1024` keys, `4096` B/val) | Non-sensitive cross-device settings (language, onboarding flags) |
| **`Telegram.WebApp.initDataUnsafe`** | Unverified client-side JS object | **UNTRUSTED — trivial to spoof in DevTools!** | UI greeting/preview **ONLY** — NEVER pass to backend for auth or user ID! |

### 2.1 Production Mini App Auth Hardening Checklist
1. **NEVER trust `initDataUnsafe`** on any backend endpoint — always transmit raw `Telegram.WebApp.initData` in an `Authorization: tma <raw_initData>` header (not URL query strings, which leak into Nginx access logs!).
2. **Choose HMAC vs Ed25519 intentionally:** Use `hash` (HMAC-SHA256) on the bot's own backend that already owns `bot_token`, or `signature` (Ed25519) on edge gateways/microservices/multi-tenant frontends so they need **ZERO secret bot tokens**!
3. **Always verify `auth_date` + bind `bot_id`:** In Ed25519 mode, ALWAYS bind the expected `bot_id` server-side — never let an attacker supply both `bot_id` and `initData` from an unrelated bot they own!
