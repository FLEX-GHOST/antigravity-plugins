# Telegram Deep Links, Stickers/Custom Emoji Specs, Affiliate Programs (`StarRef`) & Test Environment

> **Primary Sources:** Verbatim from `https://core.telegram.org/api/links`, `https://core.telegram.org/stickers`, `https://core.telegram.org/api/bots/referrals`, and `https://core.telegram.org/bots/features#testing-your-bot`.

---

## 1. Official Deep Links Master Reference (`t.me/` & `tg://`)

Recognized canonical domains: `t.me`, `telegram.me`, `telegram.dog` (plus `me_url_prefix` from `help.getConfig`). The `#fragment` is ignored on all `t.me`/`tg://` links (except TON Sites). All numeric peer IDs inside deep links use **MTProto bare positive IDs** (NOT Bot API `-100` prefixed IDs!).

### 1.1 Complete Link Scheme Table

| Purpose | `https://t.me/...` Format | `tg://...` Format | Rules / Limits |
| :--- | :--- | :--- | :--- |
| **Bot Private Start** | `t.me/<bot>?start=<payload>` | `tg://resolve?domain=<bot>&start=<payload>` | `payload`: `1–64` chars `[A-Za-z0-9_-]` (use base64url) -> delivers `/start <payload>` |
| **Add Bot to Group / Channel** | `t.me/<bot>?startgroup=<p>&admin=<rights>` · `?startchannel&admin=<rights>` | `tg://resolve?domain=<bot>&startgroup=<p>&admin=<rights>` | Opens group/channel picker with pre-selected admin rights (`+`-separated) |
| **Launch Mini App (Direct)** | `t.me/<bot>/<short_name>?startapp=<p>&mode=compact` | `tg://resolve?domain=<bot>&appname=<short>&startapp=<p>` | Main Mini App: `t.me/<bot>?startapp=<p>` |
| **Private Bot Topic (10.4)** | `t.me/<bot>/<message_thread_id>` | — | Opens private-chat topic strictly for the user who owns it |
| **Create Managed Bot (9.6)** | `t.me/newbot/<manager_bot>/<suggested>?name=<name>` | — | Opens native Create Bot sheet pre-filled for Manager Bot |
| **Bot Owner Bulk Invite (10.5)** | `t.me/botinvite/<bot>` | — | Bot owner invites up to **10 users** at once (`WriteAccessAllowed.inviter`) |
| **Public User/Chat + Draft** | `t.me/<username>?text=<draft>&profile` | `tg://resolve?domain=<username>&text=<draft>&profile` | If `draft` starts with `@`, prepend space to avoid triggering inline mode |
| **Channel Direct Messages** | `t.me/<channel>?direct` | `tg://resolve?domain=<channel>&direct` | Opens the channel's monoforum direct-messages chat |
| **Message Link (Public/Private)** | `t.me/<user>/<id>?single&thread=<tid>&comment=<c>&t=<sec>&task=<k>&option=<o>` · `t.me/c/<bare_id>/<id>` | `tg://privatepost?channel=<bare_id>&post=<id>` | `<bare_id>` is positive channel ID without `-100` |
| **Private Invite & Chat Folder** | `t.me/+<hash>` (legacy `t.me/joinchat/<hash>`) · `t.me/addlist/<slug>` | `tg://join?invite=<hash>` · `tg://addlist?slug=<slug>` | Folder links import shared chat lists |
| **Phone & Temp Profile** | `t.me/+<e164_no_plus>` · `t.me/contact/<token>` | `tg://resolve?phone=<digits>` · `tg://contact?token=<token>` | Expiring tokens via `contacts.exportContactToken` |
| **QR Login Token** | — | `tg://login?token=<unpadded_base64url>` | Valid ~30s; generated from `auth.exportLoginToken` |
| **User ID Mention (In-App)** | — | `tg://user?id=<user_id>` | Works in HTML `<a href="tg://user?id=...">` & `<tg-button type="url">` |
| **Stickers / Emoji / Boost / NFT** | `t.me/addstickers/<n>` · `t.me/addemoji/<n>` · `t.me/boost/<chat>` · `t.me/nft/<slug>` | `tg://addstickers?set=<n>` · `tg://addemoji?set=<n>` | Also `t.me/giftcode/<slug>`, `t.me/invoice/<slug>`, `t.me/share/url?url=&text=` |
| **TON Sites** | `tonsite://<domain>/path#hash` · `<name>.ton/path#hash` | — | `#hash` preserved; host rewrites `.` -> `-d`, `-` -> `-h` + `.` + `ton_proxy_address` |

