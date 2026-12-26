#!/usr/bin/env node
import readline from "node:readline";
import { loadManifest, getShardStats } from "./lib/vault.mjs";
import {
  TOOL_DEFINITIONS, executeTool, listResources, listResourceTemplates,
  readResource, completeReference, PROMPTS, getPrompt
} from "./lib/tools.mjs";

const SERVER_INFO = { name: "telegram-bot-api", version: "21.0.0" };
const SUPPORTED_PROTOCOLS = new Set(["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]);

const writeMessage = (obj) => process.stdout.write(`${JSON.stringify(obj)}\n`);
const sendResult = (id, result) => writeMessage({ jsonrpc: "2.0", id, result });
const sendError = (id, code, message, data) => {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  writeMessage({ jsonrpc: "2.0", id, error: err });
};

function handleRequest(msg) {
  const { id, method, params = {} } = msg;
  if (method === "notifications/initialized" || method === "notifications/cancelled") return;
  try {
    if (method === "initialize") {
      const protocolVersion = SUPPORTED_PROTOCOLS.has(params.protocolVersion) ? params.protocolVersion : "2025-11-25";
      return sendResult(id, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
          completions: {}
        },
        serverInfo: SERVER_INFO,
        instructions:
          "Telegram Bot API 10.5 (Nov 2026) offline 6-shard MCP server (v21.0.0, MCP 2025-11-25, 15 read-only tools with rich editorial Markdown default + optional JSON structuredContent, 69 resources + 6 URI templates, 16 prompts, completion/complete, 4-Plane Hybrid RRF search across 194 verbatim official Bot API methods, 426 verbatim official types, 34 Mini Apps JS SDK tables, 29 Bot API 7.0–10.5 changelogs, 68 canonical architecture & official bibles covering Pre-Onboarding & Installer-vs-Owner CWE-863 Sovereignty, Managed Bots, Recurring Stars Subscriptions & BusinessBotRights, FSM/pagination/Forum Topics/Paid Media, group protection/anti-raid/moderation traps, error taxonomy/SIGTERM deploy, multi-tenant factories/4-layer subscription isolation/dunning/10-day idle reclamation/runtime supervisors, Serverless tgcloud, MTProto Layer 233 Auth/Calls, OIDC/Gateway, Media Streaming & Rich UI, 64 cross-language recipes across 15 categories, 18 spec tables, 16-mode deterministic payload validator, and 139-rule offline auditor)."
      });
    }
    if (method === "ping") return sendResult(id, {});
    if (method === "tools/list") return sendResult(id, { tools: TOOL_DEFINITIONS });
    if (method === "tools/call") return sendResult(id, executeTool(params.name, params.arguments || {}));
    if (method === "resources/list") return sendResult(id, { resources: listResources() });
    if (method === "resources/templates/list") return sendResult(id, { resourceTemplates: listResourceTemplates() });
    if (method === "resources/read") {
      const res = readResource(params.uri);
      return res ? sendResult(id, { contents: [res] }) : sendError(id, -32602, `Resource not found: ${params.uri}`);
    }
    if (method === "completion/complete") return sendResult(id, completeReference(params.ref, params.argument));
    if (method === "prompts/list") return sendResult(id, { prompts: PROMPTS });
    if (method === "prompts/get") {
      const p = getPrompt(params.name, params.arguments || {});
      return p ? sendResult(id, p) : sendError(id, -32602, `Prompt not found: ${params.name}`);
    }
    if (id !== undefined) return sendError(id, -32601, `Method not found: ${method}`);
  } catch (err) {
    process.stderr.write(`[telegram-bot-api-mcp] handler error: ${err?.stack || err}\n`);
    if (id !== undefined) return sendError(id, -32603, err?.message || "Internal server error");
  }
}

