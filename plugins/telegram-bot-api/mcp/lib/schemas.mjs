const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const FMT = {
  type: "string",
  enum: ["markdown", "json"],
  description: "Output format: 'markdown' (default, rich editorial tables/code) or 'json' (machine-readable structuredContent)."
};

export const TOOL_DEFINITIONS = [
  {
    name: "resolve_telegram_topic",
    title: "Resolve Telegram Bot API & Architecture Topic ID",
    description: "Step 1: Resolve any Telegram Bot API 7.x–10.5, Telegram Serverless (`tgcloud`), Managed Bots, Media Caching & Zero-Disk MTProto Streaming, MTProto Session/QR/Phone Auth (`initConnection`, SRP-6a, Passkeys), Group Calls & RTMP Streams, Telegram Login OIDC & Gateway API, Deep Links/Stickers/StarRef/Test Env, Special System IDs (`777000`/`1087968824`/`136817688`) & `ChatMember` Lifecycle, Rich Messages, Widgets, Stars, Mini Apps, FloodWait/429, or Multi-Tenant Bot Factory request across 54 canonical `/telegram/*` bibles using 4-Plane Hybrid RRF.",
    inputSchema: {
      type: "object",
      properties: { topic: { type: "string" }, query: { type: "string" } },
      required: ["topic"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "query_telegram_docs",
    title: "Query Official Telegram Bot API 10.5 & Production Architecture Docs",
    description: "Step 2: Fetch token-budgeted (default 6000, max 16000) 4-Plane Hybrid RRF sections with automatic cross-referenced official Bot API methods, types, and production recipes across 54 canonical bibles (44 engineering bibles + 10 verbatim official Telegram docs: Serverless, Widgets, WebApps, Webhooks, Stars, Features, QR/Auth/SRP/Links, Telegram Login OIDC, Gateway API, Group Calls/Stickers/StarRef).",
    inputSchema: {
      type: "object",
      properties: {
        topicId: { type: "string" },
        query: { type: "string" },
        language: { type: "string", enum: ["all", "rust", "go", "python", "typescript", "html", "json", "nginx", "sql"] },
        maxTokens: { type: "integer", minimum: 400, maximum: 16000 },
        format: FMT
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "inspect_telegram_method",
    title: "Inspect Verbatim Official Bot API 10.5 Method Schema (194 Methods)",
    description: "Zero-guesswork lookup of any of the 194 official Telegram Bot API 10.5 methods parsed verbatim from core.telegram.org/bots/api: exact parameter names, wire types, required flags, descriptions, return type, and official anchor.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Method name or search prefix (e.g. 'sendRichMessage', 'editMessageText', 'setMySettings', 'sendWidget', 'banChatMember', 'answerCallbackQuery')." },
        limit: { type: "integer", minimum: 1, maximum: 10 },
        format: FMT
      },
      required: ["name"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "inspect_telegram_type",
    title: "Inspect Verbatim Official Bot API 10.5 Type Schema (426 Types)",
    description: "Zero-guesswork lookup of any of the 426 official Telegram Bot API 10.5 types parsed verbatim from core.telegram.org/bots/api: exact fields, types, optionality, descriptions, union subtypes, and MTProto mappings (e.g. RichMessageButton, RichTextButton, InputRichBlockButtons, InputRichBlockTable, InputRichBlockSectionHeading, BotFullInfo, EphemeralMessageParameters, WidgetQuery).",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Type name or prefix (e.g. 'RichMessageButton', 'InputRichMessage', 'InputRichBlockTable', 'InputRichBlockSectionHeading', 'BotFullInfo', 'InlineKeyboardButton', 'Update')." },
        limit: { type: "integer", minimum: 1, maximum: 10 },
        format: FMT
      },
      required: ["name"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "inspect_telegram_webapp",
    title: "Inspect Official Telegram Mini Apps JS SDK (core.telegram.org/bots/webapps)",
    description: "Zero-guesswork lookup of official Telegram Mini Apps (`window.Telegram.WebApp`) classes, methods, properties, events, ThemeParams, SafeAreaInset, BottomButton/SecondaryButton, BiometricManager, LocationManager, DeviceStorage/SecureStorage/CloudStorage, sensors, and WebAppInitData parsed verbatim from core.telegram.org/bots/webapps.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "WebApp class, method, property, or event name (e.g. 'WebApp', 'BottomButton', 'DeviceStorage', 'SecureStorage', 'BiometricManager', 'SafeAreaInset', 'ThemeParams', 'HapticFeedback')." },
        limit: { type: "integer", minimum: 1, maximum: 10 },
        format: FMT
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "find_telegram_symbol",
    title: "Find Bot API Method, Type, Rich Block, Update, Error Code, or MTProto Constructor",
    description: "Cross-vault search across 194 official Bot API methods, 426 official types, 24 InputRichBlocks, 27 RichTexts, 29 Updates, 45+ error codes, and MTProto constructors (`pageBlockButtonRow`, `richButtonStyle`, `textButton`, `pageBlockTable`, etc.).",
    inputSchema: {
      type: "object",
      properties: {
        symbol: { type: "string" },
        kind: { type: "string", enum: ["all", "method", "type", "rich-block", "rich-text", "update", "error", "mtproto"] },
        limit: { type: "integer", minimum: 1, maximum: 60 },
        format: FMT
      },
      required: ["symbol"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "diff_telegram_versions",
    title: "Compare Telegram Bot API Versions (7.0 through 10.5 Breaking & New Features)",
    description: "Inspect verbatim official Telegram Bot API changelogs and breaking changes (e.g. Bot API 10.5 BotFullInfo/setMySettings/ExpandableBlockQuotation.blocks, 10.4 Widgets/TON/AreaPosition, 10.3 Rich Messages & Buttons, 10.0 reactions, 9.4 button styles).",
    inputSchema: {
      type: "object",
      properties: {
        version: { type: "string", description: "Optional version filter like '10.5', '10.4', '10.3', '9.4', or 'all'." },
        query: { type: "string" },
        format: FMT
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "get_telegram_recipe",
    title: "Get Verbatim Production Telegram Code & Payload Recipes (Rust/Go/Python/TS/HTML/Nginx)",
    description: "Zero-guesswork production recipes across 13 categories: rich-ui, buttons, widgets, serverless, media-streaming, mtproto-auth (QR login DC migrate + SRP, worldwide E.164 phone parser, stable S24 initConnection, voice assistant ban recovery), web-auth-gateway (Telegram Login OIDC PKCE, Gateway API OTP & webhook HMAC), floodwait, bot-factory (incl. Managed Bots, AI drafts & sender_chat/supergroup migration), payments-stars, mini-apps, local-bot-api, and security-edge.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        category: {
          type: "string",
          enum: ["all", "rich-ui", "buttons", "widgets", "serverless", "media-streaming", "mtproto-auth", "web-auth-gateway", "floodwait", "bot-factory", "payments-stars", "mini-apps", "local-bot-api", "security-edge"]
        },
        language: { type: "string", enum: ["all", "rust", "go", "python", "typescript", "html", "json", "nginx", "sql"] },
        limit: { type: "integer", minimum: 1, maximum: 10 },
        format: FMT
      },
      required: ["name"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "lookup_telegram_spec",
    title: "Lookup Official Telegram Specs: Rich Blocks, h1-h6, Buttons, Updates, Serverless, Media, Auth, Links, Stickers, Errors & MTProto Maps",
    description: "Instant deterministic table lookup across 14 official spec tables: rich-block, rich-text, rich-html-tag, heading-scale (`tdesktop/iv/iv.style`), button-type, update-type, serverless-sdk, media-limits, auth-flows (QR/Phone/SRP/OIDC/Gateway), deep-links (`t.me`/`tg://`/reserved subdomains), system-ids-stickers (`777000`/`1087968824`/`136817688`, `.TGS`/`.WEBM`/`100x100` emoji, StarRef), limit, error-code, and mtproto-map.",
    inputSchema: {
      type: "object",
      properties: {
        kind: {
          type: "string",
          enum: ["rich-block", "rich-text", "rich-html-tag", "heading-scale", "button-type", "update-type", "serverless-sdk", "media-limits", "auth-flows", "deep-links", "system-ids-stickers", "limit", "error-code", "mtproto-map"]
        },
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 60 },
        format: FMT
      },
      required: ["kind"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "validate_telegram_payload",
    title: "Deterministic Telegram Payload Validator & Capacity Calculator (12 Modes)",
    description: "Zero-guesswork offline validator & calculator: 'rich-html', 'rich-ast', 'widget-html' (RFC 1950 zlib-9 vs 4KB/32KB), 'callback-data' (1-64B), 'utf16-offsets', 'chat-id', 'stars-math', 'factory-budget', 'mtproto-range' (HTTP 206 + upload.getFile 1 MiB invariant), 'tgcloud-config' (Serverless kv/tasks/FK/sandbox), 'phone-e164' (Unicode digits + 215+ ITU-T plans + Iraq/Jordan/Egypt/Saudi/UAE/UK local trunk-0 disambiguation + keep_leading_zero Italy/SM/CI/BJ/GA/CG + Fragment +888), and 'deep-link' (t.me/tg:///tonsite://, 64-char start/startapp payloads, 26 reserved subdomains, catching accidental -100 in t.me/c/).",
    inputSchema: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          enum: ["rich-html", "rich-ast", "widget-html", "callback-data", "utf16-offsets", "chat-id", "stars-math", "factory-budget", "mtproto-range", "tgcloud-config", "phone-e164", "deep-link"]
        },
        html: { type: "string" },
        ast: { type: "object" },
        isDraft: { type: "boolean" },
        data: { type: "string" },
        text: { type: "string" },
        needle: { type: "string" },
        chatId: { type: "string" },
        queryId: { type: "string" },
        messages: { type: "integer", minimum: 1 },
        paidRatePerSec: { type: "number" },
        avgRttMs: { type: "number" },
        memAvailableMb: { type: "number" },
        rlimitNofile: { type: "integer" },
        kibPerActiveTenant: { type: "number" },
        fdsPerTenant: { type: "integer" },
        totalSize: { type: "integer", minimum: 0 },
        rangeHeader: { type: "string" },
        offset: { type: "integer", minimum: 0 },
        chunkSize: { type: "integer", minimum: 1024 },
        precise: { type: "boolean" },
        code: { type: "string" },
        kvKey: { type: "string" },
        kvValue: {},
        kvTtl: { type: "integer" },
        taskDelay: { type: "integer" },
        taskAt: { type: "integer" },
        phone: { type: "string", description: "Raw international or local phone number for mode='phone-e164' (supports Arabic/Persian digits, 077/078/050, +, 00, 011, +888)." },
        url: { type: "string", description: "Telegram deep link (https://t.me/..., https://<sub>.t.me/..., tg://..., tonsite://...) for mode='deep-link'." },
        format: FMT
      },
      required: ["mode"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "glob_telegram_source",
    title: "List Virtual Telegram Reference & Script Files (Zero-Shard-Load)",
    description: "Discover virtual file paths across docs/, scripts/, and recipes/ directly from manifest.br in < 1 ms without loading heavy shards.",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string" },
        path: { type: "string" },
        head_limit: { type: "integer", minimum: 1, maximum: 200 },
        offset: { type: "integer", minimum: 0, maximum: 10000 }
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "grep_telegram_source",
    title: "Grep Telegram Virtual Documentation & Scripts",
    description: "Shard-aware regex/literal search across all 54 canonical bibles, auditor script, and code recipes.",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string" },
        path: { type: "string" },
        glob: { type: "string" },
        output_mode: { type: "string", enum: ["content", "files_with_matches", "count"] },
        "-i": { type: "boolean" },
        "-F": { type: "boolean" },
        "-C": { type: "integer", minimum: 0, maximum: 10 },
        head_limit: { type: "integer", minimum: 1, maximum: 200 },
        offset: { type: "integer", minimum: 0, maximum: 10000 }
      },
      required: ["pattern"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "read_telegram_source",
    title: "Read Line-Numbered Telegram Manual or Script Slice",
    description: "Read exact line-numbered slices (up to 250 lines per call) from any virtual Telegram documentation or script file.",
    inputSchema: {
      type: "object",
      properties: {
        file_path: { type: "string" },
        offset: { type: "integer", minimum: 1 },
        limit: { type: "integer", minimum: 1, maximum: 250 }
      },
      required: ["file_path"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "audit_telegram_code",
    title: "Audit Telegram Bot / Factory / Nginx Code Against Production Rules",
    description: "Run offline deterministic static checks on Rust, Go, Python, TypeScript, Rich HTML, or Nginx code covering FloodWait/429, `#636` callback unlock, keep-alive races, Rich HTML `<tg-button>` & `<table>` specs, Mini-HTML widgets, Stars XTR, Mini App Ed25519/HMAC auth, multi-tenant isolation, and security.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string" },
        language: { type: "string", enum: ["all", "rust", "go", "python", "typescript", "html", "nginx"] },
        strict: { type: "boolean" },
        format: FMT
      },
      required: ["code"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "get_telegram_evidence",
    title: "Inspect Telegram Bot API 10.5 Vault Integrity, Official Spec Stats & 6-Shard Telemetry",
    description: "Inspect verified counts (194 methods, 426 types, 54 bibles, 38 recipes, 88 audit rules), 6-shard Brotli-11 SHA-256 checksums, byte sizes, and lazy-load runtime timings.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" }, format: FMT },
      additionalProperties: false
    },
    annotations: RO
  }
];
