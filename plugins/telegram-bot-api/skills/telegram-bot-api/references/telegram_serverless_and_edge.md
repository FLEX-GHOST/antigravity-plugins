# Telegram Serverless (`tgcloud`) & External Edge Webhooks Architecture

> **Primary Sources:** Verbatim from `https://core.telegram.org/bots/serverless` (updated December 8, 2026 — `@tgcloud/cli v0.3.0`, Mini App hosting `v0.2.0` Oct 6, 2026) and production serverless webhook engineering for Cloudflare Workers, AWS Lambda, Vercel Edge, Deno Deploy, and Bun.

---

## 1. Official Telegram Serverless (`tgcloud`) — Native V8 Infrastructure

Telegram Serverless runs bot update handlers, Mini App backend endpoints, background tasks, cron schedules, and Mini App static front-ends **directly on Telegram's infrastructure** inside lightweight isolated **V8 sandboxes** co-located next to the Bot API and a per-bot SQLite-backed database.

### 1.1 Platform Timeline & Releases
- **October 6, 2026 (`@tgcloud/cli v0.2.0`):** Mini App static hosting (`https://app<app_id>.tgcloud.ai/`), Mini App `endpoints/` called via `Telegram.WebApp.Serverless.call`, `tgcloud.jsonc` project config, relative `.js` imports, unified `tgcloud/` module directory (`npx tgcloud upgrade` migrates pre-0.2.0 root layouts).
- **December 8, 2026 (`@tgcloud/cli v0.3.0`):** Background `tasks` (`tasks.enqueue`), UTC cron `schedules` in `tgcloud.jsonc`, `cache` and `kv` key-value stores, and `npx tgcloud tasks` queue inspector.

### 1.2 Project Layout & Strict Sandbox Rules

```text
my-bot/
├─ tgcloud/                  # ONLY .js files in these 5 locations are deployed
│  ├─ handlers/              # Flat (no subdirs) — one file per Update field
│  │  ├─ message.js
│  │  └─ callback_query.js
│  ├─ endpoints/             # Flat (no subdirs) — Mini App RPCs (/api/<name>)
│  │  └─ getProfile.js
│  ├─ tasks/                 # Flat (no subdirs) — queued & scheduled background jobs
│  │  └─ sendReminder.js
│  ├─ lib/                   # Shared code — subdirectories ARE allowed
│  │  └─ internal/util.js
│  └─ schema.js              # Single file declaring SQLite tables
├─ dist/                     # Optional Mini App front-end build output
├─ tgcloud.jsonc             # Optional config ("static" & "schedules" blocks)
├─ .tgcloud/                 # CLI local state & credentials (git-ignored)
└─ package.json
```

**Non-Negotiable Runtime Invariants (V8 Isolate Sandbox):**
1. **Zero npm packages at runtime:** Modules can ONLY import from `'sdk'` / submodules (`'sdk/db'`, `'sdk/api'`, `'sdk/fetch'`, `'sdk/tasks'`) and relative project files inside `tgcloud/` with an explicit `.js` extension (`import { users } from '../schema.js'`). Imports without `.js`, imports escaping `tgcloud/`, and bare third-party package imports fail to resolve.
2. **Zero filesystem & zero Node `Buffer`:** Use `Uint8Array` for binary data (`blob()` columns, `InputFile`, `api.getFileContent`).
3. **Zero timers (`setTimeout` / `setInterval` do not exist):** All delayed or deferred execution MUST use `tasks.enqueue(..., { delay | at })` or cron `schedules`.
4. **Zero SQL foreign keys (`PRAGMA foreign_keys` is OFF):** Calling `.references()` or table-level `foreignKey()` throws and **blocks deployment**. Model relations with plain integer/text columns and enforce referential integrity in application code.
5. **Only non-empty `handlers/<update_type>.js` wake the bot:** Platform automatically manages the bot's webhook `allowed_updates` from deployed handler files (`npx tgcloud webhook sync`). Never create empty placeholder handlers for unused update types.
6. **Activation:** Enable Serverless first in `@BotFather -> Your Bot -> Serverless`. CLI uses a dedicated CLI access token (`app<id>:<secret>`), completely separate from the Bot API token (`TGCLOUD_TOKEN` env var in CI, or `.tgcloud/credentials` via `npx tgcloud login`). Mobile editing is mirrored live inside `@BotFather -> Serverless`.

---

## 2. Built-In SQLite Database (`sdk/db`) & Two-Step Migrations

