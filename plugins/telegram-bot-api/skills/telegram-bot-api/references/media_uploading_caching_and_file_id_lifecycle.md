# Telegram Media Uploading, `file_id` Caching, Token Rotation & Cross-Bot Cache Channels

> **Primary Sources:** Verbatim from `https://core.telegram.org/bots/api#sending-files`, `https://core.telegram.org/api/files`, `https://core.telegram.org/api/file-references`, `tdlib/telegram-bot-api` issues `#52`, `#63`, `#359`, `#490`, and battle-tested high-throughput multi-bot media cache microservice patterns.

---

## 1. The Three Official File Upload Paths & Hard Limits

| Path | How It Works | Cloud Bot API Limit | Local Bot API Server Limit | Speed / Bandwidth |
| :--- | :--- | :--- | :--- | :--- |
| **1. By `file_id`** | Pass previously received Telegram `file_id` string | **Unlimited** | **Unlimited** | **0 bytes uploaded** (instant cloud pointer) |
| **2. By HTTP URL** | Telegram server downloads from your public HTTPS URL | **5 MB** photo · **20 MB** other | **5 MB** photo · **20 MB** other (or local `file://` up to **2,000 MB**) | Strict MIME rules (see below) |
| **3. Multipart Upload** | `multipart/form-data` binary upload (`attach://<name>`) | **10 MB** photo · **50 MB** other | **2,000 MB** (`--local` supports `file://` zero-copy!) | Full upload bandwidth on first send |

**URL Sending Gotchas (Official Spec):**
- `sendDocument` by URL works **only for `.PDF` and `.ZIP`** files.
- `sendVoice` by URL requires **`audio/ogg`** and **<= 1 MB**; files `1–20 MB` are silently converted into regular document attachments.
- Always set the exact MIME type header (`audio/mpeg`, `video/mp4`, `image/jpeg`).

---

## 2. First Upload -> Instant Reuse Mechanics (`file_id` vs `file_unique_id`)

### 2.1 How Reuse Works
1. **First send:** Upload bytes via `multipart/form-data` (or MTProto `upload.saveFilePart` / `upload.saveBigFilePart`) to a chat or private storage channel.
2. **Capture identifiers from the returned `Message`:**
   - Photo: `message.photo.last().file_id` (highest resolution; `photo` is sorted ascending by size) + `file_unique_id`.
   - Video / Audio / Voice / Document / Animation / VideoNote / Sticker: `message.<kind>.file_id` + `file_unique_id`.
3. **Every subsequent send:** Pass `file_id` directly as the string parameter (`"photo": "<file_id>"`, `"video": "<file_id>"`, `"audio": "<file_id>"`) — **zero upload bandwidth, zero size limit, millisecond latency**.

### 2.2 The Five Non-Negotiable `file_id` Rules
1. **Strict type immutability:** You CANNOT change media type when resending by `file_id` (a `photo` `file_id` fails in `sendDocument`; a `video` `file_id` fails in `sendPhoto`). Always include `media_type` in your cache key!
2. **Thumbnails cannot be resent** by their `file_id`.
3. **Photo `file_id` resends all sizes** automatically.
4. **Multiple valid `file_id`s per file even on the same bot:** NEVER deduplicate or index uniqueness on `file_id`. Use **`file_unique_id`** for deduplication — it is guaranteed stable over time and identical across different bots, **but cannot be used to download or resend the file**.
5. **Bot-scoped binding:** `file_id` is cryptographically tied to the single bot that received/uploaded it (`access_hash` + `file_reference` + `dc_id` + TDLib `version`/`sub_version`). Passing Bot A's `file_id` to Bot B ALWAYS fails with **`400 Bad Request: wrong file identifier/HTTP URL specified`**.

### 2.3 Canonical Per-Bot Media Cache Schema (SQLite / Postgres)
```sql
CREATE TABLE bot_media_cache (
  bot_id          INTEGER NOT NULL,
  content_key     TEXT    NOT NULL,   -- SHA-256 of bytes, asset slug, or external track ID
  media_type      TEXT    NOT NULL,   -- 'photo' | 'video' | 'audio' | 'document' | 'voice' | 'animation'
  file_id         TEXT    NOT NULL,   -- Bot-specific resendable identifier
  file_unique_id  TEXT    NOT NULL,   -- Cross-bot deduplication identifier
  file_size       INTEGER,
  mime_type       TEXT,
  updated_at      INTEGER NOT NULL,
  PRIMARY KEY (bot_id, content_key, media_type)
);
CREATE INDEX idx_media_unique_id ON bot_media_cache(file_unique_id);
```

