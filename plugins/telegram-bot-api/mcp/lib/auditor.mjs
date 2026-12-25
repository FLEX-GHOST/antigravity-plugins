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
