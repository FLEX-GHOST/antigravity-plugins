import {
  loadManifest, loadDocsShard, loadApiSchemaShard, loadRecipesShard, loadSpecsShard, getVirtualFile, getShardStats
} from "./vault.mjs";
import { formatMethodInspection, formatTypeInspection } from "./formatters.mjs";

export const PROMPTS = [
  {
    name: "build-rich-message-ui",
    description: "Build an interactive single-message Telegram Rich UI (RTL/LTR table, blockquote, <details>, footer, <tg-button-row> + inline <p><tg-button>, custom emojis, live editMessageText).",
    arguments: [{ name: "language", description: "rust | go | python | typescript | html | json", required: false }]
  },
  {
    name: "build-bot-factory",
    description: "Design and implement a hyperscale multi-tenant Telegram Bot Factory with 6-dimension sovereign isolation, 0-RTT webhooks, AEAD vault, and bounded SQLite working sets.",
    arguments: [{ name: "language", description: "rust | go | python | typescript", required: true }]
  },
  {
    name: "inspect-bot-api-schema",
    description: "Inspect verbatim official Bot API 10.5 method parameters or type fields directly from core.telegram.org/bots/api.",
    arguments: [{ name: "name", description: "Method or Type name (e.g. sendRichMessage, RichMessageButton, editMessageText, setMySettings)", required: true }]
  },
  {
    name: "debug-floodwait-429",
    description: "Eliminate FloodWait 429 stalls, implement zero-synthetic-cap reactive 429 + 0ms panel coalescing + #636 callback unlock + keep-alive <= 55s.",
    arguments: [{ name: "language", description: "rust | go | python | typescript", required: false }]
  },
  {
    name: "implement-stars-payments",
    description: "Implement atomic idempotent Telegram Stars (XTR) invoices, <10s pre_checkout_query SLA, successful_payment ledger, and refundStarPayment.",
    arguments: [{ name: "language", description: "rust | go | python | typescript", required: false }]
  },
  {
    name: "implement-miniapp-auth",
    description: "Implement server-side Mini App initData HMAC-SHA256 or zero-token third-party Ed25519 signature verification with unpadded base64url.",
    arguments: [{ name: "mode", description: "hmac | ed25519", required: true }]
  },
  {
    name: "implement-widget-mini-html",
    description: "Build a Bot API 10.4 Layer 233 Mini-HTML widget validated against 4KB RFC 1950 zlib-9 & 32KB UTF-8 zero-network sandbox rules.",
    arguments: [{ name: "shared", description: "true | false", required: false }]
  },
  {
    name: "build-telegram-serverless",
    description: "Build a native Telegram Serverless (`tgcloud`) bot + Mini App with SQLite Drizzle DSL, `cache`/`kv`, `tasks.enqueue`, cron `schedules`, and verified `endpoints/` (or external Cloudflare Workers edge webhook).",
    arguments: [{ name: "mode", description: "tgcloud | edge-worker", required: false }]
  },
  {
    name: "build-zero-disk-media-stream",
    description: "Architect zero-disk Telegram media caching & streaming: `file_id` token-rotation isolation, Shared Cache Channel + `copyMessage`, and loopback HTTP 206 Range streaming over MTProto `upload.getFile` (512 KiB, `FILE_MIGRATE`, `FILE_REFERENCE_EXPIRED`).",
    arguments: [{ name: "language", description: "rust | go | python | typescript", required: false }]
  },
  {
    name: "build-mtproto-session-auth",
    description: "Build production MTProto assistant/user session management: stable Samsung S24 initConnection, QR Login with DC MigrateTo + importLoginToken + SRP-6a 2FA, worldwide local trunk-0 E.164 phone normalization, SentCodePaymentRequired/FirebaseSms handling, and Group Call / Voice Assistant ban auto-recovery.",
    arguments: [{ name: "language", description: "rust | go | python | typescript", required: false }]
  },
  {
    name: "implement-telegram-login-gateway",
    description: "Implement official 'Log In With Telegram' OpenID Connect (PKCE S256 + JWKS + COOP popup fix + EdDSA scope rule) and Official Telegram Gateway API OTP delivery ($0.01/code, 30-3600s TTL refund, webhook HMAC verification).",
    arguments: [{ name: "mode", description: "oidc | gateway | both", required: false }]
  },
  {
    name: "build-meta-factory-platform",
    description: "Architect and implement a complete 3-Tier Telegram Meta-Factory ('Factory of Factories') white-label SaaS platform: Control-Plane + Per-Bot SQLite WAL Data-Plane, 6-dimension isolation, non-transitive RBAC, live tenant provisioning, Cloudflare Custom Hostnames / Mini Apps, smart renewal entitlement retention, GDPR tombstone offboarding, VACUUM INTO backups & KEK/DEK key rotation.",
    arguments: [{ name: "language", description: "rust | go | python | typescript", required: false }]
  },
  {
    name: "audit-subscription-isolation",
    description: "Audit and verify 4-Layer Subscription & Ownership Isolation across a 3-Tier Meta-Factory (Factory B2B plans, Per-Factory Force-Sub channels, Per-User Per-Bot paid subscriptions with 72h grace & smart renewal retention, atomic dual-table ownership transfer, parent-factory-token alerts, and IDOR/cache-poisoning defense).",
    arguments: [{ name: "target", description: "Target directory or handler", required: false }]
  },
  {
    name: "design-idle-reclamation-and-alerts",
    description: "Design multi-factory subscription dunning alerts (T-24h / 72h grace / final expiry + Layer 1 B2B expiry + terminal 403 classification), 10-day inactive free-bot reclamation (Day 8/9/10 + 60s RAM throttle + keyset index + 4-step anti-race + parent-factory-token routing), and runtime supervisors (dual-lane ResourceGovernor, MemAvailable LRU, webhook fencing).",
    arguments: [{ name: "language", description: "rust | go | python | typescript", required: false }]
  },
  {
    name: "build-group-moderation-and-fsm",
    description: "Build production Telegram group protection (anti-flood, anti-raid, mass-ban guard, Night Mode, homoglyph filters, banChatMember/unbanChatMember/restrictChatMember/deleteMessages traps), multi-tenant FSM wizards, stateless pagination, Forum Topics, error recovery (400/401/403/409/429), and zero-downtime SIGTERM deployment.",
    arguments: [{ name: "language", description: "rust | go | python | typescript", required: false }]
  },
  {
    name: "audit-telegram-bot",
    description: "Run 139-rule offline Telegram Bot API, Installer-vs-Owner Sovereignty, Pre-Onboarding, FSM/Group Moderation, Error Recovery, 3-Tier Meta-Factory, 4-Layer Subscription Isolation, Idle Free-Bot Reclamation, Runtime Supervisors, Serverless, MTProto Auth, OIDC/Gateway, Media Streaming & Bot Factory security, FloodWait, and Rich HTML audit.",
    arguments: [{ name: "target", description: "Target directory or file", required: false }]
  }
];

