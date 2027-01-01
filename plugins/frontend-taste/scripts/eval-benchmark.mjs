#!/usr/bin/env node
import { executeTool } from "../mcp/lib/tools.mjs";
import { TOOL_DEFINITIONS } from "../mcp/lib/schemas.mjs";
import { loadManifest } from "../mcp/lib/vault.mjs";

const DOC_CASES = [
  { q: "liquid glass specular rim backdrop-filter", expect: ["/frontend/liquid-glass"] },
  { q: "backdrop-filter url svg 404285923", expect: ["/frontend/60fps-rendering-budget"] },
  { q: "Amiri letter-spacing bdi arabic rtl", expect: ["/frontend/arabic-rtl"] },
  { q: "Corbel Odometer Gauge Heatmap", expect: ["/frontend/saas-datagrid"] },
  { q: "DraggableWidgetGrid HYSTERESIS_INSET", expect: ["/frontend/saas-datagrid"] },
  { q: "SlideToConfirm ReceiptPrinter CheckoutSummary", expect: ["/frontend/ecommerce-docs-cmdk"] },
  { q: "PasswordStrength aria-describedby radiogroup", expect: ["/frontend/wcag-accessibility"] },
  { q: "single-owner mobile bottom clearance container", expect: ["/frontend/layout-containment"] },
  { q: "apple ios 26 icon-only back button", expect: ["/frontend/layout-containment"] },
  { q: "gsap scrolltrigger lenis smooth scroll gate", expect: ["/frontend/gsap-lenis", "/frontend/motion-craft"] },
  { q: "webgl2 dispose dpr cap useFrame allocation", expect: ["/frontend/threejs-webgl"] },
  { q: "core web vitals lcp inp cls hero lazy", expect: ["/frontend/cwv-seo-quality", "/frontend/60fps-rendering-budget"] },
  { q: "tailwind v4 theme inline oklch", expect: ["/frontend/tailwind-v4", "/frontend/themes-oklch"] },
  { q: "react 19 forwardRef view transitions", expect: ["/frontend/vercel-react", "/frontend/react-19"] },
  { q: "zero ai aura radial gradient blur-3xl slop", expect: ["/frontend/zero-ai-slop", "/frontend/design-vault-21st"] },
  { q: "svg favicon currentColor dark browser tab", expect: ["/frontend/modern-css-media", "/frontend/svg-icons", "/frontend/svg-logos"] },
  { q: "highcharts apexcharts commercial license trap", expect: ["/frontend/unlocked-licenses"] },
  { q: "tanstack table sorting aria grid", expect: ["/frontend/saas-datagrid"] },
  { q: "upload queue dropzone transfer", expect: ["/frontend/component-recipes", "/frontend/app-patterns"] },
  { q: "live notification feed progressive flux loader", expect: ["/frontend/component-recipes", "/frontend/app-patterns"] },
  { q: "تصميم لوحة تحكم عربي", expect: ["/frontend/arabic-rtl", "/frontend/saas-datagrid", "/frontend/layout-containment"], ar: true },
  { q: "تباين الالوان والوصول", expect: ["/frontend/wcag-accessibility", "/frontend/themes-oklch"], ar: true },
  { q: "الاداء السريع وتجنب blur", expect: ["/frontend/60fps-rendering-budget", "/frontend/liquid-glass"], ar: true },
  { q: "الخطوط العربية النسخ والاتجاه", expect: ["/frontend/arabic-rtl", "/frontend/modern-css-media"], ar: true },
  { q: "جدول بيانات وفواصل نظيفة", expect: ["/frontend/layout-containment", "/frontend/saas-datagrid"], ar: true },
  { q: "تراخيص المكتبات المجانية", expect: ["/frontend/unlocked-licenses"], ar: true },
  { q: "Liqiud Glss speculr", expect: ["/frontend/liquid-glass"], typo: true },
  { q: "accsebility keybord focus", expect: ["/frontend/wcag-accessibility"], typo: true }
];

