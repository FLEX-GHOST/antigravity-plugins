# Zero-Disk Telegram Media Streaming Architecture (HTTP Range Proxy + MTProto `upload.getFile`)

> **Primary Sources:** Verbatim MTProto chunking & DC rules from `https://core.telegram.org/api/files`, `https://core.telegram.org/method/upload.getFile`, `https://core.telegram.org/api/datacenter`, and `https://core.telegram.org/api/file-references`, combined with production loopback HTTP `206 Partial Content` streaming for FFmpeg and WebRTC group voice/video calls (`tgcalls`).

---

## 1. Why Zero-Disk Streaming Eliminates Disk I/O, Latency & 20 MB Caps

Naive music/media bots download an entire Telegram voice note, audio track, or video to `/tmp/<id>.mp4` before passing the path to FFmpeg or a WebRTC group-call engine (`tgcalls`). That naive pipeline causes five severe failures at scale:
1. **Multi-second playback stall:** Playback cannot begin until 100% of bytes finish downloading.
2. **Disk bloat & leak on crash:** Concurrent 50 MB–2 GB streams exhaust tmpfs/NVMe and orphan files on SIGKILL.
3. **20 MB Cloud Bot API ceiling:** `getFile` rejects any Telegram media > 20 MB on `api.telegram.org`.
4. **Seeking failure:** Container formats like MP4/M4A often place the `moov` metadata atom at the **end of the file**; FFmpeg issues an HTTP `Range` request to the tail first, then seeks back to byte `0` for playback.
5. **Memory blowup:** Buffering an entire file in RAM crashes multi-tenant bots under concurrent group calls.

### The Zero-Disk Solution: Ephemeral Loopback HTTP/1.1 Range Proxy

Spin up a single process-wide HTTP/1.1 server bound strictly to **`127.0.0.1:0`** (OS-assigned ephemeral port, unreachable from the internet). Register each Telegram media item under an unguessable CSPRNG URL (`http://127.0.0.1:<port>/tg-stream/<96bit_hex>.<ext>`) and pass that URL directly to FFmpeg / `tgcalls` / `ffprobe` / media players:

```text
  [FFmpeg / tgcalls / WebRTC Voice Chat]
       |  HEAD / GET + Range: bytes=start-end (e.g. moov atom tail, then 0..)
       v
  [Loopback HTTP/1.1 Proxy on 127.0.0.1:0]  <-- 0 bytes written to disk!
       |  Bounded mpsc::channel(6..32) backpressure (constant ~1-4 MiB RAM/stream)
       +---> Tier 1: Bot API HTTP Stream (<= 20 MB, 1h 404 auto-refresh + in-memory Range slice)
       +---> Tier 2: Local Bot API Direct File (<= 2,000 MB, zero-copy AsyncSeek + 64 KiB chunks)
       +---> Tier 3: MTProto upload.getFile (<= 2 GB / 4 GB Premium, 512 KiB pipelined prefetch)
```

---

## 2. Loopback Proxy Design & RFC 9110 Range Semantics

### 2.1 Security & Lifecycle Hygiene
- **Loopback-only binding:** `TcpListener::bind("127.0.0.1:0")` — never bind `0.0.0.0`.
- **Unguessable stream IDs:** 12 bytes from CSPRNG (`96 bits`) + monotonic atomic sequence, suffixed with sanitized extension (`.ogg`, `.mp3`, `.m4a`, `.mp4`, `.mkv`, `.webm`) so FFmpeg probes the demuxer immediately.
- **Bounded registry + explicit teardown:** Cap map entries (`MAX_ACTIVE_STREAMS`, e.g. `512`) with TTL eviction (e.g. `4h`), and call `unregister_stream_url(url)` immediately when playback stops or skips.
- **Required response headers:**
  - `Content-Type`: exact MIME (`audio/ogg`, `audio/mpeg`, `audio/mp4`, `video/mp4`, etc.)
  - `Accept-Ranges: bytes`
  - `Content-Length`: exact slice length (`end - start`)
  - `Content-Range: bytes <start>-<end-1>/<total>` (on `206 Partial Content`) or `bytes */<total>` (on `416 Range Not Satisfiable`)
  - `Cache-Control: no-cache, no-store, must-revalidate`
  - `Connection: keep-alive`