export const RESOURCE_TEMPLATES = [
  { uriTemplate: "telegram://topic/{topicId}", name: "Telegram Architecture Bible", description: "Read any of 68 canonical /telegram/* reference bibles (58 engineering + 10 official Telegram docs).", mimeType: "text/markdown" },
  { uriTemplate: "telegram://method/{name}", name: "Official Bot API 10.5 Method Schema", description: "Verbatim official method parameters & return type from core.telegram.org/bots/api.", mimeType: "text/markdown" },
  { uriTemplate: "telegram://type/{name}", name: "Official Bot API 10.5 Type Schema", description: "Verbatim official type fields & union members from core.telegram.org/bots/api.", mimeType: "text/markdown" },
  { uriTemplate: "telegram://recipe/{category}/{name}", name: "Telegram Production Recipe JSON", description: "Copy-paste production code & payloads across 14 domains.", mimeType: "application/json" },
  { uriTemplate: "telegram://spec/{kind}/{query}", name: "Telegram Spec Table Query", description: "Direct lookup for group-moderation-and-errors, reclamation-and-alerts, subscription-isolation, meta-factory-specs, rich-block, rich-text, heading-scale, button-type, update-type, serverless-sdk, media-limits, auth-flows, deep-links, system-ids-stickers, limit, error-code, or mtproto-map.", mimeType: "application/json" },
  { uriTemplate: "telegram://file/{filePath}", name: "Telegram Virtual Vault File", description: "Read any virtual doc or script file directly.", mimeType: "text/plain" }
];

