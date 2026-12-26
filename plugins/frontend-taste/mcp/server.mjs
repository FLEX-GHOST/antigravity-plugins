#!/usr/bin/env node
import readline from "node:readline";
import { loadManifest, getShardStats } from "./lib/vault.mjs";
import {
  TOOL_DEFINITIONS, executeTool, listResources, listResourceTemplates,
  readResource, completeReference, PROMPTS, getPrompt
} from "./lib/tools.mjs";

const SERVER_INFO = { name: "frontend-taste", version: "6.0.0" };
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
          "Frontend Taste offline 13-shard partitioned MCP server (v6.0.0, MCP 2025-11-25, 16 read-only tools with rich editorial Markdown default + optional JSON structuredContent, 32 resources + 6 URI templates, 10 prompts, completion/complete, 4-Plane Hybrid RRF + Two-Stage Hierarchical Anti-Dilution Retrieval across 31 canonical /frontend/* topics, 446 Markdown manuals, 183 scripts/rules, AND the full REA-recovered, AST-verified, image-only-filtered, SHA-256 + 64-bit SimHash-deduplicated React/JS + CSS + WebGL/Shader component source vault partitioned into shard-comp-index.br (Stage 1) + 6 lazy-loaded category-group shards (comp-layout, comp-forms, comp-feedback, comp-data, comp-commerce, comp-effects); plus 677 curated Light+Dark OKLCH/shadcn themes across 24 categories / 935 total color systems, 1,576 bundled inline SVG icons / 36,684 upstream, 1,934 Google Fonts, 1,432 brand logos, 89 UI styles, 23 stacks / 1,346 guidelines, 39 curated production recipes, 25 verified licenses, 10 deterministic math modes, 46-rule offline UI auditor, and 18-rule SVG/favicon auditor)."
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
    process.stderr.write(`[frontend-taste-mcp] handler error: ${err?.stack || err}\n`);
    if (id !== undefined) return sendError(id, -32603, err?.message || "Internal server error");
  }
}

