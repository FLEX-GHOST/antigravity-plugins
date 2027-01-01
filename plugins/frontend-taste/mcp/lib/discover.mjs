import { loadDocsShard, loadRecipesShard, loadManifest } from "./vault.mjs";
import { searchThemes, searchComponents, searchAssets } from "./asset-search.mjs";
import { extractIntentFacets } from "./nlp.mjs";

const ALL_DOMAINS = ["theme", "component", "template", "font", "icon", "logo", "doc", "recipe", "style"];

export function discoverFrontend({
  query = "",
  domains = null,
  colorFamily = null,
  polarity = null,
  maxTokens = 3200
} = {}) {
  const q = String(query || "").trim();
  if (!q) return { error: "Parameter 'query' is required." };

  const intents = extractIntentFacets(q);
  const effectiveColor = colorFamily && colorFamily !== "all"
    ? String(colorFamily).toLowerCase()
    : (intents.colorFamilies[0] || null);
  const effectiveSurface = intents.surfaceFamilies[0] || null;
  const effectivePolarity = polarity && polarity !== "all"
    ? String(polarity).toLowerCase()
    : (intents.polarity || null);

  const requested = Array.isArray(domains) && domains.length
    ? domains.filter((d) => ALL_DOMAINS.includes(d))
    : (intents.domains.length ? [...new Set([...intents.domains, "doc", "theme", "component"])] : ALL_DOMAINS);

  const budget = Math.min(12000, Math.max(600, Number(maxTokens) || 3200));
  const out = {
    version: loadManifest().data.meta.version,
    query: q,
    detectedIntent: {
      polarity: effectivePolarity || "any",
      colorFamilies: effectiveColor ? [effectiveColor, ...intents.colorFamilies.filter((c) => c !== effectiveColor)] : intents.colorFamilies,
      surfaceFamilies: effectiveSurface ? [effectiveSurface, ...intents.surfaceFamilies.filter((s) => s !== effectiveSurface)] : intents.surfaceFamilies,
      styleCategories: intents.categories,
      domains: requested,
      arabic: intents.hasArabic
    },
    budget,
    abstained: true,
    results: {}
  };

  let estChars = 0;
  const capChars = budget * 3.8;
  const addSection = (key, items) => {
    if (!items || !items.length) return;
    out.results[key] = items;
    out.abstained = false;
    estChars += JSON.stringify(items).length;
  };

  if (requested.includes("theme") && estChars < capChars) {
    const tRes = searchThemes({
      kind: "oklch-theme",
      query: q,
      polarity: effectivePolarity || "all",
      colorFamily: effectiveColor || "all",
      surfaceFamily: effectiveSurface || "all",
      limit: 5
    });
    const fallback = !tRes.oklchThemes?.length && (effectiveColor || effectiveSurface || effectivePolarity || intents.categories.length)
      ? searchThemes({
          kind: "oklch-theme",
          query: "",
          category: intents.categories[0] || "all",
          polarity: effectivePolarity || "all",
          colorFamily: effectiveColor || "all",
          surfaceFamily: effectiveSurface || "all",
          limit: 5
        })
      : tRes;
    if (fallback.oklchThemes?.length) {
      addSection("themes", fallback.oklchThemes.map((t) => ({
        slug: t.slug,
        name: t.name,
        polarity: t.polarity,
        primaryFamily: t.primaryFamily,
        surfaceFamily: t.surfaceFamily,
        paletteFamilies: t.paletteFamilies,
        harmony: t.harmony?.type || null,
        qualityScore: t.qualityScore,
        styleCategories: t.styleCategories,
        lightPrimary: t.lightPreview?.primary,
        darkBg: t.darkPreview?.background,
        radius: t.shape?.radius || ""
      })));
    }
  }

  if (requested.includes("component") && estChars < capChars) {
    const cRes = searchComponents({
      query: q,
      colorFamily: effectiveColor || "all",
      diverse: true,
      limit: 5
    });
    const finalC = cRes.results?.length ? cRes : (effectiveColor ? searchComponents({ query: q, diverse: true, limit: 5 }) : cRes);
    if (finalC.results?.length) {
      addSection("components", finalC.results.map((c) => ({
        id: c.id,
        name: c.name,
        format: c.format,
        category: c.category,
        group: c.group,
        primarySymbol: c.primarySymbol,
        dominantFamilies: c.dominantFamilies,
        deps: c.deps,
        qualityScore: c.qualityScore,
        file: c.file
      })));
    }
  }

  if (requested.includes("template") && estChars < capChars) {
    const tplHits = [];
    for (const kind of ["fx-component", "showcase", "hero", "diagram-preset", "fx-effect"]) {
      const r = searchAssets({ kind, query: q, limit: 2 });
      for (const item of r.results || []) {
        tplHits.push({ kind, id: item.id, name: item.name, file: item.files?.[0] || item.pages?.[0]?.path || item.file || null });
      }
    }
    if (tplHits.length) addSection("templates", tplHits.slice(0, 6));
  }

  if (requested.includes("doc") && estChars < capChars) {
    const { chunkIndex } = loadDocsShard();
    const dHits = chunkIndex.search(q, { limit: 4, minScore: 4.5, requireBaseHit: true });
    if (dHits.length) {
      addSection("docs", dHits.map(({ doc, score }) => ({
        topicId: doc.topicId,
        heading: doc.heading,
        doc: doc.doc,
        score: +score.toFixed(2),
        excerpt: String(doc.content || "").slice(0, 260)
      })));
    }
  }

  if (requested.includes("recipe") && estChars < capChars) {
    const { recipeIndex } = loadRecipesShard();
    const rHits = recipeIndex.search(q, { limit: 3, minScore: 4.0, requireBaseHit: true });
    if (rHits.length) {
      addSection("recipes", rHits.map(({ doc, score }) => ({
        id: doc.id,
        name: doc.name,
        category: doc.category,
        score: +score.toFixed(2),
        summary: String(doc.summary || "").slice(0, 140)
      })));
    }
  }

  if (requested.includes("style") && estChars < capChars) {
    const sRes = searchAssets({ kind: "ui-style", query: q, limit: 3 });
    if (sRes.results?.length) {
      addSection("styles", sRes.results.map((s) => ({
        name: s["Style Category"],
        bestFor: String(s["Best For"] || "").slice(0, 90),
        perf: s.Performance,
        a11y: s.Accessibility
      })));
    }
  }

  if (requested.includes("font") && estChars < capChars) {
    const fRes = searchAssets({ kind: "local-font", query: q, limit: 12 });
    const seenFam = new Set();
    const uniq = [];
    for (const f of fRes.results || []) {
      if (seenFam.has(f.family)) continue;
      seenFam.add(f.family);
      uniq.push({ family: f.family, foundry: f.foundry || "Bundled", script: f.script || "latin", category: f.category || "", categoryAr: f.categoryAr || "", file: f.file });
      if (uniq.length >= 6) break;
    }
    if (uniq.length) addSection("fonts", uniq);
  }

  if (requested.includes("icon") && estChars < capChars) {
    const iRes = searchAssets({ kind: "svg-icon", query: q, limit: 4 });
    if (iRes.results?.length) {
      addSection("icons", iRes.results.map((i) => ({ id: i.id, family: i.family, name: i.name })));
    }
  }

  if (requested.includes("logo") && estChars < capChars) {
    const lRes = searchAssets({ kind: "brand-logo", query: q, limit: 4 });
    if (lRes.results?.length) {
      addSection("logos", lRes.results.map((l) => ({ brand: l.brand, markType: l.markType, file: `logos/${l.brand}.svg` })));
    }
  }

  out.estimatedTokens = Math.round(estChars / 3.8);
  return out;
}