export function listResources() {
  const { data } = loadManifest();
  return [
    {
      uri: "telegram://index",
      name: "Telegram Bot API 10.5 6-Shard Vault Index",
      description: "Verified Bot API 10.5 counts (194 methods, 426 types, 67 bibles, 59 recipes, 130 audit rules), 6-shard Brotli-11 SHA-256 checksums, and topic catalog.",
      mimeType: "application/json"
    },
    ...data.topics.map((t) => ({
      uri: `telegram://topic${t.id}`,
      name: t.title,
      description: t.summary,
      mimeType: "text/markdown"
    }))
  ];
}

export function listResourceTemplates() {
  return RESOURCE_TEMPLATES;
}

export function readResource(uri) {
  const { data } = loadManifest();
  if (uri === "telegram://index") {
    return { uri, mimeType: "application/json", text: JSON.stringify({ meta: data.meta, runtimeShards: getShardStats(), topics: data.topics }, null, 2) };
  }
  if (uri.startsWith("telegram://topic/")) {
    const raw = uri.slice("telegram://topic".length);
    const topicId = raw.startsWith("/telegram/") ? raw : `/telegram/${raw.replace(/^\/+/, "")}`;
    const matched = loadDocsShard().data.chunks.filter((c) => c.topicId === topicId);
    if (!matched.length) return null;
    return { uri, mimeType: "text/markdown", text: matched.map((c) => c.content).join("\n\n---\n\n") };
  }
  if (uri.startsWith("telegram://method/")) {
    const nm = decodeURIComponent(uri.slice("telegram://method/".length));
    const api = loadApiSchemaShard().data;
    const hit = api.methods?.[nm] || Object.values(api.methods || {}).find((m) => m.name.toLowerCase() === nm.toLowerCase());
    if (!hit) return null;
    return { uri, mimeType: "text/markdown", text: formatMethodInspection({ botApiVersion: data.meta.botApiVersion, query: nm, results: [hit] }) };
  }
  if (uri.startsWith("telegram://type/")) {
    const nm = decodeURIComponent(uri.slice("telegram://type/".length));
    const api = loadApiSchemaShard().data;
    const hit = api.types?.[nm] || Object.values(api.types || {}).find((t) => t.name.toLowerCase() === nm.toLowerCase());
    if (!hit) return null;
    return { uri, mimeType: "text/markdown", text: formatTypeInspection({ botApiVersion: data.meta.botApiVersion, query: nm, results: [hit] }) };
  }
  if (uri.startsWith("telegram://recipe/")) {
    const [cat, ...rest] = uri.slice("telegram://recipe/".length).split("/");
    const name = decodeURIComponent(rest.join("/")).toLowerCase();
    const recs = Object.values(loadRecipesShard().data.recipes || {});
    const hit = recs.find((r) => r.category === cat && r.name.toLowerCase() === name) || recs.find((r) => r.name.toLowerCase() === name);
    if (!hit) return null;
    return { uri, mimeType: "application/json", text: JSON.stringify(hit, null, 2) };
  }
  if (uri.startsWith("telegram://spec/")) {
    const [kind, ...rest] = uri.slice("telegram://spec/".length).split("/");
    const q = decodeURIComponent(rest.join("/")).toLowerCase();
    const sp = loadSpecsShard().data;
    const map = { "group-moderation-and-errors": sp.groupModerationAndErrors, "reclamation-and-alerts": sp.reclamationAndAlerts, "subscription-isolation": sp.subscriptionIsolation, "meta-factory-specs": sp.metaFactorySpecs, "rich-block": sp.richBlocks, "rich-text": sp.richTexts, "rich-html-tag": sp.richHtmlTags, "heading-scale": sp.headingScale, "button-type": sp.buttonTypes, "update-type": sp.updateTypes, "serverless-sdk": sp.serverlessSdk, "media-limits": sp.mediaLimits, "auth-flows": sp.authFlows, "deep-links": sp.deepLinks, "system-ids-stickers": sp.systemIdsStickers, limit: sp.limits, "error-code": sp.errorCodes, "mtproto-map": sp.mtprotoMap };
    const arr = map[kind];
    if (!arr) return null;
    const rows = q ? arr.filter((r) => JSON.stringify(r).toLowerCase().includes(q)) : arr;
    return { uri, mimeType: "application/json", text: JSON.stringify({ kind, query: q, results: rows.slice(0, 40) }, null, 2) };
  }
  if (uri.startsWith("telegram://file/")) {
    const f = getVirtualFile(decodeURIComponent(uri.slice("telegram://file/".length)));
    if (!f) return null;
    return { uri, mimeType: "text/plain", text: f.content };
  }
  return null;
}

