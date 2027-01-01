import {
  loadManifest, loadDocsShard, loadThemesShard, loadRecipesShard, loadComponentIndexShard, getVirtualFile, getShardStats, loadStudioHtml
} from "./vault.mjs";
import { searchAssets } from "./asset-search.mjs";
import { exportFrontendTokens } from "./token-exporter.mjs";
import { UI_RULE_COUNT, SVG_RULE_COUNT } from "./auditor.mjs";

const HUB_URI = "ui://frontend-taste/hub.html";
const LEGACY_STUDIO_URI = "ui://frontend-taste/studio.html";

export const PROMPTS = [
  {
    name: "build-saas-dashboard",
    description: "Design and implement an enterprise SaaS dashboard with monochrome OKLCH DataGrid, Cmd+K palette, CSV export, and zero-scroll mobile cards.",
    arguments: [
      { name: "product", description: "Product domain (e.g. 'fintech telemetry', 'bot fleet admin')", required: true },
      { name: "stack", description: "react | nextjs | astro | vue | svelte", required: false }
    ]
  },
  {
    name: "build-liquid-glass-ui",
    description: "Build a photorealistic ATLAS Liquid Glass interface obeying the strict 60/120fps Chromium rendering budget and zero AI aura rules.",
    arguments: [{ name: "surface", description: "button | sidebar | tabbar | card | checkout", required: false }]
  },
  {
    name: "generate-design-system",
    description: "Synthesize a full multi-domain design system (Design Read, OKLCH theme, typography, style, stack guidelines & anti-slop restraints).",
    arguments: [
      { name: "query", description: "Product & audience description", required: true },
      { name: "stack", description: "react | nextjs | astro | vue | svelte | html-tailwind", required: false }
    ]
  },
  {
    name: "export-oklch-tokens",
    description: "Export verified Light+Dark OKLCH themes to Tailwind v4, W3C DTCG 2025.10, W3C Resolver, shadcn registry:theme, or CSS light-dark().",
    arguments: [
      { name: "theme", description: "Theme slug (e.g. 21st-platform, vercel, modern-minimal, supabase)", required: true },
      { name: "format", description: "tailwind-v4 | w3c-dtcg | w3c-dtcg-resolver | shadcn-registry | css-vars | css-light-dark | json", required: true }
    ]
  },
  {
    name: "audit-ui-code",
    description: `Run the ${UI_RULE_COUNT}-rule offline Frontend Taste UI audit (WCAG 2.2, Zero-AI-Aura, 60/120fps Chromium budget, Arabic RTL, containment & license traps).`,
    arguments: [{ name: "target", description: "Component or stylesheet to audit", required: false }]
  },
  {
    name: "audit-svg-asset",
    description: `Run the ${SVG_RULE_COUNT}-rule offline SVG icon, brand logo, or adaptive dark-tab favicon auditor.`,
    arguments: [{ name: "mode", description: "icon | logo | favicon", required: true }]
  },
  {
    name: "build-arabic-rtl-ui",
    description: "Engineer production Arabic RTL + calligraphic Naskh typography with zero broken cursive joins, logical CSS, <bdi dir='ltr'>, and adaptive favicons.",
    arguments: [{ name: "fontFamily", description: "IBM Plex Sans Arabic | Cairo | Amiri | Scheherazade New", required: false }]
  },
  {
    name: "build-gsap-lenis-landing",
    description: "Build a zero-slop editorial landing page with commercial-free GSAP 3.13+ plugins, React useGSAP cleanup, and the 3-Tier Lenis Smooth Scroll Gate.",
    arguments: [{ name: "brand", description: "Brand or product description", required: true }]
  },
  {
    name: "build-webgl-3d-scene",
    description: "Build a 60/120fps Three.js / WebGL2 scene with DPR cap, IntersectionObserver + document.hidden pause, ResizeObserver cache, and full GPU disposal.",
    arguments: [{ name: "scene", description: "Scene concept (e.g. telemetry sphere, product viewer, fluid shader)", required: true }]
  },
  {
    name: "check-license-compliance",
    description: "Verify frontend dependencies against the verified 2024–2026 Unlocked MIT vs Commercial License Trap registry before installing.",
    arguments: [{ name: "library", description: "Library name or 'all'", required: false }]
  }
];

