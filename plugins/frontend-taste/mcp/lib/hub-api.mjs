import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadManifest, loadThemesShard, loadAssetsShard, loadTemplatesShard, loadComponentIndexShard,
  loadComponentGroupShard, loadDocsShard, loadRecipesShard, getLogoSvgFile
} from "./vault.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, "../..");
import { searchThemes, searchComponents, searchAssets, getCatalogFacets } from "./asset-search.mjs";
import { computeFrontendMath, parseColor } from "./math-engine.mjs";
import { exportFrontendTokens } from "./token-exporter.mjs";
import { normalizeThemeVars, analyzeThemePalette } from "./tailwind-palette.mjs";
import { checkFrontendLicense } from "./design-system.mjs";
import {
  stripEsModuleSyntax, stripExternalFontLinks, buildShowcasePreview, buildEffectPreview,
  buildDiagramPreview, buildObject3dPreview, buildMotionDemoPreview, buildInlinedTemplateHtml,
  collectUiIconAssetMap, readShowcaseAssetDataUrl
} from "./preview-builder.mjs";

const hexOf = (val, fallback = "#888888") => {
  const p = parseColor(val);
  return p ? p.hex : (val ? String(val) : fallback);
};

const relLum = (val) => {
  const p = parseColor(val);
  if (!p?.linear) return 0.5;
  const [r, g, b] = p.linear;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

function extractModePreview(rawVars, modeFallback) {
  const v = normalizeThemeVars(rawVars);
  const bg = hexOf(v["--background"], modeFallback === "dark" ? "#111114" : "#fafafa");
  const fg = hexOf(v["--foreground"], modeFallback === "dark" ? "#f4f4f5" : "#18181b");
  const card = hexOf(v["--card"] || v["--background"], bg);
  const cardFg = hexOf(v["--card-foreground"] || v["--foreground"], fg);
  const popover = hexOf(v["--popover"] || v["--card"] || v["--background"], card);
  const popoverFg = hexOf(v["--popover-foreground"] || v["--card-foreground"] || v["--foreground"], fg);
  const primary = hexOf(v["--primary"], modeFallback === "dark" ? "#fafafa" : "#18181b");
  const primaryFg = hexOf(v["--primary-foreground"], modeFallback === "dark" ? "#111114" : "#ffffff");
  const secondary = hexOf(v["--secondary"] || v["--muted"] || card, card);
  const secondaryFg = hexOf(v["--secondary-foreground"] || fg, fg);
  const muted = hexOf(v["--muted"] || secondary, secondary);
  const mutedFg = hexOf(v["--muted-foreground"] || fg, fg);
  const accent = hexOf(v["--accent"] || primary, primary);
  const accentFg = hexOf(v["--accent-foreground"] || primaryFg, fg);
  const destructive = hexOf(v["--destructive"], "#dc2626");
  const destructiveFg = hexOf(v["--destructive-foreground"], "#ffffff");
  const border = hexOf(v["--border"], modeFallback === "dark" ? "#27272a" : "#e4e4e7");
  const input = hexOf(v["--input"] || v["--border"], border);
  const ring = hexOf(v["--ring"] || primary, primary);
  const sidebar = hexOf(v["--sidebar"] || card, card);
  const sidebarFg = hexOf(v["--sidebar-foreground"] || fg, fg);
  const sidebarPrimary = hexOf(v["--sidebar-primary"] || primary, primary);
  const sidebarPrimaryFg = hexOf(v["--sidebar-primary-foreground"] || v["--primary-foreground"], primaryFg);
  const sidebarAccent = hexOf(v["--sidebar-accent"] || accent, accent);
  const sidebarAccentFg = hexOf(v["--sidebar-accent-foreground"] || v["--sidebar-foreground"], sidebarFg);
  const sidebarBorder = hexOf(v["--sidebar-border"] || border, border);
  const sidebarRing = hexOf(v["--sidebar-ring"] || ring, ring);
  const success = v["--success"] ? hexOf(v["--success"]) : "";
  const warning = v["--warning"] ? hexOf(v["--warning"]) : "";
  const charts = [1, 2, 3, 4, 5]
    .map((i) => v[`--chart-${i}`])
    .filter(Boolean)
    .map((c) => hexOf(c));
  const bgLum = relLum(bg);
  const sideLum = relLum(sidebar);
  const flags = [];
  if (modeFallback === "light" && bgLum < 0.28) flags.push("dark-bg-in-light");
  if (modeFallback === "dark" && bgLum > 0.65) flags.push("light-bg-in-dark");
  if (Math.abs(bgLum - sideLum) > 0.45) flags.push("sidebar-bg-mismatch");
  if (Math.abs(relLum(bg) - relLum(card)) > 0.45) flags.push("card-bg-mismatch");
  return {
    bg, fg, card, cardFg, popover, popoverFg, primary, primaryFg, secondary, secondaryFg,
    muted, mutedFg, accent, accentFg, destructive, destructiveFg, border, input, ring,
    sidebar, sidebarFg, sidebarPrimary, sidebarPrimaryFg, sidebarAccent, sidebarAccentFg,
    sidebarBorder, sidebarRing, success, warning, charts,
    bgLum: Number(bgLum.toFixed(3)),
    flags,
    radius: v["--radius"] || "0.5rem",
    spacing: v["--spacing"] || "",
    letterSpacing: v["--letter-spacing"] || v["--tracking-normal"] || "",
    fontSans: v["--font-sans"] || "",
    fontSerif: v["--font-serif"] || "",
    fontMono: v["--font-mono"] || "",
    shadowCss: v["--computed-shadow"] || "",
    shadowSm: v["--shadow-sm"] || "",
    shadowLg: v["--shadow-lg"] || "",
    hasDedicatedSidebar: Boolean(v["--sidebar"] || v["--sidebar-background"])
  };
}

export function compactThemeRow(t) {
  return {
    slug: t.slug,
    name: t.name,
    styleCategories: (t.styleCategories || (t.categories || []).filter((c) => c !== "dark" && c !== "light")).slice(0, 6),
    polarity: t.polarity || "dual-balanced",
    primaryFamily: t.primaryFamily || "neutral",
    surfaceFamily: t.surfaceFamily || "neutral",
    darkSurfaceFamily: t.darkSurfaceFamily || t.surfaceFamily || "neutral",
    brandFamilies: t.brandFamilies || [],
    chartFamilies: t.chartFamilies || [],
    destructiveFamily: t.destructiveFamily || null,
    paletteFamilies: t.paletteFamilies || [],
    harmony: t.harmony || null,
    shape: t.shape || null,
    qualityScore: t.qualityScore ?? null,
    contrastWarning: Boolean(t.contrastWarning),
    contrastSummary: t.contrastSummary || null,
    vibe: (t.vibe || "").slice(0, 140),
    light: extractModePreview(t.light, "light"),
    dark: extractModePreview(t.dark, "dark")
  };
}

export function buildThemeBundle(slug) {
  const { data } = loadThemesShard();
  const hit = (data.themes || []).find((t) => t.slug === slug) || data.themes?.[0];
  if (!hit) return null;
  const formats = ["tailwind-v4", "w3c-dtcg", "w3c-dtcg-resolver", "shadcn-registry", "css-light-dark", "json"];
  const exportsMap = {};
  for (const f of formats) {
    const res = exportFrontendTokens({ theme: hit.slug, format: f });
    if (!res.error) exportsMap[f] = res.code;
  }
  const pairs = [
    ["bg/fg", "--foreground", "--background"],
    ["card/fg", "--card-foreground", "--card"],
    ["primary/fg", "--primary-foreground", "--primary"],
    ["accent/fg", "--accent-foreground", "--accent"],
    ["muted/bg", "--muted-foreground", "--background"],
    ["destructive/fg", "--destructive-foreground", "--destructive"]
  ];
  const computePairs = (modeVars) => pairs.map(([label, fgK, bgK]) => {
    if (!modeVars?.[fgK] || !modeVars?.[bgK]) return null;
    const c = computeFrontendMath({ mode: "contrast", foreground: modeVars[fgK], background: modeVars[bgK] });
    return { label, fg: c.foreground?.hex, bg: c.background?.hex, wcag: c.wcagRatio, apca: c.apcaLc, passAA: c.wcagPass?.normalTextAA };
  }).filter(Boolean);

  const analysis = analyzeThemePalette(hit);
  return {
    ...compactThemeRow(hit),
    bestFor: hit.best_for || [],
    lightRoles: analysis.lightRoles,
    darkRoles: analysis.darkRoles,
    contrastLight: computePairs(hit.light),
    contrastDark: computePairs(hit.dark),
    exports: exportsMap
  };
}

export function buildHubInitialPayload(rawArgs = {}) {
  const { data: manifest } = loadManifest();
  const { data: thData } = loadThemesShard();
  const facets = getCatalogFacets({ domain: "themes" }).themes;
  const initialList = searchThemes({
    kind: "oklch-theme",
    query: rawArgs.query || "",
    category: rawArgs.category || null,
    colorFamily: rawArgs.colorFamily || rawArgs.hue || null,
    limit: 24
  });
  const selectedSlug = rawArgs.theme || initialList.oklchThemes?.[0]?.slug || thData.themes?.[0]?.slug;
  const selected = selectedSlug ? buildThemeBundle(selectedSlug) : null;
  const compare = rawArgs.compareWith ? buildThemeBundle(rawArgs.compareWith) : null;
  const st = manifest.meta.verifiedStats || {};
  return {
    version: manifest.meta.version,
    initialTab: rawArgs.tab || "themes",
    overview: {
      themes: st.oklchThemes || 0,
      presets: st.builtinPresets || 0,
      editorFonts: st.editorCuratedFonts || 0,
      editorialPalettes: st.editorialPalettes || 0,
      productPalettes: st.productPalettes || 0,
      components: st.recoveredCodeComponents || 0,
      componentCategories: st.componentCategoriesCovered || 0,
      inlineIcons: st.bundledInlineSvgIcons || 0,
      animatedSvgIcons: st.animatedSvgIcons || 0,
      animatedTsxIcons: st.animatedTsxIcons || 0,
      dtIcons: st.extraDtIcons || 0,
      logos: st.classifiedBrandLogos || 0,
      templates: st.templateSourceFilesTotal || 0,
      fxComponents: st.fxComponents || 0,
      fxEffects: st.fxEffects || 0,
      uiFragments: st.uiFragments || 0,
      localFonts: st.localFontFiles || 0,
      localFontFamilies: st.localFontFamilies || 0,
      arabicLocalFonts: st.arabicLocalFonts || 0,
      impeccableFonts: st.impeccableFonts || 0,
      googleFonts: st.googleFontsVerified || 0,
      phosphorIcons: st.phosphorUpstreamIcons || 0,
      curatedIcons: st.curatedUiIcons || 0,
      curatedPhotos: st.curatedPhotos || 0,
      motionDemos: st.motionDemos || 0,
      mediaAssets: st.mediaAssetFiles || 0,
      showcaseSites: st.showcaseSites || 0,
      diagrams: st.diagramPresets || 0,
      docs: st.indexedMarkdownDocs || 0,
      recipes: st.structuredRecipes || 0,
      licenses: st.licenseRegistryEntries || 0
    },
    facets: {
      styleCategories: facets.styleCategories,
      paletteFamilies: facets.paletteFamilies,
      brandFamilies: facets.brandFamilies,
      surfaceFamilies: facets.surfaceFamilies,
      harmonies: facets.harmonies,
      polarity: facets.polarity
    },
    initialThemes: (initialList.oklchThemes || []).map((row) => {
      const full = (thData.themes || []).find((t) => t.slug === row.slug);
      return full ? compactThemeRow(full) : row;
    }),
    selected,
    compare
  };
}

export function handleAppTool(name, rawArgs = {}) {
  if (name === "app_list_themes") {
    const { data: thData } = loadThemesShard();
    const lim = Math.min(60, Math.max(1, Number(rawArgs.limit) || 24));
    const off = Math.max(0, Number(rawArgs.offset) || 0);
    const searchRes = searchThemes({
      kind: "oklch-theme",
      query: rawArgs.query || "",
      category: rawArgs.category || null,
      polarity: rawArgs.polarity || null,
      colorFamily: rawArgs.colorFamily || rawArgs.hue || null,
      surfaceFamily: rawArgs.surfaceFamily || null,
      harmony: rawArgs.harmony || null,
      contrastMode: rawArgs.contrastMode || null,
      offset: off,
      limit: lim
    });
    const themes = (searchRes.oklchThemes || []).map((row) => {
      const full = (thData.themes || []).find((t) => t.slug === row.slug);
      return full ? compactThemeRow(full) : row;
    });
    return { ok: true, data: { total: searchRes.oklchThemesMatched ?? (thData.themes || []).length, abstained: Boolean(searchRes.abstained), themes } };
  }

  if (name === "app_get_theme_detail") {
    const bundle = buildThemeBundle(String(rawArgs.slug || ""));
    return bundle ? { ok: true, data: bundle } : { ok: false, error: `Theme '${rawArgs.slug}' not found.` };
  }

  if (name === "app_list_components") {
    const res = searchComponents({
      query: rawArgs.query || "",
      category: rawArgs.category || null,
      group: rawArgs.group || null,
      dep: rawArgs.dep || null,
      colorFamily: rawArgs.colorFamily || null,
      sizeTier: rawArgs.sizeTier || null,
      diverse: rawArgs.diverse !== false,
      offset: Number(rawArgs.offset) || 0,
      limit: Math.min(40, Math.max(1, Number(rawArgs.limit) || 20))
    });
    const facets = getCatalogFacets({ domain: "components", limit: 80 }).components;
    return {
      ok: true,
      data: {
        ...res,
        facets: {
          groups: facets.groups,
          deps: facets.deps,
          dominantFamilies: facets.dominantFamilies,
          sizeTiers: facets.sizeTiers,
          topCategories: facets.categoriesPage
        }
      }
    };
  }

  if (name === "app_get_component_source") {
    const id = String(rawArgs.id || "").trim().toLowerCase();
    const cat = loadComponentIndexShard().data.catalog || [];
    const hit = cat.find((c) => c.id.toLowerCase() === id || c.slug.toLowerCase() === id);
    if (!hit) return { ok: false, error: `Component '${rawArgs.id}' not found.` };
    const files = loadComponentGroupShard(hit.shard).data.files || {};
    const codeText = (files[hit.file] || "").slice(0, 28000);
    const cssText = hit.cssFile ? (files[hit.cssFile] || "").slice(0, 8000) : "";
    const colorSet = new Set();
    for (const m of `${codeText}\n${cssText}`.matchAll(/(?:#[0-9a-f]{6}\b|oklch\([^)]{4,32}\))/gi)) {
      const p = parseColor(m[0]);
      if (p?.hex) colorSet.add(p.hex);
      if (colorSet.size >= 10) break;
    }
    return {
      ok: true,
      data: {
        id: hit.id, name: hit.name, rawName: hit.rawName, slug: hit.slug, format: hit.format,
        category: hit.category, group: hit.group, primarySymbol: hit.primarySymbol,
        props: hit.props || [], hooks: hit.hooks || [], deps: hit.deps || [], aria: hit.aria || [],
        dominantFamilies: hit.dominantFamilies || [], qualityScore: hit.qualityScore ?? null,
        previewColors: [...colorSet],
        bytes: hit.bytes, lines: hit.lines, file: hit.file, cssFile: hit.cssFile || null,
        code: codeText,
        css: cssText
      }
    };
  }

  if (name === "app_list_assets") {
    const kind = String(rawArgs.kind || "svg-icon").toLowerCase();
    const maxLim = kind === "local-font" ? 500 : kind === "builtin-preset" ? 100 : 48;
    const lim = Math.min(maxLim, Math.max(1, Number(rawArgs.limit) || 24));
    const off = Math.max(0, Number(rawArgs.offset) || 0);
    if (["builtin-preset", "editor-font", "editorial-palette", "product-palette", "type-pairing"].includes(kind)) {
      const r = searchThemes({ kind, query: rawArgs.query || "", offset: off, limit: lim });
      if (kind === "builtin-preset") {
        const allThemes = loadThemesShard().data.themes || [];
        r.builtinPresets = (r.builtinPresets || []).map((p) => {
          const hit = allThemes.find((t) => t.slug === p.slug || t.name.toLowerCase() === String(p.name || "").toLowerCase());
          return hit ? { ...p, theme: compactThemeRow(hit) } : p;
        });
      }
      return { ok: true, data: r };
    }
    if (kind === "license") {
      return { ok: true, data: checkFrontendLicense({ query: rawArgs.query || "all", status: rawArgs.category || "all" }) };
    }
    const r = searchAssets({ kind, query: rawArgs.query || "", category: rawArgs.category || null, stack: rawArgs.stack || null, offset: off, limit: lim });
    if (r.error) return { ok: false, error: r.error };
    if (kind === "brand-logo" && rawArgs.includeSvg !== false) {
      r.results = (r.results || []).map((item) => {
        const f = getLogoSvgFile(item.file || `${item.brand}.svg`);
        return { ...item, svg: f?.content ? f.content.slice(0, 12000) : null };
      });
    }
    if (kind === "dt-icon" && rawArgs.includeSvg !== false) {
      const tf = loadTemplatesShard().data.files || {};
      r.results = (r.results || []).map((item) => ({
        ...item,
        svg: tf[item.file] ? tf[item.file].slice(0, 6000) : null
      }));
    }
    if (kind === "svg-icon") {
      const metaFams = loadAssetsShard().data.iconsVault?.meta?.families || {};
      r.familyCounts = Object.fromEntries(Object.entries(metaFams).map(([k, v]) => [k, v.count || 0]));
    }
    if (kind === "animated-tsx-icon") {
      const all = loadTemplatesShard().data.animatedTsxIcons || [];
      const sc = {};
      for (const it of all) sc[it.set] = (sc[it.set] || 0) + 1;
      r.setCounts = sc;
    }
    return { ok: true, data: r };
  }

  if (name === "app_list_templates") {
    const kind = String(rawArgs.kind || "fx-component").toLowerCase();
    const r = searchAssets({ kind, query: rawArgs.query || "", offset: Number(rawArgs.offset) || 0, limit: Math.min(40, Math.max(1, Number(rawArgs.limit) || 24)) });
    if (r.error) return { ok: false, error: r.error };
    if (kind === "background") {
      const files = loadTemplatesShard().data.files || {};
      r.backgroundsCss = files["templates/backgrounds/backgrounds.css"] || "";
    }
    if (kind === "diagram-preset") {
      const files = loadTemplatesShard().data.files || {};
      r.results = (r.results || []).map((d) => {
        const svgF = d.files?.find((f) => f.endsWith(".svg"));
        return svgF && files[svgF] ? { ...d, svg: files[svgF].slice(0, 16000) } : d;
      });
    }
    return { ok: true, data: r };
  }

  if (name === "app_get_template_preview") {
    const td = loadTemplatesShard().data;
    const files = td.files || {};
    const kind = String(rawArgs.kind || "").toLowerCase();
    const id = String(rawArgs.id || "");
    if (rawArgs.file && files[rawArgs.file]) {
      const content = files[rawArgs.file];
      const isSvg = rawArgs.file.endsWith(".svg");
      const isHtml = rawArgs.file.endsWith(".html");
      if (isHtml && rawArgs.file.startsWith("templates/showcase/sites/")) {
        const siteSlug = rawArgs.file.split("/")[3];
        const built = buildShowcasePreview(td, files, siteSlug, rawArgs.file);
        if (built) return { ok: true, data: built };
      }
      return { ok: true, data: { id, file: rawArgs.file, isSvg, svg: isSvg ? content.slice(0, 60000) : null, isExternal: /https?:\/\//i.test(content), content: content.slice(0, 48000) } };
    }
    if (kind === "fx-component" || id.startsWith("fx/")) {
      const fx = (td.fxComponents || []).find((x) => x.id === id);
      if (!fx) return { ok: false, error: `FX component '${id}' not found.` };
      const htmlF = fx.files.find((f) => f.endsWith(".html"));
      const cssF = fx.files.find((f) => f.endsWith(".css"));
      const jsF = fx.files.find((f) => f.endsWith(".js"));
      const html = htmlF ? (files[htmlF] || "") : "";
      const css = cssF ? (files[cssF] || "") : "";
      const js = jsF ? (files[jsF] || "") : "";
      const sysCss = files["templates/dt-system/system.css"] || "";
      const baseCss = files["templates/fx/base.css"] || "";
      const fxJs = files["templates/effects/fx.js"] || "";
      const shared = files["templates/fx/shared.js"] || "";
      const hasExternal = /<script[^>]+src=["']https?:/i.test(html + js);
      const bodyOnly = stripExternalFontLinks(html).replace(/^[\s\S]*?<body[^>]*>/i, "").replace(/<\/body>[\s\S]*$/i, "").replace(/<script\b[^>]*src=[^>]*><\/script>/gi, "");
      const refEffectIds = (td.effects || []).map((e) => e.id).filter((eid) => (html + js).includes(eid));
      const regScripts = refEffectIds.map((eid) => {
        const esrc = files[`templates/effects/${eid}/effect.js`];
        if (!esrc) return "";
        return `try{fx.register((()=>{${stripEsModuleSyntax(esrc, "__efReg")};return __efReg;})());}catch{}`;
      }).join("\n");
      const bundledFx = `const __fxN=(()=>{${stripEsModuleSyntax(fxJs, "__fxDef")};return{__fxDef,shader,color,grainCSS,paletteKind,rng,config,mount,register,normalizePalette,resolveParams,compose};})();\nconst fx=__fxN.__fxDef;\nconst {shader,color:fxColor,grainCSS,paletteKind,rng,config}=__fxN;\n${regScripts}\nconst __sh=(()=>{${stripEsModuleSyntax(shared, "__shDef")};return __shDef;})();\nconst {color,reduced,hoverable,palette,isDark,tone,safe,inkPalette,accentPalette,mount,still,fill,windows,tuned,roundRect,roundRectFade,smoother,whileVisible,held,pauser,bag,paramsOf}=__sh;\n(()=>{${stripEsModuleSyntax(js, "__cxInit")}\nconst root=document.querySelector(".cx");\nif(root&&typeof __cxInit==="function")try{__cxInit(root);}catch(e){console.warn(e);}\n})();`;
      const rawDoc = `<!doctype html><html data-ground="void"><head><meta charset="utf-8"><style>:root{--bg:#0d1016;--surface:#151922;--ink:#eef1f6;--muted:#9aa3b2;--accent:#38bdf8;--accent-ink:#07121a;--action:#eef1f6;--action-ink:#0d1016;--line:rgba(255,255,255,.12);--font-text:system-ui,sans-serif;--font-display:system-ui,sans-serif;--font-mono:ui-monospace,monospace;--r-sm:6px;--r-md:10px;--r-lg:14px;--t-label:12px;--t-small:13px;--t-card:16px}html,body{margin:0;padding:20px;font-family:system-ui,sans-serif;background:var(--bg);color:var(--ink);min-height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:center}${sysCss.slice(0, 40000)}\n${baseCss}\n${css}</style></head><body>${bodyOnly || html}</body></html>`;
      const srcdoc = buildInlinedTemplateHtml(rawDoc, "skills/design-taste-frontend/assets/components", "", bundledFx);
      return { ok: true, data: { id, name: fx.name, isFx: true, canSandbox: !hasExternal, hasExternal, srcdoc: !hasExternal ? srcdoc : null, files: fx.files, html: html.slice(0, 20000), css: css.slice(0, 12000), js: js.slice(0, 16000) } };
    }
    if (kind === "ui-fragment" || id.startsWith("ui/")) {
      const ui = (td.uiFragments || []).find((x) => x.id === id);
      if (!ui) return { ok: false, error: `UI fragment '${id}' not found.` };
      const htmlF = ui.files.find((f) => f.endsWith("fragment.html"));
      const cssF = ui.files.find((f) => f.endsWith("fragment.css"));
      const jsF = ui.files.find((f) => f.endsWith("fragment.js"));
      const baseCss = files["templates/ui/base.css"] || "";
      const uiJs = files["templates/ui/ui.js"] || "";
      const html = htmlF ? (files[htmlF] || "") : "";
      const css = cssF ? (files[cssF] || "") : "";
      const js = jsF ? (files[jsF] || "") : "";
      const hasCode = Boolean(html);
      const bundledJs = `${stripEsModuleSyntax(uiJs, "uiRuntime")}\n(() => {\n${stripEsModuleSyntax(js, "uiMod")}\nconst el = document.querySelector("[data-ui]");\nif (el && typeof uiMod === "function") try{uiMod(el, {});}catch{}\nelse if (el && uiMod?.mount) try{uiMod.mount(el, {});}catch{}\n})();`;
      const rawDoc = hasCode
        ? `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:18px;background:#f5f4f0;color:#18181b;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;box-sizing:border-box}${baseCss}\n${css}</style></head><body>${html}</body></html>`
        : "";
      const srcdoc = hasCode ? buildInlinedTemplateHtml(rawDoc, "skills/design-taste-frontend", "", bundledJs, collectUiIconAssetMap()) : null;
      return { ok: true, data: { id: ui.id, name: ui.name, meta: { look: ui.look }, isFx: hasCode, canSandbox: hasCode, srcdoc, files: ui.files, content: html.slice(0, 32000) } };
    }
    if (kind === "moment") {
      const mo = (td.moments || []).find((x) => x.id === id);
      if (!mo) return { ok: false, error: `Moment '${id}' not found.` };
      const htmlF = mo.files?.find((f) => f.endsWith("demo.html"));
      const cssF = mo.files?.find((f) => f.endsWith("moment.css"));
      const jsF = mo.files?.find((f) => f.endsWith("moment.js"));
      const html = htmlF ? (files[htmlF] || "") : "";
      const css = cssF ? (files[cssF] || "") : "";
      const js = jsF ? (files[jsF] || "") : "";
      const sysCss = (files["templates/dt-system/system.css"] || "").replace(/\/\*[\s\S]*?\*\//g, "");
      const demoCss = (files["templates/moments/_demo/demo.css"] || "").replace(/\/\*[\s\S]*?\*\//g, "");
      const libJs = files["templates/moments/lib.js"] || "";
      const focusCss = `.demo-nav,.demo-footer,.section--hero:not(:has([data-moment])){display:none!important}main>.section--hero{height:auto!important;min-height:auto!important}.section{padding-block:22px!important}.hero-photo{min-height:260px}main{padding-bottom:45vh}#moHud{position:fixed;right:12px;bottom:12px;z-index:50;display:flex;align-items:center;gap:6px;padding:5px 9px;border-radius:9px;background:rgba(12,14,20,.82);color:#f3f4f6;border:1px solid rgba(255,255,255,.16);font:500 11px/1.2 system-ui,sans-serif;backdrop-filter:blur(8px)}#moHud button{border:0;background:#f8fafc;color:#090b10;font:600 10.5px/1 system-ui,sans-serif;padding:4px 8px;border-radius:6px;cursor:pointer}`;
      const triggerHint = mo.trigger === "scroll" ? "Scroll stage" : mo.trigger === "hover" || mo.trigger === "pointer" ? "Move pointer over stage" : mo.trigger === "loop" ? "Continuous motion" : "Live enter motion";
      const hudBtn = mo.trigger === "scroll"
        ? `<button type="button" id="moPlayBtn">Play Scroll</button>`
        : (mo.trigger === "enter" || mo.trigger === "load")
          ? `<button type="button" id="moReplayBtn">Replay</button>`
          : `<button type="button" id="moFocusBtn">Center</button>`;
      const bundled = `(()=>{const __om=window.matchMedia;window.matchMedia=q=>{if(/prefers-reduced-motion|max-width:\\s*639px|pointer:\\s*coarse/i.test(String(q)))return{matches:false,media:q,addEventListener(){},removeEventListener(){}};return __om?__om.call(window,q):{matches:false,media:q,addEventListener(){},removeEventListener(){}};};const __rawLib=(()=>{${stripEsModuleSyntax(libJs, "__moDef")};return{reduced,phone,still,stillWhy,inCard,coarse,clamp,lerp,ease,scrub,once,split,lines,fontsReady,blocks};})();const __moLib={...__rawLib,reduced:()=>false,phone:()=>false,still:()=>false,stillWhy:()=>""};${stripEsModuleSyntax(js, "__moMount")};const root=document.querySelector("[data-moment]");let handle=null;const mountNow=()=>{if(!root||typeof __moMount!=="function")return;if(handle&&handle.destroy)try{handle.destroy();}catch{}try{handle=__moMount(root,JSON.parse(root.dataset.momentOpts||"{}"),__moLib);}catch(e){console.warn(e);}};const hud=document.createElement("div");hud.id="moHud";hud.innerHTML='<span>${mo.name.replace(/'/g, "")} · ${triggerHint}</span>${hudBtn}';document.body.appendChild(hud);const focusEl=()=>{if(!root)return;const r=root.getBoundingClientRect();window.scrollTo({top:Math.max(0,window.scrollY+r.top-20),behavior:"instant"});};requestAnimationFrame(()=>{focusEl();mountNow();});window.addEventListener("load",()=>setTimeout(focusEl,30),{once:true});const pb=document.getElementById("moPlayBtn");if(pb&&root){pb.addEventListener("click",()=>{const top=Math.max(0,root.getBoundingClientRect().top+window.scrollY-120);const end=Math.min(document.documentElement.scrollHeight-window.innerHeight,top+Math.max(root.offsetHeight,460));const t0=performance.now();const dur=2200;const step=t=>{const p=Math.min(1,(t-t0)/dur);const e=p<0.5?2*p*p:1-Math.pow(-2*p+2,2)/2;window.scrollTo(0,top+(end-top)*e);if(p<1)requestAnimationFrame(step);};requestAnimationFrame(step);});}const rb=document.getElementById("moReplayBtn");if(rb){rb.addEventListener("click",()=>{focusEl();mountNow();});}const fb=document.getElementById("moFocusBtn");if(fb)fb.addEventListener("click",focusEl);})();`;
      const cleaned = html ? stripExternalFontLinks(html)
        .replace(/<link[^>]+href=["'](?!https?:|data:)[^"']+\.css["'][^>]*>/gi, "")
        .replace(/<link[^>]+rel=["']modulepreload["'][^>]*>/gi, "")
        .replace(/<script[^>]+src=["'][^"']*moments\.js["'][^>]*><\/script>/gi, "") : "";
      const inlined = cleaned ? buildInlinedTemplateHtml(cleaned, `skills/design-taste-frontend/assets/moments/${mo.id}`, `${css}\n${focusCss}`, bundled, null, `${sysCss}\n${demoCss}`) : "";
      return { ok: true, data: { id: mo.id, name: mo.name, meta: mo, isFx: Boolean(inlined), canSandbox: Boolean(inlined) && !/src=["']https?:/i.test(inlined), srcdoc: inlined, files: mo.files || [], content: `${html}\n${css}`.slice(0, 36000) } };
    }
    if (kind === "scene") {
      const sc = (td.scenes || []).find((x) => x.id === id);
      if (!sc) return { ok: false, error: `Scene '${id}' not found.` };
      const htmlF = sc.files?.find((f) => f.endsWith("demo.html"));
      const cssF = sc.files?.find((f) => f.endsWith("scene.css"));
      const jsF = sc.files?.find((f) => f.endsWith("scene.js"));
      const html = htmlF ? (files[htmlF] || "") : "";
      const css = cssF ? (files[cssF] || "") : "";
      const js = jsF ? (files[jsF] || "") : "";
      const sysCss = (files["templates/dt-system/system.css"] || "").replace(/\/\*[\s\S]*?\*\//g, "");
      const demoCss = (files["templates/scenes/_demo/demo.css"] || "").replace(/\/\*[\s\S]*?\*\//g, "");
      const scenesCss = (files["templates/scenes/scenes.css"] || "").replace(/\/\*[\s\S]*?\*\//g, "");
      const libJs = files["templates/scenes/lib.js"] || "";
      let printShim = "";
      if (js.includes("attachPrint")) {
        const p3d = files["templates/objects3d/_print-core/print3d.js"] || "";
        const objMatch = html.match(/"object"\s*:\s*"(print-[\w-]+)"/);
        const objId = objMatch ? objMatch[1] : "";
        const objSrc = objId ? (files[`templates/objects3d/${objId}/object.js`] || "") : "";
        const objMapBlock = p3d && objSrc
          ? `const __P3=(()=>{${stripEsModuleSyntax(p3d, "__defP3")};return{definePrint,EFFECTS,glslProblems,FB,RENDER_REF,mixColor,paintColor,readPalette,normalizePalette,isDarkPaper,groundPalette,COMMON_PARAMS,config,liveContexts,poolInfo};})();const {definePrint,EFFECTS,glslProblems,FB,RENDER_REF,mixColor,paintColor,readPalette,normalizePalette,isDarkPaper,groundPalette,COMMON_PARAMS,config}=__P3;const __OBJ_MAP={${JSON.stringify(objId)}:(()=>{${stripEsModuleSyntax(objSrc, "__oDef")};return __oDef;})()};`
          : `const __OBJ_MAP={};`;
        printShim = `${objMapBlock}const attachPrint=(host,{object,effect,params={},palette}={})=>{let print=null,last=0,dead=false,awake=false;const turnTo=(deg,force)=>{if(!print){last=deg;return;}if(!force&&Math.abs(deg-last)<0.8)return;last=deg;const a=((deg+180)%360+360)%360-180;try{print.set({angle:a});print.pose&&print.pose({t:0});}catch{}};const wake=()=>{if(dead||awake||!host.isConnected)return;const m=__OBJ_MAP[object];if(!m)return;awake=true;const p={transparent:1,turn:0,interactive:0,shadow:0.55,size:0.96,angle:0,...(effect?{effect}:{}),...params};try{print=m.mount(host,{place:"none",params:p,palette});host.classList.add("is-awake");turnTo(last,true);}catch{host.classList.add("is-failed");awake=false;}};const sleep=()=>{awake=false;if(print){try{print.destroy();}catch{}print=null;host.classList.remove("is-awake");}};return{wake,sleep,turnTo,get print(){return print;},get awake(){return!!print;},destroy(){dead=true;sleep();}};};`;
      }
      const focusCss = `.demo-nav,.demo-footer,.section--hero:not([data-big-scene]):not(:has([data-big-scene])){-webkit-appearance:none;display:none!important}#scHud{position:fixed;right:12px;bottom:12px;z-index:50;display:flex;align-items:center;gap:6px;padding:5px 9px;border-radius:9px;background:rgba(12,14,20,.82);color:#f3f4f6;border:1px solid rgba(255,255,255,.16);font:500 11px/1.2 system-ui,sans-serif;backdrop-filter:blur(8px)}#scHud button{border:0;background:#f8fafc;color:#090b10;font:600 10.5px/1 system-ui,sans-serif;padding:4px 8px;border-radius:6px;cursor:pointer}`;
      const bundled = `(()=>{const __om=window.matchMedia;window.matchMedia=q=>{if(/prefers-reduced-motion|max-width:\\s*767px|pointer:\\s*coarse/i.test(String(q)))return{matches:false,media:q,addEventListener(){},removeEventListener(){}};return __om?__om.call(window,q):{matches:false,media:q,addEventListener(){},removeEventListener(){}};};const __rawSc=(()=>{${stripEsModuleSyntax(libJs, "__scDef")};return{reduced,phone,isPhone,coarse,clamp,lerp,mix,damp,ease,seg,track,wait,fontsReady,token,hex,scene,stage,ready,split,unsplit,fitLine,glslCheck,glBudget,gl};})();const __scLib={...__rawSc,reduced:()=>false,phone:()=>false,isPhone:()=>false,scene:(r,sp)=>__rawSc.scene(r,{...(sp||{}),minWidth:0,minHeight:0})};const {reduced,phone,isPhone,coarse,clamp,lerp,mix,damp,ease,seg,track,wait,fontsReady,token,hex,scene,stage,ready,split,unsplit,fitLine,glslCheck,glBudget,gl}=__scLib;${printShim}${stripEsModuleSyntax(js, "__scMount")};const root=document.querySelector("[data-big-scene]");const hud=document.createElement("div");hud.id="scHud";hud.innerHTML='<span>${sc.name.replace(/'/g, "")}</span><button type="button" id="scPlayBtn">Play Scroll</button>';document.body.appendChild(hud);const focusEl=()=>{if(!root)return;const r=root.getBoundingClientRect();window.scrollTo({top:Math.max(0,window.scrollY+r.top),behavior:"instant"});};requestAnimationFrame(()=>{focusEl();if(root&&typeof __scMount==="function")try{__scMount(root,JSON.parse(root.dataset.bigSceneOpts||"{}"),__scLib);}catch(e){console.warn(e);}});window.addEventListener("load",()=>setTimeout(focusEl,30),{once:true});const pb=document.getElementById("scPlayBtn");if(pb&&root){pb.addEventListener("click",()=>{const top=Math.max(0,root.getBoundingClientRect().top+window.scrollY);const end=Math.min(document.documentElement.scrollHeight-window.innerHeight,top+Math.max(root.offsetHeight-window.innerHeight,420));const t0=performance.now();const dur=2600;const step=t=>{const p=Math.min(1,(t-t0)/dur);const e=p<0.5?2*p*p:1-Math.pow(-2*p+2,2)/2;window.scrollTo(0,top+(end-top)*e);if(p<1)requestAnimationFrame(step);};requestAnimationFrame(step);});}})();`;
      const cleaned = html ? stripExternalFontLinks(html)
        .replace(/<link[^>]+href=["'](?!https?:|data:)[^"']+\.css["'][^>]*>/gi, "")
        .replace(/<script[^>]+src=["'][^"']*(?:scenes|auto)\.js["'][^>]*><\/script>/gi, "") : "";
      const inlined = cleaned ? buildInlinedTemplateHtml(cleaned, `skills/design-taste-frontend/assets/scenes/${sc.id}`, `${css}\n${focusCss}`, bundled, null, `${sysCss}\n${demoCss}\n${scenesCss}`) : "";
      return { ok: true, data: { id: sc.id, name: sc.name, meta: sc, isFx: Boolean(inlined), canSandbox: Boolean(inlined) && !/src=["']https?:/i.test(inlined), srcdoc: inlined, files: sc.files || [], content: `${html}\n${css}`.slice(0, 36000) } };
    }
    if (kind === "unslop-example" || id.startsWith("unslop/")) {
      const ex = (td.unslopExamples || []).find((x) => x.id === id);
      if (!ex || !files[ex.file]) return { ok: false, error: `Unslop example '${id}' not found.` };
      const html = buildInlinedTemplateHtml(files[ex.file], "skills/unslop/examples");
      return { ok: true, data: { id: ex.id, name: ex.name, file: ex.file, isFx: true, canSandbox: !/src=["']https?:/i.test(html), srcdoc: html, content: files[ex.file].slice(0, 48000) } };
    }
    if (kind === "motion-demo" || id.startsWith("kit/")) {
      const built = buildMotionDemoPreview(td, files, id);
      return built ? { ok: true, data: built } : { ok: false, error: `Demo '${id}' not found.` };
    }
    if (kind === "showcase-script" || id.startsWith("sc-script/")) {
      const sc = (td.showcaseScripts || []).find((x) => x.id === id);
      return sc && files[sc.file]
        ? { ok: true, data: { id: sc.id, name: sc.name, file: sc.file, content: files[sc.file].slice(0, 40000) } }
        : { ok: false, error: `Showcase script '${id}' not found.` };
    }
    if (kind === "fx-effect") {
      const built = buildEffectPreview(td, files, id);
      return built ? { ok: true, data: built } : { ok: false, error: `Effect '${id}' not found.` };
    }
    if (kind === "hero") {
      const hr = (td.heroes || []).find((x) => x.id === id);
      if (!hr) return { ok: false, error: `Hero '${id}' not found.` };
      const hf = hr.files?.[0];
      const rawHtml = hf ? (files[hf] || "") : "";
      const hasExternal = /<script[^>]+src=["']https?:/i.test(rawHtml);
      const html = rawHtml ? buildInlinedTemplateHtml(rawHtml, "skills/design-taste-frontend/assets/layout") : "";
      return { ok: true, data: { id: hr.id, name: hr.name, isFx: Boolean(html), canSandbox: Boolean(html) && !hasExternal, srcdoc: html || null, file: hf, content: rawHtml.slice(0, 32000) || JSON.stringify(hr, null, 2) } };
    }
    if (kind === "background") {
      const bg = (td.backgrounds || []).find((x) => x.id === id);
      if (!bg) return { ok: false, error: `Background '${id}' not found.` };
      const css = files["templates/backgrounds/backgrounds.css"] || "";
      const js = files["templates/backgrounds/backgrounds.js"] || "";
      const srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100vh;overflow:hidden;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif}.demo{padding:18px 24px;border-radius:10px;border:1px solid rgba(128,128,128,.35);backdrop-filter:blur(6px);background:rgba(128,128,128,.12);font-weight:600;color:inherit}${css}</style></head><body class="${bg.className}" data-ground="${bg.id}"><div class="demo">${bg.name} (.${bg.className})</div><script>${js.replace(/<\/script>/gi, "<\\/script>")}<\/script></body></html>`;
      return { ok: true, data: { id: bg.id, name: bg.name, isFx: true, canSandbox: true, srcdoc: srcdoc.slice(0, 95000), content: JSON.stringify(bg, null, 2) } };
    }
    if (kind === "diagram-preset" || id.startsWith("svg-gallery/") || id.startsWith("diagram/")) {
      const built = buildDiagramPreview(td, files, id);
      return built ? { ok: true, data: built } : { ok: false, error: `Diagram '${id}' not found.` };
    }
    if (kind === "showcase-style" || id.startsWith("style/")) {
      const st = (td.showcaseStyles || []).find((x) => x.id === id);
      return st && files[st.file]
        ? { ok: true, data: { id, name: st.name, file: st.file, content: files[st.file].slice(0, 36000) } }
        : { ok: false, error: `Style '${id}' not found.` };
    }
    if (kind === "showcase" || id.startsWith("showcase/")) {
      const siteSlug = id.replace(/^showcase\//, "");
      const built = buildShowcasePreview(td, files, siteSlug);
      return built ? { ok: true, data: built } : { ok: false, error: `Showcase '${id}' not found.` };
    }
    if (kind === "animated-tsx-icon" || /^(?:lucide-animated|heroicons-animated|animateicons-(?:lucide|huge)):/.test(id)) {
      const ic = (td.animatedTsxIcons || []).find((x) => x.id === id);
      if (!ic) return { ok: false, error: `Animated TSX icon '${id}' not found.` };
      return { ok: true, data: { id: ic.id, name: ic.name, set: ic.set, license: ic.license, deps: ic.deps, file: ic.file, svgPreview: ic.svgPreview, code: (files[ic.file] || "").slice(0, 32000) } };
    }
    if (kind === "object-3d" || id.startsWith("obj/")) {
      const built = buildObject3dPreview(td, files, id);
      return built ? { ok: true, data: built } : { ok: false, error: `Object '${id}' not found.` };
    }
    return { ok: true, data: { id, content: JSON.stringify(searchAssets({ kind: kind || "fx-effect", query: id, limit: 1 }).results?.[0] || {}, null, 2) } };
  }

  if (name === "app_search_docs") {
    const scope = String(rawArgs.scope || "docs").toLowerCase();
    const q = String(rawArgs.query || "").trim();
    const lim = Math.min(30, Math.max(1, Number(rawArgs.limit) || 12));
    if (scope === "topics") {
      const m = loadManifest();
      const rows = q ? m.topicIndex.search(q, { limit: lim, minScore: 2.0 }).map((r) => ({ ...r.doc, score: +r.score.toFixed(2) })) : m.data.topics;
      return { ok: true, data: { scope, results: rows.slice(0, lim) } };
    }
    if (scope === "recipes") {
      const rIdx = loadRecipesShard();
      const rows = q
        ? rIdx.recipeIndex.search(q, { limit: lim, minScore: 3.0, requireBaseHit: true }).map((r) => ({ id: r.doc.id, name: r.doc.name, category: r.doc.category, summary: r.doc.summary, code: (r.doc.code || "").slice(0, 8000), score: +r.score.toFixed(2) }))
        : Object.values(rIdx.data.recipes || {}).slice(0, lim).map((r) => ({ id: r.id, name: r.name, category: r.category, summary: r.summary, code: (r.code || "").slice(0, 8000) }));
      return { ok: true, data: { scope, results: rows } };
    }
    const { chunkIndex } = loadDocsShard();
    const rows = q
      ? chunkIndex.search(q, { limit: lim, minScore: 4.0, requireBaseHit: true }).map(({ doc, score }) => ({ topicId: doc.topicId, heading: doc.heading, doc: doc.doc, tokens: doc.tokens, score: +score.toFixed(2), content: doc.content }))
      : chunkIndex.docs.slice(0, lim).map((doc) => ({ topicId: doc.topicId, heading: doc.heading, doc: doc.doc, tokens: doc.tokens, content: doc.content }));
    return { ok: true, data: { scope: "docs", results: rows } };
  }

  if (name === "app_get_local_font") {
    const fonts = loadAssetsShard().data.localFonts || [];
    const hit = fonts.find((f) => f.file === rawArgs.file || f.id === rawArgs.file);
    if (!hit) return { ok: false, error: `Local font '${rawArgs.file}' not found in vault.` };
    const abs = path.resolve(PLUGIN_ROOT, hit.file);
    if (!abs.startsWith(PLUGIN_ROOT) || !fs.existsSync(abs)) return { ok: false, error: "Font file missing on disk." };
    const buf = fs.readFileSync(abs);
    if (buf.length > 2100000) return { ok: false, error: `Font '${hit.file}' exceeds inline preview cap (${buf.length} bytes).` };
    const mime = hit.format === "woff2" ? "font/woff2" : hit.format === "woff" ? "font/woff" : hit.format === "otf" ? "font/otf" : "font/ttf";
    return { ok: true, data: { ...hit, dataUrl: `data:${mime};base64,${buf.toString("base64")}` } };
  }

  if (name === "app_get_media_preview") {
    const media = loadAssetsShard().data.mediaAssets || [];
    const hit = media.find((m) => m.file === rawArgs.file || m.id === rawArgs.file);
    if (!hit) return { ok: false, error: `Media '${rawArgs.file}' not found in vault.` };
    const abs = path.resolve(PLUGIN_ROOT, hit.file);
    if (!abs.startsWith(PLUGIN_ROOT) || !fs.existsSync(abs)) return { ok: false, error: "Media file missing on disk." };
    const buf = fs.readFileSync(abs);
    if (!["webp", "png", "jpg", "jpeg", "ico"].includes(hit.ext) || buf.length > 450000) {
      return { ok: true, data: { ...hit, previewable: false, dataUrl: null } };
    }
    const mime = hit.ext === "jpg" || hit.ext === "jpeg" ? "image/jpeg" : hit.ext === "ico" ? "image/x-icon" : `image/${hit.ext}`;
    return { ok: true, data: { ...hit, previewable: true, dataUrl: `data:${mime};base64,${buf.toString("base64")}` } };
  }

  if (name === "app_get_showcase_asset") {
    const site = String(rawArgs.site || "").trim();
    const rel = String(rawArgs.path || "").trim();
    const dataUrl = readShowcaseAssetDataUrl(site, rel);
    return dataUrl
      ? { ok: true, data: { site, path: rel, dataUrl } }
      : { ok: false, error: `Showcase asset '${site}/${rel}' not found.` };
  }

  if (name === "app_check_contrast") {
    const res = computeFrontendMath({ mode: "contrast", foreground: rawArgs.foreground, background: rawArgs.background });
    return res.error ? { ok: false, error: res.error } : { ok: true, data: res };
  }

  if (name === "app_math") {
    const res = computeFrontendMath(rawArgs);
    return res.error ? { ok: false, error: res.error } : { ok: true, data: res };
  }

  return null;
}