export function completeReference(_ref = {}, argument = {}) {
  const argName = String(argument.name || "");
  const prefix = String(argument.value || "").toLowerCase();
  const pick = (arr) => {
    const vals = arr.filter((v) => v.toLowerCase().startsWith(prefix)).slice(0, 20);
    return { completion: { values: vals, total: vals.length, hasMore: false } };
  };
  if (argName === "language") return pick(["rust", "go", "python", "typescript", "html", "json", "nginx", "sql"]);
  if (argName === "mode") return pick(["moderation-and-fsm", "idle-reclamation", "subscription-isolation", "meta-factory-capacity", "rich-html", "rich-ast", "widget-html", "callback-data", "utf16-offsets", "chat-id", "stars-math", "factory-budget", "mtproto-range", "tgcloud-config", "phone-e164", "deep-link", "hmac", "ed25519", "tgcloud", "edge-worker", "oidc", "gateway", "both"]);
  if (argName === "kind") return pick(["group-moderation-and-errors", "reclamation-and-alerts", "subscription-isolation", "meta-factory-specs", "rich-block", "rich-text", "rich-html-tag", "heading-scale", "button-type", "update-type", "serverless-sdk", "media-limits", "auth-flows", "deep-links", "system-ids-stickers", "limit", "error-code", "mtproto-map"]);
  if (argName === "category") return pick(["meta-factory", "rich-ui", "buttons", "widgets", "serverless", "media-streaming", "mtproto-auth", "web-auth-gateway", "floodwait", "bot-factory", "payments-stars", "mini-apps", "local-bot-api", "security-edge"]);
  if (argName === "topicId") return pick(loadManifest().data.topics.map((t) => t.id.replace(/^\/telegram\//, "")));
  if (argName === "name") return pick(["sendRichMessage", "editMessageText", "sendRichMessageDraft", "sendWidget", "setMySettings", "RichMessageButton", "RichTextButton", "InputRichBlockButtons", "InputRichBlockTable", "BotFullInfo", "InlineKeyboardButton", "EphemeralMessageParameters"]);
  return { completion: { values: [], total: 0, hasMore: false } };
}

export function getPrompt(name, args = {}) {
  if (name === "build-rich-message-ui") {
    return { description: "Build interactive Rich Message UI with headings h1-h6, tables, in-message buttons & live updates", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/rich-interactive-ui", query="h1 h6 table tg-button-row textButton pageBlockButtonRow editMessageText"), lookup_telegram_spec(kind="heading-scale"), get_telegram_recipe(name="interactive-dashboard", category="rich-ui"), and validate_telegram_payload(mode="rich-html", html=...) before emitting final ${args.language || "HTML/JSON"} code.` } }] };
  }
  if (name === "build-bot-factory") {
    return { description: `Build hyperscale multi-tenant Bot Factory in ${args.language || "Rust"}`, messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/bot-factory-blueprint", query="${args.language || "rust"} isolation sqlite aead webhook"), get_telegram_recipe(name="${args.language || "rust"}", category="bot-factory"), and validate_telegram_payload(mode="factory-budget").` } }] };
  }
  if (name === "inspect-bot-api-schema") {
    return { description: `Inspect official Bot API 10.5 schema for ${args.name}`, messages: [{ role: "user", content: { type: "text", text: `Call inspect_telegram_method(name="${args.name}") and inspect_telegram_type(name="${args.name}") to retrieve exact verbatim official Bot API 10.5 fields without guesswork.` } }] };
  }
  if (name === "debug-floodwait-429") {
    return { description: "Design zero-synthetic-cap FloodWait & 0ms panel coalescing", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/reactive-429-and-panel-coalescing", query="zero synthetic cap PANEL_LAST_HASH 636 keepalive") and get_telegram_recipe(name="coalesce", category="floodwait").` } }] };
  }
  if (name === "implement-stars-payments") {
    return { description: "Implement atomic Telegram Stars (XTR) payments", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/stars-payments-idempotency", query="XTR pre_checkout_query successful_payment refundStarPayment") and inspect_telegram_method(name="sendInvoice").` } }] };
  }
  if (name === "implement-miniapp-auth") {
    return { description: `Implement Mini App ${args.mode || "ed25519"} verification`, messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/mini-apps-ed25519-auth", query="${args.mode || "ed25519"} signature unpadded base64url WebAppData") and get_telegram_recipe(name="${args.mode || "ed25519"}", category="mini-apps").` } }] };
  }
  if (name === "implement-widget-mini-html") {
    return { description: "Build & validate Bot API 10.4 Layer 233 Mini-HTML widget", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/widgets-mini-html", query="sendWidget zlib 4KB 32KB chat_data public_data") and validate_telegram_payload(mode="widget-html", html=...).` } }] };
  }
  if (name === "build-telegram-serverless") {
    return { description: "Build Telegram Serverless (tgcloud) or external Edge Webhook bot", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/serverless-and-edge", query="tgcloud schema kv cache tasks schedules endpoints waitUntil"), lookup_telegram_spec(kind="serverless-sdk"), get_telegram_recipe(name="tgcloud", category="serverless"), and validate_telegram_payload(mode="tgcloud-config", code=...).` } }] };
  }
  if (name === "build-zero-disk-media-stream") {
    return { description: "Build zero-disk Telegram media caching & HTTP 206 MTProto streaming", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/zero-disk-media-streaming", query="upload.getFile 512 KiB FILE_MIGRATE FILE_REFERENCE_EXPIRED HTTP 206"), query_telegram_docs(topicId="/telegram/media-caching-and-file-id-lifecycle", query="file_id token change copyMessage shared cache channel"), get_telegram_recipe(name="zero-disk", category="media-streaming"), and validate_telegram_payload(mode="mtproto-range", totalSize=10485760, rangeHeader="bytes=0-65535").` } }] };
  }
  if (name === "build-mtproto-session-auth") {
    return { description: "Build MTProto session auth (QR + Phone E.164 + SRP 2FA + S24 initConnection + Voice Ban Recovery)", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/mtproto-session-auth", query="initConnection Samsung Galaxy S24 QR Login MigrateTo importLoginToken SRP-6a phone normalization"), query_telegram_docs(topicId="/telegram/group-calls-and-rtmp", query="getChatMember unbanChatMember CHANNEL_PRIVATE rtmp"), get_telegram_recipe(name="qr-login", category="mtproto-auth"), and validate_telegram_payload(mode="phone-e164", phone="07701234567").` } }] };
  }
  if (name === "implement-telegram-login-gateway") {
    return { description: "Implement official Telegram Login OIDC + Telegram Gateway API OTP", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/login-oidc-and-gateway", query="oauth.telegram.org PKCE JWKS COOP same-origin-allow-popups EdDSA gatewayapi ttl webhook HMAC"), lookup_telegram_spec(kind="auth-flows"), and get_telegram_recipe(name="oidc", category="web-auth-gateway").` } }] };
  }
  if (name === "build-meta-factory-platform") {
    return { description: `Build complete 3-Tier Meta-Factory ('Factory of Factories') SaaS in ${args.language || "Rust"}`, messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/meta-factory-architecture", query="3-tier control plane per-bot sqlite 6-dimension isolation"), query_telegram_docs(topicId="/telegram/meta-factory-provisioning", query="live provisioning BrandingSnapshot Cloudflare custom hostnames MiniApp"), query_telegram_docs(topicId="/telegram/meta-factory-governance", query="non-transitive RBAC smart renewal kill-switch tombstone offboarding"), lookup_telegram_spec(kind="meta-factory-specs"), get_telegram_recipe(name="three-tier", category="meta-factory"), and validate_telegram_payload(mode="meta-factory-capacity", factories=100, botsPerFactory=200, memAvailableMb=4096).` } }] };
  }
  if (name === "audit-subscription-isolation") {
    return { description: "Audit 4-Layer Subscription & Ownership Isolation across a 3-Tier Meta-Factory", messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/meta-factory-four-layer-subscriptions", query="factory_subscription_channels_scoped token_scope_hash factory_paid_subscriptions"), query_telegram_docs(topicId="/telegram/meta-factory-owner-sovereignty", query="is_scoped_factory_owner IDOR transfer_tenant_owner cache key"), lookup_telegram_spec(kind="subscription-isolation"), validate_telegram_payload(mode="subscription-isolation", callerFactoryId="acme", targetFactoryId="nova", callerUserId=1001, action="manage-paid"), and audit_telegram_code(code=..., strict=true) on ${args.target || "the target codebase"}.` } }] };
  }
  if (name === "design-idle-reclamation-and-alerts") {
    return { description: `Design multi-factory subscription alerts, 10-day free-bot reclamation & runtime supervisors in ${args.language || "Rust"}`, messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/meta-factory-notifications-dunning", query="T-24h 72h grace parent factory token 403 outbox"), query_telegram_docs(topicId="/telegram/meta-factory-idle-reclamation", query="10-day Day 8 Day 9 60s throttle idx_factory_tenants_idle anti-race"), query_telegram_docs(topicId="/telegram/meta-factory-runtime-supervisors", query="ResourceGovernor MemAvailable LRU activation fencing negative token hash edit_fingerprint"), lookup_telegram_spec(kind="reclamation-and-alerts"), and validate_telegram_payload(mode="idle-reclamation", lastActivityAt=..., now=...).` } }] };
  }
  if (name === "build-group-moderation-and-fsm") {
    return { description: `Build Telegram group protection, FSM wizards, error recovery & zero-downtime deploy in ${args.language || "Rust"}`, messages: [{ role: "user", content: { type: "text", text: `Call query_telegram_docs(topicId="/telegram/group-protection-and-moderation", query="until_date 30s only_if_banned use_independent_chat_permissions promoteChatMember deleteMessages 100 anti-raid"), query_telegram_docs(topicId="/telegram/fsm-pagination-interactive-flows", query="FSM composite key event serialization 64-byte callback pagination message_thread_id sendPaidMedia"), query_telegram_docs(topicId="/telegram/lifecycle-migration-testing-deploy", query="allowed_updates 409 Conflict migrate_to_chat_id 4096 HTML split SIGTERM drain Telegram Test DC"), lookup_telegram_spec(kind="group-moderation-and-errors"), and validate_telegram_payload(mode="moderation-and-fsm", ...).` } }] };
  }
  if (name === "audit-telegram-bot") {
    return { description: "Audit Telegram codebase against all 135 production rules", messages: [{ role: "user", content: { type: "text", text: `Audit ${args.target || "the target bot"} via audit_telegram_code(code=..., strict=true) and scripts/tg_audit.py --strict.` } }] };
  }
  return null;
}
