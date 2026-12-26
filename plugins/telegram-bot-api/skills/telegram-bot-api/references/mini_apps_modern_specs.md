# Telegram Mini Apps (TWA) Modern Specifications (Bot API 8.0 - 10.x)

This document provides the definitive specification of modern Telegram Mini App client APIs, events, viewport constraints, and native hardware integrations.

---

## 1. Fullscreen & Immersive Mode

Introduced in Bot API 8.0, Mini Apps can transition beyond bottom-sheet modals into full-screen immersive applications in both portrait and landscape orientations.

### Methods:
- `Telegram.WebApp.requestFullscreen()`: Requests the Telegram client to expand the Mini App into true fullscreen.
- `Telegram.WebApp.exitFullscreen()`: Exits fullscreen and returns to the standard sheet.

### Properties & Events:
- `Telegram.WebApp.isFullscreen`: Boolean indicating whether fullscreen mode is currently active.
- `Telegram.WebApp.onEvent('fullscreenChanged', callback)`: Triggered when entering/exiting fullscreen.
- `Telegram.WebApp.onEvent('fullscreenFailed', callback)`: Triggered if fullscreen request fails (e.g. client unsupported or restricted).

---

## 2. Device Safe Area Insets (`safeAreaInset` & `contentSafeAreaInset`)

When operating in fullscreen mode, screens with dynamic islands, notches, home bars, or system status bars require safe area padding to prevent UI clipping:

### Properties:
```javascript
// System-level safe area (notches, system gesture indicators)
Telegram.WebApp.safeAreaInset = {
  top: 47,    // pixels
  bottom: 34,
  left: 0,
  right: 0
};

// Content-level safe area (accounting for Telegram headers / action overlays)
Telegram.WebApp.contentSafeAreaInset = {
  top: 56,
  bottom: 0,
  left: 0,
  right: 0
};
```

### Event Subscription:
```javascript
Telegram.WebApp.onEvent('safeAreaChanged', () => {
  const { top, bottom } = Telegram.WebApp.safeAreaInset;
  document.body.style.paddingTop = `${top}px`;
  document.body.style.paddingBottom = `${bottom}px`;
});
```

---

## 3. Screen Orientation Lock (`lockOrientation`)

For games, video players, and high-precision canvas apps:

### Methods:
- `Telegram.WebApp.lockOrientation()`: Locks orientation to the current mode (portrait or landscape). Device rotation will not change the view orientation while locked.
- `Telegram.WebApp.unlockOrientation()`: Restores default dynamic rotation behavior.

---

## 4. Add to Home Screen (`checkHomeScreenStatus` & `addToHomeScreen`)

Allows users to install the Mini App directly onto their mobile home screen with an app icon and standalone launcher:

### Status Check Protocol:
```javascript
Telegram.WebApp.checkHomeScreenStatus((status) => {
  switch (status) {
    case 'unsupported':
      // Device/platform does not support home screen shortcuts
      break;
    case 'unknown':
      // Supported, but installation status cannot be verified
      break;
    case 'added':
      // Mini App is already pinned to home screen
      break;
    case 'missed':
      // Supported and not yet added: Show install button!
      showInstallPromotionBanner();
      break;
  }
});

// Prompt installation:
Telegram.WebApp.addToHomeScreen();
```

---

## 5. Bottom Buttons & Custom Emoji Icons

### Enhanced `BottomButton` (MainButton & SecondaryButton):
- `Telegram.WebApp.MainButton` & `Telegram.WebApp.SecondaryButton`
- `iconCustomEmojiId`: Assigns a custom Telegram emoji sticker as an icon beside the button text!
```javascript
Telegram.WebApp.MainButton.setParams({
  text: "Purchase Pass",
  icon_custom_emoji_id: "5368324170671202286",
  is_visible: true,
  is_active: true
});
```

---

## 6. Virtual Keyboard & Chat Control

- `Telegram.WebApp.hideKeyboard()`: Hides the on-screen virtual keyboard programmatically (Bot API 9.1+).
- `Telegram.WebApp.requestChat(params)`: Prompts the user to select or switch to a target chat directly from inside the Mini App (Bot API 9.6+).
- `Telegram.WebApp.initDataUnsafe.chat_join_request_query_id`: Identifies pending channel join requests initiated via Mini Apps (Bot API 10.1+).

---

## 7. Swipe Behaviors & Native Chroming

- **`Telegram.WebApp.enableVerticalSwipes()`**: Enables vertical swipes to close or minimize the Mini App (Bot API 7.7+). Recommended unless it conflicts with custom touch canvas gestures.
- **`Telegram.WebApp.setBottomBarColor(color)`**: Sets the app bottom bar color in `#RRGGBB` format or keywords (`bg_color`, `secondary_bg_color`, `bottom_bar_bg_color`). Applied also to Android OS system navigation bar (Bot API 7.10+).
- **`Telegram.WebApp.isVersionAtLeast(version)`**: Validates client runtime compatibility (e.g., `Telegram.WebApp.isVersionAtLeast('8.0')`) before invoking newer APIs.

---

## 8. Client-Side Persistent Storage (`DeviceStorage` & `SecureStorage`)

Introduced in Bot API 9.0, Mini Apps can store persistent state directly inside the client without external cloud databases:

### 8.1 Local Device Storage (`Telegram.WebApp.DeviceStorage`):
- **Capacity**: Up to **5 MB per user**.
- Stored locally on the user's device, completely isolated to the bot.
- **Async API**:
  - `setItem(key, value[, callback])`: Stores a string value.
  - `getItem(key, callback)`: Retrieves stored value (`(error, value) => ...`).
  - `removeItem(key[, callback])`: Deletes specified key.
  - `clear([callback])`: Wipes all storage for this bot.