- **Mandatory `HEAD` support:** Return status (`200` or `206`) + `Content-Length` + `Accept-Ranges` + `Content-Range` with `Body::empty()` without downloading a single byte of media.
- **RFC 9110 Range parser edge cases:**
  - Open-ended: `bytes=1024-` -> `[1024, total)`
  - Closed: `bytes=0-65535` -> `[0, min(65536, total))`
  - Suffix: `bytes=-8192` -> `[total.saturating_sub(8192), total)` (used by FFmpeg to probe tail `moov`/ID3v1 metadata!)
  - Unsatisfiable (`total == 0`, `start >= total`, `end < start`, suffix `0`) -> **`416 Range Not Satisfiable`** with `Content-Range: bytes */<total>`.

### 2.2 Backpressure & Zero-Leak Disconnect Handling
Pipe upstream chunks into a bounded `mpsc::channel::<Result<Bytes, io::Error>>(6..32)`:
- If FFmpeg pauses or reads at real-time audio bitrate (`128 kbps`), `tx.send(chunk).await` blocks cleanly — preventing unbounded RAM buffering.
- When FFmpeg closes the socket (seek jump or track skip), `tx.send().await` immediately returns `Err`, the producer loop breaks, and **all in-flight MTProto prefetch `JoinHandle`s are explicitly `.abort()`ed**.

---

## 3. Three-Tier Zero-Disk Stream Backends

### 3.1 Tier 1 — Bot API HTTP Chunk Stream (`<= 20 MB` Cloud)
1. Call `getFile(file_id)` once at registration to get `file_path` and `file_size`.
2. On incoming HTTP request, proxy `GET/HEAD https://api.telegram.org/file/bot<token>/<file_path>` with the client's `Range` header.
3. **1-hour link expiration recovery:** If Telegram returns `404 Not Found` on attempt 0, re-call `getFile(file_id)`, update `RwLock<file_path>`, and retry once transparently.
4. **Synthetic in-memory Range slicing:** If the upstream endpoint ignores `Range` and responds `200 OK` while the player requested `[start, end)`, track cumulative byte position `pos`, discard chunks with `chunk_end <= start`, slice `chunk.slice(s..e)` zero-copy for overlapping chunks, and **drop the upstream response immediately once `pos >= end`**.

### 3.2 Tier 2 — Local Bot API Server Direct File Stream (`<= 2,000 MB`)
- When running Local Bot API with `--local`, `getFile` returns an absolute filesystem path (`file_path.starts_with('/')`).
- Open the file read-only (`tokio::fs::File::open`), `seek(SeekFrom::Start(start))`, and stream `64 KiB` chunks through the bounded `mpsc` channel. Zero copy, zero duplicate disk storage, instant seeking up to 2 GB.

### 3.3 Tier 3 — MTProto `upload.getFile` Chunked Zero-Disk Stream (Up to 2 GB / 4 GB)

When streaming files > 20 MB on Cloud Bot API (or streaming directly from a Shared Storage Channel via MTProto bot/assistant clients), pull chunks directly via **`upload.getFile#be5335be`**:

```tl
upload.getFile#be5335be flags:# precise:flags.0?true cdn_supported:flags.1?true
  location:InputFileLocation offset:long limit:int = upload.File;
```

