#!/usr/bin/env python3
"""Deterministic 139-rule offline static auditor for Telegram Bot API codebases.

Supports Rust (.rs), Go (.go), Python (.py), TypeScript/JavaScript (.ts/.js),
and Nginx configs (.conf). Zero external dependencies (Python 3 stdlib only).
Audits FloodWait/429 resilience, reactive zero-synthetic-cap pacing, 0ms panel
coalescing, webhook & Nginx edge security, FSM/group moderation wire traps,
error taxonomy & SIGTERM graceful drain, multi-tenant factories & 4-layer
subscription/owner isolation, 10-day idle free-bot reclamation, runtime
supervisors, cascading offboarding, online VACUUM INTO backups, AEAD token
vaults, scope propagation, bounded rotating logs, Local Bot API server safety,
Stars (XTR) payment idempotency, Ed25519/HMAC Mini App auth, Bot API 10.5
Rich HTML & in-message buttons, Telegram Serverless (tgcloud), zero-disk
MTProto streaming, MTProto QR/Phone/SRP session hygiene, Telegram Login OIDC
& Gateway API, placeholder system IDs, stickers, and tokens.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Iterable

SKIP_DIRS = {".git", "target", "node_modules", "vendor", ".venv", "venv", "__pycache__", "dist", "build"}
CODE_EXTS = {".rs", ".go", ".py", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".conf"}


@dataclass(frozen=True)
class Finding:
    rule_id: str
    severity: str  # ERROR | WARN | INFO
    file: str
    line: int
    message: str
    remediation: str


def iter_code_files(root: Path) -> Iterable[Path]:
    if root.is_file():
        if root.suffix in CODE_EXTS:
            yield root
        return
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for fname in sorted(filenames):
            p = Path(dirpath) / fname
            if p.suffix in CODE_EXTS and not fname.endswith(("_test.go", "_test.rs", ".test.ts", ".spec.ts")):
                yield p


def audit_file(path: Path, root: Path) -> list[Finding]:
    findings: list[Finding] = []
    rel = path.name if path == root else str(path.relative_to(root))
    raw = path.read_text(encoding="utf-8", errors="replace")
    lines = raw.splitlines()
    lower_raw = raw.lower()

    # Special Nginx .conf webhook error-interception audit (TG-030)
    if path.suffix == ".conf":
        if "/webhook" in lower_raw and "proxy_intercept_errors on" in lower_raw:
            wh_m = re.search(r"location\s+[^{]*/webhook[^{]*\{([^}]*)\}", raw, re.DOTALL | re.IGNORECASE)
            if not wh_m or "proxy_intercept_errors off" not in wh_m.group(1).lower():
                findings.append(Finding(
                    "TG-030", "ERROR", rel, 1,
                    "Nginx `proxy_intercept_errors on` with `/webhook` missing `proxy_intercept_errors off;` inside webhook block.",
                    "Set `proxy_intercept_errors off;` and preserve raw 502/503/504 inside `location /webhook/` so Telegram retries instead of dropping updates on HTML 200 error pages."
                ))
        return findings

    # File-level Telegram detection heuristic: always run secret/token & universal TG rules
    is_tg_file = any(k in lower_raw for k in (
        "telegram", "sendmessage", "sendrichmessage", "copymessage", "forwardmessage",
        "setwebhook", "retry_after", "flood_wait", "floodwait", "initdata",
        "x-telegram-bot-api-secret-token", "sendmessagedraft", "tg-button", "iter_participants",
        "allow_paid_broadcast", "pre_checkout_query", "widget_query", "icon_custom_emoji_id",
        "banchatmember", "restrictchatmember", "editmessagetext", "editmessagereplymarkup",
        "edited_message", "messageedited", "bot_token", "media_cache", "file_id",
        "sqlite3_release_memory", "purge_memory_to_os", "malloc_trim",
        "sendinvoice", "createinvoicelink", "initdataunsafe", "ed25519", "getfile",
        "sub_bots", "bot_scope", "senderpool", "miniapp", "webhook",
        "tgcloud", "sdk/db", "tasks.enqueue", "upload.getfile", "upload::getfile",
        "exportlogintoken", "export_login_token", "sqlitesession", "api_hash",
        "mtproto", "grammers", "telethon", "pyrogram", "gotd", "gatewayapi",
        "sendverificationmessage", "custom_emoji", "1087968824", "136817688",
        "meta_factories", "factory_tenants", "factory_id", "miniapp_port",
        "music_allowed", "platform.db", "bot.db", "factory_overview",
        "factory_subscription_channels_scoped", "factory_paid_subscriptions",
        "live_channel_events", "in_flight_probes", "inaccessible_channels",
        "force_sub_cache", "memberkey", "init_data_digest",
        "transfer_tenant_owner", "paid_reminder", "paid_grace",
        "handle_bot_action", "handle_save_bot_setting", "handle_bot_broadcast",
        "handle_transfer_bot", "/app-api/bots/",
        "cleanup_inactive_free_bots", "idle_warn_stage", "last_command_at",
        "reconcile_and_purge_orphaned", "resourcegovernor", "set_factory_active",
        "record_negative_token_hash", "/proc/meminfo", "mark_paid_reminder_sent",
        "reclaim_idle", "tenant_dir", "bot_dir", "run_sweeper",
        "unbanchatmember", "unban_chat_member", "deletemessages", "delete_messages",
        "ban_chat_member", "restrict_chat_member", "send_message", "parse_mode",
        "set_webhook", "delete_webhook", "group chat was upgraded",
        "allowed_updates", "getupdates", "get_updates", "fsm_state", "pending_input",
        "wizard_state", "conversation_state", "supergroup chat", "migrate_to_chat_id",
        "installer_id", "owner_username", "developer_username", "subscription_period",
        "request_users", "keyboardbuttonrequestusers", "claim_token", "start_payload", "/start ",
        "setmyprofilephoto", "removemyprofilephoto", "setmyname", "getmyname",
        "setmyshortdescription", "getmyshortdescription", "setmydescription", "getmydescription",
        "serve_js_file", "serve_css_file", "bundle.js", "bundle.css",
    ))

    # TG-001: Hardcoded Telegram bot token anywhere
    token_re = re.compile(r'["\']\d{8,10}:[A-Za-z0-9_-]{35}["\']')
    for idx, line in enumerate(lines, start=1):
        if token_re.search(line) and "example" not in line.lower() and "dummy" not in line.lower():
            findings.append(Finding(
                "TG-001", "ERROR", rel, idx,
                "Hardcoded Telegram Bot API token literal detected.",
                "Load tokens from env/secrets vault wrapped in SecretString / slog.LogValuer; never commit tokens."
            ))

    if not is_tg_file:
        return findings

    # File-level checks
    if (
        "/webhook" in lower_raw
        or re.search(r"\b(?:handle_webhook|webhook_handler|tg_webhook|telegram_webhook)\b", lower_raw)
    ) and "x-telegram-bot-api-secret-token" not in lower_raw:
        findings.append(Finding(
            "TG-002", "WARN", rel, 1,
            "Webhook route detected without `X-Telegram-Bot-Api-Secret-Token` verification in file.",
            "Verify `X-Telegram-Bot-Api-Secret-Token` in constant time BEFORE parsing the JSON body; return 401 on mismatch."
        ))

    if re.search(r"\binitdata\b", lower_raw) and not any(k in lower_raw for k in ("webappdata", "hmac", "ed25519")):
        findings.append(Finding(
            "TG-003", "ERROR", rel, 1,
            "Mini App `initData` referenced without `WebAppData` HMAC-SHA256 or Ed25519 verification.",
            "Verify `initData` via constant-time HMAC-SHA256 (`WebAppData`, `bot_token`) or third-party Ed25519 (`signature` + Telegram public key) before trusting user_id."
        ))

    if "allow_paid_broadcast" in raw and not any(k in lower_raw for k in ("budget", "max_stars", "cap", "limit", "spent")):
        findings.append(Finding(
            "TG-004", "WARN", rel, 1,
            "`allow_paid_broadcast` used without visible Stars spend cap / budget guard.",
            "Enforce a hard per-campaign Stars spend circuit-breaker (0.1 XTR/msg above 30/s) so retry bugs cannot drain balance."
        ))

    # File-level hyperscale & isolation checks (TG-034, TG-038)
    if path.suffix == ".rs":
        for m in re.finditer(r"\bstruct\s+[A-Za-z0-9_]*(?:AppContext|BotContext|TenantContext|BotState)\s*\{([^}]*)\}", raw, re.DOTALL):
            if "DashMap<" in m.group(1) or "FastDashMap<" in m.group(1):
                line_no = raw[:m.start()].count("\n") + 1
                findings.append(Finding(
                    "TG-034", "WARN", rel, line_no,
                    "Per-bot context struct embeds `DashMap` directly (allocates `CPU*4` shards per map × every active bot).",
                    "Use `RwLock<AHashMap<K, V>>` (`CompactMap`) and `OnceLock<CompactMap>` for lazy zero-byte optional caches."
                ))

    if any(k in lower_raw for k in ("media_cache", "file_id_cache")) and "file_id" in lower_raw:
        if not any(k in lower_raw for k in ("bot_ns", "bot_id", "bot_hash", "bot_key", "scoped_key", "bot_token.split")):
            findings.append(Finding(
                "TG-038", "WARN", rel, 1,
                "Media `file_id` cache appears unscoped by bot ID (`file_id` is strictly bot-scoped in Telegram).",
                "Prefix cache keys with `{bot_numeric_id}:{source}:{id}` and auto-evict + retry on stale `file_id` errors."
            ))

    has_ed25519 = "ed25519" in lower_raw
    has_port_ctx = any(k in lower_raw for k in ("miniapp", "factory_port", "tenant_port"))
    has_gateway_api = any(k in lower_raw for k in ("gatewayapi.telegram.org", "sendverificationmessage"))
    has_custom_emoji = "custom_emoji" in lower_raw
    has_factory_overview = any(k in lower_raw for k in ("factory_overview", "tenant_stats", "factory_dashboard", "handle_factory_overview"))
    has_sub_channels_scoped = "factory_subscription_channels_scoped" in lower_raw

    for idx, line in enumerate(lines, start=1):
        low = line.lower()
        window = "\n".join(lines[max(0, idx - 5):min(len(lines), idx + 8)])
        low_win = window.lower()

        # TG-005: Legacy Markdown v1 parse_mode (breaks on underscores in usernames/URLs)
        if re.search(r'parse_mode["\']?\s*[:=]\s*["\']Markdown["\']', line):
            findings.append(Finding(
                "TG-005", "ERROR", rel, idx,
                "Legacy `parse_mode: \"Markdown\"` (v1) breaks with HTTP 400 on unescaped underscores in usernames/URLs.",
                "Use `parse_mode: \"HTML\"` (with `&`, `<`, `>` escaped) or `\"MarkdownV2\"` with complete character escaping."
            ))

        # TG-006: Regex-parsing description instead of parameters.retry_after
        if re.search(r"retry\s+after\s*\\d|retry\s+after\s*\(", low):
            findings.append(Finding(
                "TG-006", "ERROR", rel, idx,
                "Regex-parsing `description` for `retry after` instead of reading `parameters.retry_after`.",
                "Parse structured JSON integer `body.parameters.retry_after` directly."
            ))

        # TG-007: Coercing missing retry_after to 0 (instant spin-loop ban risk)
        if "retry_after" in low and re.search(r"(?:unwrap_or\s*\(\s*0\s*\)|\|\|\s*0\b|\bor\s+0\b|\?\?\s*0\b)", low):
            findings.append(Finding(
                "TG-007", "ERROR", rel, idx,
                "Missing `retry_after` coerced to `0` (causes instant spin-loop ban escalation).",
                "On missing/null `retry_after`, apply bounded exponential fallback backoff (e.g. 5s->60s) and alert."
            ))

        # TG-008: Subtracting jitter from retry_after
        if "retry_after" in low and re.search(r"retry_after[^;\n]*-\s*(?:jitter|rand)", low):
            findings.append(Finding(
                "TG-008", "ERROR", rel, idx,
                "Subtracting jitter from Telegram's `retry_after` violates Telegram's cooldown deadline.",
                "Use additive-only jitter (`retry_after + jitter`) so requests never fire early."
            ))

        # TG-009: Non-constant-time comparison of secret_token
        if "secret-token" in low or "secret_token" in low:
            if re.search(r"(?:==|!=)", line) and not any(k in low_win for k in ("ct_eq", "constanttime", "compare_digest", "timingsafeequal")):
                findings.append(Finding(
                    "TG-009", "ERROR", rel, idx,
                    "Webhook `secret_token` compared with non-constant-time `==`/`!=`.",
                    "Use `subtle::ConstantTimeEq`, `subtle.ConstantTimeCompare`, `hmac.compare_digest`, or `crypto.timingSafeEqual`."
                ))

        # TG-010: Sleeping for retry_after inside a webhook handler
        if re.search(r"(?:fn|func|def|async\s+function)\s+\w*webhook\w*", low):
            if any(k in low_win for k in ("sleep(", "time.sleep", "retry_after")):
                findings.append(Finding(
                    "TG-010", "ERROR", rel, idx,
                    "Blocking sleep / `retry_after` wait detected inside webhook handler (starves 100-conn ingress!).",
                    "Enqueue update to bounded queue and return HTTP 200 OK in < 20ms; handle 429 strictly in background dispatchers."
                ))

        # TG-011: forwardMessage inside broadcast code
        if "forwardmessage" in low and any(k in low_win for k in ("broadcast", "bulk", "campaign", "for ", "while ")):
            findings.append(Finding(
                "TG-011", "ERROR", rel, idx,
                "`forwardMessage` used in broadcast path (triggers severe anti-spam flood buckets + forward header).",
                "Use `copyMessage` exclusively for broadcasts (`forwardMessage` only for explicit forward commands)."
            ))

        # TG-012: SQL OFFSET pagination in broadcast/users query
        if re.search(r"\bOFFSET\b", line, re.IGNORECASE) and any(k in low_win for k in ("broadcast", "users", "chats", "subscribers")):
            findings.append(Finding(
                "TG-012", "WARN", rel, idx,
                "SQL `OFFSET` pagination in broadcast scan degrades to O(N^2) at 1M+ users.",
                "Use keyset cursor pagination (`WHERE user_id > $1 ORDER BY user_id ASC LIMIT 1000`)."
            ))

        # TG-013: <br> tag inside standard HTML sendMessage
        if re.search(r"<br\s*/?>", low) and "sendmessage" in low_win and "sendrichmessage" not in low_win:
            findings.append(Finding(
                "TG-013", "ERROR", rel, idx,
                "`<br>` tag detected near standard `sendMessage` (Telegram standard HTML rejects `<br>` with HTTP 400).",
                "Use raw `\\n` in `sendMessage` HTML, and reserve `<br/>` strictly for `sendRichMessage`."
            ))

        # TG-014: Standalone full-row <tg-button> mistakenly wrapped inside bare <p><tg-button ...></p> (no prose text)
        if re.search(r"<p[^>]*>\s*<tg-button(?=[\s>])[^>]*>.*?</tg-button>\s*</p>", low):
            findings.append(Finding(
                "TG-014", "WARN", rel, idx,
                "Lone `<tg-button>` wrapped directly in `<p>...</p>` compiles to inline `textButton` instead of a standalone `pageBlockButtonRow`.",
                "Use `<tg-button-row align=\"center\"><tg-button ...>...</tg-button></tg-button-row>` for standalone button rows; keep `<p>...<tg-button>` strictly for inline buttons inside sentences."
            ))

        # TG-015: Heavy MTProto iter_participants RAM bomb
        if "iter_participants" in low or "get_participants" in low:
            findings.append(Finding(
                "TG-015", "ERROR", rel, idx,
                "Heavy MTProto `iter_participants` inflates RAM with full TL member dumps.",
                "Use local SQLite/KV store + lightweight `getChatMember` invalidation."
            ))

        # TG-016: Per-bot or per-handler HTTP client creation
        if re.search(r"(?:reqwest::Client::new|http\.Client\s*\{\s*\}|aiohttp\.ClientSession\(\))", line):
            if any(k in low_win for k in ("webhook", "handler", "update", "send", "tenant", "bot_id")):
                findings.append(Finding(
                    "TG-016", "WARN", rel, idx,
                    "Fresh HTTP client instantiated inside bot/update handler destroys connection pooling.",
                    "Share ONE global HTTP/2 client pool across all tenant bots and handlers."
                ))

        # TG-017: Logging raw bot API URL containing token
        if re.search(r"(?:info|warn|error|debug|print|log)[^;\n]*api\.telegram\.org/bot", low):
            findings.append(Finding(
                "TG-017", "ERROR", rel, idx,
                "Logging full `api.telegram.org/bot<token>` URL leaks bot token into logs.",
                "Redact the token segment before logging or log only the Bot API method name."
            ))

        # TG-018: sendMessageDraft with draft_id == 0
        if "sendmessagedraft" in low and re.search(r"draft_id[\":=\s]+0\b", low_win):
            findings.append(Finding(
                "TG-018", "ERROR", rel, idx,
                "`sendMessageDraft` called with `draft_id = 0` (must be non-zero).",
                "Pass a non-zero unique `draft_id` per stream and debounce pushes (`400-800ms`)."
            ))

        # TG-019: sendMessageDraft without visible throttle/debounce
        if "sendmessagedraft" in low and not any(k in lower_raw for k in ("throttle", "debounce", "interval", "elapsed", "last_draft", "min_interval")):
            findings.append(Finding(
                "TG-019", "WARN", rel, idx,
                "`sendMessageDraft` used without visible debounce/throttle logic (risks per-chat 429 flood).",
                "Throttle draft updates to `400-800ms` per `(chat_id, draft_id)` and finalize with `sendMessage`."
            ))

        # TG-020: getChat with @username for arbitrary user resolution
        if "getchat" in low and "username" in low_win and "channel" not in low_win and "supergroup" not in low_win:
            findings.append(Finding(
                "TG-020", "INFO", rel, idx,
                "`getChat` with `@username` works only for channels/supergroups (returns 400 for arbitrary users).",
                "Parse numeric `i64` IDs directly or resolve arbitrary user `@username` via MTProto single canonical path."
            ))

        # TG-021: Polling loop inside multi-tenant loop
        if "getupdates" in low and any(k in low_win for k in ("tenants", "sub_bots", "bots", "for bot", "for _, bot")):
            findings.append(Finding(
                "TG-021", "ERROR", rel, idx,
                "Per-tenant `getUpdates` polling loop detected (does not scale to multi-tenant factories).",
                "Use a single stateless HTTPS webhook multiplexer (`POST /webhook/{tenant_key}`)."
            ))

        # TG-022: Unbounded retry loop on 429 without max attempts / deadline
        if "429" in line and "loop {" in low_win and not any(k in low_win for k in ("max_attempt", "attempts", "expires_at", "deadline", "budget")):
            findings.append(Finding(
                "TG-022", "WARN", rel, idx,
                "Infinite `429` retry loop without visible attempt cap or `expires_at` deadline check.",
                "Bound retries and verify `now < job.expires_at` before resending delayed jobs."
            ))

        # TG-023: Treating network timeout identically to 429 FloodWait
        if "429" in line and "timeout" in low and ("||" in line or " or " in low or "|" in line):
            findings.append(Finding(
                "TG-023", "WARN", rel, idx,
                "Network timeout combined directly into `429` FloodWait retry branch (timeouts have UNKNOWN delivery outcome!).",
                "Isolate timeouts into an uncertain-outcome / reconciliation state instead of blindly duplicating messages."
            ))

        # TG-024: Stripping `style` when handling custom emoji error
        if "icon_custom_emoji_id" in low_win and re.search(r'(?:remove|delete|pop)\s*\(\s*["\']style["\']', low):
            findings.append(Finding(
                "TG-024", "ERROR", rel, idx,
                "Stripping button `style` alongside `icon_custom_emoji_id` violates Bot API 9.4+ styling invariant.",
                "Strip ONLY `icon_custom_emoji_id` on Premium emoji error; preserve `style` (`primary`/`success`/`danger`)."
            ))

        # TG-025: copyMessage on widget message
        if "copymessage" in low and "widget" in low_win:
            findings.append(Finding(
                "TG-025", "WARN", rel, idx,
                "`copyMessage` near widget handling — Bot API 10.4+ forbids copying HTML widget messages.",
                "Re-dispatch via `sendWidget` / `sendSharedWidget` instead of `copyMessage`."
            ))

        # TG-026: Using raw deflate/gzip on mini-HTML widget payload instead of RFC 1950 zlib
        if "widget" in low_win and any(k in low for k in ("gzip", "flate.newwriter", "deflateraw", "rawdeflate")):
            findings.append(Finding(
                "TG-026", "ERROR", rel, idx,
                "Widget payload compressed with gzip/raw-deflate instead of RFC 1950 zlib-9.",
                "Use RFC 1950 zlib level 9 (`<= 4,096 B` compressed, `<= 32,768 B` raw UTF-8)."
            ))

        # TG-027: getMe expecting bot fields on User instead of BotFullInfo (Bot API 10.5)
        if "getme" in low and any(k in low_win for k in ("user.can_join_groups", "user.supports_inline_queries")):
            findings.append(Finding(
                "TG-027", "WARN", rel, idx,
                "Reading bot capability flags from `User` instead of Bot API 10.5 `BotFullInfo`.",
                "Update `getMe` response schema to `BotFullInfo` (bot-only flags moved off `User` in Bot API 10.5)."
            ))

        # TG-028: Unbounded concurrent getFile downloads without semaphore
        if "getfile" in low and any(k in low_win for k in ("tokio::spawn", "go func", "asyncio.create_task", "promise.all")):
            if not any(k in low_win for k in ("semaphore", "setlimit", "pool", "limit", "max_concurrent")):
                findings.append(Finding(
                    "TG-028", "WARN", rel, idx,
                    "Unbounded concurrent `getFile` task spawning risks MEDIA DC `MTProto error: -429` (`tdlib/telegram-bot-api#755`).",
                    "Gate `getFile` downloads behind a dedicated semaphore (`<= 8-10` concurrent per bot) and dedupe on `file_unique_id`."
                ))

        # TG-029: Logging raw bot_token field directly in structured logger
        if re.search(r"(?:tracing::|log::|slog\.|logger\.|console\.)(?:info|warn|error|debug|log)", low) or re.search(r"\bbot_token\s*=\s*%", low):
            if re.search(r"(?:\bbot_token\s*=\s*(?:%|\?|bot_token\b|token\b)|[\"']bot_token[\"']\s*[,:]\s*(?:bot_token|token)\b)", low):
                if not any(k in low for k in ("redacted", "empty", "is_empty", "hash", "prefix", "len(")):
                    findings.append(Finding(
                        "TG-029", "ERROR", rel, idx,
                        "Raw `bot_token` logged directly in structured log event (leaks secret credentials).",
                        "Log only the numeric bot ID (`token.split(':').next()`) or hashed tenant scope; never log raw tokens."
                    ))

        # TG-031: Edit-lock deletion on edited_message without edit_date / content fingerprint check
        if any(k in low for k in ("edited_message", "messageedited")) and any(k in low_win for k in ("deletemessage", "delete_message", "delete_messages")):
            if not any(k in lower_raw for k in ("edit_date", "fingerprint", "edit_fingerprint")):
                findings.append(Finding(
                    "TG-031", "WARN", rel, idx,
                    "Moderation deletion on `edited_message` without `edit_date` or content fingerprint check (emoji reactions trigger false edit deletions!).",
                    "Verify `edit_date > prev_edit_date` AND `content_fingerprint != prev_fingerprint` against previously observed messages."
                ))

        # TG-032: Kick via banChatMember + unbanChatMember without until_date safety floor
        if "banchatmember" in low and "unbanchatmember" in "\n".join(lines[idx - 1:min(len(lines), idx + 25)]).lower():
            kick_win = "\n".join(lines[max(0, idx - 8):min(len(lines), idx + 12)]).lower()
            if "until_date" not in kick_win:
                findings.append(Finding(
                    "TG-032", "WARN", rel, idx,
                    "Temporary kick (`banChatMember` + `unbanChatMember`) missing `until_date` safety floor (`now + 35s`).",
                    "Set `until_date = now + 35` on `banChatMember` so a transient `unbanChatMember` failure never permanently bans the user."
                ))

        # TG-033: Rapid callback editMessageText / editMessageReplyMarkup without coalescing or 'message is not modified' guard
        if any(k in low for k in ("editmessagetext", "editmessagereplymarkup")) and any(k in lower_raw for k in ("callback_query", "handle_callback")):
            if not any(k in lower_raw for k in ("message is not modified", "coalesc", "panel_edit", "debounce")):
                findings.append(Finding(
                    "TG-033", "WARN", rel, idx,
                    "Callback `editMessage*` without panel edit coalescing or benign `message is not modified` handling.",
                    "Route callback panel edits through a 0ms single-flight coalesced edit slot with `PANEL_LAST_HASH` dedup and silence `message is not modified`."
                ))

        # TG-035: setWebhook called inside a multi-bot startup loop without registry hash check
        if "setwebhook" in low and re.search(r"\b(?:for|while)\b", "\n".join(lines[max(0, idx - 6):idx]).lower()):
            if not any(k in lower_raw for k in ("registry_hash", "webhook_hash", "desired_hash", "last_webhook")):
                findings.append(Finding(
                    "TG-035", "WARN", rel, idx,
                    "`setWebhook` invoked in a loop without persisted webhook registry hash check (causes startup `429` storms across bot fleets).",
                    "Compute `sha256(url|secret|token_hash|version)` and skip `setWebhook` whenever the persisted hash matches."
                ))

        # TG-036: Webhook message age gate without exempting interactive/payment/membership updates nearby
        if re.search(r"\b(?:age_secs\b\s*>|max_message_age\b)", low) and "webhook" in lower_raw:
            age_win = "\n".join(lines[max(0, idx - 14):min(len(lines), idx + 4)]).lower()
            if not any(k in age_win for k in ("callback_query", "inline_query", "is_interactive")):
                findings.append(Finding(
                    "TG-036", "WARN", rel, idx,
                    "Webhook message age gate drops updates without exempting interactive updates (`callback_query` / `inline_query`).",
                    "Exempt `callback_query`, `inline_query`, `chosen_inline_result`, `pre_checkout_query`, `chat_member`, `my_chat_member`, and `widget_query` from message age drops."
                ))

        # TG-037: Logging raw HTTP client error inside Bot API call without token redaction
        if re.search(r"(?:tracing::|log::)(?:warn|error|debug)!\s*\([^)]*(?:%err\b|%e\b|\{err\}|\{e\})", line):
            if any(k in low_win for k in ("telegram_api_url", "api.telegram.org", "bot_api", "sendmessage", "setwebhook", "banchatmember", "unbanchatmember")):
                if not any(k in low for k in ("sanitize_token", "sanitize_reqwest", "redact")):
                    findings.append(Finding(
                        "TG-037", "WARN", rel, idx,
                        "Raw HTTP client error logged inside Bot API call site (can leak `/bot<id>:<secret>` URL into logs).",
                        "Pass HTTP errors through a URL token redactor (`sanitize_token_from_text` / `sanitize_reqwest_error`) across the error source chain."
                    ))

        # TG-039: Calling allocator/SQLite OS purge directly inside async fn without spawn_blocking
        if any(k in low for k in ("sqlite3_release_memory(", "purge_memory_to_os(", "malloc_trim(")):
            if "spawn_blocking" not in low_win and "async fn" in "\n".join(lines[max(0, idx - 25):idx]).lower():
                findings.append(Finding(
                    "TG-039", "WARN", rel, idx,
                    "Synchronous allocator/SQLite OS memory purge called directly inside `async fn` (stalls async worker threads).",
                    "Execute `sqlite3_release_memory` / `jemalloc` purge / `malloc_trim` strictly inside `tokio::task::spawn_blocking`."
                ))

        # TG-040: restrictChatMember without use_independent_chat_permissions
        if "restrictchatmember" in low:
            restrict_win = "\n".join(lines[max(0, idx - 4):min(len(lines), idx + 22)]).lower()
            if "permissions" in restrict_win and "use_independent_chat_permissions" not in restrict_win:
                findings.append(Finding(
                    "TG-040", "WARN", rel, idx,
                    "`restrictChatMember` called without `use_independent_chat_permissions: true`.",
                    "Pass `\"use_independent_chat_permissions\": true` so granular media/message permissions are applied independently."
                ))

        # Exa-verified Stars payments, Ed25519 Mini App auth & Local Bot API rules (TG-041..TG-045)
        # TG-041: Fulfilling order/credits inside pre_checkout_query instead of successful_payment
        if "pre_checkout_query" in low and re.search(r"\b(?:fn|func|def|async\s+function|if)\b", low):
            pcq_win = "\n".join(lines[idx - 1:min(len(lines), idx + 15)]).lower()
            if any(k in pcq_win for k in ("grant_", "credit_", "deliver_", "activate_subscription", "add_balance")) and "successful_payment" not in pcq_win:
                findings.append(Finding(
                    "TG-041", "ERROR", rel, idx,
                    "Order fulfillment/crediting detected inside `pre_checkout_query` handler (payment is NOT confirmed yet!).",
                    "Only validate & answer `answerPreCheckoutQuery` (<10s SLA); fulfill orders strictly on `successful_payment` keyed by `telegram_payment_charge_id`."
                ))

        # TG-042: Telegram Stars (XTR) invoice with non-empty provider_token
        if any(k in low for k in ("sendinvoice", "createinvoicelink")) or ('"xtr"' in low or "'xtr'" in low):
            inv_win = "\n".join(lines[max(0, idx - 4):min(len(lines), idx + 14)])
            if re.search(r'currency["\']?\s*[:=]\s*["\']XTR["\']', inv_win) and re.search(
                r'provider_token["\']?\s*[:=]\s*["\'][^"\']+["\']', inv_win
            ):
                findings.append(Finding(
                    "TG-042", "ERROR", rel, idx,
                    "Telegram Stars (`currency: \"XTR\"`) invoice specifies a non-empty `provider_token`.",
                    "Pass empty string `\"\"` (or omit `provider_token`) and supply exactly ONE `LabeledPrice` item for Stars (`XTR`)."
                ))

        # TG-043: Backend trusting spoofable `initDataUnsafe`
        if "initdataunsafe" in low and not low.lstrip().startswith(("//", "#", "*")) and not any(
            k in low for k in ("never", "don't", "do not", "warning")
        ):
            findings.append(Finding(
                "TG-043", "ERROR", rel, idx,
                "Reference to spoofable `initDataUnsafe` detected (trivial to forge in client DevTools!).",
                "Validate raw `initData` server-side via HMAC-SHA256 (`hash`) or Ed25519 (`signature` + Telegram public key)."
            ))

        # TG-044: Decoding Ed25519 Mini App signature with padded standard Base64 instead of unpadded base64url
        if has_ed25519 and "signature" in low_win:
            if any(k in line for k in ("StdEncoding", "URL_SAFE.decode", "STANDARD.decode", "b64decode(")):
                if "RawURLEncoding" not in line and "URL_SAFE_NO_PAD" not in line and "urlsafe_b64decode" not in line:
                    findings.append(Finding(
                        "TG-044", "WARN", rel, idx,
                        "Mini App Ed25519 `signature` decoded with padded/standard Base64 (Telegram omits `=` padding in base64url!).",
                        "Use `base64.RawURLEncoding` (Go), `URL_SAFE_NO_PAD` (Rust), or add `=` padding before `urlsafe_b64decode` (Python)."
                    ))

        # TG-045: Local Bot API `--local` getFile path blindly concatenated onto https://api.telegram.org/file/bot...
        if "file_path" in low and "/file/bot" in low and "local" in lower_raw:
            if not any(k in lower_raw for k in ("starts_with('/')", "startswith('/')", "strings.hasprefix", "filepath.isabs")):
                findings.append(Finding(
                    "TG-045", "WARN", rel, idx,
                    "Local Bot API `--local` `file_path` concatenated onto `/file/bot` URL without checking absolute local path (`/`).",
                    "In `--local` mode `getFile` returns an absolute filesystem path; branch on `file_path.starts_with('/')` and read via contained `cap-std`/`os.Root`."
                ))

        # Exa-verified v12.0.0 rules (TG-046..TG-052)
        # TG-046: Bot invoking MTProto messages.setChatAvailableReactions (guaranteed 400 BOT_METHOD_INVALID)
        if ("setchatavailablereactions" in low or "set_chat_available_reactions" in low) and not low.lstrip().startswith(("//", "#", "*")):
            findings.append(Finding(
                "TG-046", "ERROR", rel, idx,
                "Bot invoking `setChatAvailableReactions` always fails with `400 BOT_METHOD_INVALID` (`tdlib/telegram-bot-api#817`).",
                "Remove `setChatAvailableReactions` from bot code; use Bot API 10.0 `ChatPermissions.can_react_to_messages`, `deleteAllMessageReactions`, or `deleteMessageReaction`."
            ))

        # TG-047: HTTP/1.1 Telegram Bot API client with pool_idle_timeout >= 65s (nginx keepalive race)
        if "pool_idle_timeout" in low and any(k in lower_raw for k in ("api.telegram.org", "telegram_api_url", "botapi")):
            m_idle = re.search(r"from_secs\s*\(\s*(\d+)\s*\)", low)
            if m_idle and int(m_idle.group(1)) >= 65 and "http1_only" in lower_raw:
                findings.append(Finding(
                    "TG-047", "WARN", rel, idx,
                    f"HTTP/1.1 Telegram client `pool_idle_timeout({m_idle.group(1)}s)` exceeds `api.telegram.org` `nginx` keepalive (`65–75s`, `hyper#2136`).",
                    "Set `pool_idle_timeout(Duration::from_secs(55))` (strictly `< 60s`) for cloud `api.telegram.org` to prevent `IncompleteMessage` stale-socket races."
                ))

        # TG-048: Pushing synthetic GCRA TAT by `deadline + burst` on 429 (causes 90s self-inflicted blackouts)
        if re.search(r"min_tat\s*=\s*deadline\s*\+\s*.*burst", low) or ("chat_gcra_tat" in low and "normal_burst" in low):
            findings.append(Finding(
                "TG-048", "WARN", rel, idx,
                "Inflating local `chat_gcra_tat` by `deadline + burst` on `429` turns a short FloodWait into a 90s self-inflicted blackout.",
                "Honor ONLY Telegram's real per-chat `retry_after` deadline (`CHAT_FLOOD_UNTIL`) for interactive chats; reserve proactive GCRA strictly for mass broadcasts."
            ))

        # TG-049: Webhook age gate exempting callbacks but forgetting pre_checkout_query / chat_member / my_chat_member
        if "is_interactive" in low and "callback_query" in low_win and "webhook" in lower_raw:
            gate_win = "\n".join(lines[max(0, idx - 2):min(len(lines), idx + 8)]).lower()
            if "callback_query" in gate_win and not any(k in gate_win for k in ("pre_checkout_query", "chat_member")):
                findings.append(Finding(
                    "TG-049", "WARN", rel, idx,
                    "Webhook interactive age-gate exemption misses `pre_checkout_query`, `chat_member`, or `my_chat_member`.",
                    "Exempt `pre_checkout_query`, `chat_member`, and `my_chat_member` alongside `callback_query` so payments and live membership events are never dropped."
                ))

        # TG-050: Live force-sub getChatMember updating membership cache without probe_started_at monotonic check
        if "getchatmember" in low and "record_channel_member_event(" in "\n".join(lines[idx - 1:min(len(lines), idx + 45)]).lower():
            probe_win = "\n".join(lines[max(0, idx - 10):min(len(lines), idx + 45)]).lower()
            if "probe_started" not in probe_win and "if_newer" not in probe_win and "observed_at" not in probe_win:
                findings.append(Finding(
                    "TG-050", "WARN", rel, idx,
                    "`getChatMember` probe overwrites live membership cache without monotonic `probe_started_at` guard.",
                    "Record `probe_started_at` before sending `getChatMember` and skip cache writes if a newer `chat_member` webhook event already arrived."
                ))

        # TG-051: Sequential editMessage* awaited BEFORE answerCallbackQuery inside callback handler (#636)
        if any(k in low for k in ("editmessagetext", "editmessagereplymarkup")) and ".await" in low and "callback" in lower_raw:
            after_win = "\n".join(lines[idx:min(len(lines), idx + 8)]).lower()
            if "answercallbackquery" in after_win and "join!" not in "\n".join(lines[max(0, idx - 5):min(len(lines), idx + 8)]).lower():
                findings.append(Finding(
                    "TG-051", "WARN", rel, idx,
                    "`answerCallbackQuery` awaited sequentially AFTER `editMessage*` (blocks Telegram from delivering user's next click — `tdlib/telegram-bot-api#636`).",
                    "Run `answerCallbackQuery` concurrently (`tokio::join!`) or BEFORE editing the message."
                ))

        # TG-052: Bot API 10.5 setMySettings(callback_query_mode) used without handling inline_message_id on CallbackQuery
        if "callback_query_mode" in low and "inline_message_id" not in lower_raw:
            findings.append(Finding(
                "TG-052", "WARN", rel, idx,
                "Bot API 10.5 `callback_query_mode` configured without handling `CallbackQuery.inline_message_id`.",
                "When `callback_query_mode` is `\"auto\"` or `\"inline\"`, bot-sent button callbacks may carry `inline_message_id` instead of `message`."
            ))

        # Bot Factory Blueprint v13.0.0 rules (TG-053..TG-062)
        # TG-053: Plaintext bot_token stored in multi-tenant SQL INSERT/UPDATE without AEAD encryption
        if re.search(r"\b(?:insert\s+into|update)\s+(?:sub_bots|bots|meta_factories|tenants)\b", low) and "bot_token" in low_win:
            if not any(k in lower_raw for k in ("encrypt_token", "encrypted_token", "xchacha", "chacha20", "aes_gcm", "aead", "ciphertext")):
                findings.append(Finding(
                    "TG-053", "WARN", rel, idx,
                    "Multi-tenant SQL write persists `bot_token` without AEAD encryption at rest.",
                    "Encrypt bot tokens at rest using XChaCha20-Poly1305 (24-byte nonce) or AES-256-GCM with versioned envelope + tenant AAD."
                ))

        # TG-054: Dedicated multi-tenant MiniApp/panel HTTP bind without AddrInUse recovery or port probing
        if has_port_ctx and re.search(
            r"(?:TcpListener::bind|TcpSocket::new_v4|net\.Listen\s*\()", line
        ):
            if not any(k in lower_raw for k in ("addrinuse", "eaddrinuse", "probe_port", "allocate_next", "is_port_available")):
                findings.append(Finding(
                    "TG-054", "WARN", rel, idx,
                    "Dedicated tenant HTTP port bind lacks live port probing or `AddrInUse` auto-migration.",
                    "Probe port availability via `TcpListener::bind` on allocation and auto-migrate persisted ports on `ErrorKind::AddrInUse`."
                ))

        # TG-055: Heavy media/audio/download/ffmpeg awaited inline inside webhook/command handler without Semaphore-gated spawn
        if re.search(r"(?:download_media|recognize_audio|resolve_track|yt_dlp|ffmpeg)", low) and ".await" in low:
            if any(k in lower_raw for k in ("webhook", "handle_update", "process_message", "handle_command")):
                if not any(k in low_win for k in ("tokio::spawn", "spawn_scoped", "with_bot_scope", "semaphore", "acquire_owned", "try_acquire")):
                    findings.append(Finding(
                        "TG-055", "WARN", rel, idx,
                        "Heavy media/audio/external download awaited inline inside update/webhook path without bounded background offloading.",
                        "Offload slow media/external-API commands behind a `Semaphore`-gated spawned task while explicitly propagating tenant scope."
                    ))

        # TG-056: tokio::spawn in Rust bot-scoped module without propagating BOT_SCOPE
        if path.suffix == ".rs" and "tokio::spawn(" in line and any(k in lower_raw for k in ("bot_scope", "scoped_key")):
            spawn_win = "\n".join(lines[max(0, idx - 3):min(len(lines), idx + 4)]).lower()
            if not any(k in spawn_win for k in ("bot_scope.scope", "with_bot_scope", "spawn_scoped")):
                findings.append(Finding(
                    "TG-056", "WARN", rel, idx,
                    "`tokio::spawn` inside bot-scoped module omits `BOT_SCOPE` propagation (spawned tasks do NOT inherit Tokio task-locals!).",
                    "Wrap spawned futures with `BOT_SCOPE.scope(scope, fut)` / `with_bot_scope(...)` to prevent cross-tenant `__unscoped__` cache collisions."
                ))

        # TG-057: Unbounded append-only log file without size-capped rotation
        if re.search(r"(?:append\s*\(\s*true\s*\)|O_APPEND|open\s*\([^)]*\.log[\"'][^)]*[\"']a)", line) and ".log" in low_win:
            if not any(k in lower_raw for k in ("rotate", "max_bytes", "max_log_size", "max_size", "rolling", "rotatingfilehandler", "rename(")):
                findings.append(Finding(
                    "TG-057", "WARN", rel, idx,
                    "Append-only `.log` file opened without hard size-capped rotation (can exhaust VPS disk on traffic/error spikes).",
                    "Ship log lines via a lock-free bounded channel to a dedicated writer thread that rotates atomically at a cap (e.g. `15 MiB`)."
                ))

        # TG-058: Webhook-mode MTProto SenderPool retaining unconsumed updates receiver
        if "senderpool::new" in low and "webhook" in lower_raw:
            pool_win = "\n".join(lines[max(0, idx - 2):min(len(lines), idx + 6)]).lower()
            if "updates" in pool_win and "drop(updates)" not in pool_win and ".." not in pool_win and "stream_updates" not in lower_raw:
                findings.append(Finding(
                    "TG-058", "WARN", rel, idx,
                    "MTProto `SenderPool::new` retains `updates` receiver in webhook mode without dropping it (causes unbounded RAM growth).",
                    "Immediately drop the MTProto `updates` receiver (`let SenderPool { runner, handle, .. } = ...`) in webhook mode."
                ))

        # TG-059: Sequential N+1 DB lookups inside a for loop in a callback/panel builder
        if re.search(r"\bfor\b", low) and any(k in lower_raw for k in ("callback", "panel", "keyboard", "settings_menu")):
            loop_win = "\n".join(lines[idx - 1:min(len(lines), idx + 6)]).lower()
            if re.search(r"(?:get_rank_permission|get_chat_setting|get_setting)\s*\([^)]*\)\.await", loop_win):
                findings.append(Finding(
                    "TG-059", "WARN", rel, idx,
                    "Sequential `for` loop executes N+1 per-key DB queries inside a callback/panel builder.",
                    "Replace the loop with a single batched SQL query (`SELECT key, value FROM ... WHERE chat_id = ?1`) returning a map."
                ))

        # TG-060: Node.js undici Agent setting keepAliveTimeout without keepAliveMaxTimeout
        if path.suffix in {".ts", ".tsx", ".js", ".mjs", ".cjs"} and "keepalivetimeout" in low and "undici" in lower_raw:
            agent_win = "\n".join(lines[max(0, idx - 4):min(len(lines), idx + 8)]).lower()
            if "keepalivemaxtimeout" not in agent_win:
                findings.append(Finding(
                    "TG-060", "ERROR", rel, idx,
                    "`undici` sets `keepAliveTimeout` without `keepAliveMaxTimeout` (server Keep-Alive hints extend connections up to 600s!).",
                    "Set BOTH `keepAliveTimeout: 50_000` and `keepAliveMaxTimeout: 50_000` (`< api.telegram.org` `nginx` keepalive)."
                ))

        # TG-061: Python aiosqlite.connect opened per tenant/loop without bounded LRU working set / Semaphore
        if path.suffix == ".py" and "aiosqlite.connect" in low and any(k in lower_raw for k in ("tenant", "sub_bot", "bot_id", "factory")):
            if not any(k in lower_raw for k in ("lru", "semaphore", "max_open", "working_set", "evict")):
                findings.append(Finding(
                    "TG-061", "WARN", rel, idx,
                    "`aiosqlite.connect` used in multi-tenant code without a bounded LRU working set (each connection spawns 1 OS thread!).",
                    "Enforce a strictly bounded lease-pinned LRU connection pool (`<= 64-128` open DBs) or use PostgreSQL/Rust/Go at high tenant density."
                ))

        # TG-062: Global static DashMap/HashMap keyed only by bare chat_id (i64) in multi-bot file
        if path.suffix == ".rs" and re.search(r"\bstatic\s+[A-Z0-9_]+.*(?:DashMap|HashMap|AHashMap)\s*<\s*i64\s*,", line):
            if any(k in lower_raw for k in ("sub_bot", "bot_id", "bot_scope", "factory_id", "multi_tenant")):
                if not any(k in low for k in ("bot_id", "factory", "user_rate", "global_admin")):
                    findings.append(Finding(
                        "TG-062", "WARN", rel, idx,
                        "Global static map keyed solely by bare `i64` in multi-tenant bot code risks cross-bot chat state collisions.",
                        "Key process-global per-chat state by `(bot_id, bare_chat_id)` or `scoped_key(bare_chat_id)`."
                    ))

        # Bot API 10.5 Rich HTML & In-Message Button rules (TG-063..TG-068)
        # TG-063: Invalid <tg-button> attribute or type names in Rich HTML
        if re.search(r"<tg-button(?=[\s>])", low):
            if re.search(r'\b(?:web_app_url|login_url)\s*=|type\s*=\s*["\'](?:switch_inline|switch_inline_current)["\']|\bdisabled\s*=\s*["\']true["\']', low):
                findings.append(Finding(
                    "TG-063", "ERROR", rel, idx,
                    "Invalid `<tg-button>` attribute/type name (causes HTTP 400 in Bot API 10.5).",
                    "Use official `url=\"...\"` for `web_app`/`login_url`, `type=\"switch_inline_query\"`, `type=\"switch_inline_query_current_chat\"`, and `type=\"disabled\"`."
                ))
            # TG-064: style="link" used on non-callback_data <tg-button>
            if re.search(r'style\s*=\s*["\']link["\']', low) and not re.search(r'type\s*=\s*["\']callback_data["\']', low):
                findings.append(Finding(
                    "TG-064", "ERROR", rel, idx,
                    "`<tg-button style=\"link\">` is permitted ONLY with `type=\"callback_data\"`.",
                    "Remove `style=\"link\"` or change button to `type=\"callback_data\"`."
                ))
            # TG-067: callback_data literal exceeding 64 UTF-8 bytes
            dm = re.search(r'\bdata\s*=\s*["\']([^"\']+)["\']', line)
            if dm and len(dm.group(1).encode("utf-8")) > 64:
                findings.append(Finding(
                    "TG-067", "ERROR", rel, idx,
                    f"`<tg-button>` `callback_data` exceeds 64 UTF-8 bytes ({len(dm.group(1).encode('utf-8'))} B -> `BUTTON_DATA_INVALID`).",
                    "Shorten `callback_data` strictly to `1–64` UTF-8 bytes (e.g. compact IDs or hashed action keys)."
                ))

        # TG-065: Rich HTML <table> using legacy border= or class="striped|compact" instead of boolean attributes
        if re.search(r'<table\b[^>]*(?:\bborder\s*=|\bclass\s*=\s*["\'][^"\']*(?:striped|compact))', low):
            findings.append(Finding(
                "TG-065", "WARN", rel, idx,
                "Rich HTML `<table>` uses `border=` or `class=\"striped|compact\"` instead of official boolean attributes.",
                "Use official `<table bordered striped compact>` boolean attributes."
            ))

        # TG-066: <tg-thinking> used inside persistent sendRichMessage instead of sendRichMessageDraft
        if "<tg-thinking" in low and "sendrichmessage" in lower_raw and "sendrichmessagedraft" not in lower_raw:
            findings.append(Finding(
                "TG-066", "ERROR", rel, idx,
                "`<tg-thinking>` is permitted ONLY inside `sendRichMessageDraft`, NOT persistent `sendRichMessage`.",
                "Stream `<tg-thinking>` via `sendRichMessageDraft` and finalize with `sendRichMessage` without `<tg-thinking>`."
            ))

        # TG-068: Duplicate plain Unicode emoji immediately after <tg-emoji>...</tg-emoji>
        if re.search(r"<tg-emoji\b[^>]*>[^<]*</tg-emoji>\s*[\u2600-\u27BF\U0001F300-\U0001FAFF]", line):
            findings.append(Finding(
                "TG-068", "WARN", rel, idx,
                "Plain Unicode emoji placed immediately next to `<tg-emoji>` (renders duplicate icons under Premium!).",
                "Enforce Zero Duplicate Emoji Exclusivity: emit ONLY `<tg-emoji>` when Premium is active, or ONLY plain Unicode when inactive."
            ))

        # TG-069..TG-078: Media file_id, Telegram Serverless (tgcloud), Edge Webhooks, MTProto Streaming & Bot API 10.x
        if "api.telegram.org/file/bot" in low and re.search(r"(?:insert\s+into|update\s+|save|store|persist|cache)", low_win):
            findings.append(Finding(
                "TG-069", "ERROR", rel, idx,
                "Persisting full Telegram `/file/bot<token>/<file_path>` download URL (leaks bot token and expires after >= 1h or token revoke).",
                "Persist `file_id` only and call `getFile` on demand, refreshing automatically on HTTP 404."
            ))

        if re.search(r"(?:primary\s+key|unique)\s*\(\s*file_id\s*\)|file_id\s+text\s+primary\s+key", low):
            findings.append(Finding(
                "TG-070", "WARN", rel, idx,
                "Using `file_id` as a PRIMARY KEY / deduplication key (one file has multiple valid `file_id`s and breaks on bot swap).",
                "Deduplicate by `file_unique_id` and key per-bot caches by `(bot_id, content_key, media_type)` or a Shared Cache Channel `(channel, message_id)`."
            ))

        if re.search(r"\.references\s*\(|\bforeignkey\s*\(", low) and ("sdk/db" in lower_raw or "tgcloud" in lower_raw):
            findings.append(Finding(
                "TG-071", "ERROR", rel, idx,
                "Telegram Serverless (`tgcloud`) schema declares `.references()` or `foreignKey()` (`PRAGMA foreign_keys` is OFF and deploy fails).",
                "Model relations with plain columns and enforce integrity in application code."
            ))

        if "tasks.enqueue" in low and "date.now()" in low_win and "/ 1000" not in low_win and "/1000" not in low_win:
            findings.append(Finding(
                "TG-072", "ERROR", rel, idx,
                "`tasks.enqueue({ at: Date.now() ... })` passes milliseconds instead of Unix seconds.",
                "Pass Unix seconds (`Math.floor(Date.now() / 1000) + secs` or `message.date + secs`, max 24h ahead)."
            ))

        if re.search(r"\b(?:settimeout|setinterval)\s*\(|\bbuffer\.(?:from|alloc)\b|x-frame-options", low) and (re.search(r"['\"]sdk(?:/|['\"])", lower_raw) or "tgcloud" in lower_raw):
            findings.append(Finding(
                "TG-073", "ERROR", rel, idx,
                "Unsupported primitive (`setTimeout`, Node `Buffer`, or `X-Frame-Options`) in Telegram Serverless (`tgcloud`) sandbox.",
                "Use `tasks.enqueue`/cron schedules instead of timers, `Uint8Array` instead of `Buffer`, and omit `X-Frame-Options` for Mini App iframes."
            ))

        if re.search(r"async\s+fetch\s*\(\s*request\s*,\s*env", low) and any(k in lower_raw for k in ("telegram", "webhook", "update_id")):
            if not re.search(r'\b(?:waituntil|queue|queues|sqs|kafka)\b|\{\s*"method"', lower_raw):
                findings.append(Finding(
                    "TG-074", "WARN", rel, idx,
                    "Serverless/Edge webhook `fetch()` awaits processing without `ctx.waitUntil` or queue early-ACK (risks Telegram webhook retry storms).",
                    "Acknowledge HTTP `200 OK` immediately via `ctx.waitUntil(...)` or queue offload and catch all background errors."
                ))

        if re.search(r"upload::getfile|upload\.getfile", low) and not any(k in lower_raw for k in ("file_migrate", "file_reference_expired")):
            findings.append(Finding(
                "TG-075", "WARN", rel, idx,
                "MTProto `upload.getFile` streaming lacks `FILE_MIGRATE` (303) DC routing or `FILE_REFERENCE_EXPIRED` auto-refresh.",
                "Handle `303 FILE_MIGRATE_X` (`auth.exportAuthorization`/`importAuthorization`) and single-flight `get_messages_by_id` `file_reference` refresh."
            ))

        if "getuserprofilephotos" in low and any(k in lower_raw for k in ("sendrichmessage", "slideshow")):
            if not any(k in lower_raw for k in ("awej", ">= 65", ">=65")):
                findings.append(Finding(
                    "TG-076", "WARN", rel, idx,
                    "Profile photos passed to `sendRichMessage` slideshow without filtering legacy MTProto 1.0 `file_id`s (`len < 65` or `AwEj`).",
                    "Filter in-memory (`file_id.len() >= 65 && !file_id.contains(\"AwEj\")`) to prevent 60s 504 hangs."
                ))

        if re.search(r"send(?:rich)?messagedraft", low) and not re.search(r"send(?:rich)?message\b(?!draft)", lower_raw):
            findings.append(Finding(
                "TG-077", "WARN", rel, idx,
                "Streaming draft (`sendMessageDraft`/`sendRichMessageDraft`) without finalizing via persistent `sendMessage`/`sendRichMessage` (drafts vanish after 30s).",
                "Always persist the final output with `sendMessage` or `sendRichMessage` once generation completes."
            ))

        if re.search(r"copymessages?", low) and any(k in low_win for k in ("sendwidget", "widget_id", "message.widget")):
            findings.append(Finding(
                "TG-078", "ERROR", rel, idx,
                "`copyMessage`/`copyMessages` called on HTML widget message (Telegram refuses copying widget messages).",
                "Reuse shared widgets via `sendSharedWidget(widget_id)` or re-send via `sendWidget`."
            ))

        # TG-079..TG-088: MTProto Auth/Session, OIDC Login, Gateway API, System IDs & Stickers
        if re.search(r"(?:device_model|system_version)", low) and re.search(r"\b(?:rand|random|choose|rng|uuid|randint|urandom|math\.random)\b", low):
            findings.append(Finding(
                "TG-079", "WARN", rel, idx,
                "Randomizing MTProto `device_model` or `system_version` per reconnect triggers `AUTH_KEY_UNREGISTERED` / `SESSION_REVOKED`.",
                "Pin ONE realistic, stable `initConnection` profile per session (e.g. `Samsung Galaxy S24` / `Android 14 (34)` / `11.6.1`) and reuse it on every reconnect."
            ))

        if "cross-origin-opener-policy" in low and re.search(r"\bsame-origin\b", low) and "same-origin-allow-popups" not in low:
            if any(k in lower_raw for k in ("telegram-login", "oauth.telegram.org", "telegram-widget")):
                findings.append(Finding(
                    "TG-080", "ERROR", rel, idx,
                    "`Cross-Origin-Opener-Policy: same-origin` breaks `telegram-login.js` OIDC popup `postMessage` authentication.",
                    "Serve `Cross-Origin-Opener-Policy: same-origin-allow-popups` on routes hosting Telegram Login."
                ))

        if (
            ("webappdata" in low and any(k in lower_raw for k in ("oauth.telegram.org", "gatewayapi", "x-request-timestamp", "telegram-widget", "login_widget")))
            or ("initdata" in low and re.search(r"sha256\s*\(\s*[^)]*token", low_win) and not any(k in lower_raw for k in ("webappdata", "ed25519")))
        ):
            findings.append(Finding(
                "TG-081", "ERROR", rel, idx,
                "HMAC key mismatch between Legacy Login Widget / Gateway (`SHA256(token)`) and Mini App `initData` (`HMAC_SHA256(\"WebAppData\", token)`).",
                "Use `SHA256(token)` strictly for Login Widget & Gateway webhooks, and `HMAC_SHA256(\"WebAppData\", bot_token)` (or Ed25519) strictly for Mini App `initData`."
            ))

        if "scope" in low and re.search(r"\b(?:profile|phone)\b", low) and any(k in lower_raw for k in ("eddsa", "es256k")) and any(k in lower_raw for k in ("oauth.telegram.org", "telegram")):
            findings.append(Finding(
                "TG-082", "ERROR", rel, idx,
                "Telegram Login OIDC with `EdDSA` or `ES256K` forbids `profile`/`phone` scopes (strictly `openid` only).",
                "Use `scope=openid` with `EdDSA`/`ES256K`, or switch to `RS256` if `profile`/`phone` claims are required."
            ))

        if has_gateway_api:
            m_ttl = re.search(r"\bttl[\"']?\s*[:=]\s*(\d+)", low)
            if m_ttl and (int(m_ttl.group(1)) < 30 or int(m_ttl.group(1)) > 3600):
                findings.append(Finding(
                    "TG-083", "ERROR", rel, idx,
                    f"Telegram Gateway API `ttl={m_ttl.group(1)}` is outside valid range `30..3600` seconds.",
                    "Set Gateway `ttl` strictly between `30` and `3600` seconds (undelivered codes auto-refund)."
                ))
            m_cl = re.search(r"\bcode_length[\"']?\s*[:=]\s*(\d+)", low)
            if m_cl and (int(m_cl.group(1)) < 4 or int(m_cl.group(1)) > 8):
                findings.append(Finding(
                    "TG-083", "ERROR", rel, idx,
                    f"Telegram Gateway API `code_length={m_cl.group(1)}` is outside valid range `4..8`.",
                    "Set Gateway `code_length` strictly between `4` and `8` digits."
                ))

        if (
            (re.search(r"(?:banchatmember|restrictchatmember|ban_chat_member|restrict_chat_member)", low) and re.search(r"(?:from\.id|from_user\.id|sender_id)", low_win) and "sender_chat" not in lower_raw)
            or (re.search(r"\b(?:777000|1087968824|136817688)\b", line) and re.search(r"(?:ban|kick|mute|restrict)", low_win) and not re.search(r"(?:skip|ignore|exempt|return|sender_chat|!=|!==)", low_win))
        ):
            findings.append(Finding(
                "TG-084", "ERROR", rel, idx,
                "Moderation action targets `from.id` without guarding `sender_chat` / placeholder system IDs (`777000`, `1087968824`, `136817688`).",
                "Inspect `message.sender_chat` BEFORE `from.id` and never ban/mute or key FSM state on `777000`, `1087968824`, or `136817688`."
            ))

        if re.search(r"(?:\.session\b|sqlitesession|session::load_file)", low) and re.search(r"(?:tokio::spawn|multiprocessing|worker_threads|cluster\.fork|go\s+func|\bfor\b)", low_win) and not re.search(r"(?:mutex|lock|flock|single_owner|semaphore)", lower_raw):
            findings.append(Finding(
                "TG-085", "ERROR", rel, idx,
                "Opening the same MTProto `.session` across concurrent workers/loops without a single-owner lock causes `AUTH_KEY_DUPLICATED`.",
                "Guard every `.session` file with a single-owner mutex/lock and never share one auth key across concurrent processes."
            ))

        if re.search(r"export_?login_?token", low) and not re.search(r"import_?login_?token", lower_raw):
            findings.append(Finding(
                "TG-086", "ERROR", rel, idx,
                "MTProto QR Login calls `auth.exportLoginToken` without handling `LoginToken::MigrateTo` + `auth.importLoginToken`.",
                "Switch `home_dc_id` on `LoginToken::MigrateTo` and call `auth.importLoginToken` on the target DC."
            ))

        if re.search(r"(?:auth[.:]+send_?code|auth[.:]+sign_?in|export_?login_?token)", low):
            missing_2fa = not re.search(r"(?:session_password_needed|check_?password)", lower_raw)
            missing_send_edge = bool(re.search(r"send_?code", low)) and not re.search(r"(?:sentcodepaymentrequired|payment_required|firebasesms|firebase_sms)", lower_raw)
            if missing_2fa or missing_send_edge:
                findings.append(Finding(
                    "TG-087", "WARN", rel, idx,
                    "MTProto auth flow missing `SESSION_PASSWORD_NEEDED` (SRP-6a 2FA) or `SentCodePaymentRequired`/`FirebaseSms` handling.",
                    "Catch `SESSION_PASSWORD_NEEDED` on BOTH `exportLoginToken` & `importLoginToken` (plus `signIn`) and handle `SentCodePaymentRequired`/`SentCodeTypeFirebaseSms` via QR Login."
                ))

        if (
            ("libvpx-vp9" in low and any(k in lower_raw for k in ("sticker", "custom_emoji", ".webm")) and not re.search(r"\s-an\b", low))
            or (has_custom_emoji and re.search(r"(?:512x512|scale=512)", low) and not any(k in lower_raw for k in (".tgs", "100x100", "scale=100")))
        ):
            findings.append(Finding(
                "TG-088", "ERROR", rel, idx,
                "Sticker/Custom Emoji media pipeline violates Telegram format limits (`.webm` must strip audio via `-an`, `<= 3s`, `<= 256 KB`; custom emoji must be `100x100`).",
                "Pass `-an -c:v libvpx-vp9 -r 30 -t 3` (`<= 256 KB`) for video stickers and `100x100` for static/video custom emoji (`<= 64 KB` 60fps for `.tgs`)."
            ))

        # TG-089..TG-098: 3-Tier Meta-Factory ("Factory of Factories") Isolation, Governance, Provisioning & DR
        sql_span = " ".join(lines[idx - 1:min(len(lines), idx + 2)]).lower()
        if (
            re.search(r"(?:select\b|update\b|delete\b)", low)
            and re.search(r"\b(?:factory_tenants|factory_admins_scoped|factory_paid_subscriptions|factory_scoped_settings|factory_bot_custom_rights|factory_subscription_channels_scoped)\b", low)
            and not re.search(r"factory_id\s*=|where\b[^;]*\bfactory_id\b", sql_span)
            and not any(k in lower_raw for k in ("meta_fleet", "global_fleet", "warm_tenant_route_cache", "list_runtime_tenants_keyset", "flush_tenant_command_activity_batch", "list_due_idle_tenants", "list_untracked_idle_tenants", "cleanup_inactive_free_bots"))
        ):
            findings.append(Finding(
                "TG-089", "ERROR", rel, idx,
                "Control-plane query on multi-tenant table omits `WHERE factory_id = ?1` scope filter (cross-tenant data leak!).",
                "Scope every tenant-facing SELECT/UPDATE/DELETE explicitly by `factory_id` (composite key `(factory_id, ...)`)."
            ))

        if (
            re.search(r"(?:is_sudo|is_admin)", low)
            and re.search(r"(?:primary_developer_id|meta_owner_id|platform_owner_id|global_sudo)", low)
            and not re.search(r"(?:factory_id\s*==|same_factory|is_system_primary|impersonation_grant)", low_win)
        ):
            findings.append(Finding(
                "TG-090", "ERROR", rel, idx,
                "Cross-tenant privilege bleed: Meta/Primary operator granted implicit `is_sudo` inside child tenant factories/bots.",
                "Enforce non-transitive RBAC: bind sudo checks strictly to `ctx.factory_id`'s owner/admins; require explicit time-boxed `impersonation_grant` for support."
            ))

        if (
            (re.search(r"['\"]factories/|join\s*\(\s*['\"]factories['\"]|path::new\s*\(\s*['\"]factories['\"]", low) or "factories/" in low)
            and re.search(r"(?:factory_id|tenant_slug|org_slug)", low_win)
            and not re.search(r"(?:sanitize_factory_id|valid_factory_id|valid_slug|\[a-z0-9|open_root|openroot|cap_std|is_ascii_alphanumeric)", lower_raw)
        ):
            findings.append(Finding(
                "TG-091", "ERROR", rel, idx,
                "Filesystem path built from unvalidated `factory_id`/`tenant_slug` risks cross-tenant directory traversal.",
                "Validate `factory_id` strictly against `^[a-z0-9][a-z0-9_-]{1,47}$` and open tenant roots via `cap-std` / `os.Root`."
            ))

        if (
            has_factory_overview
            and re.search(r"(?:/proc/self/status|vmrss|total_factories|all_sub_bots|global_memory)", low)
        ):
            findings.append(Finding(
                "TG-092", "WARN", rel, idx,
                "Tenant factory dashboard exposes host-wide `VmRSS` or global Meta-Fleet totals (telemetry isolation violation).",
                "Display strictly `WHERE factory_id = ?1` metrics in tenant dashboards; reserve host `/proc` & global fleet counts exclusively for the Meta-Fleet Dashboard."
            ))

        if (
            (re.search(r"delete\s+from\s+meta_factories", low) or re.search(r"\b(?:fn|def|function)\s+delete_(?:meta_)?factory\b", low))
            and (not re.search(r"delete_?webhook", lower_raw) or "factory_tenants" not in lower_raw)
        ):
            findings.append(Finding(
                "TG-093", "ERROR", rel, idx,
                "Tenant factory deletion lacks full cascading cleanup (`factory_tenants`, `deleteWebhook`, live contexts, and disk purge).",
                "Implement Tombstone -> atomic DB cascade -> `deleteWebhook(drop_pending_updates=true)` for all child bots + factory -> stop listeners -> `rm -rf` -> platform audit attestation."
            ))

        if (
            re.search(r"(?:music_allowed|voice_allowed)\s*[:=]\s*(?:0|1|true|false)\b", low)
            and re.search(r"(?:renew|activate_paid|paid_subscription|expire)", lower_raw)
            and not re.search(r"(?:coalesce|existing|preserve|prior|explicit_grant|retained)", low_win)
        ):
            findings.append(Finding(
                "TG-094", "ERROR", rel, idx,
                "Subscription renewal/expiry unconditionally overwrites durable add-on entitlement (`music_allowed`/`voice_allowed`).",
                "Persist add-on grants on `factory_tenants` and preserve prior granted state across renewals without auto-enabling ungranted bots."
            ))

        if (
            re.search(r"(?:source_channel|updates_channel|buy_bot_url|yt_btn_url|source_name)\s*[:=]\s*['\"]https://t\.me/[a-z0-9_]+['\"]", low)
            and re.search(r"(?:factory_id|sub_bot|meta_factory)", lower_raw)
        ):
            findings.append(Finding(
                "TG-095", "WARN", rel, idx,
                "Hardcoded white-label branding channel/URL literal inside multi-tenant factory/bot code.",
                "Resolve all white-label branding dynamically from tenant `Arc<BrandingSnapshot>` (`meta_factories` / `factory_bot_custom_rights`)."
            ))

        if (
            re.search(r"update\s+meta_factories\s+set\s+[^;]*is_active\s*=\s*(?:0|\?)", low)
            and not re.search(r"(?:set_factory_active|invalidate_meta_factory|unregister_bot|delete_?webhook|upsert_meta_factory_route)", lower_raw)
        ):
            findings.append(Finding(
                "TG-096", "ERROR", rel, idx,
                "Suspending tenant factory in DB without invalidating live webhook routes / active contexts leaves suspended bots running!",
                "Flip `set_factory_active(factory_id, false)` immediately, evict hot contexts, unregister HMAC hashes, and call `deleteWebhook`."
            ))

        if (
            re.search(r"(?:tcplistener::bind|tcpsocket::new_v4|net\.listen|app\.listen)", low)
            and re.search(r"(?:miniapp_port|dedicated_factory|tenant_port)", lower_raw)
            and not re.search(r"(?:oneshot|shutdown|active_listeners|cancel)", lower_raw)
        ):
            findings.append(Finding(
                "TG-097", "WARN", rel, idx,
                "Spawning dedicated per-tenant MiniApp HTTP listener without tracked graceful shutdown handle (`oneshot`/registry) leaks ports/FDs.",
                "Prefer path/wildcard/Cloudflare Custom Hostnames, or track every dedicated listener in `ACTIVE_FACTORY_LISTENERS` with `oneshot` shutdown and bounded port range."
            ))

        if (
            re.search(r"(?:fs::copy|copyfile|copyfilesync|shutil\.copy2?|command::new\s*\(\s*['\"]cp['\"]|\bcp\s+-)", low)
            and re.search(r"(?:\.db\b|\.sqlite|bot_db|factory_db|platform_db)", low_win)
            and not re.search(r"(?:vacuum\s+into|sqlite3_backup|\.backup)", low_win)
        ):
            findings.append(Finding(
                "TG-098", "ERROR", rel, idx,
                "Raw filesystem copy (`fs::copy`/`cp`) of a live SQLite WAL database risks torn pages and corrupted backups.",
                "Use SQLite `VACUUM INTO '/path/snapshot.db'` (verified read-only with `PRAGMA integrity_check`), SQLite Online Backup API, or Litestream."
            ))

        # TG-099..TG-108: 4-Layer Subscription Isolation, Factory Owner Sovereignty & IDOR / Cache-Poisoning Defense
        if (
            (has_sub_channels_scoped and re.search(r"\bunique\s*\(\s*chat_id\s*\)", low))
            or (re.search(r"(?:delete\s+from|update)\s+factory_subscription_channels_scoped", low) and not re.search(r"factory_id\s*=|where\b[^;]*\bfactory_id\b", sql_span))
        ):
            findings.append(Finding(
                "TG-099", "ERROR", rel, idx,
                "Per-factory forced-subscription channel schema/query omits `factory_id` (`UNIQUE(chat_id)` or unscoped DELETE/UPDATE leaks/deletes sibling factory channels!).",
                "Use `UNIQUE(factory_id, chat_id)` and strictly filter every mutation by `WHERE factory_id = ?1 AND id = ?2`."
            ))

        if (
            re.search(r"(?:struct\s+memberkey|live_channel_events|in_flight_probes|inaccessible_channels|force_sub_cache)", low)
            and re.search(r"(?:channel_id|target_chat)", low_win)
            and not re.search(r"(?:token_hash|token_scope_hash|bot_id|factory_id)", low_win)
        ):
            findings.append(Finding(
                "TG-100", "ERROR", rel, idx,
                "Force-subscription membership/probe cache omits `token_scope_hash`/`bot_id` (one factory's `ChannelInaccessible` or 429 cooldown poisons sibling factories!).",
                "Key every force-sub cache map by `(token_scope_hash(bot_token), canonical_bare_channel_id(channel_id), user_id)`."
            ))

        if (
            re.search(r"\b(?:list_paid_subscriptions|count_paid_subscriptions|get_active_paid_subscription|set_paid_subscription_music_allowed|is_paid_subscription_music_allowed)\s*\(", low)
            and re.search(r"(?:factory_id|meta_factories|app-api/factory)", lower_raw)
            and not re.search(r"(?:_scoped|_for_factory)", low)
        ):
            findings.append(Finding(
                "TG-101", "ERROR", rel, idx,
                "Calling unscoped paid-subscription helper inside multi-factory handler (cross-factory billing/entitlement leak!).",
                "Use the strictly scoped `*_for_factory(pool, factory_id)` or `*_scoped(pool, tenant_id, factory_id)` API."
            ))

        if (
            re.search(r"factory_paid_subscriptions|paid_subscriptions", low_win)
            and re.search(r"(?:developer_id\s+integer\s+primary\s+key|owner_id\s+integer\s+primary\s+key|primary\s+key\s*\(\s*factory_id\s*,\s*(?:developer_id|owner_id|user_id)\s*\))", low)
        ):
            findings.append(Finding(
                "TG-102", "ERROR", rel, idx,
                "Paid subscriptions keyed by `(factory_id, user_id/developer_id)` instead of per-bot `(factory_id, tenant_id)` (bleeds paid perks across one user's free & paid bots!).",
                "Key `factory_paid_subscriptions` strictly per bot instance `(factory_id, tenant_id)` so each bot's subscription is isolated."
            ))

        if (
            (re.search(r"insert\s+into\s+factory_paid_subscriptions", low) or re.search(r"sub_bot_routes\s*\(\s*\)\.insert", low))
            and re.search(r"(?:req\.tenant_id|raw_tenant_id)", low_win)
            and not re.search(r"(?:canonical_bot_id|canonicalize|starts_with\s*\(\s*['\"]bot_['\"])", lower_raw)
        ):
            findings.append(Finding(
                "TG-103", "WARN", rel, idx,
                "Writing unnormalized `tenant_id` into paid subscriptions or route cache without canonicalizing `bot_<id>` risks split-brain paid/free state.",
                "Always normalize via `canonical_bot_id(...)` at every DB write and route insertion boundary."
            ))

        if re.search(r"(?:fn\s+handle_(?:bot_action|save_bot_setting|bot_broadcast|transfer_bot)|/app-api/bots/(?:action|save-setting|broadcast|transfer))", low):
            idor_win = "\n".join(lines[idx - 1:min(len(lines), idx + 25)]).lower()
            if "tenant_id" in idor_win and not re.search(r"(?:is_owner|owner_of|owner_id|has_scoped_factory_panel_access|is_scoped_factory_owner|assert_owner|assert_same_factory)", idor_win):
                findings.append(Finding(
                    "TG-104", "ERROR", rel, idx,
                    "User-facing Mini App bot mutation endpoint acts on `tenant_id` without verifying ownership or scoped factory admin access (Horizontal IDOR!).",
                    "Verify BOTH `bot.factory_id == req_factory_id` AND (`bot.owner_id == verified_user.id` || `has_scoped_factory_panel_access`)."
                ))

        if re.search(r"(?:fn\s+init_data_digest|verified_init_data_cache|init_data_cache)", low) and re.search(r"(?:factory_id|meta_factories)", lower_raw):
            init_win = "\n".join(lines[idx - 1:min(len(lines), idx + 5)]).lower()
            if not re.search(r"(?:factory_id|scoped_init_data_cache_key)", init_win):
                findings.append(Finding(
                    "TG-105", "ERROR", rel, idx,
                    "Mini App verified `initData` cache key omits `factory_id` (valid `initData` from Factory A can bypass HMAC verification on Factory B!).",
                    "Hash `factory_id + '\\0' + raw_init_data` as the verified session cache key."
                ))

        if (
            (re.search(r"select\b[^;]*from\s+factory_tenants\b[^;]*where\b[^;]*owner_id", low) or re.search(r"\blist_owned\s*\(", low))
            and re.search(r"(?:factory_id|meta_factories|app-api/bots)", lower_raw)
            and not re.search(r"factory_id\s*=|list_owned_for_factory", sql_span)
        ):
            findings.append(Finding(
                "TG-106", "ERROR", rel, idx,
                "User bot listing filters by `owner_id` without `factory_id` (leaks the user's bots from sibling factories inside this factory!).",
                "Use `list_owned_for_factory(pool, factory_id, owner_id)` with explicit `AND factory_id = ?2`."
            ))

        if (
            re.search(r"(?:update\s+factory_tenants\s+set\s+[^;]*owner_id\s*=|\bfn\s+transfer_tenant_owner\b)", low)
            and not re.search(r"(?:transfer_paid_subscription_developer|update\s+factory_paid_subscriptions\s+set\s+[^;]*developer_id)", lower_raw)
        ):
            findings.append(Finding(
                "TG-107", "ERROR", rel, idx,
                "Bot ownership transfer updates `factory_tenants.owner_id` without syncing `factory_paid_subscriptions.developer_id` (old owner retains billing alerts & access!).",
                "Atomically update BOTH `factory_tenants` AND `factory_paid_subscriptions` inside one `BEGIN IMMEDIATE` transaction + `update_sub_bot_route_owner`."
            ))

        if (
            re.search(r"(?:ctx\.config\.telegram\.bot_token|primary_bot_token|primary_token)", low)
            and "sendmessage" in low_win
            and re.search(r"(?:paid_reminder|paid_grace|paid_expired|supervise_paid_subscription|expiry_notice)", lower_raw)
            and not re.search(r"(?:resolve_factory_subscription_context|parent_factory_token|target_factory_token)", low_win)
        ):
            findings.append(Finding(
                "TG-108", "ERROR", rel, idx,
                "Subscription expiry/grace notification uses hardcoded Primary Factory bot token instead of resolving the parent Tenant Factory's bot token!",
                "Resolve `(parent_factory_token, parent_factory_owner, scoped_admins)` via `resolve_factory_subscription_context(tenant_id)` for white-label isolation."
            ))

        # TG-109..TG-120: Multi-Factory Dunning/403 Hygiene, 10-Day Idle Free-Bot Reclamation & Runtime Supervisors
        if re.search(r"\b(?:send_factory_user_notification|factory_bot_api_token|primary_bot_token)\b", low):
            idle_win = "\n".join(lines[max(0, idx - 26):min(len(lines), idx + 25)]).lower()
            if (
                re.search(r"(?:cleanup_inactive_free_bots|idle_warn_stage|free_bot_idle|free_bot_warn|idle_delete)", idle_win)
                and not re.search(r"(?:resolve_factory_subscription_context|resolve_parent_factory_bot_token|parent_factory_token|target_factory_token|tenant\.factory_id)", low_win)
            ):
                findings.append(Finding(
                    "TG-109", "ERROR", rel, idx,
                    "Idle free-bot warning/deletion alert uses Primary Factory bot token instead of resolving owning parent factory token (`tenant.factory_id`) — causes white-label leak & 403 failures!",
                    "Select `factory_id` in `IdleTenantCheckRecord` and dispatch Day-8/9/10 alerts strictly via `resolve_factory_subscription_context(tenant.factory_id)`."
                ))

        if (
            re.search(r"update\s+factory_tenants\s+set\s+[^;]*last_command_at", low)
            and re.search(r"(?:handle_message|process_update|dispatch_sub_bot|on_message|incoming_message)", lower_raw)
            and not re.search(r"(?:flush_tenant_command_activity_batch|record_command_activity_mem|begin\s+immediate|dirty_command_activity)", lower_raw)
        ):
            findings.append(Finding(
                "TG-110", "ERROR", rel, idx,
                "Per-message direct SQLite `UPDATE factory_tenants SET last_command_at` on hot message path causes WAL lock contention and SSD write amplification!",
                "Coalesce activity in RAM (`record_command_activity_mem` throttled >= 60s) and flush in one batched `BEGIN IMMEDIATE` transaction."
            ))

        if re.search(r"(?:cleanup_inactive_free_bots|reclaim_idle_free_bots|purge_idle_bots)", low):
            reclaim_win = "\n".join(lines[idx - 1:min(len(lines), idx + 44)]).lower()
            if re.search(r"(?:delete_any|delete\s+from\s+factory_tenants|remove_dir_all)", reclaim_win) and (
                not re.search(r"(?:paid_ids|all_paid_tenant_ids|factory_paid_subscriptions)", reclaim_win)
                or not re.search(r"(?:cached_command_activity|latest_command|bot_last_command|recheck)", reclaim_win)
            ):
                findings.append(Finding(
                    "TG-111", "ERROR", rel, idx,
                    "Inactive free-bot deletion sweeper lacks paid/grace exemption check or fresh-activity anti-race double-check right before deletion!",
                    "Exclude all active/grace paid bots AND run the 4-step anti-race re-check (RAM cache + single candidate `bot.db` + fresh paid check) before deleting."
                ))

        if (
            re.search(r"if\s+(?:sent|ok)\s*\{", low)
            and "mark_paid_reminder_sent" in low_win
            and re.search(r"(?:mark_paid_reminder_sent|paid_reminder|dunning_notice|expiry_reminder)", lower_raw)
            and not re.search(r"(?:403|blocked|forbidden|undeliverable|retry_count|max_attempts|parent_factory|sub_ctx\.factory_token)", lower_raw)
        ):
            findings.append(Finding(
                "TG-112", "ERROR", rel, idx,
                "Subscription/dunning notifier only stamps sent on `ok == true` without handling permanent `403 Forbidden` (blocked user) — causes infinite 60s retry loops!",
                "Classify `403`/`400 chat not found` as permanent unreachable (optional single retry via same-factory parent token, then stamp terminal undeliverable)."
            ))

        if (
            re.search(r"(?:select\b[^;]*from\s+factory_tenants\b)", low)
            and re.search(r"(?:cleanup_inactive_free_bots|sweep_idle_bots|check_idle_tenants)", lower_raw)
            and not re.search(r"(?:last_command_at\s*<=|last_command_at\s*=\s*0|idx_factory_tenants_idle)", sql_span)
            and re.search(r"(?:get_bot_pool|connection::open|bot\.db)", lower_raw)
        ):
            findings.append(Finding(
                "TG-113", "ERROR", rel, idx,
                "Periodic idle sweeper scans all `factory_tenants` and opens per-bot `bot.db` files O(N) instead of using indexed `last_command_at` keyset pagination!",
                "Index `factory_tenants(last_command_at, tenant_id)` and query ONLY `WHERE last_command_at <= ?1` with keyset pagination (0 idle `bot.db` opens)."
            ))

        if (
            re.search(r"(?:remove_dir_all|rm\s+-rf|fs\.rmsync|shutil\.rmtree)", low)
            and re.search(r"(?:sub_bots|tenant_dir|data_dir|bot_dir)", low_win)
            and re.search(r"(?:idle|cleanup|reclaim|delete_bot|offboard)", lower_raw)
            and not re.search(r"(?:tenant_runtime_is_active|shutdown_and_evict_bot|stop_worker_and_cleanup|reconcile_and_purge_orphaned)", lower_raw)
        ):
            findings.append(Finding(
                "TG-114", "ERROR", rel, idx,
                "Deleting sub-bot directory on disk without confirming active worker/runtime stopped and calling `deleteWebhook` risks corrupting live WAL files!",
                "Call `deleteWebhook(drop_pending_updates=true)`, evict runtime, and verify `tenant_runtime_is_active == false` before `remove_dir_all`."
            ))

        if (
            re.search(r"tokio::time::interval\s*\(", low)
            and re.search(r"(?:supervise|sweeper|cleanup|check_and_expire|sync_all_factory|periodic)", lower_raw)
            and "missedtickbehavior::skip" not in low_win
        ):
            findings.append(Finding(
                "TG-115", "WARN", rel, idx,
                "Background `tokio::time::interval` supervisor omits `MissedTickBehavior::Skip` (causes burst catch-up storms after slow ticks or GC pauses).",
                "Set `interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);` on every background supervisor interval."
            ))

        if re.search(r"(?:fn\s+reconcile_and_purge_orphaned|purge_orphaned_sub_bots|clean_orphan_bot_dirs)", low):
            orph_win = "\n".join(lines[idx - 1:min(len(lines), idx + 29)]).lower()
            if re.search(r"remove_dir_all|rmtree|rmsync", orph_win) and not re.search(r"(?:is_empty\s*\(\s*\)|len\s*\(\s*\)\s*==\s*0|not\s+active_bots|length\s*===?\s*0)", orph_win):
                findings.append(Finding(
                    "TG-116", "ERROR", rel, idx,
                    "Orphan sub-bot directory reconciler deletes disk folders without an empty-DB-set circuit breaker (`if active_bots.is_empty() { return; }`)!",
                    "Abort orphan disk cleanup immediately if the active tenant set from DB is empty to prevent catastrophic disk wipe on transient DB errors."
                ))

        if "memfree:" in low and "/proc/meminfo" in lower_raw and "memavailable:" not in lower_raw:
            findings.append(Finding(
                "TG-117", "ERROR", rel, idx,
                "Dynamic LRU working-set calculator reads `MemFree:` instead of `MemAvailable:` from `/proc/meminfo` (ignores Linux reclaimable page cache and thrashes contexts!).",
                "Always parse `MemAvailable:` from `/proc/meminfo` (with `MemTotal / 2` fallback only if absent)."
            ))

        if (
            re.search(r"(?:struct\s+resourcegovernor|update_processing\s*:\s*arc<semaphore>)", low)
            and not re.search(r"(?:interactive_processing|interactive_permits|callback_semaphore|priority_lane)", lower_raw)
        ):
            findings.append(Finding(
                "TG-118", "WARN", rel, idx,
                "Multi-tenant `ResourceGovernor` shares a single semaphore across bulk group messages and interactive `callback_query` presses!",
                "Isolate `interactive_processing` permits from `update_processing` permits so inline button taps never queue behind chat bursts."
            ))

        if re.search(r"fn\s+set_factory_active\b", low):
            act_win = "\n".join(lines[idx - 1:min(len(lines), idx + 14)]).lower()
            if not re.search(r"(?:activation_time|record_factory_activation|activated_at)", act_win):
                findings.append(Finding(
                    "TG-119", "WARN", rel, idx,
                    "`set_factory_active(..., true)` omits activation timestamp fencing (`FACTORY_ACTIVATION_TIMES`), risking stale queued webhook replay after reactivation!",
                    "Record `activation_ts` on reactivation and drop incoming updates where `upd_date < activation_ts`."
                ))

        if re.search(r"record_negative_token_hash\s*\(", low) and not re.search(r"(?:!db_error|if\s+!db_err|ok\s*\(\s*none\s*\))", low_win):
            findings.append(Finding(
                "TG-120", "WARN", rel, idx,
                "Recording `NEGATIVE_TOKEN_HASH_CACHE` without guarding against transient `db_error` can blackhole valid bot webhooks during brief SQLite busy spikes!",
                "Cache negative token hashes ONLY on confirmed `Ok(None)` lookups (`if !db_error`), never on transient DB errors, and clear immediately on bot registration."
            ))

        # TG-121..TG-130: FSM Isolation, Moderation Wire Traps, Allowed Updates, Error Taxonomy & Graceful Drain
        if (
            re.search(r"(?:fsm_state|pending_input|wizard_state|conversation_state)\s*(?:\.\s*insert\s*\(|\[\s*|\.\s*set\s*\()\s*(?:user_id|sender_id|from_id)\s*[,\]\)]", low)
            and not re.search(r"(?:chat_id|bare_chat|bot_id|factory_id)", low_win)
        ):
            findings.append(Finding(
                "TG-121", "ERROR", rel, idx,
                "FSM / pending-input map keyed strictly by `user_id` leaks conversational wizard state across groups and sibling bots!",
                "Key every FSM/pending-input map by composite `(factory_id, bot_id, bare_chat_id, user_id)` with TTL eviction and per-key serialization."
            ))

        if (
            re.search(r"until_date[\"']?\s*[:=]\s*[^,\n}]*\+\s*(?:[1-9]|1\d|2\d)\b", low)
            and re.search(r"(?:banchatmember|restrictchatmember|ban_chat_member|restrict_chat_member)", low_win)
        ):
            findings.append(Finding(
                "TG-122", "ERROR", rel, idx,
                "`banChatMember`/`restrictChatMember` uses `until_date` < 30 seconds from now — Telegram silently converts `< 30s` (or `> 366d`) into a PERMANENT ban/mute!",
                "Set temporary `until_date` strictly between `now + 35` (or `60`) seconds and `now + 365 days`."
            ))

        if re.search(r"(?:unbanchatmember|unban_chat_member)", low) and not re.search(r"only_if_banned\s*[\"']?\s*[:=]\s*true", low_win):
            findings.append(Finding(
                "TG-123", "ERROR", rel, idx,
                "`unbanChatMember` called without `only_if_banned: true` — Telegram KICKS active regular members in supergroups if they were not banned!",
                "Always pass `\"only_if_banned\": true` on every `unbanChatMember` call."
            ))

        if re.search(r"(?:restrictchatmember|restrict_chat_member)", low) and not re.search(r"use_independent_chat_permissions\s*[\"']?\s*[:=]\s*true", low_win):
            findings.append(Finding(
                "TG-124", "ERROR", rel, idx,
                "`restrictChatMember` called without `use_independent_chat_permissions: true` — `can_send_other_messages`/`can_add_web_page_previews` silently override text & media rights!",
                "Always pass `\"use_independent_chat_permissions\": true` on every `restrictChatMember` call."
            ))

        if (
            re.search(r"(?:deletemessages|delete_messages)\b", low)
            and "message_ids" in low_win
            and not re.search(r"(?:chunks\s*\(\s*100\s*\)|\.slice\s*\(\s*0\s*,\s*100\s*\)|chunk_size\s*=\s*100|batch_size\s*=\s*100|\[\s*:\s*100\s*\]|take\s*\(\s*100\s*\)|min\s*\(\s*100)", lower_raw)
        ):
            findings.append(Finding(
                "TG-125", "ERROR", rel, idx,
                "`deleteMessages` passes `message_ids` without chunking to Telegram's hard 1–100 ID limit per call!",
                "Split `message_ids` into chunks of `<= 100` (and handle 48-hour deletion age limits gracefully)."
            ))

        if re.search(r"allowed_updates[\"']?\s*[:=]\s*\[\s*\]", low) and re.search(r"(?:chat_member|message_reaction)", lower_raw):
            findings.append(Finding(
                "TG-126", "WARN", rel, idx,
                "`allowed_updates: []` EXCLUDES `chat_member`, `message_reaction`, and `message_reaction_count` by default!",
                "Pass an explicit `allowed_updates` array including `\"chat_member\"` and/or `\"message_reaction\"` to `setWebhook` / `getUpdates`."
            ))

        if re.search(r"getupdates|get_updates", low) and re.search(r"setwebhook|set_webhook", lower_raw) and not re.search(r"deletewebhook|delete_webhook", lower_raw):
            findings.append(Finding(
                "TG-127", "ERROR", rel, idx,
                "`getUpdates` and `setWebhook` appear in the same runtime without `deleteWebhook` cutover — triggers `409 Conflict: can't use getUpdates while webhook is active`!",
                "Always call `deleteWebhook` before starting long-polling (`getUpdates`) and never run both simultaneously."
            ))

        if re.search(r"group\s+chat\s+was\s+upgraded|supergroup\s+chat", low) and "migrate_to_chat_id" not in lower_raw:
            findings.append(Finding(
                "TG-128", "WARN", rel, idx,
                "Supergroup upgrade error handled without reading `parameters.migrate_to_chat_id` to re-key stored group records!",
                "Extract `parameters.migrate_to_chat_id` (signed 64-bit integer) and atomically migrate all DB tables for that chat."
            ))

        if re.search(r"(?:&[a-z0-9_]+\[\s*\.\.\s*4096\s*\]|\.slice\s*\(\s*0\s*,\s*4096\s*\)|\[\s*:\s*4096\s*\])", low) and re.search(r"(?:html|parse_mode|sendmessage|send_message)", lower_raw):
            findings.append(Finding(
                "TG-129", "WARN", rel, idx,
                "Hard slicing an HTML Telegram message at index `4096` risks splitting multi-byte UTF-8 or leaving unclosed HTML tags (`400 can't parse entities`)!",
                "Split on newline/space boundaries below `3900` Unicode chars while closing & reopening active HTML tags across chunks."
            ))

        if re.search(r"(?:axum::serve|hyper::server|http\.listenandserve|app\.listen|uvicorn\.run)", low) and re.search(r"(?:webhook|telegram)", lower_raw) and not re.search(r"(?:sigterm|ctrl_c|with_graceful_shutdown|notifycontext|signal\.signal|process\.on\s*\(\s*[\"']sigterm)", lower_raw):
            findings.append(Finding(
                "TG-130", "WARN", rel, idx,
                "Telegram webhook server lacks `SIGTERM` graceful shutdown drain (risks dropping in-flight updates & leaving uncheckpointed SQLite WAL on deploy)!",
                "Wire `SIGTERM` graceful shutdown (`with_graceful_shutdown` / `signal.NotifyContext`) to drain updates, flush dirty activity, and checkpoint WAL."
            ))

        # TG-131..TG-135: Installer-vs-Owner Sovereignty (CWE-863), Pre-Onboarding, Deep-Link Claims, Stars Subscriptions & User Pickers
        if (
            re.search(r"(?:\bor\s+installer_id\s*=|\|\|\s*(?:bot|tenant)\.installer_id\s*==)", low)
            and re.search(r"(?:owner_id|factory_tenants|list_owned|delete_owned|is_owner|is_bot_user)", low_win)
        ):
            findings.append(Finding(
                "TG-131", "ERROR", rel, idx,
                "Treating audit `installer_id` as personal bot ownership (`OR installer_id = ?` / `|| installer_id ==`) leaks admin-provisioned customer bots into the installer's personal My Bots list and causes CWE-863 privilege retention after admin demotion!",
                "Keep `installer_id` strictly for immutable audit provenance; authorize & list personal bots solely by canonical `owner_id` (and active scoped `developer_id`)."
            ))

        if (
            re.search(r"\bwhere\b[^;]*\b(?:owner_username|developer_username)\s*=", low)
            and re.search(r"(?:factory_tenants|factory_paid_subscriptions|list_owned|is_owner)", low_win)
        ):
            findings.append(Finding(
                "TG-132", "ERROR", rel, idx,
                "Binding or authorizing Telegram bot ownership by mutable `@username` instead of immutable 64-bit numeric `user_id` allows account takeover or lost access when users rename!",
                "Resolve `@username` once via MTProto `contacts.resolveUsername` or `UsersShared`, and key all ownership queries strictly by immutable 64-bit `owner_id`/`developer_id`."
            ))

        if (
            re.search(r"(?:strip_prefix\s*\(\s*[\"']/start\s+[\"']|\.split\s*\(\s*[\"']/start\s+[\"']|start_payload|claim_token)", low)
            and re.search(r"(?:claim|link_account|bind_account|onboarding)", lower_raw)
            and not re.search(r"(?:private|chat\.type|chat_type|is_private)", lower_raw)
        ):
            findings.append(Finding(
                "TG-133", "WARN", rel, idx,
                "Deep-link `/start <token>` account-linking/claim handler omits `chat.type == \"private\"` verification (risks group leakage or unauthorized claim)!",
                "Validate `chat.type == \"private\"`, enforce 1–64 char `[A-Za-z0-9_-]` single-use expiring tokens, and consume atomically."
            ))

        m_sub_per = re.search(r"subscription_period[\"']?\s*[:=]\s*(\d+)", low)
        if m_sub_per and int(m_sub_per.group(1)) != 2592000:
            findings.append(Finding(
                "TG-134", "ERROR", rel, idx,
                f"Telegram Stars recurring invoice `subscription_period={m_sub_per.group(1)}` violates official Bot API constraint (MUST equal `2592000` seconds = 30 days)!",
                "Pass `\"subscription_period\": 2592000` with `currency: \"XTR\"`, `provider_token: \"\"`, and single `LabeledPrice <= 10000` XTR."
            ))

        m_req_qty = re.search(r"max_quantity[\"']?\s*[:=]\s*(\d+)", low)
        if m_req_qty and re.search(r"request_users|keyboardbuttonrequestusers", low_win):
            if int(m_req_qty.group(1)) < 1 or int(m_req_qty.group(1)) > 10:
                findings.append(Finding(
                    "TG-135", "WARN", rel, idx,
                    f"`KeyboardButtonRequestUsers.max_quantity={m_req_qty.group(1)}` is outside Telegram's official `1..10` range!",
                    "Set `max_quantity` strictly between `1` and `10` with a unique signed 32-bit `request_id`."
                ))

        # TG-136..TG-139: Mini App Anti-Stale WebView Caching & Bot Profile API Invariants
        if (
            re.search(r"public,\s*max-age=\d+,\s*immutable", low)
            and re.search(r"(?:miniapp|webapp|serve_js|serve_css|bundle\.js|bundle\.css)", lower_raw)
            and not re.search(r"(?:fingerprinted|is_fingerprinted|content_hash|sha256|has_asset_version|hashed)", lower_raw)
        ):
            findings.append(Finding(
                "TG-136", "ERROR", rel, idx,
                "Mini App static asset handler sends unconditional `Cache-Control: ..., immutable` without verifying a fingerprinted filename (`bundle.<sha12>.{js,css}`) — causes 1-year Cloudflare CDN & Telegram WebView cache poisoning on deploy races!",
                "Emit content-hashed filenames (`bundle.<sha12>.{css,js}`) atomically before swapping `index.html`, restrict `immutable` to fingerprinted assets only, and send `no-store` + `CDN-Cache-Control: no-store` on HTML entrypoints."
            ))

        if re.search(r"setmyprofilephoto", low) and re.search(r"(?:https?://|file_id)", low_win) and "attach://" not in low_win:
            findings.append(Finding(
                "TG-137", "ERROR", rel, idx,
                "`setMyProfilePhoto` passes a URL or `file_id` instead of a multipart `attach://` upload — Telegram `InputProfilePhotoStatic` strictly requires a new JPG file uploaded via `multipart/form-data`!",
                "Upload a 1:1 square JPEG (e.g. `640x640` to avoid `PHOTO_CROP_SIZE_SMALL`) via `multipart/form-data` and reference it as `\"photo\": \"attach://<part_name>\"`."
            ))

        if (
            re.search(r"setmyname", low)
            and re.search(r"(?:update_bot_profile|update-profile|savebotprofile|handle_update_bot_profile)", lower_raw)
            and not re.search(r"(?:chars\(\)\.count\(\)\s*>\s*64|len\([^)]*\)\s*>\s*64|\.length\s*>\s*64|maxlength\s*=\s*[\"']?64)", lower_raw)
        ):
            findings.append(Finding(
                "TG-138", "WARN", rel, idx,
                "`setMyName` handler omits client/server 64-character validation (and diffing against live `getMyName` avoids Telegram's strict `429` bot-rename throttle)!",
                "Validate `name <= 64`, `short_description <= 120`, `description <= 512` chars and only call `setMyName` when the name actually changed."
            ))

        if (
            re.search(r"(?:getmyshortdescription|getmydescription)", low)
            and re.search(r"unwrap_or_default\s*\(\s*\)", low_win)
            and not re.search(r"get\s*\(\s*[\"']ok[\"']\s*\)", low_win)
        ):
            findings.append(Finding(
                "TG-139", "WARN", rel, idx,
                "`getMyShortDescription`/`getMyDescription` converts transient HTTP failures into empty strings (`unwrap_or_default()`) without verifying `ok == true`, wiping existing profile text in editors!",
                "Verify `json[\"ok\"] == true` before accepting `\"\"`, return `Option<String>` (`null` on network failure), and preserve cached avatar/bio/description on transient errors."
            ))

    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description="139-rule offline static auditor for Telegram Bot API codebases (Rust/Go/Python/TS/Nginx).")
    parser.add_argument("path", nargs="?", default=".", help="Path to Telegram bot project")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on WARN as well as ERROR")
    parser.add_argument("--json", action="store_true", help="Emit JSON report")
    args = parser.parse_args()

    root = Path(args.path).resolve()
    if not root.exists():
        print(f"Error: path does not exist: {root}", file=sys.stderr)
        return 2

    files = list(iter_code_files(root))
    findings: list[Finding] = []
    for f in files:
        findings.extend(audit_file(f, root))

    errors = sum(1 for x in findings if x.severity == "ERROR")
    warns = sum(1 for x in findings if x.severity == "WARN")
    infos = sum(1 for x in findings if x.severity == "INFO")

    if args.json:
        print(json.dumps({
            "root": str(root),
            "files_scanned": len(files),
            "summary": {"errors": errors, "warnings": warns, "info": infos},
            "findings": [asdict(x) for x in findings],
        }, indent=2))
    else:
        print(f"Telegram Bot API Production Audit: {root}")
        print(f"Scanned: {len(files)} source files")
        print(f"Summary: {errors} ERROR | {warns} WARN | {infos} INFO")
        for x in findings:
            print(f"  [{x.severity}] {x.rule_id} {x.file}:{x.line} — {x.message}")
            print(f"      Fix: {x.remediation}")

    if errors > 0:
        return 1
    if args.strict and warns > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
