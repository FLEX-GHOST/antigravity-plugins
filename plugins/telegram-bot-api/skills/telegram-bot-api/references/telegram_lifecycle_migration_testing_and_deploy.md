# Telegram Bot Lifecycle, Error Taxonomy, Migration, Testing & Zero-Downtime Deploy

> **Scope**: Official Telegram Bot API update transport lifecycle (`setWebhook` / `deleteWebhook` / `getUpdates` / `getWebhookInfo`), complete HTTP & API error recovery matrix (`400`, `401`, `403`, `409`, `413`, `429`, `502`, `504`), HTML-safe 4096-char message splitting, `migrate_to_chat_id` atomic DB migration, official Telegram Test DC & real-database verification, and `SIGTERM` graceful-drain deployment.

---

## 1. Update Transport Lifecycle: Webhooks vs Long Polling (`TG-126`, `TG-127`)

### A. Official `allowed_updates` Default Trap (`TG-126`)

Passing an empty list `allowed_updates: []` (or omitting it on a fresh bot) receives all update types **EXCEPT**:
- **`chat_member`** (member joins, leaves, bans, promotions, anti-admin-abuse!)
- **`message_reaction`** (user reaction changes)
- **`message_reaction_count`** (anonymous reaction counter batches)

**Invariant**: Always pass an explicit `allowed_updates` JSON array to `setWebhook` / `getUpdates` whenever your bot uses force-subscription tracking, welcome/join gates, anti-raid/mass-ban guards, or reaction locks! Note that Telegram persists `allowed_updates` across subsequent calls when omitted, and changes do not retroactively alter updates already queued before the call.

### B. `setWebhook` & `getWebhookInfo` Production Parameters

| Parameter / Field | Official Specification | Operational Guidance |
| :--- | :--- | :--- |
| `max_connections` | Cloud Bot API: `1–100` (default `40`). Local Bot API `10.5` (Nov 2026): up to `100,000`. | Tune to match your ingress semaphore budget; lower values throttle bursts to small VPS nodes. |
| `secret_token` | `1–256` chars (`[A-Za-z0-9_-]`), delivered in `X-Telegram-Bot-Api-Secret-Token`. | Verify in constant time BEFORE JSON parsing (`TG-002`). |
| `drop_pending_updates` | Optional boolean on `setWebhook` & `deleteWebhook`. | Use `true` on initial cutover or tenant offboarding to prevent stale backlog storms; never use `true` during normal rolling deploys! |
| `getWebhookInfo` | Returns `pending_update_count`, `last_error_date`, `last_error_message`, `last_synchronization_error_date`, `ip_address`. | Alert operators if `pending_update_count > 100` or `last_error_date` is within the last 5 minutes. |
| **Update Retention & `update_id`** | Telegram stores undelivered updates for **24 hours max**. | After **1 week of zero updates**, the next `update_id` is chosen randomly rather than sequentially — never assume monotonic `update_id` across multi-week idle periods! |

### C. Safe Cutover Protocol (Zero `409 Conflict` Errors)

Telegram delivers updates to **exactly one receiver** per bot token. All three `409 Conflict` causes and fixes:
1. `terminated by other getUpdates request`: Two pollers running with the same token (e.g., local dev + prod, or overlapping restarts). Enforce single-instance locking or switch to Webhooks.
2. `can't use getUpdates method while webhook is active`: Call `deleteWebhook(drop_pending_updates=false)` BEFORE starting `getUpdates` (`TG-127`).
3. `terminated by setWebhook request`: Calling `setWebhook` forcibly terminates active `getUpdates` pollers — stop pollers cleanly first.

---

## 2. Complete Bot API Error Taxonomy & Deterministic Recovery Matrix

| Code | Official Error Description | Classification | Exact Production Action |
| :--- | :--- | :--- | :--- |
| **`400`** | `Bad Request: group chat was upgraded to a supergroup chat` | `MIGRATE_CHAT` | Read **`parameters.migrate_to_chat_id`** (52-bit signed `i64`!), atomically migrate all DB tables (`groups`, `locks`, `ranks`, `replies`, `stats`) from old `chat_id` to `migrate_to_chat_id`, and retry once on the new ID (`TG-128`)! |
| **`400`** | `Bad Request: message is too long` | `PAYLOAD_LIMIT` | Text exceeds **4,096 chars** (or caption exceeds **1,024 chars**) AFTER entity parsing. Split cleanly on newline/space boundaries while closing & reopening open HTML tags across chunks (`TG-129`)! |
| **`400`** | `Bad Request: message is not modified` | `NOOP_IDEMPOTENT` | Treat as silent success (`Ok`) on `editMessageText` / `editMessageReplyMarkup`; never log as error or retry. |
| **`400`** | `Bad Request: can't parse entities` | `BAD_MARKUP` | Fix root HTML escaping (`&`, `<`, `>`, `"`) or entity UTF-16 offsets; abort cleanly (never retry broken markup!). |
| **`400`** | `Bad Request: query is too old and response timeout expired` | `EXPIRED_QUERY` | Callback took `> 10–30s`; answer `answerCallbackQuery` concurrently (`#636`) before heavy work. |
| **`400`** | `Bad Request: chat not found` / `PEER_ID_INVALID` | `PERMANENT_UNREACHABLE` | Mark user/chat unreachable (do not retry in broadcast/dunning loops!). |
| **`401`** | `Unauthorized` | `REVOKED_TOKEN` | Token was revoked via BotFather or deleted. Suspend/flag tenant bot in control plane, unregister webhook hash, and alert owning factory — stop polling/sending immediately! |
| **`403`** | `Forbidden: bot was blocked by the user` / `user is deactivated` / `bot can't initiate conversation` | `PERMANENT_UNREACHABLE` | Mark subscriber/reminder unreachable (`undeliverable_403`); NEVER retry every 60s (`TG-112`)! |
| **`403`** | `Forbidden: bot was kicked from the supergroup chat` (or `group` / `channel`) | `GROUP_REMOVED` | Immediately mark `groups.is_active = 0` for that `(bot_id, chat_id)` so broadcasts & sweepers stop targeting dead chats! |
| **`409`** | `Conflict: terminated by other getUpdates...` / `webhook is active` | `CONFLICT_RECEIVER` | Stop duplicate poller or invoke `deleteWebhook` before polling. |
| **`413`** | `Request Entity Too Large` | `FILE_LIMIT` | File exceeds 50 MB upload cap (Cloud Bot API); compress or deploy Local Bot API Server (`--local`, 2 GB cap). |
| **`429`** | `Too Many Requests: retry after N` | `RATE_LIMITED` | Read integer **`parameters.retry_after`** (NEVER regex description!), set shared per-`(bot_hash, bare_chat_id)` cooldown `now + retry_after + additive_jitter`, retry bounded. |
| **`502`/`504`** | Gateway / DC transient timeout | `UNKNOWN_DELIVERY` | Delivery outcome is **unknown** (risk of duplicate sends); use bounded idempotent retries for read/edit calls and never treat identically to `429`. |

