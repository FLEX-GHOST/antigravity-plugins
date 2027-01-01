#!/usr/bin/env node
import readline from "node:readline";
import { loadManifest, getShardStats } from "./lib/vault.mjs";
import {
  TOOL_DEFINITIONS, executeTool, listResources, listResourceTemplates,
  readResource, completeReference, PROMPTS, getPrompt
} from "./lib/tools.mjs";

const SUPPORTED_PROTOCOLS = new Set(["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]);

const writeMessage = (obj) => process.stdout.write(`${JSON.stringify(obj)}\n`);
const sendResult = (id, result) => writeMessage({ jsonrpc: "2.0", id, result });
const sendError = (id, code, message, data) => {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  writeMessage({ jsonrpc: "2.0", id, error: err });
};

function getServerInfo() {
  const v = loadManifest().data.meta.version || "8.0.0";
  return { name: "frontend-taste", version: v };
}

function handleRequest(msg) {
  const { id, method, params = {} } = msg;
  if (method === "notifications/initialized" || method === "notifications/cancelled") return;
  try {
    if (method === "initialize") {
      const { data: manifest } = loadManifest();
      const st = manifest.meta.verifiedStats || {};
      const protocolVersion = SUPPORTED_PROTOCOLS.has(params.protocolVersion) ? params.protocolVersion : "2025-11-25";
      return sendResult(id, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
          completions: {}
        },
        serverInfo: getServerInfo(),
        instructions:
          `Frontend Taste v${manifest.meta.version} (offline 14-shard Zero-Loss Brotli MCP, Tailwind v4.3.3 26-family OKLab palette matching, token-budgeted cross-domain discover_frontend, EN+AR hybrid BM25F/RRF + MMR diversity + abstention floor, W3C DTCG 2025.10 + shadcn registry:theme, Taste Hub MCP App). ${st.canonicalTopics} topics, ${st.indexedMarkdownDocs} docs, ${(st.recoveredCodeComponents || 0).toLocaleString()} components, ${st.oklchThemes} themes, ${st.builtinPresets} presets, ${(st.bundledInlineSvgIcons || 0).toLocaleString()} inline SVGs (${(st.animatedSvgIcons || 0).toLocaleString()} animated) + ${(st.animatedTsxIcons || 0).toLocaleString()} animated TSX icons, ${st.showcaseSites} showcase sites, ${st.fxComponents} fx components, ${st.structuredRecipes} recipes, ${st.uiAuditRules} UI + ${st.svgAuditRules} SVG rules.`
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

function assert(cond, msg) {
  if (!cond) {
    console.error(`FAIL ${msg}`);
    process.exit(1);
  }
}

function runSelfTest() {
  const { data: manifest, loadMs: bootMs } = loadManifest();
  assert(getShardStats().loadedShards.join(",") === "manifest", "cold boot loaded extra shards");

  const globRes = executeTool("glob_frontend_source", { pattern: "**/*.py" });
  assert(getShardStats().loadedShards.join(",") === "manifest" && !globRes.isError, "zero-shard glob failed");

  const stage1 = executeTool("lookup_frontend_component", { query: "draggable widget grid", limit: 5 });
  const hasLinks = (stage1.content || []).some((c) => c.type === "resource_link" && c.uri?.startsWith("frontend://component/"));
  assert(getShardStats().loadedShards.join(",") === "manifest,comp-index" && hasLinks, "Stage-1 component lookup / resource_link failed");

  const stage2 = executeTool("lookup_frontend_component", { query: "particle agent", includeCode: true, limit: 1 });
  const after = getShardStats().loadedShards;
  assert(!stage2.isError && after.includes("comp-effects") && !after.some((s) => s.startsWith("comp-") && s !== "comp-index" && s !== "comp-effects"), "Stage-2 shard isolation failed");

  const trapDocs = executeTool("query_frontend_docs", { query: "quantumfizz-router-xyz999", format: "json" });
  assert(trapDocs.structuredContent?.abstained === true && trapDocs.structuredContent.results.length === 0, "docs abstention trap failed");

  const trapComp = executeTool("lookup_frontend_component", { query: "quantumfizz-widget-xyz999", format: "json" });
  assert(trapComp.structuredContent?.abstained === true && trapComp.structuredContent.results.length === 0, "component abstention trap failed");

  const trapTheme = executeTool("export_frontend_tokens", { theme: "quantumfizz-theme-xyz999", format: "w3c-dtcg" });
  assert(trapTheme.isError === true, "export_frontend_tokens silently exported wrong theme");

  const arDocs = executeTool("query_frontend_docs", { query: "تصميم لوحة تحكم عربي", format: "json" });
  assert((arDocs.structuredContent?.results?.length || 0) > 0, "Arabic docs search returned 0 results");

  const arTheme = executeTool("lookup_frontend_theme", { query: "داكن بسيط", kind: "oklch-theme", format: "json" });
  assert((arTheme.structuredContent?.oklchThemes?.length || 0) > 0, "Arabic theme search returned 0 results");

  const arComp = executeTool("lookup_frontend_component", { query: "زر زجاجي", format: "json" });
  assert((arComp.structuredContent?.results?.length || 0) > 0, "Arabic component search returned 0 results");

  const dtcgRes = executeTool("export_frontend_tokens", { theme: "vercel", format: "w3c-dtcg", responseFormat: "json" });
  const dtcgObj = JSON.parse(dtcgRes.structuredContent.code);
  assert(dtcgObj.color?.background?.$value?.colorSpace === "oklch" && Array.isArray(dtcgObj.color.background.$value.components) && /^#[0-9a-f]{6}$/.test(dtcgObj.color.background.$value.hex), "DTCG 2025.10 color object invalid");
  assert(dtcgObj.dimension?.radius?.$type === "dimension" && typeof dtcgObj.dimension.radius.$value?.value === "number" && ["px", "rem"].includes(dtcgObj.dimension.radius.$value?.unit), "DTCG 2025.10 dimension object invalid");

  const resolverRes = executeTool("export_frontend_tokens", { theme: "vercel", format: "w3c-dtcg-resolver", responseFormat: "json" });
  const resolverObj = JSON.parse(resolverRes.structuredContent.code);
  assert(resolverObj.$schema === "https://www.designtokens.org/schemas/2025.10/resolver.json" && resolverObj.version === "2025.10" && resolverObj.modifiers?.theme?.contexts?.dark, "DTCG Resolver 2025.10 invalid");

  const shadcnRes = executeTool("export_frontend_tokens", { theme: "vercel", format: "shadcn-registry", responseFormat: "json" });
  const shadcnObj = JSON.parse(shadcnRes.structuredContent.code);
  assert(shadcnObj.$schema === "https://ui.shadcn.com/schema/registry-item.json" && shadcnObj.type === "registry:theme" && shadcnObj.cssVars?.light?.background && !Object.keys(shadcnObj.cssVars.light).some((k) => k.startsWith("--")), "shadcn registry:theme schema invalid");

  const vTsx = executeTool("lookup_frontend_component", { query: "shadcnspace-separator-01", limit: 1 });
  assert((vTsx.content?.[0]?.text || "").includes("V-TSX"), "verbatim-tsx format label bug still present");

  const btnRes = executeTool("lookup_frontend_component", { query: "button", limit: 3, format: "json" });
  assert(btnRes.structuredContent?.results?.[0]?.category === "button" || /button/i.test(btnRes.structuredContent?.results?.[0]?.slug || ""), `button top hit wrong: ${btnRes.structuredContent?.results?.[0]?.id}`);

  const checks = [
    ["resolve_frontend_topic", { topic: "Liqiud Glss 60fps", query: "chromium backdrop" }],
    ["resolve_frontend_topic", { topic: "layout containment single-owner chrome", query: "dividers" }],
    ["resolve_frontend_topic", { topic: "Arabic RTL Naskh letter-spacing", query: "bidi" }],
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
    ["get_frontend_recipe", { name: "Receipt Printer", category: "ecommerce-docs" }],
    ["lookup_frontend_theme", { kind: "oklch-theme", query: "dark minimal", limit: 5 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", category: "glass", limit: 5 }],
    ["lookup_frontend_theme", { kind: "editorial-palette", query: "fintech", limit: 5 }],
    ["lookup_frontend_theme", { kind: "product-palette", query: "dashboard", limit: 5 }],
    ["lookup_frontend_theme", { kind: "type-pairing", query: "editorial", limit: 5 }],
    ["lookup_frontend_asset", { kind: "svg-icon", query: "dashbord", limit: 4 }],
    ["lookup_frontend_asset", { kind: "google-font", query: "arabic", limit: 6 }],
    ["lookup_frontend_asset", { kind: "brand-logo", query: "stripe", limit: 5 }],
    ["lookup_frontend_asset", { kind: "ui-style", query: "minimal", limit: 5 }],
    ["lookup_frontend_asset", { kind: "stack-guideline", query: "server", stack: "nextjs", limit: 4 }],
    ["compute_frontend_math", { mode: "contrast", foreground: "oklch(0.141 0.004 285.824)", background: "#ffffff" }],
    ["compute_frontend_math", { mode: "oklch", color: "#2563eb" }],
    ["compute_frontend_math", { mode: "fluid-clamp", minPx: 18, maxPx: 44, minVw: 375, maxVw: 1440 }],
    ["compute_frontend_math", { mode: "spring-linear", duration: 0.42, bounce: 0.18 }],
    ["compute_frontend_math", { mode: "arabic-rtl", fontFamily: "Amiri", fontSizePx: 36 }],
    ["generate_design_system", { query: "Arabic enterprise SaaS analytics dashboard", stack: "react", rtl: true }],
    ["check_frontend_license", { query: "highcharts" }],
    ["audit_frontend_ui", { code: '<img src="a.png"><div onClick={x} className="blur-3xl bg-clip-text text-transparent transition-all"><Sparkles/></div>', strict: true }],
    ["audit_frontend_svg", { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>', mode: "icon" }],
    ["grep_frontend_source", { pattern: "backdrop-filter", path: "docs/design-vault-21st/", head_limit: 8 }],
    ["lookup_frontend_component", { group: "layout", includeCode: true, limit: 1 }],
    ["lookup_frontend_component", { group: "forms", includeCode: true, limit: 1 }],
    ["lookup_frontend_component", { group: "feedback", limit: 3 }],
    ["lookup_frontend_component", { group: "data", limit: 3 }],
    ["lookup_frontend_component", { group: "commerce", limit: 3 }],
    ["lookup_frontend_component", { group: "effects", includeCode: true, limit: 1 }],
    ["read_frontend_source", { file_path: "components/grid/draggable-widget-grid.tsx", offset: 1, limit: 40 }],
    ["read_frontend_source", { file_path: "rules/AGENTS.md", offset: 1, limit: 35 }],
    ["open_frontend_studio", { theme: "inspower" }],
    ["discover_frontend", { query: "dark emerald fintech dashboard with charts" }],
    ["discover_frontend", { query: "زجاجي داكن", format: "json" }],
    ["list_frontend_facets", { domain: "all" }],
    ["lookup_frontend_theme", { kind: "builtin-preset", query: "vercel", limit: 5 }],
    ["lookup_frontend_theme", { kind: "editor-font", query: "mono", limit: 5 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", colorFamily: "emerald", polarity: "dark", limit: 5 }],
    ["lookup_frontend_theme", { kind: "oklch-theme", surfaceFamily: "olive", limit: 5 }],
    ["lookup_frontend_asset", { kind: "app-interface", query: "button", limit: 5 }],
    ["lookup_frontend_asset", { kind: "product-profile", query: "saas", limit: 5 }],
    ["lookup_frontend_asset", { kind: "ui-reasoning", query: "saas", limit: 5 }],
    ["lookup_frontend_asset", { kind: "fx-component", query: "globe", limit: 5 }],
    ["lookup_frontend_asset", { kind: "fx-effect", query: "ascii", limit: 5 }],
    ["lookup_frontend_asset", { kind: "scene", query: "weather", limit: 5 }],
    ["lookup_frontend_asset", { kind: "moment", query: "closing", limit: 5 }],
    ["lookup_frontend_asset", { kind: "hero", query: "place", limit: 5 }],
    ["lookup_frontend_asset", { kind: "background", query: "mist", limit: 5 }],
    ["lookup_frontend_asset", { kind: "diagram-preset", query: "hub", limit: 5 }],
    ["lookup_frontend_asset", { kind: "object-3d", query: "lamp", limit: 5 }],
    ["lookup_frontend_asset", { kind: "showcase", query: "zenith", limit: 5 }],
    ["lookup_frontend_asset", { kind: "showcase-style", query: "glass", limit: 5 }],
    ["lookup_frontend_asset", { kind: "dt-icon", query: "github", limit: 5 }],
    ["lookup_frontend_asset", { kind: "impeccable-font", query: "inter", limit: 5 }],
    ["read_frontend_source", { file_path: "templates/fx/fx-globe/component.html", offset: 1, limit: 20 }],
    ["read_frontend_source", { file_path: "templates/showcase/sites/atlas-glass/index.html", offset: 1, limit: 20 }],
    ["read_frontend_source", { file_path: "logos/stripe.svg", offset: 1, limit: 20 }],
    ["app_list_themes", { query: "dark", limit: 6 }],
    ["app_get_theme_detail", { slug: "inspower" }],
    ["app_list_components", { query: "card", limit: 5 }],
    ["app_get_component_source", { id: "grid/draggable-widget-grid" }],
    ["app_list_assets", { kind: "svg-icon", query: "arrow", limit: 6 }],
    ["app_list_assets", { kind: "brand-logo", query: "stripe", limit: 2 }],
    ["app_list_templates", { kind: "fx-component", limit: 4 }],
    ["app_get_template_preview", { kind: "fx-component", id: "fx/fx-globe" }],
    ["app_get_template_preview", { kind: "fx-effect", id: "aurora-curtains" }],
    ["app_get_template_preview", { kind: "ui-fragment", id: "ui/stat" }],
    ["app_get_template_preview", { kind: "unslop-example", id: "unslop/dashboard" }],
    ["app_get_template_preview", { kind: "showcase", id: "showcase/atlas-glass" }],
    ["app_get_template_preview", { kind: "diagram-preset", id: "svg-gallery/01-architecture-skill-loading" }],
    ["app_get_template_preview", { kind: "diagram-preset", id: "diagram/hub-tools" }],
    ["app_list_templates", { kind: "ui-fragment", limit: 4 }],
    ["app_list_templates", { kind: "fx-effect", limit: 4 }],
    ["app_list_templates", { kind: "unslop-example", limit: 3 }],
    ["app_list_templates", { kind: "showcase-script", limit: 4 }],
    ["app_list_assets", { kind: "local-font", limit: 6 }],
    ["app_list_assets", { kind: "media-asset", limit: 6 }],
    ["app_list_assets", { kind: "builtin-preset", query: "vercel", limit: 3 }],
    ["app_search_docs", { scope: "docs", query: "liquid glass", limit: 3 }],
    ["app_math", { mode: "oklch", color: "#477452" }],
    ["app_check_contrast", { foreground: "#111111", background: "#ffffff" }],
    ["get_frontend_evidence", {}]
  ];

  const fontList = executeTool("app_list_assets", { kind: "local-font", limit: 20 });
  const fontSample = fontList.structuredContent?.results?.[0];
  assert(fontSample?.file, "local-font listing returned empty");
  const fontLoad = executeTool("app_get_local_font", { file: fontSample.file });
  assert(!fontLoad.isError && fontLoad.structuredContent?.dataUrl?.startsWith("data:font/"), "app_get_local_font failed");

  const mediaList = executeTool("app_list_assets", { kind: "media-asset", limit: 20 });
  const mediaSample = (mediaList.structuredContent?.results || []).find((m) => ["webp", "png", "jpg", "jpeg"].includes(m.ext) && m.bytes < 450000);
  assert(mediaSample?.file, "media-asset listing returned no previewable image");
  const mediaLoad = executeTool("app_get_media_preview", { file: mediaSample.file });
  assert(!mediaLoad.isError && mediaLoad.structuredContent?.dataUrl?.startsWith("data:image/"), "app_get_media_preview failed");

  const iconLogo = executeTool("app_list_assets", { kind: "brand-logo", query: "active", limit: 10 });
  const iconVariant = (iconLogo.structuredContent?.results || []).find((l) => String(l.file || "").includes("-icon.svg"));
  if (iconVariant) assert(typeof iconVariant.svg === "string" && iconVariant.svg.includes("<svg"), "brand-logo -icon.svg SVG failed to load");

  const presetCheck = executeTool("app_list_assets", { kind: "builtin-preset", query: "vercel", limit: 3 });
  assert((presetCheck.structuredContent?.builtinPresets || []).some((p) => p.theme?.slug), "builtin-preset missing matched theme");

  const animSvg = executeTool("app_list_assets", { kind: "svg-icon", category: "line-md", limit: 5 });
  assert((animSvg.structuredContent?.totalMatched || 0) >= 1200, "line-md animated icon expansion missing");

  const pxSvg = executeTool("app_list_assets", { kind: "svg-icon", category: "pixilui", limit: 5 });
  assert((pxSvg.structuredContent?.totalMatched || 0) >= 1400 && (pxSvg.structuredContent?.results?.[0]?.svg || "").includes("pxi-"), "pixilui animated SVG failed");

  const tsxAnim = executeTool("app_list_assets", { kind: "animated-tsx-icon", category: "lucide-animated", limit: 5 });
  assert((tsxAnim.structuredContent?.totalMatched || 0) >= 460 && (tsxAnim.structuredContent?.results?.[0]?.svgPreview || "").includes("data-wa="), "lucide-animated TSX live WAAPI data-wa missing");
  const alignRight = executeTool("app_get_template_preview", { kind: "animated-tsx-icon", id: "lucide-animated:align-right" });
  assert((alignRight.structuredContent?.svgPreview || "").includes("data-ma="), "lucide-animated:align-right geometry animation missing");
  const lhMoment = executeTool("app_get_template_preview", { kind: "moment", id: "liquid-hover" });
  const lhHtml = lhMoment.structuredContent?.srcdoc || "";
  assert(lhMoment.structuredContent?.canSandbox && lhHtml.includes("reduced:()=>false") && lhHtml.includes("moHud") && lhHtml.indexOf("--p-bg: #0b1016") > lhHtml.indexOf("--p-bg: #ffffff"), "liquid-hover CSS cascade or stage focus failed");

  const scAsset = executeTool("app_get_showcase_asset", { site: "aura-parfum", path: "assets/ocean-blue-bottle.webp" });
  assert(!scAsset.isError && scAsset.structuredContent?.dataUrl?.startsWith("data:image/webp;base64,"), "app_get_showcase_asset failed for aura-parfum");
  const zPrev = executeTool("app_get_template_preview", { kind: "showcase", id: "showcase/zenith-saas" });
  assert(zPrev.structuredContent?.canSandbox && (zPrev.structuredContent?.srcdoc?.length || 0) > 50000 && zPrev.structuredContent?.srcdoc?.includes("Dashboard"), "zenith-saas showcase preview empty or stripped");

  const arcComp = executeTool("lookup_frontend_component", { query: "Arc Gallery ReactHive", limit: 3, format: "json" });
  assert((arcComp.structuredContent?.results || []).some((c) => /arc-gallery/i.test(c.id)), "arc-gallery component missing");

  const reuiSa = executeTool("lookup_frontend_component", { query: "ReUI Scroll Area sean0205", limit: 3, format: "json" });
  assert((reuiSa.structuredContent?.results || []).some((c) => /reui-scroll-area/i.test(c.id)), "reui-scroll-area component missing");

  const csaComp = executeTool("lookup_frontend_component", { query: "Container Scroll Animation Aceternity", limit: 3, format: "json" });
  assert((csaComp.structuredContent?.results || []).some((c) => /container-scroll-animation/i.test(c.id)), "container-scroll-animation component missing");

  const crComp = executeTool("lookup_frontend_component", { query: "Cursor Reel ReactHive", limit: 3, format: "json" });
  assert((crComp.structuredContent?.results || []).some((c) => /cursor-reel-reacthive/i.test(c.id)), "cursor-reel-reacthive component missing");

  const hubRes = readResource("ui://frontend-taste/hub.html");
  const bannedTerm = ["context", "7"].join("");
  assert(hubRes && !hubRes._meta?.ui?.csp?.resourceDomains?.length && !/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(hubRes.text || "") && !String(hubRes.text || "").toLowerCase().includes(bannedTerm), "hub.html leaked external font CSP or forbidden string");
  assert(!/wb-search/.test(hubRes.text || ""), "hub.html still contains duplicate Dashboard header .wb-search");

  const ltFonts = executeTool("app_list_assets", { kind: "local-font", category: "arabic", limit: 400 });
  assert((ltFonts.structuredContent?.totalMatched || 0) >= 359 && (ltFonts.structuredContent?.totalCatalog || 0) >= 415, "29LT Arabic local-font catalog missing");
  const ltSample = ltFonts.structuredContent?.results?.[0];
  const ltLoaded = executeTool("app_get_local_font", { file: ltSample?.file });
  assert(!ltLoaded.isError && ltLoaded.structuredContent?.dataUrl?.startsWith("data:font/woff2;base64,"), "29LT woff2 offline font load failed");

  const discFont = executeTool("discover_frontend", { query: "خط عربي 29LT", format: "json" });
  assert((discFont.structuredContent?.results?.fonts?.length || 0) >= 1, "discover_frontend Arabic 29LT font discovery failed");

  const shDlg = executeTool("lookup_frontend_component", { query: "shadcn Dialog", limit: 5, format: "json" });
  assert((shDlg.structuredContent?.results || []).some((c) => c.id === "shadcn-ui/dialog"), "shadcn-ui/dialog TSX missing");

  const duotone = executeTool("app_get_template_preview", { kind: "fx-effect", id: "duotone-grade" });
  assert(duotone.structuredContent?.canSandbox && (duotone.structuredContent?.srcdoc || "").includes("__fxNS.mount"), "duotone-grade fxRuntime.mount fix missing");

  const zenPrev = executeTool("app_get_template_preview", { kind: "showcase", id: "showcase/zenith-saas" });
  assert(zenPrev.structuredContent?.canSandbox && zenPrev.structuredContent?.file === "templates/showcase/sites/zenith-saas/dashboard/index.html" && !(zenPrev.structuredContent?.srcdoc || "").includes("/_next/static/chunks/"), "zenith-saas dashboard or Next.js strip failed");
  const zenHome = executeTool("app_get_template_preview", { kind: "showcase", id: "showcase/zenith-saas", file: "templates/showcase/sites/zenith-saas/index.html" });
  assert(zenHome.structuredContent?.canSandbox && (zenHome.structuredContent?.srcdoc?.length || 0) > 40000, "zenith-saas landing index.html stripped");

  const auraPrev = executeTool("app_get_template_preview", { kind: "showcase", id: "showcase/aura-parfum" });
  assert(auraPrev.structuredContent?.canSandbox && (auraPrev.structuredContent?.srcdoc || "").includes("data:image/webp;base64,") && (auraPrev.structuredContent?.srcdoc || "").includes("AURA_WORLDS"), "aura-parfum inline image/JS failed");

  const flyPrev = executeTool("app_get_template_preview", { kind: "showcase", id: "showcase/flyon-ecommerce" });
  assert(flyPrev.structuredContent?.canSandbox && (flyPrev.structuredContent?.srcdoc || "").includes("StoreOps") && !(flyPrev.structuredContent?.srcdoc || "").includes('src="scripts/ecom-'), "flyon-ecommerce script inlining failed");

  const wgPrev = executeTool("app_get_template_preview", { kind: "showcase", id: "showcase/weatherly-glass" });
  assert(wgPrev.structuredContent?.canSandbox && (wgPrev.structuredContent?.srcdoc || "").includes("open-meteo.com") && (wgPrev.structuredContent?.srcdoc || "").includes("data:image/webp;base64,"), "weatherly-glass offline bundle failed");

  const cupPrev = executeTool("app_get_template_preview", { kind: "object-3d", id: "obj/print-cup" });
  assert(cupPrev.structuredContent?.canSandbox && (cupPrev.structuredContent?.srcdoc || "").includes("definePrint"), "obj/print-cup live WebGL2 sandbox failed");

  const diagPrev = executeTool("app_get_template_preview", { kind: "diagram-preset", id: "diagram/hub-tools" });
  assert(diagPrev.structuredContent?.canSandbox && (diagPrev.structuredContent?.srcdoc || "").includes("TPDiagram.mount"), "diagram/hub-tools live sandbox failed");

  const motPrev = executeTool("app_get_template_preview", { kind: "motion-demo", id: "kit/motion-demo" });
  assert(motPrev.structuredContent?.canSandbox, "kit/motion-demo live sandbox failed");

  const phRes = executeTool("lookup_frontend_asset", { kind: "curated-photo", query: "cafe", limit: 4, format: "json" });
  assert((phRes.structuredContent?.totalCatalog || 0) >= 413 && (phRes.structuredContent?.results?.length || 0) > 0, "curated-photo catalog missing");

  for (const [tool, arg] of checks) {
    const res = executeTool(tool, arg);
    assert(!res.isError && (res.content?.[0]?.text || "").length > 0, `${tool} failed: ${res.content?.[0]?.text}`);
    const def = TOOL_DEFINITIONS.find((t) => t.name === tool);
    if (def?.outputSchema) {
      assert(res.structuredContent && typeof res.structuredContent === "object", `${tool} declared outputSchema but omitted structuredContent`);
    }
  }

  const resList = listResources();
  const tplList = listResourceTemplates();
  assert(resList.length > 0 && tplList.length === 6, "resources/templates failed");
  assert(readResource("frontend://index") && readResource("frontend://topic/frontend/liquid-glass") && readResource("frontend://theme/21st-platform") && readResource("frontend://component/grid/draggable-widget-grid") && readResource("frontend://file/rules/AGENTS.md"), "resource read failed");
  assert(getPrompt("build-saas-dashboard", { product: "telemetry" }) && completeReference({ name: "export-oklch-tokens" }, { name: "format", value: "sh" }).completion.values.includes("shadcn-registry"), "prompts/completions failed");

  const finalTelemetry = getShardStats();
  assert((finalTelemetry.residentCompShards || []).length <= 2 && finalTelemetry.compShardEvictions >= 1, `LRU eviction failed: ${JSON.stringify(finalTelemetry)}`);

  const modelTools = TOOL_DEFINITIONS.filter((t) => !(t._meta?.ui?.visibility?.includes("app") && !t._meta?.ui?.visibility?.includes("model")));
  const staticChars = JSON.stringify(modelTools).length;

  console.log(JSON.stringify({
    ok: true,
    version: manifest.meta.version,
    bootMs,
    staticModelToolsCount: modelTools.length,
    totalToolsCount: TOOL_DEFINITIONS.length,
    staticModelToolsChars: staticChars,
    staticModelToolsEstTokens: Math.round(staticChars / 4),
    hasStudioApp: Boolean(readResource("ui://frontend-taste/hub.html")),
    hasLegacyStudioUri: Boolean(readResource("ui://frontend-taste/studio.html")),
    shardTelemetry: finalTelemetry,
    checksCount: checks.length + 12,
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
