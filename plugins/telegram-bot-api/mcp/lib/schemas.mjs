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
    description: "Step 1: Resolve any Telegram Bot API 7.x–10.5, FSM/Pagination/Forum Topics/Paid Media, Group Protection/Anti-Raid/Night Mode/Moderation Traps, Error Taxonomy/Webhook Cutover/SIGTERM Deploy, 3-Tier Meta-Factory + 4-Layer Subscription Isolation + Dunning/10-Day Idle Reclamation + Runtime Supervisors, Telegram Serverless (`tgcloud`), Managed Bots, Media Caching & Zero-Disk MTProto Streaming, MTProto Session/QR/Phone Auth, Group Calls & RTMP, Telegram Login OIDC & Gateway API, Deep Links/Stickers/StarRef/Test Env, Special System IDs & `ChatMember` Lifecycle, Rich Messages, Widgets, Stars, Mini Apps, or FloodWait/429 request across 67 canonical `/telegram/*` bibles using 4-Plane Hybrid RRF.",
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
    description: "Step 2: Fetch token-budgeted (default 6000, max 16000) 4-Plane Hybrid RRF sections with automatic cross-referenced official Bot API methods, types, and production recipes across 67 canonical bibles (57 engineering bibles + 10 verbatim official Telegram docs).",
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
    description: "Zero-guesswork production recipes (61 total) across 14 categories: meta-factory, rich-ui, buttons, widgets, serverless, media-streaming, mtproto-auth, web-auth-gateway, floodwait, bot-factory, payments-stars, mini-apps, local-bot-api, and security-edge (incl. admin pre-onboarding & owner-only RBAC, recurring Stars subscriptions & BusinessBotRights, FSM serialization, safe moderation/anti-raid, HTML-safe 4096-char splitter, SIGTERM graceful drain, and official Telegram Test DC & error classification).",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        category: {
          type: "string",
          enum: ["all", "meta-factory", "rich-ui", "buttons", "widgets", "serverless", "media-streaming", "mtproto-auth", "web-auth-gateway", "floodwait", "bot-factory", "payments-stars", "mini-apps", "local-bot-api", "security-edge"]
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
    title: "Lookup Official Telegram Specs (18 Tables)",
    description: "Instant deterministic table lookup across 18 official spec tables: group-moderation-and-errors (ban/unban/restrict/deleteMessages traps, 400/401/403/409/429 recovery, allowed_updates, FSM & Paid Media), reclamation-and-alerts, subscription-isolation, meta-factory-specs, rich-block, rich-text, rich-html-tag, heading-scale (`tdesktop/iv/iv.style`), button-type, update-type, serverless-sdk, media-limits, auth-flows, deep-links, system-ids-stickers, limit, error-code, and mtproto-map.",
    inputSchema: {
      type: "object",
      properties: {
        kind: {
          type: "string",
          enum: ["group-moderation-and-errors", "reclamation-and-alerts", "subscription-isolation", "meta-factory-specs", "rich-block", "rich-text", "rich-html-tag", "heading-scale", "button-type", "update-type", "serverless-sdk", "media-limits", "auth-flows", "deep-links", "system-ids-stickers", "limit", "error-code", "mtproto-map"]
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
    title: "Deterministic Telegram Payload Validator & Calculator (16 Modes)",
    description: "Zero-guesswork offline validator & calculator: 'moderation-and-fsm' (until_date 30s..366d trap, only_if_banned, use_independent_chat_permissions, deleteMessages 100-ID chunking, 4096/1024 limits, allowed_updates opt-in, 4-part FSM key & sendPaidMedia 1..25000 XTR), 'idle-reclamation', 'subscription-isolation', 'meta-factory-capacity', 'rich-html', 'rich-ast', 'widget-html' (RFC 1950 zlib-9 vs 4KB/32KB), 'callback-data' (1-64B), 'utf16-offsets', 'chat-id', 'stars-math', 'factory-budget', 'mtproto-range', 'tgcloud-config', 'phone-e164', and 'deep-link'.",
    inputSchema: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          enum: ["rich-html", "rich-ast", "widget-html", "callback-data", "utf16-offsets", "chat-id", "stars-math", "factory-budget", "mtproto-range", "tgcloud-config", "phone-e164", "deep-link", "meta-factory-capacity", "subscription-isolation", "idle-reclamation", "moderation-and-fsm"]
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
        factories: { type: "integer", minimum: 1, description: "Number of Tenant Factories for mode='meta-factory-capacity'." },
        botsPerFactory: { type: "integer", minimum: 1, description: "Average Sub-Bots per Tenant Factory for mode='meta-factory-capacity'." },
        activeRatio: { type: "number", description: "Fraction (0.01..1.0) of sub-bots simultaneously hot in LRU working set for mode='meta-factory-capacity'." },
        miniappMode: { type: "string", enum: ["path", "subdomain", "custom-hostname", "dedicated-port"], description: "Mini App multi-tenant routing mode for mode='meta-factory-capacity'." },
        kibPerHotBot: { type: "number" },
        kibPerHotFactory: { type: "number" },
        kibPerRegisteredRoute: { type: "number" },
        callerFactoryId: { type: "string", description: "Caller's authenticated factory_id for mode='subscription-isolation'." },
        targetFactoryId: { type: "string", description: "Target resource's owning factory_id for mode='subscription-isolation'." },
        callerUserId: { type: "integer", description: "Caller Telegram user_id for mode='subscription-isolation'." },
        factoryOwnerId: { type: "integer", description: "Target factory's sovereign meta_factories.owner_id for mode='subscription-isolation'." },
        isFactoryAdmin: { type: "boolean", description: "Whether caller is in factory_admins_scoped(targetFactoryId, callerUserId)." },
        botOwnerId: { type: "integer", description: "Target sub-bot's factory_tenants.owner_id for mode='subscription-isolation'." },
        isMetaOperator: { type: "boolean", description: "Whether caller is a Meta-Platform operator (tests non-transitive zero-sudo boundary)." },
        action: { type: "string", enum: ["manage-factory", "manage-admins", "manage-paid", "manage-force-sub", "manage-bot", "transfer-bot", "view-owned"], description: "Operation to evaluate under 4-layer RBAC." },
        expiresAt: { type: "integer", description: "Subscription expires_at Unix seconds for mode='subscription-isolation'." },
        now: { type: "integer", description: "Current Unix seconds timestamp for deterministic lifecycle evaluation." },
        gracePeriodSecs: { type: "integer", minimum: 0, description: "Grace window in seconds (default 259200 = 72h)." },
        freeBotsEnabled: { type: "boolean", description: "Per-factory scoped free_bots_enabled flag controlling post-grace downgrade vs stop." },
        durableMusicAllowed: { type: "boolean", description: "Durable add-on grant flag stored on factory_tenants.music_allowed." },
        renewSeconds: { type: "integer", minimum: 1, description: "Renewal duration in seconds to evaluate smart stacked renewal & add-on retention." },
        cacheKey: { type: "string", description: "Cache key string to audit for raw bot tokens & tenant/factory scoping." },
        sql: { type: "string", description: "SQL statement/DDL to audit for factory_id scoping & UNIQUE(factory_id, chat_id)." },
        lastActivityAt: { type: "integer", description: "Last command activity Unix seconds for mode='idle-reclamation'." },
        warn2DaysSecs: { type: "integer", description: "48h warning idle threshold in seconds (default 691200 = 8 days)." },
        warn1DaySecs: { type: "integer", description: "24h final warning idle threshold in seconds (default 777600 = 9 days)." },
        idleDeleteSecs: { type: "integer", description: "Final free-bot deletion idle threshold in seconds (default 864000 = 10 days)." },
        currentWarnStage: { type: "integer", description: "Current persisted idle_warn_stage (0, 8, or 9)." },
        isPaid: { type: "boolean", description: "Whether sub-bot currently has a paid subscription record." },
        paidExpiresAt: { type: "integer", description: "Paid subscription expires_at Unix seconds (for grace exemption check)." },
        factoryId: { type: "string", description: "Owning factory_id for mode='idle-reclamation'." },
        primaryFactoryId: { type: "string", description: "Primary factory_id slug (default 'primary') for white-label sender-token check." },
        senderTokenScope: { type: "string", enum: ["parent-factory", "primary-factory", "sub-bot"], description: "Bot token used to dispatch idle/expiry notice." },
        activityWriteIntervalSecs: { type: "integer", description: "Activity persistence throttle interval in seconds (>= 60 recommended)." },
        telegramHttpStatus: { type: "integer", description: "Telegram Bot API HTTP status code (200/400/403/429/500) to classify delivery retry policy." },
        untilDate: { type: "integer", description: "Unix timestamp for banChatMember/restrictChatMember until_date (checks <30s / >366d permanent trap)." },
        unbanOnlyIfBanned: { type: "boolean", description: "only_if_banned flag for unbanChatMember (must be true to avoid kicking active members)." },
        independentPermissions: { type: "boolean", description: "use_independent_chat_permissions flag for restrictChatMember (must be true)." },
        deleteMessageIdsCount: { type: "integer", minimum: 0, description: "Number of message IDs to pass to deleteMessages (checks 100-ID batch limit)." },
        messageText: { type: "string", description: "Message text to validate against 4,096-character limit & HTML-safe chunking." },
        captionText: { type: "string", description: "Media caption to validate against 1,024-character limit." },
        allowedUpdates: { type: "array", items: { type: "string" }, description: "allowed_updates list to validate explicit chat_member / message_reaction opt-ins." },
        needsChatMember: { type: "boolean" },
        needsReactions: { type: "boolean" },
        fsmKey: { type: "string", description: "FSM session key string to audit for 4-part (factory, bot, chat, user) isolation." },
        paidMediaStarCount: { type: "integer", description: "sendPaidMedia star_count (official 1..25000 XTR)." },
        paidMediaCount: { type: "integer", description: "sendPaidMedia media array count (official 1..10 items)." },
        subscriptionPeriod: { type: "integer", description: "createInvoiceLink Stars recurring subscription_period in seconds (must equal 2592000 = 30 days)." },
        subscriptionStars: { type: "integer", description: "Recurring Stars subscription price in XTR (official 1..10000 XTR cap)." },
        requestUsersMaxQuantity: { type: "integer", description: "KeyboardButtonRequestUsers max_quantity (official 1..10)." },
        startToken: { type: "string", description: "Deep-link /start parameter token (1..64 chars strictly [A-Za-z0-9_-])." },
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
    description: "Shard-aware regex/literal search across all 68 canonical bibles, 139-rule auditor script, and 64 code recipes.",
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
    title: "Audit Telegram Bot / Factory / Nginx Code Against 135 Production Rules",
    description: "Run offline deterministic static checks (TG-001..TG-135) on Rust, Go, Python, TypeScript, Rich HTML, or Nginx code covering Installer-vs-Owner CWE-863 Sovereignty, Pre-Onboarding & Stars Subscriptions, FSM/Group Moderation, Error Recovery, Zero-Downtime Deploy, Multi-Tenant Factories, 4-Layer Subscription Isolation, 10-Day Idle Reclamation, Runtime Supervisors, FloodWait/429, Rich HTML, Widgets, Stars XTR, Mini App Auth, Serverless/MTProto, and security.",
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
    description: "Inspect verified counts (194 methods, 426 types, 68 bibles, 64 recipes, 18 spec tables, 16 validator modes, 139 audit rules), 6-shard Brotli-11 SHA-256 checksums, byte sizes, and lazy-load runtime timings.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" }, format: FMT },
      additionalProperties: false
    },
    annotations: RO
  }
];