const COMP_CASES = [
  { q: "button", match: (r) => r.category === "button" || /button/i.test(r.slug) },
  { q: "draggable widget grid", match: (r) => r.id.includes("draggable-widget-grid") },
  { q: "receipt printer", match: (r) => /receipt/i.test(r.id) },
  { q: "slide to confirm", match: (r) => /slide.*confirm|confirm/i.test(r.id) },
  { q: "password strength", match: (r) => /password/i.test(r.id) },
  { q: "credit card form", match: (r) => /credit.*card|card.*form/i.test(r.id) },
  { q: "glass folder", match: (r) => /glass.*folder|folder/i.test(r.id) },
  { q: "particle agent", match: (r) => /particle/i.test(r.id) },
  { q: "shadcnspace-separator-01", match: (r) => r.id === "separator/shadcnspace-separator-01" },
  { q: "animated buttons", match: (r) => /button/i.test(r.category) || /button/i.test(r.slug) },
  { q: "aurora shaders", match: (r) => /aurora|shader/i.test(r.id) },
  { q: "calendar picker", match: (r) => /calendar|date/i.test(r.id) },
  { q: "kanban board", match: (r) => /kanban/i.test(r.id) },
  { q: "pricing table", match: (r) => /pricing/i.test(r.id) },
  { q: "upload dropzone", match: (r) => /upload|dropzone|file/i.test(r.id) },
  { q: "notification feed", match: (r) => /notification/i.test(r.id) },
  { q: "data table", match: (r) => /table|grid/i.test(r.id) },
  { q: "sidebar navigation", match: (r) => /sidebar|nav/i.test(r.id) },
  { q: "otp input", match: (r) => /otp|pin/i.test(r.id) },
  { q: "toggle switch", match: (r) => /switch|toggle/i.test(r.id) },
  { q: "accordion", match: (r) => /accordion/i.test(r.id) },
  { q: "tooltip", match: (r) => /tooltip/i.test(r.id) },
  { q: "stepper wizard", match: (r) => /stepper|wizard|step/i.test(r.id) },
  { q: "command palette", match: (r) => /command|cmdk|palette/i.test(r.id) },
  { q: "زر زجاجي", match: (r) => /button|glass/i.test(r.id), ar: true },
  { q: "تقويم اختيار تاريخ", match: (r) => /calendar|date/i.test(r.id), ar: true },
  { q: "جدول اسعار", match: (r) => /pricing|table/i.test(r.id), ar: true },
  { q: "كلمة مرور", match: (r) => /password/i.test(r.id), ar: true },
  { q: "اشعارات", match: (r) => /notification|toast|alert/i.test(r.id), ar: true },
  { q: "رفع ملف", match: (r) => /upload|file|dropzone/i.test(r.id), ar: true },
  { q: "calender picker", match: (r) => /calendar|date/i.test(r.id), typo: true },
  { q: "accoridon", match: (r) => /accordion/i.test(r.id), typo: true },
  { q: "shadcn dialog", match: (r) => r.id === "shadcn-ui/dialog" }
];