### HTML-Safe 4,096-Character Message Splitting (`TG-129`)

Never slice an HTML Telegram message blindly at byte index 4,096 (slices inside multi-byte UTF-8 characters or splits `<b>...</b>` tags in half -> `400 can't parse entities`!):
1. Measure length in **Unicode scalar values / UTF-16 units after entity stripping** (keep a safe margin like `3,900` chars).
2. Prefer splitting on `\n\n`, then `\n`, then ASCII space — strictly outside `<...>` tag spans.
3. Track a small stack of open HTML tags (`<b>`, `<i>`, `<code>`, `<pre>`, `<blockquote>`, `<a>`) and automatically emit closing tags at chunk end and reopen them at the start of the next chunk.

---

## 3. Zero-Downtime Deployment & Graceful `SIGTERM` Drain (`TG-130`)

In long-polling mode, true zero-gap restarts are impossible because Telegram allows only one `getUpdates` poller (`409 Conflict`); persist `last_update_id + 1` to disk so zero messages are lost across the brief 2–5s restart. In **Webhook mode**, achieve near-zero-downtime atomic swaps:

1. **5-Stage Graceful `SIGTERM` Shutdown Sequence**:
   - **Stage 1 (`sd_notify("STOPPING=1")`)**: Stop accepting new HTTP connections / close listener cleanly while Nginx returns `502/503` (with `proxy_intercept_errors off` so Telegram retries cleanly!).
   - **Stage 2 (In-Flight Update Drain)**: Wait up to `drain_timeout` (e.g. `10–20s`) for active semaphore permits (`ResourceGovernor`) to return to full capacity.
   - **Stage 3 (Flush Dirty In-Memory State)**: Call `flush_tenant_command_activity_batch` and flush any pending outbox/analytics buffers.
   - **Stage 4 (SQLite WAL Checkpoint)**: Execute `PRAGMA wal_checkpoint(TRUNCATE);` on `platform.db` and open hot sub-bot DBs so WAL files collapse cleanly before exit.
   - **Stage 5 (Exit Cleanly)**: Set `TimeoutStopSec` in systemd strictly **greater** than `drain_timeout` (e.g., `drain_timeout = 15s`, `TimeoutStopSec = 30s`, `KillSignal = SIGTERM`, `Restart = always`, `RestartSec = 2`).
2. **Readiness & Watchdog (`Type=notify`)**:
   - Send `sd_notify("READY=1")` ONLY after control-plane DB hydration, route tables, and HTTP listener bind succeed!
   - Only enable `WatchdogSec=` if a dedicated health task actively sends `WATCHDOG=1` after checking runtime responsiveness (otherwise systemd will falsely kill healthy processes).

---

## 4. Official Telegram Test Environment (Test DC) & Real-State Verification

Verify Telegram integration against real official Telegram infrastructure (Test DC) paired with deterministic real-database unit checks:

1. **Official Telegram Test DC (`https://api.telegram.org/bot<TOKEN>/test/<METHOD>`)**:
   - Create dedicated test bots via `@BotFather` inside Telegram's official Test Environment (iOS/macOS/Android debug menu -> Test DC).
   - Route test bot requests to `https://api.telegram.org/bot<TEST_TOKEN>/test/<METHOD>` (or boot a local Bot API server with `--test`) so webhooks, `sendRichMessage`, `banChatMember` / `unbanChatMember(only_if_banned=true)`, `restrictChatMember(use_independent_chat_permissions=true)`, `deleteMessages`, and Stars flows run against real Telegram datacenters without impacting production bots or live user chats.
2. **Real-Parser & Error-Classifier Verification**:
   - Run direct unit tests on your response classifier against verbatim official Telegram JSON payloads (`429 parameters.retry_after`, `403 Forbidden: bot was blocked by the user`, `400 parameters.migrate_to_chat_id`, `401 Unauthorized`, `502/504`) to prove exact branch transitions with zero external network flakiness.
3. **Real In-Memory SQLite Isolation Tests**:
   - Execute the full 6-scenario multi-factory isolation, `migrate_to_chat_id` re-keying, and Day-8/9/10 idle reclamation tests against real `:memory:` SQLite with deterministic timestamps (`now`) and delete temporary test files after verification passes.