#### Exact Telegram MTProto Alignment Invariants (`core.telegram.org/api/files`)
| Flag Mode | `offset` Requirement | `limit` Requirement | Mandatory 1 MiB Boundary Rule |
| :--- | :--- | :--- | :--- |
| **`precise = false`** (default, recommended) | Divisible by **`4,096` (4 KiB)** | Divisible by `4,096` AND **`1,048,576 % limit == 0`** | `offset / 1_048_576 == (offset + limit - 1) / 1_048_576` |
| **`precise = true`** | Divisible by **`1,024` (1 KiB)** | Divisible by `1,024` AND `limit <= 1_048_576` | `offset / 1_048_576 == (offset + limit - 1) / 1_048_576` |

- **Optimal chunk size:** **`512 KiB = 524,288 bytes`** (`precise = false`, `cdn_supported = false`). It divides `1 MiB` evenly (zero boundary violations), avoids `400 OFFSET_INVALID`/`LIMIT_INVALID`, and pipelines smoothly!
- **Range-to-Chunk Alignment Math:**
  ```text
  first_offset = (range_start / 524_288) * 524_288
  for each chunk_offset = first_offset, first_offset + 524_288, ... while < min(range_end, total_size):
      slice_start = range_start.saturating_sub(chunk_offset)
      slice_end   = min(range_end, chunk_offset + chunk.len()) - chunk_offset
      emit chunk.slice(slice_start..slice_end)  // Zero-copy Bytes slice!
  ```
- **Ordered Sliding Prefetch Window:** Keep **`2` to `8`** concurrent `upload.getFile` tasks in a `VecDeque` (`2` for low-RAM voice chat assistants, `4–8` for high-throughput HTTP download/video streaming). Pop from front to guarantee **strictly in-order byte delivery**, refill from back, and **abort remaining tasks on disconnect**.

#### Mandatory MTProto Error Recovery State Machine

Every `upload.getFile` chunk fetch MUST handle all five official RPC errors cleanly:

| Error / Code | Root Cause | Exact Deterministic Recovery |
| :--- | :--- | :--- |
| **`303 FILE_MIGRATE_X`** | File is stored on Data Center `X` (`document.dc_id`), not the primary DC | Store `X` in `AtomicI32` `dc_id` and re-invoke `upload.getFile` via `invoke_in_dc(X, req)`. |
| **`401 AUTH_KEY_UNREGISTERED`** (on media DC `X`) | Auth keys are not shared across DCs | Under single-flight `auth_lock: Mutex<()>`: call `auth.exportAuthorization#e5bfffcd(dc_id=X)` on primary DC -> call `auth.importAuthorization#a57a7dad(id, bytes)` on DC `X` -> store `authorized_dc = X` -> retry. |
| **`400 FILE_REFERENCE_EXPIRED`** / **`FILE_REFERENCE_INVALID`** / **`406 FILEREF_UPGRADE_NEEDED`** | MTProto `file_reference` aged out (~hours/24h) | Under single-flight `refresh_lock: Mutex<()>`: double-check if another concurrent chunk already refreshed `file_reference`; if not, re-fetch original message via `get_messages_by_id(peer_ref, &[message_id])`, extract fresh `raw_doc.file_reference` + `raw_doc.dc_id`, update shared `RwLock<Vec<u8>>`, retry once! |
| **`420 FLOOD_WAIT_X`** / **`FLOOD_PREMIUM_WAIT_X`** | DC rate-limit hit on current account/bot slot | Sleep clamped `X` seconds (`1..30s`) OR fail over to next bot slot in multi-bot pool. |
| **`upload.fileCdnRedirect#f18cda44`** | CDN redirect returned when `cdn_supported: true` | Keep `cdn_supported: false` unless implementing AES-CTR CDN decryption + SHA-256 `FileHash` verification. |

### 3.4 Non-Blocking Duration Probing via Loopback URL
If the Telegram document omitted `duration` metadata, run `ffprobe` directly against the loopback URL (`http://127.0.0.1:<port>/tg-stream/<id>.<ext>`) with `.kill_on_drop(true)` and an 8-second timeout. Because the loopback proxy implements `HEAD` and `206 Partial Content`, `ffprobe` reads only the container header/trailer (~64–512 KiB) and returns duration in milliseconds without downloading the file.
