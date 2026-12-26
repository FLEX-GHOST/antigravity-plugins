const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const FMT = { type: "string", enum: ["markdown", "json"], description: "Output format: 'markdown' (default, rich editorial tables/cards/code) or 'json' (machine-readable structuredContent)." };

export const TOOL_DEFINITIONS = [
  {
    name: "resolve_frontend_topic",
    title: "Resolve Frontend Taste Topic ID",
    description: "Step 1: Resolve any frontend design, OKLCH theme, Liquid Glass, SaaS DataGrid, Zero-AI-Aura anti-slop, 60/120fps Chromium budget, Arabic RTL, Baseline CSS, GSAP 3.13/Lenis, Three.js/WebGL2, React 19/Vercel, shadcn/ui, Tailwind v4, WCAG 2.2, Core Web Vitals, SVG logo/icon/diagram, Mobile UI, or license question across 31 canonical `/frontend/*` topics using 4-Plane Hybrid RRF.",
    inputSchema: {
      type: "object",
      properties: { topic: { type: "string" }, query: { type: "string" } },
      required: ["topic"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "query_frontend_docs",
    title: "Query Frontend Taste Verified Documentation (446 Manuals)",
    description: "Step 2: Fetch rich token-budgeted (default 6000, max 16000), 4-Plane Hybrid RRF documentation chunks with automatic cross-referenced recipes, OKLCH themes & license notes across all 31 canonical topics (incl. Draggable Widget Grids, Analytics Bento, Corbel Dashboard, 3D Credit Cards, Checkout/Receipts, Slide-to-Confirm, Upload Queues, Password Strength, WCAG Radios/Alerts, Steppers, Flux Loaders, Live Notification Feeds, 80-Pattern App Matrix & zero-lib WebGL Particle Sculptures).",
    inputSchema: {
      type: "object",
      properties: {
        topicId: { type: "string" },
        query: { type: "string" },
        language: { type: "string", enum: ["all", "web", "react", "nextjs", "tailwind", "css", "webgl2", "gsap", "svg", "mobile", "multi-framework"] },
        maxTokens: { type: "integer", minimum: 400, maximum: 16000 },
        format: FMT
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "get_frontend_recipe",
    title: "Get Production Frontend Code Recipe (39 Recipes)",
    description: "Fetch verified, zero-slop, 60/120fps production code recipes across liquid-glass, saas-dashboard, mobile-responsive, arabic-rtl, motion-gsap, webgl-3d, ecommerce-docs, accessibility, app-patterns, css-baseline, svg-icons, react-19, and tailwind-v4.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Recipe name, keyword, or feature (e.g. 'Draggable Widget Grid', 'Analytics Bento', 'Credit Card Form', 'Slide to Confirm', 'Receipt Printer', 'Upload Queue', 'Password Strength', 'Flux Loader', 'Live Notification Feed', 'LiquidGlassButton', 'DataGrid', 'Arabic RTL')." },
        category: { type: "string", enum: ["all", "liquid-glass", "saas-dashboard", "mobile-responsive", "arabic-rtl", "motion-gsap", "webgl-3d", "ecommerce-docs", "accessibility", "app-patterns", "css-baseline", "svg-icons", "react-19", "tailwind-v4"] },
        limit: { type: "integer", minimum: 1, maximum: 10 },
        format: FMT
      },
      required: ["name"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "lookup_frontend_component",
    title: "Search & Read 848 Full Recovered UI Component Source Files Across All 80 Categories (Two-Stage Anti-Dilution)",
    description: "Two-stage hierarchical retrieval over 848 REA-recovered, AST-verified, image-only-filtered, SimHash-deduplicated full React/JS + CSS component implementations spanning all 80 UI categories (including all 25 featured components: Particle Agent, Corbel Dashboard, Draggable Widget Grid, Analytics Bento, Password Strength, 3D Credit Card, Progressive Flux Loader, Upload Card/Multi/Queue, Input Feedback, Ticket Card, Error Steps, Semantic Alert, Vertical Stepper, A11y Radio, Interactive/Glass Checkout, Checkout Cart/Summary, Receipt Printer/Invoice, Slide-to-Confirm, Live Notification Feed & Social Card). Stage 1 searches lightweight metadata in manifest.br with ZERO heavy shard load; set includeCode=true (or call read_frontend_source) for Stage 2 full source code from shard-components.br.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Component name, pattern, symbol, or interaction (e.g. 'draggable widget grid', 'receipt printer', 'slide to confirm', 'upload queue', 'calendar', 'file tree')." },
        category: { type: "string", description: "Exact UI category slug among all 80 categories (e.g. 'dashboard', 'grid', 'card', 'input', 'alert', 'steps', 'upload-download', 'notification', 'calendar', 'table', 'modal', 'sidebar', 'shader', 'ai-chat')." },
        group: { type: "string", enum: ["all", "dashboards", "commerce", "uploads", "forms-a11y", "steppers-loaders", "feeds-social", "webgl-3d", "navigation", "overlays", "data-time", "disclosure", "controls", "media-cards", "marketing", "auth-onboarding", "ai-interfaces", "visual-fx", "states"] },
        tier: { type: "string", enum: ["all", "featured", "catalog"], description: "Filter to the 25 hand-picked featured components or browse the full 848-component catalog." },
        includeCode: { type: "boolean", description: "Stage-2 switch: false (default) returns fast Stage-1 metadata table from manifest.br; true lazily loads shard-components.br and returns verbatim recovered JS + CSS source." },
        limit: { type: "integer", minimum: 1, maximum: 30 },
        format: FMT
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "lookup_frontend_theme",
    title: "Search 677 Light+Dark Themes (24 Categories), 64 Editorial Palettes, 194 Product Palettes & 113 Type Systems",
    description: "Inspect and filter 677 curated Light+Dark OKLCH/Tailwind v4 themes and company brand systems across all 24 style/mood categories (modern, dark, minimal, professional, light, website, warm, classic, colorful, monochrome, pastel, vibrant, muted, nature, playful, neon, corporate, earthy, high-contrast, retro, brutalist, cyberpunk, glass, gradient), plus 64 editorial palettes, 194 product color systems (935 total color systems), 39 editorial type systems, and 74 font pairings.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["all", "oklch-theme", "editorial-palette", "product-palette", "type-pairing"] },
        category: { type: "string", enum: ["all", "modern", "dark", "minimal", "professional", "light", "website", "warm", "classic", "colorful", "monochrome", "pastel", "vibrant", "muted", "nature", "playful", "neon", "corporate", "earthy", "high-contrast", "retro", "brutalist", "cyberpunk", "glass", "gradient"], description: "Optional mood/style category filter across all 24 design categories." },
        query: { type: "string", description: "Vibe, domain, slug, or mood (e.g. 'saas', 'fintech', 'vercel', 'family-co', 'corbel-sage', 'monochrome', 'editorial')." },
        limit: { type: "integer", minimum: 1, maximum: 30 },
        format: FMT
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "lookup_frontend_asset",
    title: "Search 1,576 Inline SVG Icons, 1,934 Google Fonts, 1,432 Brand Logos & UI/UX Catalog",
    description: "Offline search across 1,576 bundled inline SVG icons (Lucide, Phosphor, Tabler, Hugeicons, Heroicons, Remix, Solar, Material Line), 1,512 Phosphor icons, 105 curated icons, 1,934 verified Google Fonts, 1,432 classified SVG brand logos, 89 UI styles, 25 chart types, 20 GSAP motion presets, 34 landing patterns, 141 UX guidelines, 44 React perf rules, and 1,346 stack guidelines across 23 stacks.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["svg-icon", "phosphor-icon", "curated-icon", "google-font", "brand-logo", "ui-style", "chart", "motion", "landing", "ux-guideline", "react-perf", "stack-guideline"] },
        query: { type: "string" },
        category: { type: "string", description: "Optional family/category filter (e.g. 'lucide', 'ph', 'arabic', 'fintech')." },
        stack: { type: "string", description: "Optional stack filter when kind='stack-guideline' (react, nextjs, astro, vue, svelte, html-tailwind, shadcn, threejs, nuxt-ui, flutter, swiftui, react-native, etc.)." },
        limit: { type: "integer", minimum: 1, maximum: 40 },
        format: FMT
      },
      required: ["kind"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "export_frontend_tokens",
    title: "Export Verified Theme Tokens (W3C DTCG 2025.10, Tailwind v4, CSS Variables, JSON)",
    description: "Deterministically export any of the 677 Light+Dark OKLCH/shadcn themes & company brand systems or 64 editorial palettes to Tailwind v4 @theme inline, W3C DTCG 2025.10 JSON, CSS :root/.dark, CSS light-dark(), or raw JSON.",
    inputSchema: {
      type: "object",
      properties: {
        theme: { type: "string", description: "Theme slug or name (e.g. '21st-platform', 'vercel', 'modern-minimal', 'supabase', 'catppuccin')." },
        format: { type: "string", enum: ["tailwind-v4", "w3c-dtcg", "css-vars", "css-light-dark", "json"] },
        filter: { type: "string", description: "Optional token name filter (e.g. 'primary', 'background', 'chart')." },
        responseFormat: FMT
      },
      required: ["theme"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "compute_frontend_math",
    title: "10-Mode Deterministic Frontend Design-Engineering Math Calculator",
    description: "Compute exact WCAG 2.2 + APCA Lc contrast, OKLCH <-> sRGB/Hex + shade ramps, fluid CSS clamp() with WCAG 1.4.4 zoom checks, modular type scales, concentric border radii, 32-stop CSS linear() spring curves, 60/120fps WebGL2 DPR/VRAM budgets, Arabic RTL Naskh line-height/padding-block, Core Web Vitals grading, and Law of Proximity spacing scales.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["contrast", "oklch", "fluid-clamp", "type-scale", "concentric", "spring-linear", "webgl-budget", "arabic-rtl", "cwv-grade", "spacing-scale"] },
        foreground: { type: "string" }, background: { type: "string" }, color: { type: "string" },
        minPx: { type: "number" }, maxPx: { type: "number" }, minVw: { type: "number" }, maxVw: { type: "number" }, rootPx: { type: "number" },
        basePx: { type: "number" }, ratio: { type: "number" }, preset: { type: "string" },
        outerRadius: { type: "number" }, padding: { type: "number" }, paddings: { type: "array", items: { type: "number" } }, controlHeight: { type: "number" },
        stiffness: { type: "number" }, damping: { type: "number" }, mass: { type: "number" }, duration: { type: "number" }, bounce: { type: "number" },
        width: { type: "number" }, height: { type: "number" }, dpr: { type: "number" }, fps: { type: "number" }, activeContexts: { type: "number" }, textures: { type: "number" }, textureSize: { type: "number" },
        fontFamily: { type: "string" }, fontSizePx: { type: "number" },
        lcpMs: { type: "number" }, inpMs: { type: "number" }, cls: { type: "number" }, ttfbMs: { type: "number" },
        format: FMT
      },
      required: ["mode"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "generate_design_system",
    title: "Synthesize Multi-Domain Design System & Design Read",
    description: "Deterministically synthesize a complete design system (one-line Design Read, matched OKLCH theme, UI style, product palette, typography pairing, landing pattern, chart library, stack guidelines & anti-slop restraints) from UI/UX Pro Max + Design Vault 21st + TasteSkill.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Product type, audience, and vibe (e.g. 'enterprise fintech analytics SaaS dashboard', 'Arabic luxury e-commerce storefront')." },
        stack: { type: "string", description: "Target framework stack (react, nextjs, astro, vue, svelte, html-tailwind, shadcn, threejs, nuxt-ui, flutter, swiftui, react-native)." },
        rtl: { type: "boolean", description: "Force Arabic RTL typography & bidi guardrails." },
        format: FMT
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "check_frontend_license",
    title: "Verify 2024–2026 Unlocked MIT vs Commercial License Trap Registry",
    description: "Check any frontend library against the Exa-verified 2024–2026 Unlocked-to-Free vs Commercial License Trap registry (GSAP 3.13+, Lenis, Cult UI, Packery v3, Tremor, Nuxt UI v4, Tiptap v3, Bryntum 8 vs Tailwind Plus, PrimeUI 11/5/22, Motion+, Highcharts, ApexCharts >=$2M, Isotope, Flickity, Spline, Rive).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Library name or 'all'." },
        status: { type: "string", enum: ["all", "mit", "mit-core", "free-commercial", "oss", "commercial-trap", "conditional-trap"] },
        format: FMT
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "audit_frontend_ui",
    title: "46-Rule Offline UI, Anti-Slop, 60/120fps Chromium, RTL & A11y Auditor",
    description: "Deterministic offline JS auditor mirroring all 42 rules of ui_review.py plus Arabic italic, external favicon currentColor trap, commercial license traps & [hidden] safety.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "HTML, JSX, TSX, CSS, SCSS, or JS/TS code snippet to audit." },
        filename: { type: "string", description: "Optional virtual filename hint (e.g. 'Dashboard.tsx', 'styles.css')." },
        strict: { type: "boolean", description: "Fail on warnings as well as errors." },
        format: FMT
      },
      required: ["code"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "audit_frontend_svg",
    title: "18-Rule Offline SVG Icon, Brand Logo & Adaptive Favicon Auditor",
    description: "Deterministic offline SVG linter mirroring icon_lint.py + svg_audit.py + adaptive dark-tab favicon checks (viewBox, 1px safe zone [1..23], stroke consistency, currentColor, XSS/raster/live-text guards, precision, color count, G2 squircle hint, and WCAG contrast against optional bg).",
    inputSchema: {
      type: "object",
      properties: {
        svg: { type: "string", description: "Raw SVG XML string to audit." },
        mode: { type: "string", enum: ["icon", "logo", "favicon"] },
        bg: { type: "string", description: "Optional background Hex/OKLCH color to test logo contrast ratio." },
        format: FMT
      },
      required: ["svg"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "glob_frontend_source",
    title: "List All Frontend Taste Virtual Files (Docs, Scripts & 848 Recovered Component Sources — Zero-Shard-Load)",
    description: "Discover virtual file paths across docs/, scripts/, rules/, and components/ (848 full recovered JS/CSS component source files across all 80 categories) directly from manifest.br in <1 ms without loading heavy shards.",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string" },
        path: { type: "string" },
        type: { type: "string" },
        head_limit: { type: "integer", minimum: 1, maximum: 200 },
        offset: { type: "integer", minimum: 0, maximum: 10000 }
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "grep_frontend_source",
    title: "Grep Virtual Manuals, Scripts & 848 Recovered Component Sources",
    description: "Shard-aware ripgrep search across all indexed Markdown manuals, scripts/rules, and full recovered JS/CSS component files (pass path='components/' to search recovered implementations directly).",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string" },
        path: { type: "string" },
        glob: { type: "string" },
        type: { type: "string", enum: ["md", "py", "mjs", "js", "ts", "css", "svg", "json"] },
        output_mode: { type: "string", enum: ["content", "files_with_matches", "count"] },
        "-i": { type: "boolean" }, "-F": { type: "boolean" }, "-w": { type: "boolean" },
        "-A": { type: "integer", minimum: 0, maximum: 10 }, "-B": { type: "integer", minimum: 0, maximum: 10 }, "-C": { type: "integer", minimum: 0, maximum: 10 },
        head_limit: { type: "integer", minimum: 1, maximum: 200 },
        offset: { type: "integer", minimum: 0, maximum: 10000 }
      },
      required: ["pattern"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "read_frontend_source",
    title: "Read Line-Numbered Virtual Manual, Script, or Full Component Source",
    description: "Read exact line-numbered slices (up to 250 lines per call) from any virtual Markdown doc, linter script, or recovered component JS/CSS file under components/.",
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
    name: "get_frontend_evidence",
    title: "Inspect 7-Shard Brotli-11 Vault Checksums, Counts & Lazy-Load Telemetry",
    description: "Return verified counts, SHA-256 checksums, raw vs compressed Brotli-11 byte sizes for all 7 shards (including shard-components.br), and live runtime lazy-load timings.",
    inputSchema: {
      type: "object",
      properties: { format: FMT },
      additionalProperties: false
    },
    annotations: RO
  }
];