export const RESOURCE_TEMPLATES = [
  { uriTemplate: "frontend://topic/{topicId}", name: "Frontend Taste Topic Bible", description: "Read full indexed documentation for any canonical /frontend/* topic.", mimeType: "text/markdown" },
  { uriTemplate: "frontend://theme/{slug}", name: "OKLCH Tailwind v4 Theme Export", description: "Read ready-to-paste Tailwind v4 @theme inline Light+Dark tokens for any verified theme.", mimeType: "text/css" },
  { uriTemplate: "frontend://recipe/{category}/{name}", name: "Frontend Production Recipe", description: "Read structured production code recipe by category and name.", mimeType: "application/json" },
  { uriTemplate: "frontend://asset/{kind}/{query}", name: "Frontend Asset Query", description: "Direct URI lookup for svg-icon, google-font, brand-logo, ui-style, chart, or stack-guideline.", mimeType: "application/json" },
  { uriTemplate: "frontend://component/{id}", name: "Component Full Source", description: "Read AST-verified component source directly from its partitioned group shard.", mimeType: "application/json" },
  { uriTemplate: "frontend://file/{filePath}", name: "Virtual Repository File", description: "Read any virtual Markdown manual, linter script, or component source file directly by path.", mimeType: "text/plain" }
];

const HUB_UI_META = {
  ui: {
    prefersBorder: false
  }
};

export function listResources() {
  const { data } = loadManifest();
  const st = data.meta.verifiedStats || {};
  const list = [
    {
      uri: "frontend://index",
      name: `Frontend Taste v${data.meta.version} Vault Index`,
      description: `${st.canonicalTopics} topics, ${(st.virtualFilesTotal || 0).toLocaleString()} virtual files, ${(st.recoveredCodeComponents || 0).toLocaleString()} components, ${st.oklchThemes} themes, ${st.structuredRecipes} recipes, ${UI_RULE_COUNT} UI rules.`,
      mimeType: "application/json"
    },
    ...data.topics.map((t) => ({ uri: `frontend://topic${t.id}`, name: t.title, description: t.summary, mimeType: "text/markdown" }))
  ];
  if (loadStudioHtml()) {
    list.unshift({
      uri: HUB_URI,
      name: "Taste Hub",
      description: "Interactive full-plugin explorer for themes (live charts, sidebar, radius, fonts, shadows), components, SVG icons/logos, FX/showcases/diagrams, docs/recipes, and Design Labs.",
      mimeType: "text/html;profile=mcp-app",
      _meta: HUB_UI_META
    });
  }
  return list;
}

export function listResourceTemplates() {
  return RESOURCE_TEMPLATES;
}