---

## 3. Exact Matrix: What Happens When a Bot Token Changes, Rotates, or Migrates?

This is one of the most misunderstood areas in Telegram engineering. Distinguish carefully between **rotating the secret of the SAME bot** vs **switching to a DIFFERENT bot**:

| Scenario | Does `bot_id` Change? | Stored `file_id` Status | What Breaks Immediately | Required Recovery / Design |
| :--- | :--- | :--- | :--- | :--- |
| **1. Revoke / Regenerate Token for SAME Bot** (`@BotFather /token` or `replaceManagedBotToken`) | **No** (numeric prefix before `:` stays identical) | **STILL VALID** (same Telegram bot account & `access_hash` space) | Any stored `https://api.telegram.org/file/bot<OLD_TOKEN>/<file_path>` URL (`401`), Mini App HMAC `initData` secret, token-in-path webhooks | Never persist full download URLs; store `file_id` and call `getFile` on demand; update secret vault + HMAC key + check `getWebhookInfo`. |
| **2. Replace Bot with a NEW Bot Token** (deleted/recreated bot, dev <-> prod swap, new tenant bot) | **Yes** (`new_bot_id != old_bot_id`) | **100% INVALID** (`400 Bad Request: wrong file identifier/HTTP URL specified`) | Every single cached `file_id` from the old bot fails permanently | Key per-bot caches by `(bot_id, content_key, media_type)` so new `bot_id` misses cleanly and re-uploads — OR use **Shared Cache Channel + `copyMessage`** (Section 4)! |
| **3. Cloud Bot API <-> Local Bot API Concurrent Sessions** (`tdlib/telegram-bot-api#490`) | No | **FAILS (`400 Bad Request: invalid file_id`)** if both sessions run concurrently | Passing a `file_id` received from `api.telegram.org` to a Local Bot API server simultaneously | Fully migrate: call `logOut` on Cloud Bot API (10-min cooldown), then run exclusively on Local Bot API. Clean migration **preserves** `file_id`s (`#63`). |
| **4. `getFile` Download Link Expiration** | No | `file_id` stays valid; `file_path` URL expires | `GET /file/bot<token>/<file_path>` returns `404 Not Found` after **>= 1 hour** | Catch `404`, re-call `getFile(file_id)`, retry download once. |
| **5. Raw MTProto `file_reference` Expiration** | No | Bot API refreshes transparently; **raw MTProto `upload.getFile` fails** | `400 FILE_REFERENCE_EXPIRED` / `FILE_REFERENCE_INVALID` / `406 FILEREF_UPGRADE_NEEDED` | Persist `FileSource` `(peer_id, message_id)` alongside `(doc_id, access_hash, file_reference)`; re-fetch message via `get_messages_by_id` to obtain fresh `file_reference`. |
| **6. Legacy MTProto 1.0 Profile Photo `file_id`** (`len < 65` or contains `"AwEj"`) | No | Hangs Telegram Rich Message gateway **60 seconds -> `504 Gateway Timeout`** | `sendRichMessage` `<tg-slideshow>` with legacy profile photo IDs | Filter in-memory BEFORE sending: `file_id.len() >= 65 && !file_id.contains("AwEj")`. |

---

## 4. Multi-Bot Shared Telegram Cache Channel Architecture (Immune to Bot Swaps!)

In a **Multi-Tenant Bot Factory** or a **Shared Media Microservice** serving hundreds or thousands of independent bots, per-bot `file_id` caching fails whenever a new bot joins or a tenant swaps to a new bot token.

### 4.1 Architecture Overview

```text
  [10,000 Fleet Bots / Any New Bot Token]
                   |
         GET /deliver?key=track_xyz&bot_token=...
                   v
      +-----------------------------+
      |   Media Cache Microservice  |
      |  - Single-Flight Notify Map | <--- Coalesces 50 concurrent misses into 1 download
      |  - SQLite WAL + FTS5 Index  | <--- (canonical_key, media_type) -> cache_msg_id
      |  - MTProto Bot Uploader Pool| <--- N bots with per-slot FloodWait rotation
      +--------------+--------------+
                     | (1) Cache miss: upload ONCE via MTProto (up to 2 GB)
                     v
      +-----------------------------+
      |  Dedicated Storage Channel  | <--- Permanent Telegram Cloud Storage (zero disk!)
      |  (public @cache or shared)  |
      +--------------+--------------+
                     | (2) Cache hit: ANY bot copies directly in ~100 ms!
                     v
   POST /bot<ANY_TENANT_TOKEN>/copyMessage
   { chat_id, from_chat_id: "@cache_channel", message_id: 67776, caption, reply_markup }
```

