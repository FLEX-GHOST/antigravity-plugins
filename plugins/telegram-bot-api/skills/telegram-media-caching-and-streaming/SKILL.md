---
name: telegram-media-caching-and-streaming
version: 15.0.0
description: 'Telegram media upload & instant reuse via file_id vs file_unique_id, exact token-revocation vs new-bot invalidation matrix, Cloud vs Local Bot API session isolation, Multi-Bot Shared Cache Channel + copyMessage + Single-Flight Notify stampede protection, and Zero-Disk Loopback HTTP 206 Partial Content streaming over Bot API getFile, Local Bot API direct seek, and MTProto upload.getFile (512 KiB aligned chunks, FILE_MIGRATE 303, exportAuthorization/importAuthorization, FILE_REFERENCE_EXPIRED auto-refresh).'
license: MIT
---
# Telegram Media Uploading, `file_id` Token-Rotation & Zero-Disk Streaming

> **Zero-Guesswork Workflow:** Query the bundled offline **`telegram-bot-api` MCP server (`v15.0.0`)** before implementing media caching or streaming:
> - `query_telegram_docs(topicId="/telegram/media-caching-and-file-id-lifecycle", query="...")`
> - `query_telegram_docs(topicId="/telegram/zero-disk-media-streaming", query="...")`
> - `lookup_telegram_spec(kind="media-limits")`
> - `get_telegram_recipe(name="zero-disk", category="media-streaming")`
> - `validate_telegram_payload(mode="mtproto-range", totalSize=..., rangeHeader="bytes=...")`

## 1. Upload, Reuse & `file_id` vs `file_unique_id` Rules
- **3 Send Paths:** By `file_id` (0 bytes uploaded, unlimited size), by HTTP URL (5 MB photo / 20 MB other; `sendDocument` URL supports `.PDF`/`.ZIP` only; `sendVoice` URL requires `audio/ogg <= 1 MB`), by multipart (10 MB photo / 50 MB other on Cloud; **2,000 MB** + `file://` on Local Bot API).
- **Strict Type Immutability:** Never resend a `photo` `file_id` as `document` or `video` as `photo`; never resend thumbnails.
- **Deduplication Key:** One file can have **multiple valid `file_id`s even for the same bot** — ALWAYS deduplicate by **`file_unique_id`** (stable across bots/time, not sendable) and key per-bot send caches by **`(bot_id, content_key, media_type)`**.
- **Never persist `/file/bot<token>/<file_path>` URLs:** They leak credentials and expire after `>= 1 hour` (or immediately on token revoke). Persist `file_id` only and call `getFile` on demand (refresh on `404`).

## 2. Token Change / Revocation / Bot Swap Matrix
1. **Same Bot (`same bot_id`), Revoked Token (`/token` or `replaceManagedBotToken`):** Stored `file_id`s remain valid (same bot account & `access_hash`), while old `/file/bot<OLD_TOKEN>/...` download links and Mini App HMAC secrets fail immediately (`401`).
2. **Different Bot (`new bot_id` — bot deleted/recreated or swapped):** **100% of old `file_id`s fail permanently** (`400 Bad Request: wrong file identifier/HTTP URL specified`).
3. **Cloud Bot API <-> Local Bot API Concurrent Sessions (`#490` vs `#63`):** Running both simultaneously causes `400 Bad Request: invalid file_id`; migrate cleanly via `logOut` (10-min cooldown) to preserve `file_id`s.
4. **Legacy MTProto 1.0 Profile Photos (`len < 65` or `AwEj`):** Filter in-memory BEFORE `sendRichMessage` slideshows (`len >= 65 && !contains("AwEj")`) to prevent 60s `504` hangs.

## 3. Multi-Bot Shared Cache Channel Pattern (Zero `file_id` Lock-In!)
For multi-tenant Bot Factories or shared media APIs where ANY bot (including newly created or swapped bots) must deliver cached audio/video/photos instantly:
1. Maintain a dedicated **Storage/Cache Channel** + `N`-slot MTProto **Uploader Bot Pool** (with per-slot `flood_until` rotation) + **Single-Flight `in_progress` `Notify` Map** (coalesces 50 simultaneous cache misses into 1 download + 1 upload).
2. Store `(canonical_id, media_type) -> message_id` in SQLite WAL + FTS5, plus `(message_id, doc_id, access_hash, file_reference, doc_size)` for direct streaming.
3. Deliver to any chat from **ANY bot token** in ~100 ms with **0 upload bytes** via **`copyMessage(from_chat_id=cache_channel, message_id)`** (custom HTML `caption` & `reply_markup`, no "Forwarded from" header; self-heal DB row if `message to copy not found`). Note: `copyMessage` cannot copy widgets (`sendWidget`).

## 4. Zero-Disk Loopback HTTP `206 Partial Content` Streaming (FFmpeg / Voice Calls)
Bind an internal loopback server strictly to **`127.0.0.1:0`** with CSPRNG stream URLs (`http://127.0.0.1:<port>/tg-stream/<96bit_hex>.<ext>`), bounded `mpsc::channel(6..32)` backpressure (~1–4 MiB RAM/stream, **0 bytes written to disk**), and full `HEAD` + RFC 9110 `Range` (`206` / `416`) support (critical for FFmpeg MP4/M4A tail `moov` seeking & `ffprobe`):
- **Tier 1 (Cloud Bot API `<= 20 MB`):** Stream `/file/bot<token>/<file_path>`, auto-refresh `getFile` on `404`, slice in-memory if upstream ignores `Range`.
- **Tier 2 (Local Bot API `<= 2,000 MB`):** Direct `AsyncSeek` + `64 KiB` zero-copy read when `file_path.starts_with('/')`.
- **Tier 3 (MTProto `upload.getFile#be5335be`, up to 2–4 GB):**
  - Strictly obey `precise=false` alignment (`offset % 4096 == 0`, `1048576 % limit == 0`, `offset / 1048576 == (offset + limit - 1) / 1048576`) using **`512 KiB = 524,288 B`** chunks inside an ordered `VecDeque` prefetch window (`2–8` tasks; `.abort()` all in-flight tasks on client disconnect!).
  - Handle **`303 FILE_MIGRATE_X`** (atomic `dc_id` switch), **`401 AUTH_KEY_UNREGISTERED`** (single-flight `auth.exportAuthorization` -> `auth.importAuthorization`), **`400 FILE_REFERENCE_EXPIRED`/`INVALID`** (single-flight `get_messages_by_id` refresh), and **`420 FLOOD_WAIT_X`**.

Full specifications: [`media_uploading_caching_and_file_id_lifecycle.md`](../telegram-bot-api/references/media_uploading_caching_and_file_id_lifecycle.md) · [`zero_disk_media_streaming_architecture.md`](../telegram-bot-api/references/zero_disk_media_streaming_architecture.md).