export function readResource(uri) {
  const { data } = loadManifest();
  if (uri === HUB_URI || uri === LEGACY_STUDIO_URI) {
    const html = loadStudioHtml();
    if (!html) return null;
    return {
      uri,
      mimeType: "text/html;profile=mcp-app",
      text: html,
      _meta: HUB_UI_META
    };
  }
  if (uri === "frontend://index") {
    return { uri, mimeType: "application/json", text: JSON.stringify({ meta: data.meta, runtimeShards: getShardStats(), topics: data.topics }, null, 2) };
  }
  if (uri.startsWith("frontend://topic/")) {
    const raw = uri.slice("frontend://topic".length);
    const topicId = raw.startsWith("/frontend/") ? raw : `/frontend/${raw.replace(/^\/+/, "")}`;
    const matched = loadDocsShard().data.chunks.filter((c) => c.topicId === topicId);
    if (!matched.length) return null;
    return { uri, mimeType: "text/markdown", text: matched.map((c) => c.content).join("\n\n---\n\n") };
  }
  if (uri.startsWith("frontend://theme/")) {
    const slug = decodeURIComponent(uri.slice("frontend://theme/".length));
    const res = exportFrontendTokens({ theme: slug, format: "tailwind-v4" });
    if (res.error) return null;
    return { uri, mimeType: "text/css", text: res.code };
  }
  if (uri.startsWith("frontend://recipe/")) {
    const [cat, ...rest] = uri.slice("frontend://recipe/".length).split("/");
    const name = decodeURIComponent(rest.join("/")).toLowerCase();
    const { data: rec } = loadRecipesShard();
    const hit = Object.values(rec.recipes).find((r) => r.category === cat && (r.id.toLowerCase().endsWith(name) || r.name.toLowerCase().includes(name)))
      || Object.values(rec.recipes).find((r) => r.name.toLowerCase().includes(name));
    if (!hit) return null;
    return { uri, mimeType: "application/json", text: JSON.stringify(hit, null, 2) };
  }
  if (uri.startsWith("frontend://asset/")) {
    const [kind, ...rest] = uri.slice("frontend://asset/".length).split("/");
    const q = decodeURIComponent(rest.join("/"));
    const res = searchAssets({ kind, query: q, limit: 15 });
    if (res.error) return null;
    return { uri, mimeType: "application/json", text: JSON.stringify(res, null, 2) };
  }
  if (uri.startsWith("frontend://component/")) {
    const id = decodeURIComponent(uri.slice("frontend://component/".length)).toLowerCase();
    const cat = loadComponentIndexShard().data.catalog || [];
    const hit = cat.find((c) => c.id.toLowerCase() === id || c.slug.toLowerCase() === id);
    if (!hit) return null;
    const f = getVirtualFile(hit.file);
    const cf = hit.cssFile ? getVirtualFile(hit.cssFile) : null;
    return { uri, mimeType: "application/json", text: JSON.stringify({ ...hit, code: f?.content || "", css: cf?.content || "" }, null, 2) };
  }
  if (uri.startsWith("frontend://file/")) {
    const f = getVirtualFile(decodeURIComponent(uri.slice("frontend://file/".length)));
    if (!f) return null;
    return { uri, mimeType: "text/plain", text: f.content };
  }
  return null;
}