### 4.2 Why This Pattern Works Across ANY Bot Token (Even Brand-New Bots)
1. **Zero `file_id` lock-in:** Instead of passing a bot-scoped `file_id`, the cache database stores **`(cache_channel, message_id)`**. Any bot token that can read the public (or shared member) cache channel delivers the exact file to any target chat using **`copyMessage`** (no "Forwarded from" header, custom HTML `caption`, custom `reply_markup`, `reply_to_message_id`) — **0 bytes uploaded, works even after a tenant deletes their bot and registers a brand-new bot ID!**
2. **Optional in-place placeholder replacement:** If the bot already sent a *"Processing..."* message (`placeholder_msg_id`), calling `editMessageMedia` with the cached media (or `copyMessage` + `deleteMessage(placeholder_msg_id)`) delivers smoothly without cluttering chat history.
3. **Single-Flight Stampede Protection (`in_progress: HashMap<Key, Arc<Notify>>`):**
   - If 50 users request the same uncached track simultaneously, only Request #1 acquires the miss slot, downloads/transcodes, uploads once to the Storage Channel, deletes the temporary file immediately, persists `(message_id, doc_id, access_hash, file_reference, doc_size)` to SQLite, and calls `notify.notify_waiters()`.
   - Requests #2–#50 await `notify.notified().await` and immediately deliver from the newly populated cache entry via `copyMessage`.
4. **Multi-Slot MTProto Uploader Pool (FloodWait Immunity):**
   - Maintain `N` uploader bot slots (`BotSlot { client, peer, flood_until }`) initialized lazily on first upload with in-memory sessions.
   - When Slot `i` hits `FLOOD_WAIT_X`, set `slot.flood_until = now + wait_secs` and immediately fail over to Slot `(i + 1) % N`.
   - Upload media and thumbnail concurrently (`tokio::join!(client.upload_file(media), client.upload_file(thumb))`) with `Attribute::Audio` (`duration`, `title`, `performer`) or `Attribute::Video` (`supports_streaming: true`).
5. **SQLite WAL + FTS5 + Dual Metadata Tables:**
   - `media_index` (FTS5): full-text searchable `query`, `title`, `uploader`, unindexed `message_id`, `canonical_id` (prefix `video:<id>` vs `<id>` to isolate audio vs video entries!), `duration`.
   - `media_docs`: `message_id PRIMARY KEY`, `doc_id`, `access_hash`, `file_reference BLOB`, `doc_size` — powers **Zero-Disk MTProto Streaming** directly from the cache channel (see `zero_disk_media_streaming_architecture.md`).
   - Query alias table `(normalized_query, media_type) -> canonical_id` + external mapper (e.g. `spotify_id -> canonical_id`) eliminates repeated upstream search API calls.
6. **Self-Healing Cache Eviction:**
   - If `copyMessage` returns `400 Bad Request: message to copy not found` (post manually deleted from storage channel), delete the stale row by `message_id` and transparently re-ingest once.
   - If `copyMessage` fails with `message to be replied not found` (user deleted their command message), strip `reply_to_message_id` and send once cleanly.
7. **Official `copyMessage` Restrictions:** `copyMessage` / `copyMessages` CANNOT copy service messages, paid media, giveaways, invoices, or widgets (`sendWidget`); quiz polls require the bot to know `correct_option_ids`.

### 4.3 Transferring `file_id` Between Two Private Bots (Bot-API-Only Alternative)
If you cannot use a public cache channel and only need Bot B to acquire its own `file_id` for a file owned by Bot A:
1. Add both Bot A and Bot B as administrators of a private bridge channel.
2. Bot A sends the file by `file_id` to the bridge channel (or Bot B calls `copyMessage` from the bridge channel to a private chat / logs the `channel_post` update).
3. Bot B receives the `channel_post` update containing **Bot B's own valid `file_id`**, stores it under `(bot_b_id, content_key, media_type)`, and can delete the bridge post if desired.