const THEME_CASES = [
  { q: "vercel", match: (t) => t.slug === "vercel" },
  { q: "supabase", match: (t) => t.slug.includes("supabase") },
  { q: "family-co", match: (t) => t.slug.includes("family-co") },
  { q: "corbel-sage", match: (t) => t.slug.includes("corbel") },
  { q: "modern-minimal", match: (t) => t.slug === "modern-minimal" },
  { q: "catppuccin", match: (t) => t.slug.includes("catppuccin") },
  { q: "dark minimal", match: (t) => t.polarity !== "light-signature" && !/light/i.test(t.slug) },
  { q: "glassmorphism", match: (t) => (t.categories || []).includes("glass") || /glass/i.test(t.vibe || "") },
  { q: "brutalist", match: (t) => (t.categories || []).includes("brutalist") || /brutal/i.test(`${t.slug} ${t.vibe}`) },
  { q: "cyberpunk neon", match: (t) => (t.categories || []).some((c) => c === "cyberpunk" || c === "neon") },
  { q: "warm earthy", match: (t) => (t.categories || []).some((c) => c === "warm" || c === "earthy") },
  { q: "monochrome corporate", match: (t) => (t.categories || []).some((c) => c === "monochrome" || c === "corporate") },
  { q: "داكن بسيط", match: (t) => t.polarity !== "light-signature" && !/light/i.test(t.slug), ar: true },
  { q: "زجاجي عصري", match: (t) => (t.categories || []).includes("glass") || /glass/i.test(t.vibe || ""), ar: true },
  { q: "ثيم دافئ", match: (t) => (t.categories || []).includes("warm") || (t.categories || []).includes("earthy"), ar: true },
  { q: "احادي اللون", match: (t) => (t.categories || []).includes("monochrome"), ar: true },
  { q: "glssmorphism", match: (t) => (t.styleCategories || t.categories || []).includes("glass") || /glass/i.test(t.vibe || ""), typo: true },
  { q: "monocrome", match: (t) => (t.styleCategories || t.categories || []).includes("monochrome"), typo: true },
  { q: "emerald", match: (t) => t.primaryFamily === "emerald" || (t.brandFamilies || []).includes("emerald") || (t.paletteFamilies || []).includes("emerald") },
  { q: "olive surface", match: (t) => t.surfaceFamily === "olive" || t.darkSurfaceFamily === "olive" },
  { q: "زمردي", match: (t) => t.primaryFamily === "emerald" || (t.brandFamilies || []).includes("emerald") || (t.paletteFamilies || []).includes("emerald"), ar: true },
  { q: "كهرماني", match: (t) => t.primaryFamily === "amber" || (t.brandFamilies || []).includes("amber") || (t.paletteFamilies || []).includes("amber"), ar: true },
  { q: "inspower", match: (t) => t.slug === "inspower" && (t.brandFamilies || []).includes("emerald") && (t.brandFamilies || []).includes("yellow") }
];

const ASSET_CASES = [
  { kind: "svg-icon", q: "arrow", match: (r) => /arrow/i.test(r.name) },
  { kind: "svg-icon", q: "arrows", match: (r) => /arrow/i.test(r.name) },
  { kind: "svg-icon", q: "dashbord", match: (r) => /dashboard|layout|gauge|panel/i.test(r.name), typo: true },
  { kind: "svg-icon", q: "شعار بحث", match: (r) => /search/i.test(r.name), ar: true },
  { kind: "google-font", q: "arabic", match: (r) => /arabic/i.test(`${r.subsets} ${r.family}`) },
  { kind: "google-font", q: "Amiri", match: (r) => /amiri/i.test(r.family) },
  { kind: "brand-logo", q: "stripe", match: (r) => /stripe/i.test(r.brand) },
  { kind: "brand-logo", q: "vercel", match: (r) => /vercel/i.test(r.brand) },
  { kind: "ui-style", q: "minimal", match: (r) => /minimal/i.test(`${r["Style Category"]} ${r.Keywords}`) },
  { kind: "chart", q: "time series", match: (r) => /time|line|trend/i.test(`${r["Data Type"]} ${r["Best Chart Type"]}`) },
  { kind: "motion", q: "scroll", match: (r) => /scroll/i.test(`${r.Category} ${r.Trigger} ${r.Keywords}`) },
  { kind: "landing", q: "hero features", match: (r) => /hero/i.test(`${r["Pattern Name"]} ${r.Keywords}`) },
  { kind: "ux-guideline", q: "focus visible keyboard", match: (r) => /focus|keyboard/i.test(`${r.Issue} ${r.Description} ${r.Do}`) },
  { kind: "react-perf", q: "waterfall promise", match: (r) => /waterfall|parallel|promise/i.test(`${r.Issue} ${r.Description} ${r.Do}`) },
  { kind: "curated-icon", q: "search", match: (r) => /search|magnifying/i.test(`${r["Icon Name"]} ${r.Keywords} ${r["Best For"]}`) },
  { kind: "brand-logo", q: "github", match: (r) => /github/i.test(r.brand) },
  { kind: "google-font", q: "cairo", match: (r) => /cairo/i.test(r.family) },
  { kind: "svg-icon", q: "settings", match: (r) => /setting|gear|cog/i.test(r.name) },
  { kind: "svg-icon", q: "archive", match: (r) => /archive/i.test(r.name) },
  { kind: "ui-style", q: "brutalism", match: (r) => /brutal/i.test(`${r["Style Category"]} ${r.Keywords}`) },
  { kind: "chart", q: "distribution statistical", match: (r) => /hist|dist|box|stat/i.test(`${r["Data Type"]} ${r["Best Chart Type"]}`) },
  { kind: "motion", q: "reveal", match: (r) => /reveal|fade|stagger|scroll/i.test(`${r.Category} ${r.Keywords} ${r["GSAP Snippet"]}`) },
  { kind: "stack-guideline", q: "server", stack: "nextjs", match: (r) => /server/i.test(`${r.Guideline} ${r.Description}`) },
  { kind: "phosphor-icon", q: "chart", match: (r) => /chart/i.test(`${r.name} ${(r.tags || []).join(" ")}`) },
  { kind: "local-font", q: "29LT Bukra", match: (r) => /29LT Bukra/i.test(r.family) },
  { kind: "local-font", q: "معاصر مسطح", match: (r) => r.foundry === "29LT", ar: true },
  { kind: "curated-photo", q: "cafe", match: (r) => (r.trades || []).includes("cafe") }
];