function runSelfTest() {
  const { data: manifest, loadMs: bootMs } = loadManifest();
  if (getShardStats().loadedShards.join(",") !== "manifest") {
    console.error("FAIL cold boot loaded extra shards:", getShardStats());
    process.exit(1);
  }
  const globRes = executeTool("glob_telegram_source", { pattern: "docs/*.md" });
  if (getShardStats().loadedShards.length !== 1) {
    console.error("FAIL glob_telegram_source loaded heavy shard:", getShardStats());
    process.exit(1);
  }

  const checks = [
    ["resolve_telegram_topic", { topic: "rich message buttons pageBlockButtonRow rtl table" }],
    ["resolve_telegram_topic", { topic: "multi tenant bot factory sqlite aead webhook" }],
    ["resolve_telegram_topic", { topic: "flodwait 429 panel coalesc" }],
    ["query_telegram_docs", { topicId: "/telegram/rich-interactive-ui", query: "tg-button-row pageBlockButtonRow editMessageText style link" }],
    ["query_telegram_docs", { topicId: "/telegram/bot-factory-blueprint", query: "XChaCha20-Poly1305 keepAliveMaxTimeout aiosqlite" }],
    ["inspect_telegram_method", { name: "sendRichMessage" }],
    ["inspect_telegram_method", { name: "editMessageText" }],
    ["inspect_telegram_method", { name: "setMySettings" }],
    ["inspect_telegram_method", { name: "sendWidget" }],
    ["inspect_telegram_type", { name: "RichMessageButton" }],
    ["inspect_telegram_type", { name: "RichTextButton" }],
    ["inspect_telegram_type", { name: "InputRichBlockButtons" }],
    ["inspect_telegram_type", { name: "InputRichBlockTable" }],
    ["inspect_telegram_type", { name: "BotFullInfo" }],
    ["inspect_telegram_webapp", { query: "BottomButton" }],
    ["inspect_telegram_webapp", { query: "DeviceStorage" }],
    ["inspect_telegram_webapp", { query: "SafeAreaInset" }],
    ["find_telegram_symbol", { symbol: "pageBlockButtonRow", kind: "mtproto" }],
    ["find_telegram_symbol", { symbol: "pageBlockHeading1", kind: "mtproto" }],
    ["find_telegram_symbol", { symbol: "BOT_METHOD_INVALID", kind: "error" }],
    ["diff_telegram_versions", { version: "10.5" }],
    ["diff_telegram_versions", { version: "9.4" }],
    ["get_telegram_recipe", { name: "interactive-dashboard", category: "rich-ui" }],
    ["get_telegram_recipe", { name: "table-cell-button-card", category: "rich-ui" }],
    ["get_telegram_recipe", { name: "inline-text-buttons", category: "rich-ui" }],
    ["get_telegram_recipe", { name: "rust-bot-factory", category: "bot-factory" }],
    ["get_telegram_recipe", { name: "node-undici-async-scope", category: "bot-factory" }],
    ["lookup_telegram_spec", { kind: "heading-scale" }],
    ["lookup_telegram_spec", { kind: "button-type" }],
    ["lookup_telegram_spec", { kind: "mtproto-map", query: "Heading" }],
    ["lookup_telegram_spec", { kind: "limit", query: "Rich" }],
    ["validate_telegram_payload", { mode: "rich-html", html: '<h2>Overview</h2><table bordered compact><tr><th colspan="2" align="center">Header</th></tr></table><table bordered><tr><th align="center"><tg-button type="url" style="danger" url="https://t.me/example_bot">Open</tg-button></th></tr></table><tg-button-row align="center"><tg-button type="callback_data" style="success" data="act:start:1">Start</tg-button></tg-button-row>' }],
    ["validate_telegram_payload", { mode: "rich-ast", ast: { is_rtl: false, blocks: [{ type: "heading", size: 2, text: "Section" }, { type: "buttons", align: "center", buttons: [{ text: "OK", style: "primary", callback_data: "ok:1" }] }] } }],
    ["validate_telegram_payload", { mode: "widget-html", html: "<!doctype html><html><body><h1>Live Counter</h1><button onclick='TelegramWidget.sendData(\"inc\")'>+1</button></body></html>" }],
    ["validate_telegram_payload", { mode: "callback-data", data: "act:start:1" }],
    ["validate_telegram_payload", { mode: "utf16-offsets", text: "🚀 Hello world", needle: "Hello" }],
    ["validate_telegram_payload", { mode: "chat-id", chatId: "-1002476704383", queryId: "-1234567890" }],
    ["validate_telegram_payload", { mode: "stars-math", messages: 50000, paidRatePerSec: 1000, avgRttMs: 120 }],
    ["validate_telegram_payload", { mode: "factory-budget", memAvailableMb: 4096, rlimitNofile: 65536 }],
    ["grep_telegram_source", { pattern: "pageBlockButtonRow", path: "docs/" }],
    ["read_telegram_source", { file_path: "docs/rich_interactive_ui_and_buttons_cookbook.md", offset: 1, limit: 25 }],
    ["audit_telegram_code", { code: '<table border="1"><tg-button type="web_app" web_app_url="https://x.com" style="link">Bad</tg-button></table>', strict: true }],
    ["resolve_telegram_topic", { topic: "telegram serverless tgcloud kv cache tasks schedules" }],
    ["resolve_telegram_topic", { topic: "managed bots getManagedBotToken replaceManagedBotToken setMySettings" }],
    ["resolve_telegram_topic", { topic: "file_id token change copyMessage cache channel zero disk mtproto stream" }],
    ["query_telegram_docs", { topicId: "/telegram/serverless-and-edge", query: "tgcloud kv cache tasks.enqueue schedules foreign keys" }],
    ["query_telegram_docs", { topicId: "/telegram/bot-management-and-ai-platform", query: "getManagedBotToken replaceManagedBotToken sendRichMessageDraft can_stop" }],
    ["query_telegram_docs", { topicId: "/telegram/media-caching-and-file-id-lifecycle", query: "file_id token revoke different bot copyMessage shared cache channel" }],
    ["query_telegram_docs", { topicId: "/telegram/zero-disk-media-streaming", query: "upload.getFile 512 KiB FILE_MIGRATE exportAuthorization FILE_REFERENCE_EXPIRED" }],
    ["get_telegram_recipe", { name: "tgcloud", category: "serverless" }],
    ["get_telegram_recipe", { name: "zero-disk-mtproto", category: "media-streaming" }],
    ["get_telegram_recipe", { name: "shared-cache-channel", category: "media-streaming" }],
    ["lookup_telegram_spec", { kind: "serverless-sdk" }],
    ["lookup_telegram_spec", { kind: "media-limits" }],
    ["validate_telegram_payload", { mode: "mtproto-range", totalSize: 10485760, rangeHeader: "bytes=524288-1048575" }],
    ["validate_telegram_payload", { mode: "tgcloud-config", kvKey: "state:12345", kvValue: { step: "confirm" }, kvTtl: 3600, taskDelay: 300 }],
    ["resolve_telegram_topic", { topic: "mtproto qr login exportLoginToken importLoginToken phone e164 samsung s24 srp" }],
    ["resolve_telegram_topic", { topic: "group call voice chat rtmp assistant unbanChatMember CHANNEL_PRIVATE" }],
    ["resolve_telegram_topic", { topic: "telegram login oidc pkce jwks gateway api otp webhook hmac" }],
    ["resolve_telegram_topic", { topic: "deep link stickers webm tgs custom emoji starref affiliate test dc" }],
    ["resolve_telegram_topic", { topic: "sender_chat 777000 1087968824 136817688 migrate_to_chat_id chat_member" }],
    ["query_telegram_docs", { topicId: "/telegram/mtproto-session-auth", query: "Samsung Galaxy S24 AUTH_KEY_DUPLICATED MigrateTo importLoginToken 077" }],
    ["query_telegram_docs", { topicId: "/telegram/group-calls-and-rtmp", query: "Stream Mode getGroupCallStreamRtmpUrl unbanChatMember CHANNEL_PRIVATE" }],
    ["query_telegram_docs", { topicId: "/telegram/login-oidc-and-gateway", query: "oauth.telegram.org COOP same-origin-allow-popups gatewayapi ttl 30 3600" }],
    ["query_telegram_docs", { topicId: "/telegram/deep-links-stickers-affiliates", query: "t.me reserved subdomains TGS 64 KB WEBM 256 KB StarRef 24h" }],
    ["query_telegram_docs", { topicId: "/telegram/system-ids-and-member-lifecycle", query: "777000 1087968824 136817688 sender_chat restricted is_member migrate_to_chat_id" }],
    ["get_telegram_recipe", { name: "qr-login", category: "mtproto-auth" }],
    ["get_telegram_recipe", { name: "worldwide-e164", category: "mtproto-auth" }],
    ["get_telegram_recipe", { name: "oidc", category: "web-auth-gateway" }],
    ["get_telegram_recipe", { name: "gateway-api", category: "web-auth-gateway" }],
    ["lookup_telegram_spec", { kind: "auth-flows" }],
    ["lookup_telegram_spec", { kind: "deep-links" }],
    ["lookup_telegram_spec", { kind: "system-ids-stickers" }],
    ["validate_telegram_payload", { mode: "phone-e164", phone: "07701234567" }],
    ["validate_telegram_payload", { mode: "deep-link", url: "https://t.me/example_bot?start=ref_abc_123" }],
    ["resolve_telegram_topic", { topic: "meta factory of factories 3 tier hierarchical control plane white label saas" }],
    ["resolve_telegram_topic", { topic: "meta factory live provisioning branding snapshot cloudflare custom hostnames" }],
    ["resolve_telegram_topic", { topic: "meta factory non-transitive rbac smart renewal kill switch tombstone offboarding" }],
    ["resolve_telegram_topic", { topic: "meta factory vacuum into litestream kek dek key rotation fleet telemetry" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-architecture", query: "control plane per-bot sqlite 6-dimension isolation Managed Bots cell sharding" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-provisioning", query: "live provisioning Arc BrandingSnapshot Cloudflare custom hostnames AddrInUse" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-governance", query: "non-transitive RBAC smart renewal music_allowed noisy neighbor tombstone offboarding" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-observability", query: "VACUUM INTO Litestream KEK DEK key rotation telemetry isolation watchdog" }],
    ["get_telegram_recipe", { name: "three-tier", category: "meta-factory" }],
    ["get_telegram_recipe", { name: "hierarchical-rbac", category: "meta-factory" }],
    ["get_telegram_recipe", { name: "live-tenant-provisioning", category: "meta-factory" }],
    ["get_telegram_recipe", { name: "online-tenant-backup", category: "meta-factory" }],
    ["lookup_telegram_spec", { kind: "meta-factory-specs" }],
    ["validate_telegram_payload", { mode: "meta-factory-capacity", factories: 100, botsPerFactory: 200, memAvailableMb: 4096 }],
    ["resolve_telegram_topic", { topic: "four layer subscription isolation factory_subscription_channels_scoped token_scope_hash paid subscriptions" }],
    ["resolve_telegram_topic", { topic: "factory owner sovereignty IDOR transfer_tenant_owner transfer_paid_subscription_developer cache key poisoning" }],
    ["resolve_telegram_topic", { topic: "subscription lifecycle state machine grace period reminder smart renewal parent factory token" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-four-layer-subscriptions", query: "UNIQUE factory_id chat_id token_scope_hash payment_ledger" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-owner-sovereignty", query: "is_scoped_factory_owner IDOR list_owned_for_factory transfer_tenant_owner" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-subscription-lifecycle", query: "72h grace period reminder_sent_at DeductPaidOutcome resolve_factory_subscription_context" }],
    ["get_telegram_recipe", { name: "four-layer-force-sub", category: "meta-factory" }],
    ["get_telegram_recipe", { name: "owner-transfer", category: "meta-factory" }],
    ["get_telegram_recipe", { name: "five-state-subscription", category: "meta-factory" }],
    ["lookup_telegram_spec", { kind: "subscription-isolation" }],
    ["validate_telegram_payload", { mode: "subscription-isolation", callerFactoryId: "acme", targetFactoryId: "acme", callerUserId: 1001, factoryOwnerId: 1001, action: "manage-paid", expiresAt: 1800000000, now: 1800050000, durableMusicAllowed: true, renewSeconds: 2592000 }],
    ["resolve_telegram_topic", { topic: "multi-factory subscription expiry notifications dunning T-24h 72h grace 403 blocked parent factory token" }],
    ["resolve_telegram_topic", { topic: "10-day inactive free bot reclamation Day 8 Day 9 60s RAM throttle idx_factory_tenants_idle anti-race" }],
    ["resolve_telegram_topic", { topic: "ResourceGovernor dual-lane MemAvailable LRU webhook activation fencing negative token hash edit_fingerprint orphan reconciler" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-notifications-dunning", query: "resolve_factory_subscription_context 403 blocked outbox finalize_expired_grace_subscription_state" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-idle-reclamation", query: "record_command_activity_mem flush_tenant_command_activity_batch Day 8 Day 9 Day 10 anti-race" }],
    ["query_telegram_docs", { topicId: "/telegram/meta-factory-runtime-supervisors", query: "ResourceGovernor MemAvailable FACTORY_ACTIVATION_TIMES NEGATIVE_TOKEN_HASH_CACHE edit_fingerprint" }],
    ["get_telegram_recipe", { name: "parent-token-dunning", category: "meta-factory" }],
    ["get_telegram_recipe", { name: "ten-day-idle", category: "meta-factory" }],
    ["get_telegram_recipe", { name: "dual-lane-governor", category: "meta-factory" }],
    ["lookup_telegram_spec", { kind: "reclamation-and-alerts" }],
    ["validate_telegram_payload", { mode: "idle-reclamation", factoryId: "acme", senderTokenScope: "parent-factory", lastActivityAt: 1800000000, now: 1800700000, currentWarnStage: 0, isPaid: false }],
    ["resolve_telegram_topic", { topic: "FSM finite state machine pagination 64-byte callback_data Forum Topics message_thread_id sendPaidMedia" }],
    ["resolve_telegram_topic", { topic: "group protection anti-raid anti-flood mass-ban guard until_date 30s only_if_banned use_independent_chat_permissions deleteMessages 100" }],
    ["resolve_telegram_topic", { topic: "Bot API error taxonomy 409 Conflict migrate_to_chat_id 4096 HTML split SIGTERM drain Type=notify Telegram Test DC" }],
    ["query_telegram_docs", { topicId: "/telegram/fsm-pagination-interactive-flows", query: "FsmKey event serialization 64-byte callback pagination message_thread_id sendPaidMedia 25000" }],
    ["query_telegram_docs", { topicId: "/telegram/group-protection-and-moderation", query: "until_date 30s only_if_banned use_independent_chat_permissions promoteChatMember deleteMessages 100 Night Mode" }],
    ["query_telegram_docs", { topicId: "/telegram/lifecycle-migration-testing-deploy", query: "allowed_updates chat_member 409 Conflict migrate_to_chat_id 4096 HTML split SIGTERM Type=notify" }],
    ["get_telegram_recipe", { name: "fsm-and-stateless-pagination", category: "buttons" }],
    ["get_telegram_recipe", { name: "safe-moderation-and-antiraid", category: "security-edge" }],
    ["get_telegram_recipe", { name: "html-safe-4096-splitter", category: "rich-ui" }],
    ["lookup_telegram_spec", { kind: "group-moderation-and-errors" }],
    ["validate_telegram_payload", { mode: "moderation-and-fsm", now: 1800000000, untilDate: 1800000060, unbanOnlyIfBanned: true, independentPermissions: true, deleteMessageIdsCount: 80, fsmKey: "factory:bot:chat:user", paidMediaStarCount: 500, paidMediaCount: 4, subscriptionPeriod: 2592000, subscriptionStars: 500, requestUsersMaxQuantity: 1, startToken: "claim_Abc123_XYZ" }],
    ["resolve_telegram_topic", { topic: "admin pre-onboarding installer_id vs owner_id CWE-863 KeyboardButtonRequestUsers UsersShared subscription_period 2592000 BusinessBotRights" }],
    ["query_telegram_docs", { topicId: "/telegram/preonboarding-ownership-business-stars", query: "installer_id owner_id CWE-863 KeyboardButtonRequestUsers UsersShared subscription_period 2592000 BusinessBotRights" }],
    ["get_telegram_recipe", { name: "admin-preonboarding-and-owner-only-queries", category: "meta-factory" }],
    ["get_telegram_recipe", { name: "stars-recurring-subscription-and-business", category: "payments-stars" }],
    ["validate_telegram_payload", { mode: "subscription-isolation", sql: "SELECT tenant_id FROM factory_tenants WHERE owner_id = ?1 AND factory_id = ?2" }],
    ["get_telegram_evidence", {}]
  ];

  let passed = 0;
  for (const [tool, arg] of checks) {
    const res = executeTool(tool, arg);
    if (res.isError || !(res.content?.[0]?.text || "").length) {
      console.error(`FAIL ${tool}:`, res.content?.[0]?.text);
      process.exit(1);
    }
    passed++;
  }
  console.log(JSON.stringify({
    ok: true,
    version: SERVER_INFO.version,
    bootMs,
    shardTelemetry: getShardStats(),
    botApiVersion: manifest.meta.botApiVersion,
    stats: manifest.meta.verifiedStats,
    checksPassed: passed,
    globChars: (globRes.content?.[0]?.text || "").length
  }, null, 2));
}

function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === "--self-test") return runSelfTest();
  if (argv[0] === "--cli") {
    const tool = argv[1];
    const rawArgs = argv[2] ? JSON.parse(argv[2]) : {};
    if (!tool || tool === "--list") {
      console.log(JSON.stringify(TOOL_DEFINITIONS.map((t) => ({ name: t.name, title: t.title })), null, 2));
      return;
    }
    const res = executeTool(tool, rawArgs);
    console.log(res.content?.[0]?.text || "");
    process.exit(res.isError ? 1 : 0);
  }

  loadManifest();
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try { handleRequest(JSON.parse(trimmed)); } catch (err) { sendError(null, -32700, "Parse error", err?.message); }
  });
}

main();