Every bot gets an isolated persistent SQLite-backed database exposed through a Drizzle-compatible fluent DSL. **Every query terminal (`.all()`, `.get()`, `.values()`, `.run()`) is asynchronous — always `await`.**

### 2.1 Column Factories & Modes

| Factory | SQLite Storage | JS Runtime Type | Notes |
| :--- | :--- | :--- | :--- |
| `text(col?)` | `TEXT` | `string` | Supports `.default()`, `.unique()`, `.notNull()`, `.generatedAlwaysAs()` |
| `integer(col?, { mode? })` | `INTEGER` | `number` / `Date` / `boolean` | Modes: `'boolean'` (0/1), `'timestamp'` (unix **sec** -> `Date`), `'timestamp_ms'` (unix ms -> `Date`) |
| `real(col?)` / `float(col?)` | `REAL` | `number` | IEEE-754 floating point |
| `numeric(col?)` | `NUMERIC` | `string` / `number` | SQLite numeric affinity |
| `blob(col?, { mode? })` | `BLOB` | `Uint8Array` (or JSON if `{ mode: 'json' }`) | No Node `Buffer`; `mode` controls encoding independent of storage |
| `boolean(col?)` | `INTEGER` (0/1) | `boolean` | Shorthand for `integer(col, { mode: 'boolean' })` |
| `json(col?)` | `TEXT` | JSON value | Auto `JSON.stringify` / `JSON.parse`; shorthand for `text(col, { mode: 'json' })` |

Table modifiers: `.strict()`, `.withoutRowid()`, `.deprecated('reason')`. Extras callback `(t) => ({ idx: index(...), uidx: uniqueIndex(...), uq: unique(...), chk: check(...) })` supports expression indexes (`sql\`lower(${t.email})\``) and partial indexes (`.where(sql\`done = 0\`)`).

### 2.2 Critical Database Gotchas
- **Raw SQL skips mode conversion:** `db.run()`, `db.all()`, `db.get()`, and `db.values()` return raw SQLite scalars (booleans as `0`/`1`, JSON as strings, timestamps as integers). Use `db.values()` on joins with duplicate column names (`SELECT u.id, o.id`) because `db.all()` keys rows by column name and overwrites collisions.
- **Batch insert parameter limit:** `db.insert(t).values([...])` executes as a single SQL statement capped by SQLite's bind-variable limit (`rows * columns`); chunk large batches manually.
- **Two-step safe migrations:** `npx tgcloud push` **NEVER mutates the live database**. Run `npx tgcloud migrate` explicitly:
  - `safe`: additive (new table/column/index) — applied together on confirmation (`--safe`).
  - `warning`: destructive/slow (drops via `.deprecated('reason')`, huge-table index) — confirmed individually (`--yes` auto-confirms).
  - `manual`: e.g. column type changes — perform via raw SQL create-copy-swap.
  - `undocumented`: exists in DB but absent from `schema.js` — reported only. Deleting a column/table from `schema.js` does **not** drop it; mark it `.deprecated('reason')` first, migrate, then delete the declaration.

---

## 3. Serverless SDK Surface (`sdk`)

```js
import {
  db, api, fetch, cache, kv, tasks,
  InputFile, FormData, BotApiError, EndpointError, TaskError, CacheError, KvError
} from 'sdk';
```

### 3.1 `api` (Bot API Client & File Helpers)
- Calls any Bot API method as `await api.<method>(snake_case_params)` and returns the **unwrapped `result`** directly.
- Non-ok responses throw `BotApiError` carrying `.code`, `.description`, `.method`, and `.parameters` (e.g. `.parameters.retry_after`, `.parameters.migrate_to_chat_id`).
- **Uploads (`InputFile`):** `new InputFile(uint8Array, 'report.pdf', { type: 'application/pdf' })` streams as real multipart upload (works nested inside `sendMediaGroup`). Enforces Bot API caps: **50 MB max file**, **10 MB max photo**.
- **Downloads (no token exposure):** `await api.getFileContent(file_id)` (`Uint8Array`) or `const { file, body } = await api.getFileStream(file_id)` (`for await (const chunk of body)`). Enforces **`getFile` 20 MB cap**.

### 3.2 `fetch` (Outbound HTTP)
- Standard Fetch-like API supporting `fetch.body.json()`, `fetch.body.form()`, `fetch.body.text()`, `FormData` + `InputFile`, and streaming `res.body` (ideal for SSE / LLM streaming).
- **Hard cap:** Total response size is strictly capped at **30 MB** even when reading incrementally via `res.body`.

