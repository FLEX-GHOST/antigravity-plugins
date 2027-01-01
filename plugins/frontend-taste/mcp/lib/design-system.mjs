import { loadAssetsShard, loadThemesShard, loadRecipesShard } from "./vault.mjs";
import { expandQueryTokens, extractIntentFacets, hasArabic } from "./nlp.mjs";
import { tokenize } from "./search.mjs";

function bestMatch(list, textFn, query) {
  const { weights } = expandQueryTokens(query);
  const qLow = String(query || "").toLowerCase();
  let best = null, bestScore = 0;
  for (const item of list || []) {
    const h = String(textFn(item) || "").toLowerCase();
    const hToks = new Set(tokenize(h));
    let s = qLow.length >= 3 && h.includes(qLow) ? 12 : 0;
    for (const [term, w] of weights.entries()) {
      if (hToks.has(term)) s += w * 4.5;
      else if (term.length >= 4 && h.includes(term)) s += w * 1.8;
    }
    if (s > bestScore) { bestScore = s; best = item; }
  }
  return bestScore > 0 ? best : (list?.[0] || null);
}

export function generateDesignSystem(args = {}) {
  const query = String(args.query || args.product || "").trim();
  if (!query) return { error: "Parameter 'query' (e.g. 'fintech SaaS analytics dashboard' or 'Arabic e-commerce store') is required." };
  const stack = String(args.stack || "react").toLowerCase();
  const rtl = Boolean(args.rtl) || /arabic|rtl|عربي/i.test(query) || hasArabic(query);
  const facets = extractIntentFacets(query);

  const assets = loadAssetsShard().data;
  const { data: thData, themeIndex } = loadThemesShard();

  const product = bestMatch(assets.products, (p) => `${p["Product Type"]} ${p.Keywords} ${p["Primary Style Recommendation"]} ${p["Key Considerations"]}`, query);
  const reasoning = bestMatch(assets.reasoning, (r) => `${r.UI_Category} ${r.Recommended_Pattern} ${r.Style_Priority} ${r.Color_Mood} ${r.Reasoning}`, `${query} ${product?.["Product Type"] || ""}`);
  const style = bestMatch(assets.styles, (s) => `${s["Style Category"]} ${s.Keywords} ${s["Best For"]} ${s.Aliases}`, `${reasoning?.Style_Priority || ""} ${product?.["Primary Style Recommendation"] || ""} ${query}`);
  const palette = bestMatch(thData.productPalettes, (c) => `${c["Product Type"]} ${c.Notes}`, `${product?.["Product Type"] || ""} ${query}`);
  const themeHits = themeIndex.search(`${query} ${product?.["Product Type"] || ""} ${reasoning?.Color_Mood || ""}`, { limit: 6 });
  let oklchTheme = themeHits[0]?.doc || thData.themes[0];
  if (facets.polarity === "dark") {
    oklchTheme = themeHits.find((h) => h.doc.polarity === "dark-signature")?.doc || oklchTheme;
  } else if (facets.polarity === "light") {
    oklchTheme = themeHits.find((h) => h.doc.polarity === "light-signature")?.doc || oklchTheme;
  }
  const fontPairing = bestMatch(thData.fontPairings, (f) => `${f["Font Pairing Name"]} ${f.Category} ${f["Mood/Style Keywords"]} ${f["Best For"]}`, `${reasoning?.Typography_Mood || ""} ${query}`);
  const landing = bestMatch(assets.landing, (l) => `${l["Pattern Name"]} ${l.Keywords} ${l["Section Order"]}`, `${product?.["Landing Page Pattern"] || ""} ${query}`);
  const chart = bestMatch(assets.charts, (c) => `${c["Data Type"]} ${c.Keywords} ${c["Best Chart Type"]}`, query);
  const stackRows = (assets.stacks?.[stack] || assets.stacks?.react || []).slice(0, 6);

  const restraints = [
    "Zero AI aura: ban radial hero glow orbs (blur-3xl), faint repeating grids, gradient headline text, shouting uppercase eyebrows, and Sparkles/Wand/LayoutGrid clichés.",
    "60/120fps Chromium budget: ban backdrop-filter: url(#svg), fixed-chrome blur readback, void offsetWidth reflows, and getBoundingClientRect() in rAF.",
    "One directional 145° key light, crisp hairline borders, explicit [hidden] { display: none !important; }, and <=250 lines per UI module."
  ];
  if (rtl) {
    restraints.push("Arabic RTL mandatory: dir='rtl' lang='ar', letter-spacing: 0, font-style: normal, logical CSS properties, <bdi dir='ltr'> for LTR tokens, Naskh line-height 1.48-1.55.");
  }

  return {
    query,
    stack: assets.stacks?.[stack] ? stack : "react",
    rtl,
    designRead: `${product?.["Product Type"] || "Web Application"} | Aesthetic: ${style?.["Style Category"] || oklchTheme?.name} | OKLCH Theme: ${oklchTheme?.slug} | Restraint: Single 145° key light, zero glow orbs, zero horizontal mobile overflow.`,
    oklchTheme: {
      name: oklchTheme?.name,
      slug: oklchTheme?.slug,
      polarity: oklchTheme?.polarity || "dual-balanced",
      qualityScore: oklchTheme?.qualityScore ?? null,
      vibe: oklchTheme?.vibe,
      exportHint: `export_frontend_tokens(theme="${oklchTheme?.slug}", format="tailwind-v4")`
    },
    productMatch: product || null,
    reasoning: reasoning || null,
    recommendedStyle: style ? {
      name: style["Style Category"],
      bestFor: style["Best For"],
      doNotUseFor: style["Do Not Use For"],
      effects: style["Effects & Animation"],
      accessibility: style.Accessibility,
      performance: style.Performance
    } : null,
    palette: palette || null,
    typography: rtl
      ? { heading: "IBM Plex Sans Arabic / Amiri (Naskh Display)", body: "IBM Plex Sans Arabic / Cairo", letterSpacing: "0", lineHeightDisplay: "1.52", fallbackLatinPair: fontPairing?.["Font Pairing Name"] }
      : (fontPairing || null),
    landingPattern: landing ? { name: landing["Pattern Name"], sectionOrder: landing["Section Order"], ctaPlacement: landing["Primary CTA Placement"] } : null,
    chartRecommendation: chart ? { dataType: chart["Data Type"], bestChart: chart["Best Chart Type"], library: chart["Library Recommendation"], a11yFallback: chart["A11y Fallback"] } : null,
    stackGuidelines: stackRows.map((r) => ({ category: r.Category, guideline: r.Guideline, do: r.Do, dont: r["Don't"], severity: r.Severity })),
    restraints
  };
}

export function checkFrontendLicense(args = {}) {
  const { data } = loadRecipesShard();
  const list = data.licenses || [];
  const q = String(args.query || args.library || "").trim().toLowerCase();
  const statusFilter = args.status && args.status !== "all" ? String(args.status).toLowerCase() : null;
  const { weights } = expandQueryTokens(q);

  const filtered = list.filter((item) => {
    if (statusFilter && item.status.toLowerCase() !== statusFilter) return false;
    if (!q || q === "all") return true;
    const hay = `${item.name} ${(item.aliases || []).join(" ")} ${item.license} ${item.verdict} ${item.caveat}`.toLowerCase();
    if (hay.includes(q)) return true;
    for (const [term, w] of weights.entries()) {
      if (w >= 0.8 && hay.includes(term)) return true;
    }
    return false;
  });

  return {
    query: q || "all",
    statusFilter: statusFilter || "all",
    totalRegistry: list.length,
    matchedCount: filtered.length,
    results: filtered
  };
}
