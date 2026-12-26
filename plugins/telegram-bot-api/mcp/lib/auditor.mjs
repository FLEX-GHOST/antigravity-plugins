export function auditTelegramCode(code, language = "all", strict = false) {
  const src = String(code || "");
  const lines = src.split("\n");
  const lower = src.toLowerCase();
  const findings = [];
  const add = (ruleId, severity, line, message, remediation) =>
    findings.push({ ruleId, severity, line, message, remediation });

  if (language === "nginx" || (lower.includes("/webhook") && lower.includes("proxy_intercept_errors on"))) {
    const wh = src.match(/location\s+[^{]*\/webhook[^{]*\{([^}]*)\}/i);
    if (lower.includes("proxy_intercept_errors on") && (!wh || !wh[1].toLowerCase().includes("proxy_intercept_errors off"))) {
      add("TG-030", "ERROR", 1, "Nginx `proxy_intercept_errors on` with `/webhook` missing `proxy_intercept_errors off;`.", "Set `proxy_intercept_errors off;` inside `location /webhook/` so 502/503/504 are never turned into 200 OK HTML error pages.");
    }
  }

  lines.forEach((line, idx) => {
    const ln = idx + 1;
    const low = line.toLowerCase();
    const win = lines.slice(Math.max(0, idx - 4), Math.min(lines.length, idx + 8)).join("\n").toLowerCase();

    if (/["']\d{8,10}:[A-Za-z0-9_-]{35}["']/.test(line) && !/example|dummy/i.test(line)) {
      add("TG-001", "ERROR", ln, "Hardcoded Telegram Bot API token literal detected.", "Store tokens encrypted via AEAD (XChaCha20-Poly1305) and load via secrets/env.");
    }
    if (/parse_mode["']?\s*[:=]\s*["']Markdown["']/.test(line)) {
      add("TG-005", "ERROR", ln, "Legacy `parse_mode: \"Markdown\"` breaks on unescaped underscores.", "Use `parse_mode: \"HTML\"` or `\"MarkdownV2\"`.");
    }
    if (/retry\s+after\s*\\d|retry\s+after\s*\(/i.test(line)) {
      add("TG-006", "ERROR", ln, "Regex-parsing `description` instead of reading `parameters.retry_after`.", "Read JSON integer `parameters.retry_after` directly.");
    }
    if (low.includes("retry_after") && /(?:unwrap_or\s*\(\s*0\s*\)|\|\|\s*0\b|\bor\s+0\b|\?\?\s*0\b)/.test(low)) {
      add("TG-007", "ERROR", ln, "Missing `retry_after` coerced to `0` (spin-loop ban risk).", "Use bounded exponential backoff (5s->60s) when `retry_after` is absent.");
    }
    if (/<br\s*\/?>/i.test(line) && win.includes("sendmessage") && !win.includes("sendrichmessage")) {
      add("TG-013", "ERROR", ln, "`<br>` tag used inside standard `sendMessage` HTML (HTTP 400).", "Use raw `\\n` in standard `sendMessage` HTML; reserve `<br/>` for `sendRichMessage`.");
    }
    if (low.includes("iter_participants") || low.includes("get_participants")) {
      add("TG-015", "ERROR", ln, "Heavy MTProto `iter_participants` RAM bomb.", "Use local SQLite + lightweight HTTP `getChatMember` invalidation.");
    }
    if (low.includes("setchatavailablereactions") || low.includes("set_chat_available_reactions")) {
      add("TG-046", "ERROR", ln, "Bots cannot call `setChatAvailableReactions` (`400 BOT_METHOD_INVALID`).", "Use Bot API 10.0 `ChatPermissions.can_react_to_messages` or `deleteAllMessageReactions`.");
    }
    if (low.includes("initdataunsafe") && !/never|don't|do not|warning/i.test(low)) {
      add("TG-043", "ERROR", ln, "Trusting spoofable `initDataUnsafe`.", "Verify raw `initData` via constant-time HMAC-SHA256 (`WebAppData`) or Ed25519 `signature`.");
    }
    if (low.includes("pool_idle_timeout") && lower.includes("http1_only")) {
      const m = low.match(/from_secs\s*\(\s*(\d+)\s*\)/);
      if (m && Number(m[1]) >= 65) {
        add("TG-047", "WARN", ln, `HTTP/1.1 pool_idle_timeout(${m[1]}s) exceeds api.telegram.org nginx keepalive (65–75s).`, "Set `pool_idle_timeout(Duration::from_secs(50..55))`.");
      }
    }
    if (low.includes("keepalivetimeout") && lower.includes("undici") && !win.includes("keepalivemaxtimeout")) {
      add("TG-060", "ERROR", ln, "`undici` sets `keepAliveTimeout` without `keepAliveMaxTimeout` (server hints extend up to 600s!).", "Set BOTH `keepAliveTimeout: 50_000` and `keepAliveMaxTimeout: 50_000`.");
    }
    if (low.includes("aiosqlite.connect") && /tenant|sub_bot|bot_id|factory/i.test(lower) && !/lru|semaphore|working_set|max_open/i.test(lower)) {
      add("TG-061", "WARN", ln, "`aiosqlite.connect` without bounded LRU pool (1 OS thread per open DB!).", "Cap active open `aiosqlite` handles strictly (`<= 64-128`) or use PostgreSQL/Rust/Go.");
    }
    if (/<tg-button(?=[\s>])/i.test(line)) {
      if (/\b(?:web_app_url|login_url)\s*=|type\s*=\s*["'](?:switch_inline|switch_inline_current)["']|\bdisabled\s*=\s*["']true["']/i.test(line)) {
        add("TG-063", "ERROR", ln, "Invalid `<tg-button>` attribute/type name.", "Use official `url=\"...\"` (for `web_app`/`login_url`), `type=\"switch_inline_query\"`, `type=\"switch_inline_query_current_chat\"`, and `type=\"disabled\"`.");
      }
      if (/style\s*=\s*["']link["']/i.test(line) && !/type\s*=\s*["']callback_data["']/i.test(line)) {
        add("TG-064", "ERROR", ln, "`style=\"link\"` on non-`callback_data` `<tg-button>` (forbidden by Bot API 10.5).", "Use `style=\"link\"` strictly with `type=\"callback_data\"`.");
      }
      const dm = line.match(/\bdata\s*=\s*["']([^"']+)["']/i);
      if (dm && Buffer.byteLength(dm[1], "utf8") > 64) {
        add("TG-067", "ERROR", ln, `callback_data exceeds 64 UTF-8 bytes (${Buffer.byteLength(dm[1], "utf8")} B).`, "Keep callback_data strictly within 1–64 UTF-8 bytes.");
      }
    }
    if (/<table\b[^>]*(?:\bborder\s*=|\bclass\s*=\s*["'][^"']*(?:striped|compact))/i.test(line)) {
      add("TG-065", "WARN", ln, "Rich HTML `<table>` uses `border=` or `class=` instead of official boolean attributes.", "Use `<table bordered striped compact>`.");
    }
    if (/<tg-thinking\b/i.test(line) && lower.includes("sendrichmessage") && !lower.includes("sendrichmessagedraft")) {
      add("TG-066", "ERROR", ln, "`<tg-thinking>` used with persistent `sendRichMessage` instead of `sendRichMessageDraft`.", "Use `<tg-thinking>` strictly inside `sendRichMessageDraft`.");
    }
    if (/<tg-emoji\b[^>]*>[^<]*<\/tg-emoji>\s*[\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u.test(line)) {
      add("TG-068", "WARN", ln, "Plain Unicode emoji immediately follows `<tg-emoji>` (Zero Duplicate Emoji violation).", "Render ONLY `<tg-emoji>` when Premium is active, or ONLY plain Unicode when inactive.");
    }
    // TG-069..TG-078: Media file_id, Telegram Serverless (tgcloud), Edge Webhooks, MTProto Streaming & Bot API 10.x
    if (/api\.telegram\.org\/file\/bot/i.test(line) && /(?:insert\s+into|update\s+|set\s+|save|store|persist|cache)/i.test(win)) {
      add("TG-069", "ERROR", ln, "Persisting full Telegram `/file/bot<token>/<file_path>` download URL (leaks token and expires after >= 1h or token revoke).", "Persist `file_id` only and call `getFile` on demand (refresh on 404).");
    }
    if (/(?:primary\s+key|unique)\s*\(\s*file_id\s*\)|file_id\s+text\s+primary\s+key/i.test(line)) {
      add("TG-070", "WARN", ln, "Using `file_id` as a deduplication/primary key (one file has multiple valid `file_id`s and breaks on bot swap).", "Deduplicate with `file_unique_id` and key per-bot send caches by `(bot_id, content_key, media_type)` or a Shared Cache Channel `(channel, message_id)`.");
    }
    if ((/\.(?:references)\s*\(|\bforeignKey\s*\(/.test(line)) && (lower.includes("sdk/db") || lower.includes("tgcloud"))) {
      add("TG-071", "ERROR", ln, "Telegram Serverless (`tgcloud`) schema declares `.references()` or `foreignKey()` (PRAGMA foreign_keys is OFF and deploy fails).", "Model relations with plain columns and enforce integrity in application code.");
    }
    if (/tasks\.enqueue\s*\(/.test(line) && /date\.now\s*\(\s*\)/i.test(win) && !/\/\s*1000/.test(win)) {
      add("TG-072", "ERROR", ln, "`tasks.enqueue({ at: Date.now() ... })` passes milliseconds instead of Unix seconds.", "Pass Unix seconds (`Math.floor(Date.now() / 1000) + secs` or `message.date + secs`, max 24h ahead).");
    }
    if ((/\b(?:settimeout|setinterval)\s*\(|\bbuffer\.(?:from|alloc)\b|x-frame-options/i.test(line)) && (/['"]sdk(?:\/|['"])/.test(lower) || lower.includes("tgcloud"))) {
      add("TG-073", "ERROR", ln, "Unsupported primitive (`setTimeout`, Node `Buffer`, or `X-Frame-Options`) in Telegram Serverless (`tgcloud`) sandbox.", "Use `tasks.enqueue`/cron schedules instead of timers, `Uint8Array` instead of `Buffer`, and omit `X-Frame-Options` for Mini App iframes.");
    }
    if (/async\s+fetch\s*\(\s*request\s*,\s*env/.test(low) && /telegram|webhook|update_id/i.test(lower) && !/\b(?:waituntil|queue|queues|sqs|kafka)\b|\{"method"/i.test(lower)) {
      add("TG-074", "WARN", ln, "Edge/Serverless webhook handler awaits processing without `ctx.waitUntil` / queue early-ACK (risks Telegram webhook retry storms).", "Acknowledge HTTP `200 OK` immediately via `ctx.waitUntil(...)` or queue offload and catch all background errors.");
    }
    if (/upload::getfile|upload\.getfile/i.test(line) && !/file_migrate|file_reference_expired/i.test(lower)) {
      add("TG-075", "WARN", ln, "MTProto `upload.getFile` streaming lacks `FILE_MIGRATE` (303) DC routing or `FILE_REFERENCE_EXPIRED` auto-refresh.", "Handle `303 FILE_MIGRATE_X` (`auth.exportAuthorization`/`importAuthorization`) and single-flight `get_messages_by_id` `file_reference` refresh.");
    }
    if (/getuserprofilephotos/i.test(line) && /sendrichmessage|slideshow/i.test(lower) && !/awej|len\s*\(\s*\)\s*>=\s*65|\.length\s*>=\s*65/i.test(lower)) {
      add("TG-076", "WARN", ln, "Profile photos passed to `sendRichMessage` slideshow without filtering legacy MTProto 1.0 `file_id`s (`len < 65` or `AwEj`).", "Filter in-memory (`file_id.len() >= 65 && !file_id.contains(\"AwEj\")`) to prevent 60s 504 hangs.");
    }
    if (/send(?:rich)?messagedraft/i.test(line) && !/send(?:rich)?message\b(?!draft)/i.test(lower)) {
      add("TG-077", "WARN", ln, "Streaming draft (`sendMessageDraft`/`sendRichMessageDraft`) without finalizing via persistent `sendMessage`/`sendRichMessage` (drafts vanish after 30s).", "Always persist the final output with `sendMessage` or `sendRichMessage` once generation completes.");
    }
    if (/copymessages?/i.test(line) && /sendwidget|widget_id|message\.widget/i.test(win)) {
      add("TG-078", "ERROR", ln, "`copyMessage`/`copyMessages` called on HTML widget message (Telegram refuses copying widget messages).", "Reuse shared widgets via `sendSharedWidget(widget_id)` or re-send via `sendWidget`.");
    }
    // TG-079..TG-088: MTProto Auth/Session, OIDC Login, Gateway API, System IDs & Stickers
    if (/(?:device_model|system_version)/i.test(line) && /\b(?:rand|random|choose|rng|uuid|randint|urandom|math\.random)\b/i.test(line)) {
      add("TG-079", "WARN", ln, "Randomizing MTProto `device_model` or `system_version` per reconnect triggers `AUTH_KEY_UNREGISTERED` / `SESSION_REVOKED`.", "Pin ONE realistic, stable `initConnection` profile per session (e.g. `Samsung Galaxy S24` / `Android 14 (34)` / `11.6.1`) and reuse it across every reconnect.");
    }
    if (/cross-origin-opener-policy/i.test(line) && /\bsame-origin\b/i.test(line) && !/same-origin-allow-popups/i.test(line) && /telegram-login|oauth\.telegram\.org|telegram-widget/i.test(lower)) {
      add("TG-080", "ERROR", ln, "`Cross-Origin-Opener-Policy: same-origin` breaks `telegram-login.js` OIDC popup `postMessage` authentication.", "Serve `Cross-Origin-Opener-Policy: same-origin-allow-popups` on routes hosting Telegram Login.");
    }
    if ((/webappdata/i.test(line) && /oauth\.telegram\.org|gatewayapi|x-request-timestamp|telegram-widget|login_widget/i.test(lower)) || (/initdata/i.test(low) && /sha256\s*\(\s*[^)]*token/i.test(win) && !/webappdata|ed25519/i.test(lower))) {
      add("TG-081", "ERROR", ln, "HMAC key mismatch between Legacy Login Widget / Gateway (`SHA256(token)`) and Mini App `initData` (`HMAC_SHA256(\"WebAppData\", token)`).", "Use `SHA256(token)` strictly for Login Widget & Gateway webhooks, and `HMAC_SHA256(\"WebAppData\", bot_token)` (or Ed25519) strictly for Mini App `initData`.");
    }
    if (/scope/i.test(line) && /\b(?:profile|phone)\b/i.test(line) && /(?:eddsa|es256k)/i.test(lower) && /oauth\.telegram\.org|telegram/i.test(lower)) {
      add("TG-082", "ERROR", ln, "Telegram Login OIDC with `EdDSA` or `ES256K` forbids `profile`/`phone` scopes (strictly `openid` only).", "Use `scope=openid` with `EdDSA`/`ES256K`, or switch to `RS256` if `profile`/`phone` claims are required.");
    }
    if (/gatewayapi\.telegram\.org|sendverificationmessage/i.test(lower)) {
      const ttlM = line.match(/\bttl["']?\s*[:=]\s*(\d+)/i);
      if (ttlM && (Number(ttlM[1]) < 30 || Number(ttlM[1]) > 3600)) {
        add("TG-083", "ERROR", ln, `Telegram Gateway API \`ttl=${ttlM[1]}\` is outside valid range \`30..3600\` seconds.`, "Set Gateway `ttl` strictly between `30` and `3600` seconds (undelivered codes auto-refund).");
      }
      const clM = line.match(/\bcode_length["']?\s*[:=]\s*(\d+)/i);
      if (clM && (Number(clM[1]) < 4 || Number(clM[1]) > 8)) {
        add("TG-083", "ERROR", ln, `Telegram Gateway API \`code_length=${clM[1]}\` is outside valid range \`4..8\`.`, "Set Gateway `code_length` strictly between `4` and `8` digits.");
      }
    }
    if ((/(?:banchatmember|restrictchatmember|ban_chat_member|restrict_chat_member)/i.test(line) && /(?:from\.id|from_user\.id|sender_id)/i.test(win) && !/sender_chat/i.test(lower)) || (/(?:777000|1087968824|136817688)/.test(line) && /(?:ban|kick|mute|restrict)/i.test(win) && !/(?:skip|ignore|exempt|return|sender_chat|!=|!==)/i.test(win))) {
      add("TG-084", "ERROR", ln, "Moderation action targets `from.id` without guarding `sender_chat` / placeholder system IDs (`777000`, `1087968824`, `136817688`).", "Inspect `message.sender_chat` BEFORE `from.id` and never ban/mute or key FSM state on `777000`, `1087968824`, or `136817688`.");
    }
    if (/(?:\.session\b|sqlitesession|session::load_file)/i.test(line) && /(?:tokio::spawn|multiprocessing|worker_threads|cluster\.fork|go\s+func|\bfor\b)/i.test(win) && !/(?:mutex|lock|flock|single_owner|semaphore)/i.test(lower)) {
      add("TG-085", "ERROR", ln, "Opening the same MTProto `.session` across concurrent workers/loops without a single-owner lock causes `AUTH_KEY_DUPLICATED`.", "Guard every `.session` file with a single-owner mutex/lock and never share one auth key across concurrent processes.");
    }
    if (/export_?login_?token/i.test(line) && !/import_?login_?token/i.test(lower)) {
      add("TG-086", "ERROR", ln, "MTProto QR Login calls `auth.exportLoginToken` without handling `LoginToken::MigrateTo` + `auth.importLoginToken`.", "Switch `home_dc_id` on `LoginToken::MigrateTo` and call `auth.importLoginToken` on the target DC.");
    }
    if (/(?:auth[.:]+send_?code|auth[.:]+sign_?in|export_?login_?token)/i.test(line) && (!/(?:session_password_needed|check_?password)/i.test(lower) || (/send_?code/i.test(line) && !/(?:sentcodepaymentrequired|payment_required|firebasesms|firebase_sms)/i.test(lower)))) {
      add("TG-087", "WARN", ln, "MTProto auth flow missing `SESSION_PASSWORD_NEEDED` (SRP-6a 2FA) or `SentCodePaymentRequired`/`FirebaseSms` handling.", "Catch `SESSION_PASSWORD_NEEDED` on BOTH `exportLoginToken` & `importLoginToken` (plus `signIn`) and handle `SentCodePaymentRequired`/`SentCodeTypeFirebaseSms` via QR Login.");
    }
    if ((/libvpx-vp9/i.test(line) && /sticker|custom_emoji|\.webm/i.test(lower) && !/\s-an\b/.test(line)) || (/custom_emoji/i.test(lower) && /(?:512x512|scale=512)/i.test(line) && !/\.tgs|100x100|scale=100/i.test(lower))) {
      add("TG-088", "ERROR", ln, "Sticker/Custom Emoji media pipeline violates Telegram format limits (`.webm` must strip audio via `-an`, `<= 3s`, `<= 256 KB`; custom emoji must be `100x100`).", "Pass `-an -c:v libvpx-vp9 -r 30 -t 3` (`<= 256 KB`) for video stickers and `100x100` for static/video custom emoji (`<= 64 KB` 60fps for `.tgs`).");
    }
    // TG-089..TG-098: 3-Tier Meta-Factory ("Factory of Factories") Isolation, Governance, Provisioning & DR
    const sqlSpan = lines.slice(idx, Math.min(lines.length, idx + 3)).join(" ").toLowerCase();
    if (/(?:select\b|update\b|delete\b)/i.test(line) && /\b(?:factory_tenants|factory_admins_scoped|factory_paid_subscriptions|factory_scoped_settings|factory_bot_custom_rights|factory_subscription_channels_scoped)\b/i.test(line) && !/factory_id\s*=|where\b[^;]*\bfactory_id\b/i.test(sqlSpan) && !/(?:meta_fleet|global_fleet|warm_tenant_route_cache|list_runtime_tenants_keyset|flush_tenant_command_activity_batch|list_due_idle_tenants|list_untracked_idle_tenants|cleanup_inactive_free_bots)/i.test(lower)) {
      add("TG-089", "ERROR", ln, "Control-plane query on multi-tenant table omits `WHERE factory_id = ?1` scope filter (cross-tenant data leak!).", "Scope every tenant-facing SELECT/UPDATE/DELETE explicitly by `factory_id` (composite key `(factory_id, ...)`).");
    }
    if (/(?:is_sudo|is_admin)/i.test(line) && /(?:primary_developer_id|meta_owner_id|platform_owner_id|global_sudo)/i.test(line) && !/(?:factory_id\s*==|same_factory|is_system_primary|impersonation_grant)/i.test(win)) {
      add("TG-090", "ERROR", ln, "Cross-tenant privilege bleed: Meta/Primary operator granted implicit `is_sudo` inside child tenant factories/bots.", "Enforce non-transitive RBAC: bind sudo checks strictly to `ctx.factory_id`'s owner/admins; require explicit time-boxed `impersonation_grant` for support.");
    }
    if ((/["']factories\/|join\s*\(\s*["']factories["']|path::new\s*\(\s*["']factories["']/i.test(line) || /factories\//.test(low)) && /(?:factory_id|tenant_slug|org_slug)/i.test(win) && !/(?:sanitize_factory_id|valid_factory_id|valid_slug|\[a-z0-9|open_root|openroot|cap_std|is_ascii_alphanumeric)/i.test(lower)) {
      add("TG-091", "ERROR", ln, "Filesystem path built from unvalidated `factory_id`/`tenant_slug` risks cross-tenant directory traversal.", "Validate `factory_id` strictly against `^[a-z0-9][a-z0-9_-]{1,47}$` and open tenant roots via `cap-std` / `os.Root`.");
    }
    if (/(?:factory_overview|tenant_stats|factory_dashboard|handle_factory_overview)/i.test(lower) && /(?:\/proc\/self\/status|vmrss|total_factories|all_sub_bots|global_memory)/i.test(line)) {
      add("TG-092", "WARN", ln, "Tenant factory dashboard exposes host-wide `VmRSS` or global Meta-Fleet totals (telemetry isolation violation).", "Display strictly `WHERE factory_id = ?1` metrics in tenant dashboards; reserve host `/proc` & global fleet counts exclusively for the Meta-Fleet Dashboard.");
    }
    if ((/delete\s+from\s+meta_factories/i.test(line) || /\b(?:fn|def|function)\s+delete_(?:meta_)?factory\b/i.test(line)) && (!/(?:delete_?webhook)/i.test(lower) || !/factory_tenants/i.test(lower))) {
      add("TG-093", "ERROR", ln, "Tenant factory deletion lacks full cascading cleanup (`factory_tenants`, `deleteWebhook`, live contexts, and disk purge).", "Implement Tombstone -> atomic DB cascade -> `deleteWebhook(drop_pending_updates=true)` for all child bots + factory -> stop listeners -> `rm -rf` -> platform audit attestation.");
    }
    if (/(?:music_allowed|voice_allowed)\s*[:=]\s*(?:0|1|true|false)\b/i.test(line) && /(?:renew|activate_paid|paid_subscription|expire)/i.test(lower) && !/(?:coalesce|existing|preserve|prior|explicit_grant|retained)/i.test(win)) {
      add("TG-094", "ERROR", ln, "Subscription renewal/expiry unconditionally overwrites durable add-on entitlement (`music_allowed`/`voice_allowed`).", "Persist add-on grants on `factory_tenants` and preserve prior granted state across renewals without auto-enabling ungranted bots.");
    }
    if (/(?:source_channel|updates_channel|buy_bot_url|yt_btn_url|source_name)\s*[:=]\s*["']https:\/\/t\.me\/[A-Za-z0-9_]+["']/i.test(line) && /(?:factory_id|sub_bot|meta_factory)/i.test(lower)) {
      add("TG-095", "WARN", ln, "Hardcoded white-label branding channel/URL literal inside multi-tenant factory/bot code.", "Resolve all white-label branding dynamically from tenant `Arc<BrandingSnapshot>` (`meta_factories` / `factory_bot_custom_rights`).");
    }
    if (/update\s+meta_factories\s+set\s+[^;]*is_active\s*=\s*(?:0|\?)/i.test(line) && !/(?:set_factory_active|invalidate_meta_factory|unregister_bot|delete_?webhook|upsert_meta_factory_route)/i.test(lower)) {
      add("TG-096", "ERROR", ln, "Suspending tenant factory in DB without invalidating live webhook routes / active contexts leaves suspended bots running!", "Flip `set_factory_active(factory_id, false)` immediately, evict hot contexts, unregister HMAC hashes, and call `deleteWebhook`.");
    }
    if (/(?:tcplistener::bind|tcpsocket::new_v4|net\.listen|app\.listen)/i.test(line) && /(?:miniapp_port|dedicated_factory|tenant_port)/i.test(lower) && !/(?:oneshot|shutdown|active_listeners|cancel)/i.test(lower)) {
      add("TG-097", "WARN", ln, "Spawning dedicated per-tenant MiniApp HTTP listener without tracked graceful shutdown handle (`oneshot`/registry) leaks ports/FDs.", "Prefer path/wildcard/Cloudflare Custom Hostnames, or track every dedicated listener in `ACTIVE_FACTORY_LISTENERS` with `oneshot` shutdown and bounded port range.");
    }
    if (/(?:fs::copy|copyfile|copyfilesync|shutil\.copy2?|command::new\s*\(\s*["']cp["']|\bcp\s+-)/i.test(line) && /(?:\.db\b|\.sqlite|bot_db|factory_db|platform_db)/i.test(win) && !/(?:vacuum\s+into|sqlite3_backup|\.backup)/i.test(win)) {
      add("TG-098", "ERROR", ln, "Raw filesystem copy (`fs::copy`/`cp`) of a live SQLite WAL database risks torn pages and corrupted backups.", "Use SQLite `VACUUM INTO '/path/snapshot.db'` (verified read-only with `PRAGMA integrity_check`), SQLite Online Backup API, or Litestream.");
    }
    // TG-099..TG-108: 4-Layer Subscription Isolation, Factory Owner Sovereignty & IDOR / Cache-Poisoning Defense
    if ((/factory_subscription_channels_scoped/i.test(lower) && /\bunique\s*\(\s*chat_id\s*\)/i.test(line)) || (/(?:delete\s+from|update)\s+factory_subscription_channels_scoped/i.test(line) && !/factory_id\s*=|where\b[^;]*\bfactory_id\b/i.test(sqlSpan))) {
      add("TG-099", "ERROR", ln, "Per-factory forced-subscription channel schema/query omits `factory_id` (`UNIQUE(chat_id)` or unscoped DELETE/UPDATE leaks/deletes sibling factory channels!).", "Use `UNIQUE(factory_id, chat_id)` and strictly filter every mutation by `WHERE factory_id = ?1 AND id = ?2`.");
    }
    if (/(?:struct\s+memberkey|live_channel_events|in_flight_probes|inaccessible_channels|force_sub_cache)/i.test(line) && /(?:channel_id|target_chat)/i.test(win) && !/(?:token_hash|token_scope_hash|bot_id|factory_id)/i.test(win)) {
      add("TG-100", "ERROR", ln, "Force-subscription membership/probe cache omits `token_scope_hash`/`bot_id` (one factory's `ChannelInaccessible` or 429 cooldown poisons sibling factories!).", "Key every force-sub cache map by `(token_scope_hash(bot_token), canonical_bare_channel_id(channel_id), user_id)`.");
    }
    if (/\b(?:list_paid_subscriptions|count_paid_subscriptions|get_active_paid_subscription|set_paid_subscription_music_allowed|is_paid_subscription_music_allowed)\s*\(/i.test(line) && /(?:factory_id|meta_factories|app-api\/factory)/i.test(lower) && !/(?:_scoped|_for_factory)/i.test(line)) {
      add("TG-101", "ERROR", ln, "Calling unscoped paid-subscription helper inside multi-factory handler (cross-factory billing/entitlement leak!).", "Use the strictly scoped `*_for_factory(pool, factory_id)` or `*_scoped(pool, tenant_id, factory_id)` API.");
    }
    if (/factory_paid_subscriptions|paid_subscriptions/i.test(win) && /(?:developer_id\s+integer\s+primary\s+key|owner_id\s+integer\s+primary\s+key|primary\s+key\s*\(\s*factory_id\s*,\s*(?:developer_id|owner_id|user_id)\s*\))/i.test(line)) {
      add("TG-102", "ERROR", ln, "Paid subscriptions keyed by `(factory_id, user_id/developer_id)` instead of per-bot `(factory_id, tenant_id)` (bleeds paid perks across one user's free & paid bots!).", "Key `factory_paid_subscriptions` strictly per bot instance `(factory_id, tenant_id)` so each bot's subscription is isolated.");
    }
    if ((/insert\s+into\s+factory_paid_subscriptions/i.test(line) || /sub_bot_routes\s*\(\s*\)\.insert/i.test(line)) && /(?:req\.tenant_id|raw_tenant_id)/i.test(win) && !/(?:canonical_bot_id|canonicalize|starts_with\s*\(\s*["']bot_["'])/i.test(lower)) {
      add("TG-103", "WARN", ln, "Writing unnormalized `tenant_id` into paid subscriptions or route cache without canonicalizing `bot_<id>` risks split-brain paid/free state.", "Always normalize via `canonical_bot_id(...)` at every DB write and route insertion boundary.");
    }
    if (/(?:fn\s+handle_(?:bot_action|save_bot_setting|bot_broadcast|transfer_bot)|\/app-api\/bots\/(?:action|save-setting|broadcast|transfer))/i.test(line)) {
      const idorWin = lines.slice(idx, Math.min(lines.length, idx + 25)).join("\n").toLowerCase();
      if (/tenant_id/.test(idorWin) && !/(?:is_owner|owner_of|owner_id|has_scoped_factory_panel_access|is_scoped_factory_owner|assert_owner|assert_same_factory)/.test(idorWin)) {
        add("TG-104", "ERROR", ln, "User-facing Mini App bot mutation endpoint acts on `tenant_id` without verifying ownership or scoped factory admin access (Horizontal IDOR!).", "Verify BOTH `bot.factory_id == req_factory_id` AND (`bot.owner_id == verified_user.id` || `has_scoped_factory_panel_access`).");
      }
    }
    if (/(?:fn\s+init_data_digest|verified_init_data_cache|init_data_cache)/i.test(line) && /(?:factory_id|meta_factories)/i.test(lower)) {
      const initWin = lines.slice(idx, Math.min(lines.length, idx + 6)).join("\n").toLowerCase();
      if (!/(?:factory_id|scoped_init_data_cache_key)/.test(initWin)) {
        add("TG-105", "ERROR", ln, "Mini App verified `initData` cache key omits `factory_id` (valid `initData` from Factory A can bypass HMAC verification on Factory B!).", "Hash `factory_id + '\\0' + raw_init_data` as the verified session cache key.");
      }
    }
    if ((/select\b[^;]*from\s+factory_tenants\b[^;]*where\b[^;]*owner_id/i.test(line) || /\blist_owned\s*\(/i.test(line)) && /(?:factory_id|meta_factories|app-api\/bots)/i.test(lower) && !/factory_id\s*=|list_owned_for_factory/i.test(sqlSpan)) {
      add("TG-106", "ERROR", ln, "User bot listing filters by `owner_id` without `factory_id` (leaks the user's bots from sibling factories inside this factory!).", "Use `list_owned_for_factory(pool, factory_id, owner_id)` with explicit `AND factory_id = ?2`.");
    }
    if (/(?:update\s+factory_tenants\s+set\s+[^;]*owner_id\s*=|\bfn\s+transfer_tenant_owner\b)/i.test(line) && !/(?:transfer_paid_subscription_developer|update\s+factory_paid_subscriptions\s+set\s+[^;]*developer_id)/i.test(lower)) {
      add("TG-107", "ERROR", ln, "Bot ownership transfer updates `factory_tenants.owner_id` without syncing `factory_paid_subscriptions.developer_id` (old owner retains billing alerts & access!).", "Atomically update BOTH `factory_tenants` AND `factory_paid_subscriptions` inside one `BEGIN IMMEDIATE` transaction + `update_sub_bot_route_owner`.");
    }
    if (/(?:paid_reminder|paid_grace|paid_expired|supervise_paid_subscription|expiry_notice)/i.test(lower) && /sendmessage/i.test(win) && /(?:ctx\.config\.telegram\.bot_token|primary_bot_token|primary_token)/i.test(line) && !/(?:resolve_factory_subscription_context|parent_factory_token|target_factory_token)/i.test(win)) {
      add("TG-108", "ERROR", ln, "Subscription expiry/grace notification uses hardcoded Primary Factory bot token instead of resolving the parent Tenant Factory's bot token!", "Resolve `(parent_factory_token, parent_factory_owner, scoped_admins)` via `resolve_factory_subscription_context(tenant_id)` for white-label isolation.");
    }
    // TG-109..TG-120: Multi-Factory Dunning/403 Hygiene, 10-Day Idle Free-Bot Reclamation & Runtime Supervisors
    if (/\b(?:send_factory_user_notification|factory_bot_api_token|primary_bot_token)\b/i.test(line)) {
      const idleWin = lines.slice(Math.max(0, idx - 25), Math.min(lines.length, idx + 25)).join("\n").toLowerCase();
      if (/(?:cleanup_inactive_free_bots|idle_warn_stage|free_bot_idle|free_bot_warn|idle_delete)/i.test(idleWin) && !/(?:resolve_factory_subscription_context|resolve_parent_factory_bot_token|parent_factory_token|target_factory_token|tenant\.factory_id)/i.test(win)) {
        add("TG-109", "ERROR", ln, "Idle free-bot warning/deletion alert uses Primary Factory bot token instead of resolving owning parent factory token (`tenant.factory_id`) — causes white-label leak & 403 failures!", "Select `factory_id` in `IdleTenantCheckRecord` and dispatch Day-8/9/10 alerts strictly via `resolve_factory_subscription_context(tenant.factory_id)`.");
      }
    }
    if (/update\s+factory_tenants\s+set\s+[^;]*last_command_at/i.test(line) && /(?:handle_message|process_update|dispatch_sub_bot|on_message|incoming_message)/i.test(lower) && !/(?:flush_tenant_command_activity_batch|record_command_activity_mem|begin\s+immediate|dirty_command_activity)/i.test(lower)) {
      add("TG-110", "ERROR", ln, "Per-message direct SQLite `UPDATE factory_tenants SET last_command_at` on hot message path causes WAL lock contention and SSD write amplification!", "Coalesce activity in RAM (`record_command_activity_mem` throttled >= 60s) and flush in one batched `BEGIN IMMEDIATE` transaction.");
    }
    if (/(?:cleanup_inactive_free_bots|reclaim_idle_free_bots|purge_idle_bots)/i.test(line)) {
      const reclaimWin = lines.slice(idx, Math.min(lines.length, idx + 45)).join("\n").toLowerCase();
      if (/(?:delete_any|delete\s+from\s+factory_tenants|remove_dir_all)/.test(reclaimWin) && (!/(?:paid_ids|all_paid_tenant_ids|factory_paid_subscriptions)/.test(reclaimWin) || !/(?:cached_command_activity|latest_command|bot_last_command|recheck)/.test(reclaimWin))) {
        add("TG-111", "ERROR", ln, "Inactive free-bot deletion sweeper lacks paid/grace exemption check or fresh-activity anti-race double-check right before deletion!", "Exclude all active/grace paid bots AND run the 4-step anti-race re-check (RAM cache + single candidate `bot.db` + fresh paid check) before deleting.");
      }
    }
    if (/(?:mark_paid_reminder_sent|paid_reminder|dunning_notice|expiry_reminder)/i.test(lower) && /if\s+(?:sent|ok)\s*\{/.test(low) && /mark_paid_reminder_sent/.test(win) && !/(?:403|blocked|forbidden|undeliverable|retry_count|max_attempts|parent_factory|sub_ctx\.factory_token)/i.test(lower)) {
      add("TG-112", "ERROR", ln, "Subscription/dunning notifier only stamps sent on `ok == true` without handling permanent `403 Forbidden` (blocked user) — causes infinite 60s retry loops!", "Classify `403`/`400 chat not found` as permanent unreachable (optional single retry via same-factory parent token, then stamp terminal undeliverable).");
    }
    if (/(?:cleanup_inactive_free_bots|sweep_idle_bots|check_idle_tenants)/i.test(lower) && /(?:select\b[^;]*from\s+factory_tenants\b)/i.test(line) && !/(?:last_command_at\s*<=|last_command_at\s*=\s*0|idx_factory_tenants_idle)/i.test(sqlSpan) && /(?:get_bot_pool|connection::open|bot\.db)/i.test(lower)) {
      add("TG-113", "ERROR", ln, "Periodic idle sweeper scans all `factory_tenants` and opens per-bot `bot.db` files O(N) instead of using indexed `last_command_at` keyset pagination!", "Index `factory_tenants(last_command_at, tenant_id)` and query ONLY `WHERE last_command_at <= ?1` with keyset pagination (0 idle `bot.db` opens).");
    }
    if (/(?:remove_dir_all|rm\s+-rf|fs\.rmsync|shutil\.rmtree)/i.test(line) && /(?:sub_bots|tenant_dir|data_dir|bot_dir)/i.test(win) && /(?:idle|cleanup|reclaim|delete_bot|offboard)/i.test(lower) && !/(?:tenant_runtime_is_active|shutdown_and_evict_bot|stop_worker_and_cleanup|reconcile_and_purge_orphaned)/i.test(lower)) {
      add("TG-114", "ERROR", ln, "Deleting sub-bot directory on disk without confirming active worker/runtime stopped and calling `deleteWebhook` risks corrupting live WAL files!", "Call `deleteWebhook(drop_pending_updates=true)`, evict runtime, and verify `tenant_runtime_is_active == false` before `remove_dir_all`.");
    }
    if (/tokio::time::interval\s*\(/i.test(line) && /(?:supervise|sweeper|cleanup|check_and_expire|sync_all_factory|periodic)/i.test(lower) && !/missedtickbehavior::skip/i.test(win)) {
      add("TG-115", "WARN", ln, "Background `tokio::time::interval` supervisor omits `MissedTickBehavior::Skip` (causes burst catch-up storms after slow ticks or GC pauses).", "Set `interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);` on every background supervisor interval.");
    }
    if (/(?:fn\s+reconcile_and_purge_orphaned|purge_orphaned_sub_bots|clean_orphan_bot_dirs)/i.test(line)) {
      const orphWin = lines.slice(idx, Math.min(lines.length, idx + 30)).join("\n").toLowerCase();
      if (/remove_dir_all|rmtree|rmsync/.test(orphWin) && !/(?:is_empty\s*\(\s*\)|len\s*\(\s*\)\s*==\s*0|not\s+active_bots|length\s*===?\s*0)/.test(orphWin)) {
        add("TG-116", "ERROR", ln, "Orphan sub-bot directory reconciler deletes disk folders without an empty-DB-set circuit breaker (`if active_bots.is_empty() { return; }`)!", "Abort orphan disk cleanup immediately if the active tenant set from DB is empty to prevent catastrophic disk wipe on transient DB errors.");
      }
    }
    if (/\/proc\/meminfo/i.test(lower) && /memfree:/i.test(line) && !/memavailable:/i.test(lower)) {
      add("TG-117", "ERROR", ln, "Dynamic LRU working-set calculator reads `MemFree:` instead of `MemAvailable:` from `/proc/meminfo` (ignores Linux reclaimable page cache and thrashes contexts!).", "Always parse `MemAvailable:` from `/proc/meminfo` (with `MemTotal / 2` fallback only if absent).");
    }
    if (/(?:struct\s+resourcegovernor|update_processing\s*:\s*arc<semaphore>)/i.test(line) && !/(?:interactive_processing|interactive_permits|callback_semaphore|priority_lane)/i.test(lower)) {
      add("TG-118", "WARN", ln, "Multi-tenant `ResourceGovernor` shares a single semaphore across bulk group messages and interactive `callback_query` presses!", "Isolate `interactive_processing` permits from `update_processing` permits so inline button taps never queue behind chat bursts.");
    }
    if (/fn\s+set_factory_active\b/i.test(line)) {
      const actWin = lines.slice(idx, Math.min(lines.length, idx + 15)).join("\n").toLowerCase();
      if (!/(?:activation_time|record_factory_activation|activated_at)/.test(actWin)) {
        add("TG-119", "WARN", ln, "`set_factory_active(..., true)` omits activation timestamp fencing (`FACTORY_ACTIVATION_TIMES`), risking stale queued webhook replay after reactivation!", "Record `activation_ts` on reactivation and drop incoming updates where `upd_date < activation_ts`.");
      }
    }
    if (/record_negative_token_hash\s*\(/i.test(line) && !/(?:!db_error|if\s+!db_err|ok\s*\(\s*none\s*\))/i.test(win)) {
      add("TG-120", "WARN", ln, "Recording `NEGATIVE_TOKEN_HASH_CACHE` without guarding against transient `db_error` can blackhole valid bot webhooks during brief SQLite busy spikes!", "Cache negative token hashes ONLY on confirmed `Ok(None)` lookups (`if !db_error`), never on transient DB errors, and clear immediately on bot registration.");
    }
    // TG-121..TG-130: FSM Isolation, Moderation Wire Traps, Allowed Updates, Error Taxonomy & Graceful Drain
    if (/(?:fsm_state|pending_input|wizard_state|conversation_state)\s*(?:\.\s*insert\s*\(|\[\s*|\.\s*set\s*\()\s*(?:user_id|sender_id|from_id)\s*[,\]\)]/i.test(line) && !/(?:chat_id|bare_chat|bot_id|factory_id)/i.test(win)) {
      add("TG-121", "ERROR", ln, "FSM / pending-input map keyed strictly by `user_id` leaks conversational wizard state across groups and sibling bots!", "Key every FSM/pending-input map by composite `(factory_id, bot_id, bare_chat_id, user_id)` with TTL eviction and per-key serialization.");
    }
    if (/(?:banchatmember|restrictchatmember|ban_chat_member|restrict_chat_member)/i.test(win) && /until_date["']?\s*[:=]\s*[^,\n}]*\+\s*(?:[1-9]|1\d|2\d)\b/i.test(line)) {
      add("TG-122", "ERROR", ln, "`banChatMember`/`restrictChatMember` uses `until_date` < 30 seconds from now — Telegram silently converts `< 30s` (or `> 366d`) into a PERMANENT ban/mute!", "Set temporary `until_date` strictly between `now + 35` (or `60`) seconds and `now + 365 days`.");
    }
    if (/(?:unbanchatmember|unban_chat_member)/i.test(line) && !/only_if_banned\s*["']?\s*[:=]\s*true/i.test(win)) {
      add("TG-123", "ERROR", ln, "`unbanChatMember` called without `only_if_banned: true` — Telegram KICKS active regular members in supergroups if they were not banned!", "Always pass `\"only_if_banned\": true` on every `unbanChatMember` call.");
    }
    if (/(?:restrictchatmember|restrict_chat_member)/i.test(line) && !/use_independent_chat_permissions\s*["']?\s*[:=]\s*true/i.test(win)) {
      add("TG-124", "ERROR", ln, "`restrictChatMember` called without `use_independent_chat_permissions: true` — `can_send_other_messages`/`can_add_web_page_previews` silently override text & media rights!", "Always pass `\"use_independent_chat_permissions\": true` on every `restrictChatMember` call.");
    }
    if (/(?:deletemessages|delete_messages)\b/i.test(line) && /message_ids/i.test(win) && !/(?:chunks\s*\(\s*100\s*\)|\.slice\s*\(\s*0\s*,\s*100\s*\)|chunk_size\s*=\s*100|batch_size\s*=\s*100|\[\s*:\s*100\s*\]|take\s*\(\s*100\s*\)|min\s*\(\s*100)/i.test(lower)) {
      add("TG-125", "ERROR", ln, "`deleteMessages` passes `message_ids` without chunking to Telegram's hard 1–100 ID limit per call!", "Split `message_ids` into chunks of `<= 100` (and handle 48-hour deletion age limits gracefully).");
    }
    if (/allowed_updates["']?\s*[:=]\s*\[\s*\]/i.test(line) && /(?:chat_member|message_reaction)/i.test(lower)) {
      add("TG-126", "WARN", ln, "`allowed_updates: []` EXCLUDES `chat_member`, `message_reaction`, and `message_reaction_count` by default!", "Pass an explicit `allowed_updates` array including `\"chat_member\"` and/or `\"message_reaction\"` to `setWebhook` / `getUpdates`.");
    }
    if (/getupdates|get_updates/i.test(line) && /setwebhook|set_webhook/i.test(lower) && !/deletewebhook|delete_webhook/i.test(lower)) {
      add("TG-127", "ERROR", ln, "`getUpdates` and `setWebhook` appear in the same runtime without `deleteWebhook` cutover — triggers `409 Conflict: can't use getUpdates while webhook is active`!", "Always call `deleteWebhook` before starting long-polling (`getUpdates`) and never run both simultaneously.");
    }
    if (/group\s+chat\s+was\s+upgraded|supergroup\s+chat/i.test(line) && !/migrate_to_chat_id/i.test(lower)) {
      add("TG-128", "WARN", ln, "Supergroup upgrade error handled without reading `parameters.migrate_to_chat_id` to re-key stored group records!", "Extract `parameters.migrate_to_chat_id` (signed 64-bit integer) and atomically migrate all DB tables for that chat.");
    }
    if (/(?:&[a-z0-9_]+\[\s*\.\.\s*4096\s*\]|\.slice\s*\(\s*0\s*,\s*4096\s*\)|\[\s*:\s*4096\s*\])/i.test(line) && /(?:html|parse_mode|sendmessage|send_message)/i.test(lower)) {
      add("TG-129", "WARN", ln, "Hard slicing an HTML Telegram message at index `4096` risks splitting multi-byte UTF-8 or leaving unclosed HTML tags (`400 can't parse entities`)!", "Split on newline/space boundaries below `3900` Unicode chars while closing & reopening active HTML tags across chunks.");
    }
    if (/(?:axum::serve|hyper::server|http\.listenandserve|app\.listen|uvicorn\.run)/i.test(line) && /(?:webhook|telegram)/i.test(lower) && !/(?:sigterm|ctrl_c|with_graceful_shutdown|notifycontext|signal\.signal|process\.on\s*\(\s*["']sigterm)/i.test(lower)) {
      add("TG-130", "WARN", ln, "Telegram webhook server lacks `SIGTERM` graceful shutdown drain (risks dropping in-flight updates & leaving uncheckpointed SQLite WAL on deploy)!", "Wire `SIGTERM` graceful shutdown (`with_graceful_shutdown` / `signal.NotifyContext`) to drain updates, flush dirty activity, and checkpoint WAL.");
    }
    // TG-131..TG-135: Installer-vs-Owner Sovereignty (CWE-863), Pre-Onboarding, Deep-Link Claims, Stars Subscriptions & User Pickers
    if (/(?:\bor\s+installer_id\s*=|\|\|\s*(?:bot|tenant)\.installer_id\s*==)/i.test(line) && /(?:owner_id|factory_tenants|list_owned|delete_owned|is_owner|is_bot_user)/i.test(win)) {
      add("TG-131", "ERROR", ln, "Treating audit `installer_id` as personal bot ownership (`OR installer_id = ?` / `|| installer_id ==`) leaks admin-provisioned customer bots into the installer's personal My Bots list and causes CWE-863 privilege retention after admin demotion!", "Keep `installer_id` strictly for immutable audit provenance; authorize & list personal bots solely by canonical `owner_id` (and active scoped `developer_id`).");
    }
    if (/\bwhere\b[^;]*\b(?:owner_username|developer_username)\s*=/i.test(line) && /(?:factory_tenants|factory_paid_subscriptions|list_owned|is_owner)/i.test(win)) {
      add("TG-132", "ERROR", ln, "Binding or authorizing Telegram bot ownership by mutable `@username` instead of immutable 64-bit numeric `user_id` allows account takeover or lost access when users rename!", "Resolve `@username` once via MTProto `contacts.resolveUsername` or `UsersShared`, and key all ownership queries strictly by immutable 64-bit `owner_id`/`developer_id`.");
    }
    if (/(?:strip_prefix\s*\(\s*["']\/start\s+["']|\.split\s*\(\s*["']\/start\s+["']|start_payload|claim_token)/i.test(line) && /(?:claim|link_account|bind_account|onboarding)/i.test(lower) && !/(?:private|chat\.type|chat_type|is_private)/i.test(lower)) {
      add("TG-133", "WARN", ln, "Deep-link `/start <token>` account-linking/claim handler omits `chat.type == \"private\"` verification (risks group leakage or unauthorized claim)!", "Validate `chat.type == \"private\"`, enforce 1–64 char `[A-Za-z0-9_-]` single-use expiring tokens, and consume atomically.");
    }
    if (/subscription_period["']?\s*[:=]\s*(\d+)/i.test(line)) {
      const mPer = line.match(/subscription_period["']?\s*[:=]\s*(\d+)/i);
      if (mPer && Number(mPer[1]) !== 2592000) {
        add("TG-134", "ERROR", ln, `Telegram Stars recurring invoice \`subscription_period=${mPer[1]}\` violates official Bot API constraint (MUST equal \`2592000\` seconds = 30 days)!`, "Pass `\"subscription_period\": 2592000` with `currency: \"XTR\"`, `provider_token: \"\"`, and single `LabeledPrice <= 10000` XTR.");
      }
    }
    if (/request_users|keyboardbuttonrequestusers/i.test(win) && /max_quantity["']?\s*[:=]\s*(\d+)/i.test(line)) {
      const mQty = line.match(/max_quantity["']?\s*[:=]\s*(\d+)/i);
      if (mQty && (Number(mQty[1]) < 1 || Number(mQty[1]) > 10)) {
        add("TG-135", "WARN", ln, `\`KeyboardButtonRequestUsers.max_quantity=${mQty[1]}\` is outside Telegram's official \`1..10\` range!`, "Set `max_quantity` strictly between `1` and `10` with a unique signed 32-bit `request_id`.");
      }
    }
    // TG-136..TG-139: Mini App Anti-Stale WebView Caching & Bot Profile API Invariants
    if (/public,\s*max-age=\d+,\s*immutable/i.test(line) && /(?:miniapp|webapp|serve_js|serve_css|bundle\.js|bundle\.css)/i.test(lower) && !/(?:fingerprinted|is_fingerprinted|content_hash|sha256|has_asset_version|hashed)/i.test(lower)) {
      add("TG-136", "ERROR", ln, "Mini App static asset handler sends unconditional `Cache-Control: ..., immutable` without verifying a fingerprinted filename (`bundle.<sha12>.{js,css}`) — causes 1-year Cloudflare CDN & Telegram WebView cache poisoning on deploy races!", "Emit content-hashed filenames (`bundle.<sha12>.{css,js}`) atomically before swapping `index.html`, restrict `immutable` to fingerprinted assets only, and send `no-store` + `CDN-Cache-Control: no-store` on HTML entrypoints.");
    }
    if (/setmyprofilephoto/i.test(line) && /(?:https?:\/\/|file_id)/i.test(win) && !/attach:\/\//i.test(win)) {
      add("TG-137", "ERROR", ln, "`setMyProfilePhoto` passes a URL or `file_id` instead of a multipart `attach://` upload — Telegram `InputProfilePhotoStatic` strictly requires a new JPG file uploaded via `multipart/form-data`!", "Upload a 1:1 square JPEG (e.g. `640x640` to avoid `PHOTO_CROP_SIZE_SMALL`) via `multipart/form-data` and reference it as `\"photo\": \"attach://<part_name>\"`.");
    }
    if (/setmyname/i.test(line) && /(?:update_bot_profile|update-profile|savebotprofile|handle_update_bot_profile)/i.test(lower) && !/(?:chars\(\)\.count\(\)\s*>\s*64|len\([^)]*\)\s*>\s*64|\.length\s*>\s*64|maxlength\s*=\s*["']?64)/i.test(lower)) {
      add("TG-138", "WARN", ln, "`setMyName` handler omits client/server 64-character validation (and diffing against live `getMyName` avoids Telegram's strict `429` bot-rename throttle)!", "Validate `name <= 64`, `short_description <= 120`, `description <= 512` chars and only call `setMyName` when the name actually changed.");
    }
    if (/(?:getmyshortdescription|getmydescription)/i.test(line) && /unwrap_or_default\s*\(\s*\)/i.test(win) && !/get\s*\(\s*["']ok["']\s*\)/i.test(win)) {
      add("TG-139", "WARN", ln, "`getMyShortDescription`/`getMyDescription` converts transient HTTP failures into empty strings (`unwrap_or_default()`) without verifying `ok == true`, wiping existing profile text in editors!", "Verify `json[\"ok\"] == true` before accepting `\"\"`, return `Option<String>` (`null` on network failure), and preserve cached avatar/bio/description on transient errors.");
    }
  });

  const errors = findings.filter((f) => f.severity === "ERROR").length;
  const warnings = findings.filter((f) => f.severity === "WARN").length;
  return {
    passed: errors === 0 && (!strict || warnings === 0),
    strict,
    summary: { errors, warnings, total: findings.length },
    findings
  };
}