const TRAP_DOCS = [
  "quantumfizz-router-xyz999",
  "zzyzx-hyperion-flux-compiler",
  "plorb-kubernetix-orchestrator",
  " خربوطيغيرموجودتماما999",
  "fnord-wombat-telemetry-protocol"
];

const TRAP_COMPS = [
  "quantumfizz-widget-xyz999",
  "zzyzx-component-998877",
  "plorb-modal-v999",
  "خربوطيزرغيرموجود999",
  "fnord-datepicker-abc777"
];

const TRAP_THEMES = [
  "quantumfizz-theme-xyz999",
  "zzyzx-palette-887766",
  "plorb-emerald-omega",
  "ثيمخربوطيغيرموجود",
  "fnord-obsidian-99999"
];

const TRAP_EXPORTS = [
  "quantumfizz-theme-xyz999",
  "nonexistent-brand-palette-777",
  "zzyzx-unknown-theme"
];

function scoreRankList(hits, matchFn) {
  const idx = hits.findIndex(matchFn);
  const hit1 = idx === 0 ? 1 : 0;
  const hit3 = idx >= 0 && idx < 3 ? 1 : 0;
  const hit5 = idx >= 0 && idx < 5 ? 1 : 0;
  const rr = idx >= 0 ? 1 / (idx + 1) : 0;
  const ndcg = idx >= 0 && idx < 10 ? 1 / Math.log2(idx + 2) : 0;
  return { hit1, hit3, hit5, rr, ndcg, rank: idx >= 0 ? idx + 1 : -1 };
}

function percentile(arr, p) {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] || 0;
}