### 1.2 Subdomain Rewrite Rule (`<username>.t.me`)
Any `<sub.t.me>` URL is rewritten to `t.me/<sub>` **UNLESS** `<sub>` is a single letter, `"www"`, or one of the **26 explicit reserved Telegram subdomains**:
`addemoji`, `addlist`, `addstickers`, `addstyle`, `addtheme`, `auction`, `auth`, `boost`, `call`, `confirmphone`, `contact`, `giftcode`, `invoice`, `joinchat`, `login`, `m`, `nft`, `proxy`, `setlanguage`, `share`, `socks`, `web`, `a`, `k`, `z`, `www`.

---

## 2. Official Stickers & Custom Emoji Technical Matrix (`core.telegram.org/stickers`)

| Format | Container / Codec | Regular Sticker Size | Custom Emoji Size | Max Duration | FPS | Max File Size | Hard Restrictions |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **Static** | `.PNG` or `.WEBP` | One side **exactly `512 px`**, other `<= 512 px` | **Exactly `100x100 px`** | — | — | `512 KB` | Transparent background recommended |
| **Animated** | `.TGS` (gzipped Lottie JSON via Bodymovin-TG) | **Exactly `512x512 px`** | **Exactly `512x512 px`** (vector scaled) | **`<= 3 s`** (looped) | **Exactly `60 FPS`** | **`<= 64 KB`** | Objects must stay inside canvas; **NO** expressions, masks, layer effects, images, solids, text, 3D layers, merge paths, star shapes, gradient strokes, repeaters, time remapping |
| **Video** | `.WEBM` (**VP9** codec, alpha supported) | One side **exactly `512 px`**, other `<= 512 px` | **Exactly `100x100 px`** | **`<= 3 s`** (looped) | **`<= 30 FPS`** | **`<= 256 KB`** | **MUST contain ZERO audio stream** (`ffmpeg -an -c:v libvpx-vp9`) |

### Bot API Sticker & Custom Emoji Rules
- Create via `createNewStickerSet(user_id, name, title, stickers: Array<InputSticker>, sticker_type="regular"|"mask"|"custom_emoji", needs_repainting?)`.
- Set **`needs_repainting: true`** for monochrome **Adaptive Custom Emoji** that dynamically adopt chat text color, accent color, or white-on-photo styling.
- Bots can edit, reorder, replace, or delete **ONLY sticker sets created by that same bot** (`addStickerToSet`, `replaceStickerInSet`, `setStickerEmojiList`, `setStickerKeywords`, `setStickerPositionInSet`, `deleteStickerFromSet`, `deleteStickerSet`, `setCustomEmojiStickerSetThumbnail`).
- **Pack naming invariant:** `name` MUST end with `_by_<bot_username>` (case-insensitive).

---

## 3. Telegram Stars Affiliate Programs (`StarRef`)

Mini App developers can launch on-platform referral commission programs (`core.telegram.org/api/bots/referrals`):
- **Configure program:** `bots.updateStarRefProgram#778b5ab3(bot, commission_permille, duration_months?)` (`commission_permille` is share out of `1,000`, bounded by `starref_min_commission_permille..starref_max_commission_permille`).
- **Raise-only invariant:** Once created, `commission_permille` and `duration_months` can **only be increased**, never decreased. To lower terms, terminate the program by passing `commission_permille = 0`, wait the mandatory **24-hour termination period** (`end_date`; premature re-creation returns `STARREF_AWAITING_END`), then create a new program. Existing referrals keep earning through their original duration!
- **Become an affiliate:** `payments.connectStarRefBot(peer, bot)` (`peer` = user, owned bot, or owned public channel with `post_messages`) generates an affiliate link (`connectedBotStarRef.url`). Clients always invoke `contacts.resolveUsername(username, referer)` even when the peer is cached (`STARREF_EXPIRED` if revoked/expired).

---

## 4. Dedicated Telegram Bot API Test Environment

For testing pre-production features (including **Widgets in groups, inline mode & forwards**, unencrypted `http://` Mini Apps/Login URLs, and isolated payments):
1. **Endpoint URL format:**
   ```text
   https://api.telegram.org/bot<TEST_BOT_TOKEN>/test/<METHOD_NAME>
   ```
2. **Accessing the Test Server:**
   - **iOS:** Tap Settings icon 10 times -> Accounts -> Login to another account -> Test.
   - **Telegram Desktop:** `Settings` -> `Shift + Alt + Right-Click` on *Add Account* -> *Test Server*.
   - **macOS:** Click Settings icon 10 times -> `⌘ + Click` *Add Account*.
3. **Critical Differences from Production:**
   - Completely isolated user/bot IDs and `@BotFather` instance.
   - Permits `http://` (no TLS) in `WebAppInfo.url` and `LoginUrl.url`.
   - Uses the separate **Test Ed25519 Public Key** (`40055058a4ee38156a06562e52eece92a771bcd8346a8c4615cb7376eddf72ec`) for Mini App third-party `signature` verification.
   - **Flood limits are NOT raised on Test DC** (and are frequently stricter than production).