function runSelfTest() {
  const { data: manifest, loadMs: bootMs } = loadManifest();
  if (getShardStats().loadedShards.join(",") !== "manifest") {
    console.error("FAIL cold boot loaded extra shards:", getShardStats());
    process.exit(1);
  }
  const globRes = executeTool("glob_frontend_source", { pattern: "**/*.py" });
  if (getShardStats().loadedShards.join(",") !== "manifest" || globRes.isError) {
    console.error("FAIL zero-shard glob loaded extra shard:", getShardStats());
    process.exit(1);
  }
  const stage1CompRes = executeTool("lookup_frontend_component", { query: "draggable widget grid", limit: 5 });
  if (getShardStats().loadedShards.join(",") !== "manifest,comp-index" || stage1CompRes.isError) {
    console.error("FAIL Stage-1 component lookup loaded heavy code shard:", getShardStats());
    process.exit(1);
  }
  const stage2EffectsRes = executeTool("lookup_frontend_component", { query: "particle agent", includeCode: true, limit: 1 });
  const afterEffectsShards = getShardStats().loadedShards;
  if (stage2EffectsRes.isError || !afterEffectsShards.includes("comp-effects") || afterEffectsShards.some((s) => s.startsWith("comp-") && s !== "comp-index" && s !== "comp-effects")) {
    console.error("FAIL Stage-2 single-shard isolation check:", afterEffectsShards);
    process.exit(1);
  }

  const checks = [
    ["resolve_frontend_topic", { topic: "Liqiud Glss 60fps", query: "chromium backdrop" }],
    ["resolve_frontend_topic", { topic: "Arabic RTL Naskh letter-spacing", query: "bidi" }],
    ["resolve_frontend_topic", { topic: "SaaS DataGrid monochrome OKLCH", query: "enterprise" }],
    ["query_frontend_docs", { topicId: "/frontend/liquid-glass", query: "specular rim backdrop-filter", language: "css" }],
    ["query_frontend_docs", { topicId: "/frontend/arabic-rtl", query: "Amiri letter-spacing bdi" }],
    ["query_frontend_docs", { topicId: "/frontend/60fps-rendering-budget", query: "backdrop-filter url svg 404285923", format: "json" }],
    ["get_frontend_recipe", { name: "LiquidGlassButton", category: "liquid-glass" }],
    ["get_frontend_recipe", { name: "Mobile FAB", category: "mobile-responsive" }],
    ["get_frontend_recipe", { name: "Arabic RTL", category: "arabic-rtl" }],
    ["get_frontend_recipe", { name: "GSAP Lenis", category: "motion-gsap" }],
    ["get_frontend_recipe", { name: "WebGL2", category: "webgl-3d" }],
    ["get_frontend_recipe", { name: "Corbel Sales Dashboard", category: "saas-dashboard" }],
    ["get_frontend_recipe", { name: "Draggable Multi-Span Widget Grid", category: "saas-dashboard" }],
    ["get_frontend_recipe", { name: "Analytics Bento", category: "saas-dashboard" }],
    ["get_frontend_recipe", { name: "Credit Card Form", category: "ecommerce-docs" }],
    ["get_frontend_recipe", { name: "Slide to Confirm", category: "ecommerce-docs" }],
    ["get_frontend_recipe", { name: "Thermal Receipt Printer", category: "ecommerce-docs" }],
    ["get_frontend_recipe", { name: "Upload Queue", category: "app-patterns" }],
    ["get_frontend_recipe", { name: "Password Strength", category: "accessibility" }],
    ["get_frontend_recipe", { name: "CSS :has() Self-Aligning Semantic Alert", category: "accessibility" }],
    ["get_frontend_recipe", { name: "Progressive Flux", category: "app-patterns" }],
    ["get_frontend_recipe", { name: "Live Notification Feed", category: "app-patterns" }],
    ["get_frontend_recipe", { name: "Particle Agent", category: "webgl-3d" }],
    ["query_frontend_docs", { topicId: "/frontend/saas-datagrid", query: "Corbel Odometer Gauge Heatmap --cb-sat" }],
    ["query_frontend_docs", { topicId: "/frontend/saas-datagrid", query: "DraggableWidgetGrid HYSTERESIS_INSET backtracking Catmull-Rom" }],
    ["query_frontend_docs", { topicId: "/frontend/ecommerce-docs-cmdk", query: "SlideToConfirm ReceiptPrinter CreditCardForm CheckoutSummary" }],
    ["query_frontend_docs", { topicId: "/frontend/wcag-accessibility", query: "PasswordStrength combineAriaDescribedBy radiogroup alert" }],
    ["query_frontend_docs", { topicId: "/frontend/component-recipes", query: "UploadQueue ProgressiveFluxLoader LiveNotificationFeed 35 screen archetypes" }],
    ["query_frontend_docs", { topicId: "/frontend/threejs-webgl", query: "Particle Agent back-face rim lighting buildBust" }],
    ["lookup_frontend_theme", { kind: "oklch-theme", query: "vercel", limit: 5 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", query: "family-co", limit: 3 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", query: "honey-glow-gold", limit: 3 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", category: "glass", limit: 5 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", category: "brutalist", limit: 5 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", category: "cyberpunk", limit: 5 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", category: "gradient", limit: 5 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", query: "framer", limit: 3 }],
    ["export_frontend_tokens", { theme: "family-co", format: "tailwind-v4" }],
    ["export_frontend_tokens", { theme: "corbel-sage", format: "w3c-dtcg" }],
    ["lookup_frontend_theme", { kind: "editorial-palette", query: "fintech", limit: 5 }],
    ["lookup_frontend_theme", { kind: "product-palette", query: "dashboard", limit: 5 }],
    ["lookup_frontend_theme", { kind: "type-pairing", query: "editorial", limit: 5 }],
    ["lookup_frontend_asset", { kind: "svg-icon", query: "arrow", category: "lucide", limit: 6 }],
    ["lookup_frontend_asset", { kind: "phosphor-icon", query: "chart", limit: 5 }],
    ["lookup_frontend_asset", { kind: "curated-icon", query: "search", limit: 5 }],
    ["lookup_frontend_asset", { kind: "google-font", query: "arabic", limit: 6 }],
    ["lookup_frontend_asset", { kind: "brand-logo", query: "stripe", limit: 5 }],
    ["lookup_frontend_asset", { kind: "ui-style", query: "minimal", limit: 5 }],
    ["lookup_frontend_asset", { kind: "chart", query: "time series", limit: 4 }],
    ["lookup_frontend_asset", { kind: "motion", query: "scroll", limit: 4 }],
    ["lookup_frontend_asset", { kind: "landing", query: "saas", limit: 4 }],
    ["lookup_frontend_asset", { kind: "ux-guideline", query: "focus", limit: 4 }],
    ["lookup_frontend_asset", { kind: "react-perf", query: "waterfall", limit: 4 }],
    ["lookup_frontend_asset", { kind: "stack-guideline", query: "server", stack: "nextjs", limit: 4 }],
    ["export_frontend_tokens", { theme: "21st-platform", format: "tailwind-v4" }],
    ["export_frontend_tokens", { theme: "vercel", format: "w3c-dtcg" }],
    ["export_frontend_tokens", { theme: "modern-minimal", format: "css-light-dark" }],
    ["compute_frontend_math", { mode: "contrast", foreground: "oklch(0.141 0.004 285.824)", background: "#ffffff" }],
    ["compute_frontend_math", { mode: "oklch", color: "#2563eb" }],
    ["compute_frontend_math", { mode: "fluid-clamp", minPx: 18, maxPx: 44, minVw: 375, maxVw: 1440 }],
    ["compute_frontend_math", { mode: "type-scale", basePx: 16, preset: "major-third" }],
    ["compute_frontend_math", { mode: "concentric", outerRadius: 24, paddings: [8, 6], controlHeight: 44 }],
    ["compute_frontend_math", { mode: "spring-linear", duration: 0.42, bounce: 0.18 }],
    ["compute_frontend_math", { mode: "webgl-budget", width: 1440, height: 900, dpr: 3, fps: 60, activeContexts: 1 }],
    ["compute_frontend_math", { mode: "arabic-rtl", fontFamily: "Amiri", fontSizePx: 36 }],
    ["compute_frontend_math", { mode: "cwv-grade", lcpMs: 1850, inpMs: 120, cls: 0.03, ttfbMs: 420 }],
    ["compute_frontend_math", { mode: "spacing-scale", basePx: 4 }],
    ["generate_design_system", { query: "Arabic enterprise SaaS analytics dashboard", stack: "react", rtl: true }],
    ["check_frontend_license", { query: "highcharts" }],
    ["check_frontend_license", { query: "gsap" }],
    ["check_frontend_license", { status: "commercial-trap" }],
    ["audit_frontend_ui", { code: '<img src="a.png"><div onClick={x} className="blur-3xl bg-clip-text text-transparent transition-all"><Sparkles/></div>\n[dir="rtl"] { letter-spacing: 0.05em; font-style: italic; }', strict: true }],
    ["audit_frontend_svg", { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>', mode: "icon" }],
    ["audit_frontend_svg", { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path stroke="currentColor" d="M4 4h24v24H4z"/></svg>', mode: "favicon" }],
    ["grep_frontend_source", { pattern: "backdrop-filter", path: "docs/design-vault-21st/", head_limit: 8 }],
    ["grep_frontend_source", { pattern: "ai-slop-ambient-glow", path: "scripts/", output_mode: "files_with_matches" }],
    ["lookup_frontend_component", { tier: "featured", limit: 25 }],
    ["lookup_frontend_component", { query: "receipt printer", includeCode: true, limit: 2 }],
    ["lookup_frontend_component", { query: "slide to confirm", includeCode: true, limit: 1 }],
    ["lookup_frontend_component", { query: "password strength", includeCode: true, limit: 1 }],
    ["lookup_frontend_component", { query: "credit card form", includeCode: true, limit: 1 }],
    ["lookup_frontend_component", { group: "layout", limit: 5 }],
    ["lookup_frontend_component", { group: "forms", limit: 5 }],
    ["lookup_frontend_component", { group: "feedback", limit: 5 }],
    ["lookup_frontend_component", { group: "data", limit: 5 }],
    ["lookup_frontend_component", { group: "commerce", limit: 5 }],
    ["lookup_frontend_component", { group: "effects", includeCode: true, limit: 2 }],
    ["read_frontend_source", { file_path: "components/grid/draggable-widget-grid.js", offset: 1, limit: 40 }],
    ["read_frontend_source", { file_path: "components/notification/live-notification-feed.js", offset: 1, limit: 40 }],
    ["grep_frontend_source", { pattern: "SlideToConfirm", path: "components/", output_mode: "files_with_matches" }],
    ["read_frontend_source", { file_path: "rules/AGENTS.md", offset: 1, limit: 35 }],
    ["get_frontend_evidence", {}]
  ];

  const summary = [{ tool: "glob_frontend_source(zero-shard)", ms: 0, chars: (globRes.content?.[0]?.text || "").length }];
  for (const [tool, arg] of checks) {
    const t0 = Date.now();
    const res = executeTool(tool, arg);
    if (res.isError || !(res.content?.[0]?.text || "").length) {
      console.error(`FAIL ${tool}:`, res.content?.[0]?.text);
      process.exit(1);
    }
    summary.push({ tool, ms: Date.now() - t0, chars: res.content[0].text.length });
  }

  // Verify resources, URI templates, prompts, and completions
  const resList = listResources();
  const tplList = listResourceTemplates();
  const rIndex = readResource("frontend://index");
  const rTopic = readResource("frontend://topic/frontend/liquid-glass");
  const rTheme = readResource("frontend://theme/21st-platform");
  const rComp = readResource("frontend://component/grid/draggable-widget-grid");
  const rFile = readResource("frontend://file/rules/AGENTS.md");
  const pGet = getPrompt("build-saas-dashboard", { product: "telemetry fleet", stack: "react" });
  const comp = completeReference({ name: "export-oklch-tokens" }, { name: "theme", value: "ver" });
  if (!resList.length || !tplList.length || !rIndex || !rTopic || !rTheme || !rComp || !rFile || !pGet || !comp.completion.values.length) {
    console.error("FAIL MCP resources/prompts/completions verification");
    process.exit(1);
  }

  console.log(JSON.stringify({
    ok: true,
    version: SERVER_INFO.version,
    bootMs,
    shardTelemetry: getShardStats(),
    toolsCount: TOOL_DEFINITIONS.length,
    resourcesCount: resList.length,
    templatesCount: tplList.length,
    promptsCount: PROMPTS.length,
    checksCount: summary.length,
    stats: manifest.meta.verifiedStats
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