function main() {
  loadManifest();
  const latencies = [];
  const payloadTokens = [];
  const all = [];
  const arAll = [];
  const typoAll = [];
  const misses = [];

  const record = (group, label, res, latencyMs, chars, extra = {}) => {
    latencies.push(latencyMs);
    if (chars > 0) payloadTokens.push(Math.round(chars / 3.8));
    all.push(res);
    if (extra.ar) arAll.push(res);
    if (extra.typo) typoAll.push(res);
    if (!res.hit3) misses.push({ group, label, rank: res.rank, detail: extra.detail });
  };

  for (const c of DOC_CASES) {
    const t0 = performance.now();
    const out = executeTool("query_frontend_docs", { query: c.q, format: "json", maxTokens: 3200 });
    const ms = performance.now() - t0;
    const rows = out.structuredContent?.results || [];
    const seenTopics = [];
    for (const r of rows) if (!seenTopics.includes(r.topicId)) seenTopics.push(r.topicId);
    const sc = scoreRankList(seenTopics, (tid) => c.expect.includes(tid));
    record("docs", c.q, sc, ms, (out.content?.[0]?.text || "").length, { ar: c.ar, typo: c.typo, detail: seenTopics.slice(0, 3) });
  }

  for (const c of COMP_CASES) {
    const t0 = performance.now();
    const out = executeTool("lookup_frontend_component", { query: c.q, limit: 10, format: "json" });
    const ms = performance.now() - t0;
    const rows = out.structuredContent?.results || [];
    const sc = scoreRankList(rows, c.match);
    record("components", c.q, sc, ms, (out.content?.[0]?.text || "").length, { ar: c.ar, typo: c.typo, detail: rows.slice(0, 3).map((r) => r.id) });
  }

  for (const c of THEME_CASES) {
    const t0 = performance.now();
    const out = executeTool("lookup_frontend_theme", { kind: "oklch-theme", query: c.q, limit: 10, format: "json" });
    const ms = performance.now() - t0;
    const rows = out.structuredContent?.oklchThemes || [];
    const sc = scoreRankList(rows, c.match);
    record("themes", c.q, sc, ms, (out.content?.[0]?.text || "").length, { ar: c.ar, typo: c.typo, detail: rows.slice(0, 3).map((r) => `${r.slug}(${r.polarity})`) });
  }

  for (const c of ASSET_CASES) {
    const t0 = performance.now();
    const out = executeTool("lookup_frontend_asset", { kind: c.kind, query: c.q, stack: c.stack, limit: 10, format: "json" });
    const ms = performance.now() - t0;
    const rows = out.structuredContent?.results || [];
    const sc = scoreRankList(rows, c.match);
    record("assets", `${c.kind}:${c.q}`, sc, ms, (out.content?.[0]?.text || "").length, { ar: c.ar, typo: c.typo, detail: rows.slice(0, 2) });
  }

  let abstainedOk = 0;
  const trapFails = [];
  const trapTotal = TRAP_DOCS.length + TRAP_COMPS.length + TRAP_THEMES.length + TRAP_EXPORTS.length;
  for (const q of TRAP_DOCS) {
    const out = executeTool("query_frontend_docs", { query: q, format: "json" });
    if (out.structuredContent?.abstained && !out.structuredContent.results.length) abstainedOk++;
    else trapFails.push({ kind: "docs", q, got: out.structuredContent?.results?.slice(0, 2).map((r) => r.breadcrumb) });
  }
  for (const q of TRAP_COMPS) {
    const out = executeTool("lookup_frontend_component", { query: q, format: "json" });
    if (out.structuredContent?.abstained && !out.structuredContent.results.length) abstainedOk++;
    else trapFails.push({ kind: "comp", q, got: out.structuredContent?.results?.slice(0, 2).map((r) => r.id) });
  }
  for (const q of TRAP_THEMES) {
    const out = executeTool("lookup_frontend_theme", { kind: "oklch-theme", query: q, format: "json" });
    if (out.structuredContent?.abstained && !out.structuredContent.oklchThemes.length) abstainedOk++;
    else trapFails.push({ kind: "theme", q, got: out.structuredContent?.oklchThemes?.slice(0, 2).map((r) => r.slug) });
  }
  for (const q of TRAP_EXPORTS) {
    const out = executeTool("export_frontend_tokens", { theme: q, format: "w3c-dtcg" });
    if (out.isError) abstainedOk++;
    else trapFails.push({ kind: "export", q, got: out.structuredContent?.slug });
  }

  const avg = (arr, key) => Number((arr.reduce((s, x) => s + x[key], 0) / Math.max(1, arr.length)).toFixed(4));
  const modelTools = TOOL_DEFINITIONS.filter((t) => !(t._meta?.ui?.visibility?.includes("app") && !t._meta?.ui?.visibility?.includes("model")));
  const staticChars = JSON.stringify(modelTools).length;

  const report = {
    totalQueries: all.length + trapTotal,
    retrievalQueries: all.length,
    trapQueries: trapTotal,
    metrics: {
      hitAt1: avg(all, "hit1"),
      hitAt3: avg(all, "hit3"),
      hitAt5: avg(all, "hit5"),
      mrr: avg(all, "rr"),
      ndcgAt10: avg(all, "ndcg"),
      arabicHitAt3: avg(arAll, "hit3"),
      typoHitAt3: avg(typoAll, "hit3"),
      abstentionRate: Number((abstainedOk / trapTotal).toFixed(4)),
      staticModelToolsTokensEst: Math.round(staticChars / 4),
      staticModelToolsChars: staticChars,
      medianPayloadTokensEst: percentile(payloadTokens, 50),
      latencyP50Ms: Number(percentile(latencies, 50).toFixed(1)),
      latencyP95Ms: Number(percentile(latencies, 95).toFixed(1))
    },
    misses,
    trapFails
  };

  console.log(JSON.stringify(report, null, 2));
}

main();