### 8.2 Hardware Secure Storage (`Telegram.WebApp.SecureStorage`):
- **Hardware Encryption**: Backed by **iOS Keychain** on Apple devices and **Android Keystore** on Android.
- Encrypted at rest at the silicon hardware level.
- **Capacity**: Up to **10 sensitive items per user**.
- Ideal for cryptographic private keys, OAuth refresh tokens, and biometric session secrets.

---

## 9. Backend Cryptographic Validation (`WebAppInitData` HMAC-SHA256)

Every backend receiving `initData` must cryptographically verify that the payload genuinely originated from Telegram:

### 9.1 Verification Algorithm:
1. Extract the `hash` parameter from the query string.
2. Remove `hash` from the parameter list.
3. Sort all remaining parameters alphabetically by key.
4. Construct the **data-check-string** by joining pairs with newline characters (`\n` / `0x0A`):
   ```text
   auth_date=1710000000\nquery_id=AAHd... \nuser={"id":123,...}
   ```
5. Derive the secret key:
   ```text
   secret_key = HMAC_SHA256(key="WebAppData", data=BOT_TOKEN)
   ```
6. Calculate the hex HMAC:
   ```text
   calculated_hash = HEX(HMAC_SHA256(key=secret_key, data=data_check_string))
   ```
7. Assert `calculated_hash === received_hash` in constant time.
8. Validate that `auth_date` is not older than acceptable threshold (e.g., 24 hours).

---

## 10. Mini App WebView & CDN Anti-Stale Deployment Architecture

Telegram's embedded WebViews — iOS `WKWebView`, Android WebView, and Desktop `QtWebEngine` — retain static JS/CSS caches far more aggressively than desktop browsers and **do not reliably execute conditional `ETag`/`If-None-Match` revalidation** across Mini App launches.

### 10.1 The `?v=` Query-String Immutable Cache-Poisoning Trap
Never serve a single mutable filename (`/app/js/bundle.js`, `/app/css/bundle.css`) with `Cache-Control: public, max-age=31536000, immutable` while relying on manual `?v=X` query strings in `index.html`:
1. If `index.html` is updated to `?v=new` **before** the new `bundle.js`/`bundle.css` is atomically written on disk (or while rolling origin/CDN nodes still hold the old file), any visitor hitting `/app/` during that window requests `bundle.js?v=new`.
2. Because the origin serves the stable filename `bundle.js` regardless of `?v=`, it answers **HTTP 200 OK** with the **OLD bytes** + `Cache-Control: public, max-age=31536000, immutable`!
3. Cloudflare Edge CDN and the visitor's Telegram WebView **permanently lock the OLD bytes under `?v=new` for 1 full year (`31536000s`)** — breaking new CSS layouts and JS fixes with zero HTTP errors!
4. Additionally, CDN "Ignore Query String" caching levels or mobile WebViews can strip query parameters on `.js`/`.css` assets.

### 10.2 Gold-Standard Architecture: Content-Hashed Filenames + Two-Phase Atomic Rollout
Put the 12-hex SHA-256 content hash **inside the filename itself** (`bundle.<sha12>.css`, `bundle.<sha12>.js`) and enforce strict deploy ordering:

| Asset Class | Filename Pattern | Required HTTP Cache Headers |
| :--- | :--- | :--- |
| **HTML Entrypoints** (`/app`, `/app/{factory_id}`, `index.html`) | Stable URL | `Cache-Control: no-store, no-cache, must-revalidate, max-age=0`<br>`CDN-Cache-Control: no-store`<br>`Cloudflare-CDN-Cache-Control: no-store`<br>`Pragma: no-cache`, `Expires: 0` |
| **Fingerprinted Bundles** | `bundle.<12hex>.css`, `bundle.<12hex>.js` | `Cache-Control: public, max-age=31536000, immutable` |
| **Unfingerprinted Fallback Paths** | `bundle.css`, `bundle.js` (no hash, no `?v=`) | `Cache-Control: no-cache, must-revalidate` (**NEVER** `immutable`!) |

#### Mandatory Two-Phase Atomic Deploy Sequence:
1. **Phase 1 (Assets First):** Write compiled/obfuscated assets to `.tmp`, validate JS syntax (`node -c`), compute 12-char SHA-256 hash, and atomically `os.replace()` into `bundle.<css_sha12>.css` and `bundle.<js_sha12>.js`.
2. **Keep Previous `N = 2` Generations:** Retain the current + immediately previous hashed bundle files on disk so users whose WebView already loaded the previous `index.html` never hit `404` mid-rollout; prune hashes older than the latest 2.
3. **Phase 2 (HTML Switch Last):** ONLY AFTER both hashed bundles are live on disk, atomically rewrite `index.html` (via `.index.html.tmp` → `os.replace()`) to reference `/app/css/bundle.<css_sha12>.css` and `/app/js/bundle.<js_sha12>.js`.
   - **Mathematical Guarantee:** A pre-deploy request for `bundle.<new_hash>.js` can ONLY return `404` — it can **NEVER** return `200 OK` with stale bytes + `immutable`!

### 10.3 Real-World Telegram WebView Platform Quirks
- **Explicit Theme Override:** Telegram injects dynamic `--tg-theme-*` CSS variables; always define explicit light/dark tokens and `color-scheme` so light-mode clients never render invisible white-on-white text.
- **iOS `start_param` Quirk:** On some Telegram iOS direct-link launches, `Telegram.WebApp.initDataUnsafe.start_param` may arrive `undefined`; for non-auth routing hints (such as factory slug or tab deep links), parse URL path/query parameters alongside `start_param` (never use `initDataUnsafe` for authentication).