### 3.3 `cache` vs `kv` Key-Value Stores (Dec 8, 2026)

| Dimension | `cache` | `kv` |
| :--- | :--- | :--- |
| **Use case** | External API answers, short locks, rate-limit windows | Persistent dialog state, per-chat settings, durable counters |
| **Speed** | Fastest | Faster than SQLite `db` |
| **Default lifetime (no `ttl`)** | Kept at most **30 days** | Kept indefinitely until deleted |
| **When storage fills** | Evicts least-recently-used entries; write **succeeds** | Write requiring new space **fails** (`KvError: LIMIT_EXCEEDED`); `delete`/in-place overwrite still work |
| **Prefix listing** | Not supported | `kv.list({ prefix, limit <= 1000, cursor })` & `kv.entries({ prefix, limit <= 100, cursor })` |
| **Strong consistency** | Eventual | `kv.get(key, { consistent: true })` (rate-limited) |

**Strict Key/Value/TTL Constraints:**
- **Key:** `1–128` chars strictly from `[A-Za-z0-9_.\-:/]`. (`cache` and `kv` have separate namespaces.)
- **Value:** JSON-serializable, max **64 KB** as JSON text. Cannot contain `null`, `undefined`, `NaN`, `Infinity`, binary data, `Map`, or `Set`. (`get` returns `null` exclusively on miss.)
- **`ttl`:** `1..2,592,000` seconds (30 days). Rewriting a key without `ttl` removes its previous TTL.
- **Atomic concurrency primitives:** `add(k, v, opts)` (write-if-absent), `replace(k, v, opts)` (write-if-present), `incr(k, delta=1, { ttl, create })`, `decr(k, delta=1)`, `compareAndSwap(k, expected, v, opts)` (`expected: null` = insert-if-absent returning current value on conflict). Pass `{ bigint: true }` for 64-bit counters exceeding `2^53 - 1`.
- **Errors (`CacheError` / `KvError` `.type`):** `LIMIT_EXCEEDED`, `INVALID_REQUEST`, `NOT_A_NUMBER`, `RATE_LIMITED` (carries `e.parameters.retry_after`), `UNAVAILABLE`.

---

## 4. Background Tasks (`tasks/`), Cron Schedules & Mini App Hosting

### 4.1 Background Tasks (`tasks.enqueue`)
- `await tasks.enqueue('taskName', inputObj, { delay: seconds })` or `{ at: unixSeconds | Date }`.
- **CRITICAL TRAP:** `at` takes **Unix SECONDS** (like `message.date`), **NEVER `Date.now()` milliseconds**! Max lookahead is **24 hours (`86,400` s)**. For delays > 24h, persist `due_at` in SQLite and sweep via a periodic cron schedule.
- **Execution semantics:** At-most-once (**no automatic retries** on throw to prevent duplicate messages). Tasks have no ID and cannot be cancelled directly (check a DB flag inside the task). Waiting tasks survive deploys and run newly deployed code.
- **Self-chaining cursor pattern (broadcasts & retries):** Process a small batch (e.g. 25 chats), on `BotApiError` with `e.parameters?.retry_after` immediately `return tasks.enqueue(ctx.task.name, { text, cursor }, { delay: e.parameters.retry_after })`, otherwise advance `cursor` and enqueue the next batch.

### 4.2 Cron Schedules (`tgcloud.jsonc`)
- Declared under `"schedules"` using **5-field UTC cron** (`minute hour dom month dow`; supports lists `1,15`, ranges `MON-FRI`, steps `*/15`, names `JAN–DEC`/`MON–SUN`; NO seconds field, NO `@daily` macros, NO timezone setting).
- **Execution rules:** Starts within the minute (not `:00`), overlapping ticks are **skipped** (never piled up or backfilled), and a bot's schedules execute **one at a time** sequentially — keep scheduled tasks thin and fan out heavy work via `tasks.enqueue`.
- **Deploy trap:** Omitting `"schedules"` from `tgcloud.jsonc` leaves deployed schedules untouched; to remove all schedules, explicitly push `"schedules": {}`. Targeted `npx tgcloud push handlers/message.js` never updates schedules.