export function completeReference(ref = {}, argument = {}) {
  const argName = String(argument.name || "");
  const prefix = String(argument.value || "").toLowerCase();
  const pick = (arr) => {
    const vals = arr.filter((v) => v.toLowerCase().startsWith(prefix)).slice(0, 20);
    return { completion: { values: vals, total: vals.length, hasMore: false } };
  };
  if (argName === "topicId") return pick(loadManifest().data.topics.map((t) => t.id.replace(/^\/frontend\//, "")));
  if (argName === "theme" || argName === "slug") return pick((loadThemesShard().data.themes || []).map((t) => t.slug));
  if (argName === "format") return pick(["tailwind-v4", "w3c-dtcg", "w3c-dtcg-resolver", "shadcn-registry", "css-vars", "css-light-dark", "json"]);
  if (argName === "mode") return pick(ref.name === "audit-svg-asset" ? ["icon", "logo", "favicon"] : ["contrast", "oklch", "fluid-clamp", "type-scale", "concentric", "spring-linear", "webgl-budget", "arabic-rtl", "cwv-grade", "spacing-scale"]);
  if (argName === "kind") return pick(["svg-icon", "phosphor-icon", "curated-icon", "google-font", "brand-logo", "ui-style", "chart", "motion", "landing", "ux-guideline", "react-perf", "stack-guideline"]);
  if (argName === "category") return pick(["liquid-glass", "saas-dashboard", "mobile-responsive", "arabic-rtl", "motion-gsap", "webgl-3d", "ecommerce-docs", "accessibility", "app-patterns", "css-baseline", "svg-icons", "react-19", "tailwind-v4"]);
  if (argName === "stack") return pick(["react", "nextjs", "astro", "vue", "svelte", "html-tailwind", "shadcn", "threejs", "nuxt-ui", "nuxtjs", "angular", "flutter", "swiftui", "react-native"]);
  if (argName === "fontFamily") return pick(["IBM Plex Sans Arabic", "Cairo", "Amiri", "Scheherazade New", "Tajawal", "Rubik"]);
  return { completion: { values: [], total: 0, hasMore: false } };
}

export function getPrompt(name, args = {}) {
  if (name === "build-saas-dashboard") {
    return { description: `Build enterprise SaaS dashboard for ${args.product || "app"}`, messages: [{ role: "user", content: { type: "text", text: `Call generate_design_system(query="${args.product || "enterprise SaaS dashboard"}", stack="${args.stack || "react"}"), get_frontend_recipe(name="DataGrid"), get_frontend_recipe(name="Mobile FAB"), and export_frontend_tokens. Output a one-line Design Read, build modular <=250-line files, then verify with audit_frontend_ui(strict=true).` } }] };
  }
  if (name === "build-liquid-glass-ui") {
    return { description: "Build photorealistic ATLAS Liquid Glass UI obeying 60/120fps budget", messages: [{ role: "user", content: { type: "text", text: `Call query_frontend_docs(topicId="/frontend/liquid-glass", query="${args.surface || "specular rim backdrop"}"), query_frontend_docs(topicId="/frontend/60fps-rendering-budget", query="chromium backdrop-filter"), and get_frontend_recipe(name="LiquidGlassButton"). Verify with audit_frontend_ui(strict=true).` } }] };
  }
  if (name === "generate-design-system") {
    return { description: "Synthesize complete frontend design system", messages: [{ role: "user", content: { type: "text", text: `Call generate_design_system(query="${args.query || "modern web app"}", stack="${args.stack || "react"}") and export_frontend_tokens for the matched OKLCH theme.` } }] };
  }
  if (name === "export-oklch-tokens") {
    return { description: "Export verified OKLCH theme tokens", messages: [{ role: "user", content: { type: "text", text: `Call export_frontend_tokens(theme="${args.theme || "21st-platform"}", format="${args.format || "tailwind-v4"}") and integrate the emitted tokens cleanly.` } }] };
  }
  if (name === "audit-ui-code") {
    return { description: `${UI_RULE_COUNT}-rule offline Frontend Taste UI audit`, messages: [{ role: "user", content: { type: "text", text: `Inspect ${args.target || "the target UI files"} and call audit_frontend_ui(code=..., strict=true) to verify WCAG 2.2, Zero-AI-Aura, 60/120fps Chromium budget, RTL, containment, and layout rules.` } }] };
  }
  if (name === "audit-svg-asset") {
    return { description: `${SVG_RULE_COUNT}-rule offline SVG ${args.mode || "icon"} audit`, messages: [{ role: "user", content: { type: "text", text: `Call audit_frontend_svg(svg=..., mode="${args.mode || "icon"}") and resolve every error and warning.` } }] };
  }
  if (name === "build-arabic-rtl-ui") {
    return { description: "Build production Arabic RTL & Naskh UI", messages: [{ role: "user", content: { type: "text", text: `Call compute_frontend_math(mode="arabic-rtl", fontFamily="${args.fontFamily || "IBM Plex Sans Arabic"}"), get_frontend_recipe(name="Arabic RTL"), and audit_frontend_ui(strict=true).` } }] };
  }
  if (name === "build-gsap-lenis-landing") {
    return { description: "Build GSAP 3.13 + Lenis editorial landing page", messages: [{ role: "user", content: { type: "text", text: `Call resolve_frontend_topic(topic="gsap lenis"), get_frontend_recipe(name="GSAP Lenis"), and check_frontend_license(query="gsap"). Verify with audit_frontend_ui(strict=true).` } }] };
  }
  if (name === "build-webgl-3d-scene") {
    return { description: "Build bounded 60/120fps WebGL2 / Three.js scene", messages: [{ role: "user", content: { type: "text", text: `Call compute_frontend_math(mode="webgl-budget"), get_frontend_recipe(name="WebGL2"), and query_frontend_docs(topicId="/frontend/threejs-webgl", query="${args.scene || "lifecycle disposal"}").` } }] };
  }
  if (name === "check-license-compliance") {
    return { description: "Verify 2024–2026 frontend library licenses", messages: [{ role: "user", content: { type: "text", text: `Call check_frontend_license(query="${args.library || "all"}") before recommending or installing any UI/chart/motion library.` } }] };
  }
  return null;
}
