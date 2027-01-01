import { TW_FAMILIES } from "./tailwind-palette.mjs";

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const FMT = { type: "string", enum: ["markdown", "json"] };
const APP_URI = "ui://frontend-taste/hub.html";
const COLOR_FAMILIES = ["all", ...TW_FAMILIES];
const STYLE_CATEGORIES = [
  "all", "modern", "minimal", "professional", "website", "warm", "classic", "colorful",
  "monochrome", "pastel", "vibrant", "muted", "nature", "playful", "neon", "corporate",
  "earthy", "high-contrast", "retro", "brutalist", "cyberpunk", "glass", "gradient"
];
const ASSET_KINDS = [
  "svg-icon", "animated-tsx-icon", "dt-icon", "phosphor-icon", "curated-icon", "google-font", "impeccable-font",
  "brand-logo", "ui-style", "product-profile", "ui-reasoning", "chart", "motion", "landing",
  "ux-guideline", "app-interface", "react-perf", "stack-guideline",
  "fx-component", "fx-effect", "ui-fragment", "unslop-example", "showcase-script", "scene", "moment", "hero", "background", "diagram-preset",
  "object-3d", "showcase", "showcase-style", "local-font", "media-asset", "curated-photo", "motion-demo"
];

export const TOOL_DEFINITIONS = [
  {
    name: "discover_frontend",
    title: "Discover Frontend Vault",
    description: "Unified EN/AR cross-domain discovery across themes, components, live templates/showcases, icons, logos, docs, recipes, and styles in one token-budgeted pass. Auto-detects polarity, 26 official Tailwind v4.3.3 color/surface families, style categories, and target domains; abstains when no strong match exists. Use `query_frontend_docs` for deep manual sections or `lookup_frontend_component` for prop/hook/ARIA filtering.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        domains: { type: "array", items: { type: "string", enum: ["theme", "component", "template", "font", "icon", "logo", "doc", "recipe", "style"] } },
        colorFamily: { type: "string", enum: COLOR_FAMILIES },
        polarity: { type: "string", enum: ["all", "dark", "light", "dual-balanced"] },
        maxTokens: { type: "integer", minimum: 600, maximum: 12000 },
        format: FMT
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "resolve_frontend_topic",
    title: "Resolve Topic",
    description: "Resolve a frontend topic (EN/AR, typo-tolerant) to canonical `/frontend/*` IDs with cross-domain asset counts and coverage scores. Pass the returned ID into `query_frontend_docs(topicId=...)`.",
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
    title: "Query Docs",
    description: "Search offline frontend manuals (EN/AR hybrid BM25F/RRF with abstention floor). Default maxTokens=3200. Use `discover_frontend` for cross-domain sweeps across themes/components/templates.",
    inputSchema: {
      type: "object",
      properties: {
        topicId: { type: "string" },
        query: { type: "string" },
        language: { type: "string", enum: ["all", "web", "react", "nextjs", "tailwind", "css", "webgl2", "gsap", "svg", "mobile", "multi-framework"] },
        maxTokens: { type: "integer", minimum: 400, maximum: 16000 },
        includeCrossRefs: { type: "boolean" },
        format: FMT
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "get_frontend_recipe",
    title: "Get Recipe",
    description: "Fetch production code recipes by name and optional category.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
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
    title: "Lookup Components",
    description: "Two-stage search over 8,420 component contracts with MMR diversity (`diverse=true`), Tailwind v4 colorFamily/size filters, pagination (`offset`), or source (`includeCode=true`).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        category: { type: "string" },
        group: { type: "string", enum: ["all", "layout", "forms", "feedback", "data", "commerce", "effects"] },
        tier: { type: "string", enum: ["all", "featured", "catalog"] },
        dep: { type: "string", enum: ["all", "zero-dep", "motion/react", "webgl/three", "gsap", "lenis", "@radix-ui", "lucide-react", "recharts", "canvas-2d"] },
        hook: { type: "string" },
        prop: { type: "string" },
        colorFamily: { type: "string", enum: COLOR_FAMILIES },
        hue: { type: "string" },
        sizeTier: { type: "string", enum: ["all", "compact", "standard", "large", "bundle"] },
        hasA11y: { type: "boolean" },
        maxBytes: { type: "integer", minimum: 500, maximum: 120000 },
        diverse: { type: "boolean" },
        offset: { type: "integer", minimum: 0 },
        includeCode: { type: "boolean" },
        limit: { type: "integer", minimum: 1, maximum: 30 },
        format: FMT
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "lookup_frontend_theme",
    title: "Lookup Themes",
    description: "Search 677 OKLCH themes, 100 builtin presets, 122 editor fonts, palettes & type pairings using official 26-family Tailwind v4.3.3 OKLab matching, orthogonal style/polarity filters, harmony, MMR diversity & offset.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["all", "oklch-theme", "builtin-preset", "editor-font", "editorial-palette", "product-palette", "type-pairing"] },
        category: { type: "string", enum: STYLE_CATEGORIES },
        polarity: { type: "string", enum: ["all", "dual-balanced", "dark-signature", "light-signature", "dark", "light"] },
        colorFamily: { type: "string", enum: COLOR_FAMILIES },
        surfaceFamily: { type: "string", enum: COLOR_FAMILIES },
        hue: { type: "string" },
        harmony: { type: "string", enum: ["all", "achromatic", "monochromatic", "analogous", "complementary", "triadic", "multi-hue"] },
        chroma: { type: "string", enum: ["all", "muted", "balanced", "vivid"] },
        diverse: { type: "boolean" },
        offset: { type: "integer", minimum: 0 },
        query: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 30 },
        format: FMT
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "lookup_frontend_asset",
    title: "Lookup Assets",
    description: "Hybrid search over icons, fonts, logos, styles, products, reasoning, charts, motion, landing, UX, app-interface, stack rules, fx components, effects, scenes, moments, heroes, backgrounds, diagrams, 3D objects, showcase sites & CSS.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ASSET_KINDS },
        query: { type: "string" },
        category: { type: "string" },
        stack: { type: "string" },
        offset: { type: "integer", minimum: 0 },
        limit: { type: "integer", minimum: 1, maximum: 40 },
        format: FMT
      },
      required: ["kind"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "list_frontend_facets",
    title: "List Catalog Facets",
    description: "List exact counts across all 794 component categories, 26 official Tailwind v4.3.3 color/surface families, theme styles, harmonies, presets, templates, showcase sites & stacks.",
    inputSchema: {
      type: "object",
      properties: {
        domain: { type: "string", enum: ["all", "components", "themes", "templates", "assets"] },
        limit: { type: "integer", minimum: 10, maximum: 200 },
        offset: { type: "integer", minimum: 0 },
        format: FMT
      },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "export_frontend_tokens",
    title: "Export Tokens",
    description: "Export a verified theme to tailwind-v4, w3c-dtcg (2025.10), w3c-dtcg-resolver, shadcn-registry, css-vars, css-light-dark, or json. Rejects unknown slugs.",
    inputSchema: {
      type: "object",
      properties: {
        theme: { type: "string" },
        format: { type: "string", enum: ["tailwind-v4", "w3c-dtcg", "w3c-dtcg-resolver", "shadcn-registry", "css-vars", "css-light-dark", "json"] },
        filter: { type: "string" },
        responseFormat: FMT
      },
      required: ["theme"],
      additionalProperties: false
    },
    outputSchema: {
      type: "object",
      properties: {
        format: { type: "string" },
        theme: { type: "string" },
        slug: { type: "string" },
        origin: { type: "string" },
        tokenCount: { type: "integer" },
        code: { type: "string" }
      },
      required: ["format", "theme", "slug", "tokenCount", "code"]
    },
    annotations: RO
  },
  {
    name: "compute_frontend_math",
    title: "Frontend Math",
    description: "Deterministic contrast (WCAG+APCA+ΔE_OK), oklch ramp, fluid-clamp, type-scale, concentric, spring-linear, webgl-budget, arabic-rtl, cwv-grade, spacing-scale.",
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
    outputSchema: {
      type: "object",
      properties: { mode: { type: "string" } },
      required: ["mode"]
    },
    annotations: RO
  },
  {
    name: "generate_design_system",
    title: "Generate Design System",
    description: "Synthesize Design Read, polarity-matched OKLCH theme, style, palette, type, landing pattern, chart, and stack rules (EN/AR).",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" }, stack: { type: "string" }, rtl: { type: "boolean" }, format: FMT },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "check_frontend_license",
    title: "Check License",
    description: "Check frontend library against the verified MIT/Free vs Commercial License Trap registry.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        status: { type: "string", enum: ["all", "mit", "mit-core", "free-commercial", "oss", "commercial-trap", "conditional-trap"] },
        format: FMT
      },
      additionalProperties: false
    },
    outputSchema: {
      type: "object",
      properties: { query: { type: "string" }, totalRegistry: { type: "integer" }, matchedCount: { type: "integer" }, results: { type: "array" } },
      required: ["query", "totalRegistry", "matchedCount", "results"]
    },
    annotations: RO
  },
  {
    name: "audit_frontend_ui",
    title: "Audit UI Code",
    description: "Offline auditor for HTML/JSX/TSX/CSS covering a11y, anti-slop, 60/120fps, WebGL, RTL, 12h time, containment, and chrome ownership.",
    inputSchema: {
      type: "object",
      properties: { code: { type: "string" }, filename: { type: "string" }, strict: { type: "boolean" }, format: FMT },
      required: ["code"],
      additionalProperties: false
    },
    outputSchema: {
      type: "object",
      properties: { rulesChecked: { type: "integer" }, passed: { type: "boolean" }, score: { type: "integer" }, summary: { type: "object" }, findings: { type: "array" } },
      required: ["rulesChecked", "passed", "score", "summary", "findings"]
    },
    annotations: RO
  },
  {
    name: "audit_frontend_svg",
    title: "Audit SVG",
    description: "18-rule SVG icon, brand logo, and adaptive dark-tab favicon auditor.",
    inputSchema: {
      type: "object",
      properties: { svg: { type: "string" }, mode: { type: "string", enum: ["icon", "logo", "favicon"] }, bg: { type: "string" }, format: FMT },
      required: ["svg"],
      additionalProperties: false
    },
    outputSchema: {
      type: "object",
      properties: { rulesChecked: { type: "integer" }, mode: { type: "string" }, passed: { type: "boolean" }, score: { type: "integer" }, summary: { type: "object" }, findings: { type: "array" } },
      required: ["rulesChecked", "mode", "passed", "score", "summary", "findings"]
    },
    annotations: RO
  },
  {
    name: "glob_frontend_source",
    title: "Glob Virtual Files",
    description: "List virtual docs/, scripts/, rules/, components/, templates/ (HTML/CSS/FX/showcase/3D/icons).",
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
    title: "Grep Virtual Files",
    description: "Shard-aware regex/literal search across docs, scripts, components/, and templates/.",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string" },
        path: { type: "string" },
        glob: { type: "string" },
        type: { type: "string", enum: ["md", "py", "mjs", "js", "ts", "css", "html", "glsl", "svg", "json"] },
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
    title: "Read Virtual File",
    description: "Read up to 250 lines from docs/, scripts/, components/, templates/, or logos/<brand>.svg.",
    inputSchema: {
      type: "object",
      properties: { file_path: { type: "string" }, offset: { type: "integer", minimum: 1 }, limit: { type: "integer", minimum: 1, maximum: 250 } },
      required: ["file_path"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "get_frontend_evidence",
    title: "Vault Evidence",
    description: "Return verified 14-shard counts, SHA-256 checksums, sizes, and LRU telemetry.",
    inputSchema: { type: "object", properties: { format: FMT }, additionalProperties: false },
    annotations: RO
  },
  {
    name: "open_frontend_studio",
    title: "Taste Hub",
    description: "Open the enterprise Taste Hub workbench (4-group sidebar rail, ⌘K command palette, filter popovers, 4-tab inspector) covering 677 live themes, 8,425 components, 8,166 icons/animated icons/logos, live FX/showcases/diagrams, docs/recipes/licenses, and Math Labs.",
    inputSchema: {
      type: "object",
      properties: {
        tab: { type: "string", enum: ["themes", "components", "icons", "templates", "systems", "lab"] },
        theme: { type: "string" },
        query: { type: "string" },
        category: { type: "string" },
        colorFamily: { type: "string", enum: COLOR_FAMILIES },
        compareWith: { type: "string" }
      },
      additionalProperties: false
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      "com.google.antigravity/ui": {
        entrypoints: [
          { type: "aux_pane", title: "Taste Hub", hideFloatingComposer: true },
          { type: "global", title: "Taste Hub" }
        ]
      }
    },
    annotations: RO
  },
  {
    name: "app_list_themes",
    title: "App List Themes",
    description: "Internal Hub theme listing with dynamic Tailwind v4 facets.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" }, category: { type: "string" }, polarity: { type: "string" },
        colorFamily: { type: "string" }, surfaceFamily: { type: "string" }, harmony: { type: "string" },
        contrastMode: { type: "string" }, limit: { type: "integer", minimum: 1, maximum: 60 }, offset: { type: "integer", minimum: 0 }
      },
      additionalProperties: false
    },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_get_theme_detail",
    title: "App Theme Detail",
    description: "Internal Hub full theme detail, Tailwind v4 role matches, shape, and exports.",
    inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"], additionalProperties: false },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_list_components",
    title: "App List Components",
    description: "Internal Hub component search & facets.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" }, category: { type: "string" }, group: { type: "string" }, dep: { type: "string" },
        colorFamily: { type: "string" }, sizeTier: { type: "string" }, diverse: { type: "boolean" },
        limit: { type: "integer", minimum: 1, maximum: 40 }, offset: { type: "integer", minimum: 0 }
      },
      additionalProperties: false
    },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_get_component_source",
    title: "App Component Source",
    description: "Internal Hub lazy component source loader.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"], additionalProperties: false },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_list_assets",
    title: "App List Assets",
    description: "Internal Hub asset & rendered SVG grid loader.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string" }, query: { type: "string" }, category: { type: "string" }, stack: { type: "string" },
        includeSvg: { type: "boolean" }, limit: { type: "integer", minimum: 1, maximum: 500 }, offset: { type: "integer", minimum: 0 }
      },
      required: ["kind"],
      additionalProperties: false
    },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_list_templates",
    title: "App List Templates",
    description: "Internal Hub template, FX, diagram, 3D & showcase browser.",
    inputSchema: {
      type: "object",
      properties: { kind: { type: "string" }, query: { type: "string" }, limit: { type: "integer", minimum: 1, maximum: 40 }, offset: { type: "integer", minimum: 0 } },
      required: ["kind"],
      additionalProperties: false
    },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_get_template_preview",
    title: "App Template Preview",
    description: "Internal Hub safe SVG / self-contained srcdoc / source preview loader.",
    inputSchema: {
      type: "object",
      properties: { kind: { type: "string" }, id: { type: "string" }, file: { type: "string" } },
      required: ["id"],
      additionalProperties: false
    },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_search_docs",
    title: "App Search Docs",
    description: "Internal Hub ranked doc/recipe/license/palette search.",
    inputSchema: {
      type: "object",
      properties: { scope: { type: "string" }, query: { type: "string" }, limit: { type: "integer", minimum: 1, maximum: 30 } },
      additionalProperties: false
    },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_check_contrast",
    title: "App Contrast Lab",
    description: "Internal Hub contrast computation.",
    inputSchema: { type: "object", properties: { foreground: { type: "string" }, background: { type: "string" } }, required: ["foreground", "background"], additionalProperties: false },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_get_local_font",
    title: "App Local Font",
    description: "Internal Hub offline local font data URI loader.",
    inputSchema: { type: "object", properties: { file: { type: "string" } }, required: ["file"], additionalProperties: false },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_get_media_preview",
    title: "App Media Preview",
    description: "Internal Hub offline media image data URI loader.",
    inputSchema: { type: "object", properties: { file: { type: "string" } }, required: ["file"], additionalProperties: false },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_get_showcase_asset",
    title: "App Showcase Asset",
    description: "Internal Hub on-demand offline showcase asset data URI loader.",
    inputSchema: { type: "object", properties: { site: { type: "string" }, path: { type: "string" } }, required: ["site", "path"], additionalProperties: false },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  },
  {
    name: "app_math",
    title: "App Design Math",
    description: "Internal Hub OKLCH ramp w/ Tailwind matches, spring-linear, and fluid-clamp calculator.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["oklch", "spring-linear", "fluid-clamp"] },
        color: { type: "string" }, duration: { type: "number" }, bounce: { type: "number" },
        minPx: { type: "number" }, maxPx: { type: "number" }, minVw: { type: "number" }, maxVw: { type: "number" }
      },
      required: ["mode"],
      additionalProperties: false
    },
    _meta: { ui: { visibility: ["app"] } },
    annotations: RO
  }
];