### 4.3 Mini App Hosting & Verified Endpoints
- Build output specified in `"static": { "source": "dist", "spa": true, "immutable": ["/assets/*"] }` deploys alongside modules and serves at `https://app<app_id>.tgcloud.ai/`.
- **Do NOT** set `X-Frame-Options` or restrictive `frame-ancestors` (breaks Telegram Web iframe), and **do NOT** place static assets under `/api/` (reserved for `endpoints/`).
- Front-end invokes `Telegram.WebApp.Serverless.call('endpointName', payloadObj, (err, data) => ...)`. Platform verifies `initData` before invoking the isolate (`401` rejected automatically), exposing trusted `ctx.initData.user`. Throw `new EndpointError('msg', { code })` to return structured client errors (`err.type === 'ENDPOINT_ERROR'`); all other throws are masked as internal errors.

### 4.4 `tgcloud` CLI Reference & Documented vs Unpublished Limits
- **Commands:** `init`, `add <handlers|endpoints|tasks|lib>/<name>`, `login`, `status` (offline), `diff` (offline), `push [files...] [--force]` (optimistic revision lock), `migrate [--dry-run|--safe|--yes|--local]`, `run <module> [json5] [--ctx json5]` (executes local files against cloud DB/API without deploying), `fetch`, `pull`, `reset`, `webhook [sync --drop-pending]`, `tasks`, `completion <bash|zsh|fish>`, `upgrade [--dry-run]`.
- **Official published hard limits:** Uploads `50 MB` (`10 MB` photo), `getFile` `20 MB`, `fetch` response `30 MB`, `cache`/`kv` key `128 chars` / value `64 KB` / TTL `30 days`, `getMany` `100 keys`, `tasks` lookahead `24h`.
- **Unpublished quotas (do NOT hardcode as SLA):** Telegram has not published official pricing, uptime SLA, CPU wall-time, JS heap, or DB disk quotas. Community early-access probes (`@tgcloud/cli v0.2.0`) empirically observed ~`128 MiB` JS heap, ~`3,000 ms` continuous CPU timer, and ~`496 MiB` SQLite storage — always keep handlers fast and offloaded to `tasks`.

---

## 5. External Serverless Webhooks (Cloudflare Workers, AWS Lambda, Vercel, Deno, Bun)

When hosting outside `tgcloud` on third-party serverless/edge runtimes:

1. **Authenticate before parsing JSON:** Verify `X-Telegram-Bot-Api-Secret-Token` (constant-time comparison) immediately; NEVER embed the bot token inside the webhook URL path (`/webhook/<token>` leaks credentials into edge logs and crash traces).
2. **Early-ACK (`ctx.waitUntil` / Queue) to prevent Webhook Retry Storms:** Returning HTTP `5xx` or stalling > 5–10s causes Telegram to mark the `update_id` undelivered and retry with exponential backoff, blocking subsequent chat messages and generating duplicate replies. Return `200 OK` immediately after enqueuing or binding `ctx.waitUntil(handleUpdate(update, env))`, and catch **all** exceptions inside the background promise.
3. **Eliminate `getMe` cold-start RTT:** Pre-supply static `botInfo` (`id`, `username`, `first_name`) in environment/config so fresh isolates never waste a `getMe` round-trip before handling `/cmd@botname`.
4. **0-RTT Webhook Response Reply:** For single-action replies (e.g. instant `deleteMessage`, `answerCallbackQuery`, or `sendMessage` without needing the returned `Message`), return `{"method": "deleteMessage", "chat_id": ..., "message_id": ...}` directly as the HTTP `200 OK` `application/json` body — zero outbound TLS handshake!
5. **Idempotency & Per-Chat Ordering:** Telegram delivers webhook updates concurrently (`max_connections <= 100`) and at-least-once. Deduplicate non-idempotent mutations with short-TTL `tg:upd:<update_id>` keys, and serialize stateful per-chat flows using Durable Objects / Redis locks.

### Hosting Decision Matrix

| Architecture | Best For | Hard Constraints |
| :--- | :--- | :--- |
| **Telegram Serverless (`tgcloud`)** | Single bots, Mini App backends, AI bots, prototypes, zero-ops | JS only, no npm packages, no FKs, no MTProto, unpublished SLA/quotas |
| **External Edge (CF Workers / Lambda)** | Custom npm/Rust/Go stacks, external DBs/LLMs, multi-cloud APIs | Must use `waitUntil`/queues, stateless cold starts, no persistent MTProto sockets |
| **Self-Hosted Multi-Tenant Daemon (Rust/Go)** | 100–100,000+ tenant Bot Factories, Local Bot API (2 GB), MTProto voice calls, zero-disk streaming | Requires VPS/bare-metal, Nginx `proxy_intercept_errors off`, SQLite heap governance |
