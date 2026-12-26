import { loadManifest, loadThemesShard, loadAssetsShard, loadComponentIndexShard, loadComponentGroupShard } from "./vault.mjs";
import { tokenize } from "./search.mjs";

function scoreMatch(haystack, qLower, toks) {
  const h = String(haystack || "").toLowerCase();
  if (!qLower) return 1;
  let score = 0;
  if (h === qLower) score += 40;
  else if (h.includes(qLower)) score += 18;
  for (const t of toks) if (h.includes(t)) score += 4;
  return score;
}

export function searchComponents({
  query = "", category = null, group = null, tier = "all",
  dep = null, hook = null, prop = null, hasA11y = null, maxBytes = null,
  includeCode = false, limit = 12
} = {}) {
  const { data: manifest } = loadManifest();
  const { data: compData, componentIndex } = loadComponentIndexShard();
  const catalog = compData.catalog || [];
  const q = String(query || "").trim();
  const catL = category && category !== "all" ? String(category).trim().toLowerCase() : null;
  const grpL = group && group !== "all" ? String(group).trim().toLowerCase().replace(/^comp-/, "") : null;
  const tierL = tier && tier !== "all" ? String(tier).trim().toLowerCase() : null;
  const depL = dep && dep !== "all" ? String(dep).trim().toLowerCase() : null;
  const hookL = hook && hook !== "all" ? String(hook).trim().toLowerCase() : null;
  const propL = prop && prop !== "all" ? String(prop).trim().toLowerCase() : null;
  const a11yOnly = hasA11y === true || hasA11y === "true";
  const maxB = maxBytes ? Math.max(500, Number(maxBytes)) : null;
  const lim = Math.min(30, Math.max(1, Number(limit) || 12));

  const filterFn = (doc) => {
    if (catL && doc.category !== catL && !(doc.tags || []).includes(catL)) return false;
    if (grpL && doc.group !== grpL) return false;
    if (tierL && doc.tier !== tierL) return false;
    if (depL && !(doc.deps || []).some((d) => d.toLowerCase().includes(depL))) return false;
    if (hookL && !(doc.hooks || []).some((h) => h.toLowerCase() === hookL || h.toLowerCase().includes(hookL))) return false;
    if (propL && !(doc.props || []).some((p) => p.toLowerCase() === propL || p.toLowerCase().includes(propL))) return false;
    if (a11yOnly && !doc.hasA11y && !(doc.aria || []).length) return false;
    if (maxB && doc.bytes > maxB) return false;
    return true;
  };

  let hits;
  if (q) {
    // Stage 1: 5-Channel Hybrid RRF + ICAIIC Readability-Aware Re-Scoring inside shard-comp-index.br (ZERO heavy code shard load!)
    const qToks = tokenize(q);
    hits = componentIndex.search(q, { filter: filterFn, limit: lim * 2 })
      .map(({ doc, score, signals = [] }) => {
        const sigs = [...signals];
        // 5th Channel: Structural Contract Match (props / hooks / deps)
        let contractBonus = 0;
        const propSet = new Set((doc.props || []).map((p) => p.toLowerCase()));
        const hookSet = new Set((doc.hooks || []).map((h) => h.toLowerCase()));
        const depStr = (doc.deps || []).join(" ").toLowerCase();
        for (const t of qToks) {
          if (propSet.has(t)) contractBonus += 1.6;
          if (hookSet.has(t)) contractBonus += 1.4;
          if (depStr.includes(t)) contractBonus += 1.2;
        }
        if (contractBonus > 0) sigs.push("contract");
        // Readability-Aware Re-Scoring (ICAIIC 2026)
        const tsxBonus = doc.format === "tsx" ? 3.0 : 0;
        const featBonus = doc.tier === "featured" ? 2.0 : 0;
        const symBonus = (doc.symbols || []).length >= 2 ? 0.8 : 0;
        const a11yBonus = doc.hasA11y ? 0.5 : 0;
        const cleanSizeBonus = doc.bytes >= 1500 && doc.bytes <= 40000 ? 0.5 : 0;
        const popBoost = Math.log10((doc.bookmarks || 0) + 1) * 0.45;
        return {
          ...doc,
          matchedSignals: sigs,
          score: +(score + contractBonus + tsxBonus + featBonus + symBonus + a11yBonus + cleanSizeBonus + popBoost).toFixed(2)
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, lim);
  } else {
    hits = catalog
      .filter(filterFn)
      .sort((a, b) =>
        (b.format === "tsx" ? 1 : 0) - (a.format === "tsx" ? 1 : 0) ||
        (b.tier === "featured" ? 1 : 0) - (a.tier === "featured" ? 1 : 0) ||
        (b.bookmarks || 0) - (a.bookmarks || 0) ||
        a.id.localeCompare(b.id)
      )
      .slice(0, lim)
      .map((doc) => ({
        ...doc,
        matchedSignals: ["contract-filter"],
        score: doc.tier === "featured" ? 10 : +(Math.log10((doc.bookmarks || 0) + 1) + 1).toFixed(2)
      }));
  }

  // Stage 2: Load ONLY the specific group shard(s) needed for matched hits when includeCode: true!
  const loadedShardFiles = new Map();
  if (includeCode && hits.length) {
    for (const h of hits.slice(0, 3)) {
      if (!loadedShardFiles.has(h.shard)) {
        loadedShardFiles.set(h.shard, loadComponentGroupShard(h.shard).data.files || {});
      }
    }
  }

  const results = hits.map((h) => {
    const out = {
      id: h.id,
      name: h.name || h.slug,
      slug: h.slug,
      format: h.format || "restored-js",
      category: h.category,
      group: h.group,
      shard: h.shard,
      tier: h.tier,
      bookmarks: h.bookmarks || 0,
      tags: h.tags || [],
      file: h.file,
      cssFile: h.cssFile || null,
      resourceUri: `frontend://component/${h.id}`,
      bytes: h.bytes,
      lines: h.lines,
      symbols: h.symbols || [],
      props: h.props || [],
      hooks: h.hooks || [],
      deps: h.deps || [],
      aria: h.aria || [],
      events: h.events || [],
      hasA11y: Boolean(h.hasA11y || (h.aria || []).length),
      matchedSignals: h.matchedSignals || [],
      score: h.score
    };
    const filesMap = loadedShardFiles.get(h.shard);
    if (filesMap) {
      out.code = filesMap[h.file] || "";
      if (h.cssFile && filesMap[h.cssFile]) out.css = filesMap[h.cssFile];
    }
    return out;
  });

  return {
    query: q,
    category: catL || "all",
    group: grpL || "all",
    tier: tierL || "all",
    filters: { dep: depL || "all", hook: hookL || "all", prop: propL || "all", hasA11y: a11yOnly, maxBytes: maxB },
    includeCode: Boolean(includeCode),
    totalIndexed: catalog.length,
    categoriesCount: manifest.meta.verifiedStats?.componentCategoriesCovered || 794,
    loadedShardsForStage2: [...loadedShardFiles.keys()],
    results
  };
}

export function searchThemes({ kind = "all", query = "", category = null, limit = 10 } = {}) {
  const { data, themeIndex } = loadThemesShard();
  const q = String(query || "").trim();
  const ql = q.toLowerCase();
  const toks = tokenize(q);
  const catL = category && category !== "all" ? String(category).trim().toLowerCase() : null;
  const lim = Math.min(30, Math.max(1, Number(limit) || 10));
  const k = String(kind || "all").toLowerCase();
  const out = { kind: k, query: q, category: catL || "all" };

  if (k === "all" || k === "oklch-theme" || k === "theme") {
    const catFilter = catL ? (doc) => (doc.categories || []).includes(catL) || (doc.tags || []).includes(catL) : null;
    const ranked = q
      ? themeIndex.search(q, { filter: catFilter, limit: lim }).map((r) => ({ ...r.doc, score: +r.score.toFixed(2) }))
      : (data.themes || []).filter((t) => !catFilter || catFilter(t)).slice(0, lim);
    out.oklchThemesTotal = (data.themes || []).length;
    out.availableCategories = data.categories || [];
    out.oklchThemes = ranked.map((t) => ({
      name: t.name,
      slug: t.slug,
      categories: t.categories || [],
      vibe: t.vibe,
      best_for: t.best_for,
      tags: t.tags,
      lightPreview: {
        background: t.light?.["--background"],
        foreground: t.light?.["--foreground"],
        primary: t.light?.["--primary"],
        border: t.light?.["--border"]
      },
      darkPreview: {
        background: t.dark?.["--background"],
        foreground: t.dark?.["--foreground"],
        primary: t.dark?.["--primary"],
        border: t.dark?.["--border"]
      }
    }));
  }

  if (k === "all" || k === "editorial-palette") {
    const scored = (data.editorialPalettes || [])
      .map((p) => ({ item: p, s: scoreMatch(`${p.id} ${p.name} ${(p.tags || []).join(" ")} ${(p.trades || []).join(" ")} ${p.note || ""}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    out.editorialPalettesTotal = (data.editorialPalettes || []).length;
    out.editorialPalettes = scored.map((x) => x.item);
  }

  if (k === "all" || k === "product-palette") {
    const scored = (data.productPalettes || [])
      .map((p) => ({ item: p, s: scoreMatch(`${p["Product Type"]} ${p.Notes} ${p.Primary} ${p.Background}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    out.productPalettesTotal = (data.productPalettes || []).length;
    out.productPalettes = scored.map((x) => x.item);
  }

  if (k === "all" || k === "type-pairing") {
    const ed = (data.editorialType || [])
      .map((t) => ({ item: t, s: scoreMatch(`${t.id} ${t.class} ${(t.moods || []).join(" ")} ${t.display?.family} ${t.text?.family} ${t.suits || ""}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, Math.ceil(lim / 2));
    const pairs = (data.fontPairings || [])
      .map((p) => ({ item: p, s: scoreMatch(`${p["Font Pairing Name"]} ${p.Category} ${p["Heading Font"]} ${p["Body Font"]} ${p["Mood/Style Keywords"]} ${p["Best For"]}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    out.editorialTypeTotal = (data.editorialType || []).length;
    out.fontPairingsTotal = (data.fontPairings || []).length;
    out.editorialType = ed.map((x) => x.item);
    out.fontPairings = pairs.map((x) => x.item);
  }

  return out;
}

export function searchAssets({ kind = "svg-icon", query = "", category = null, stack = null, limit = 15 } = {}) {
  const assets = loadAssetsShard().data;
  const k = String(kind || "svg-icon").toLowerCase();
  const q = String(query || "").trim();
  const ql = q.toLowerCase();
  const toks = tokenize(q);
  const catL = category ? String(category).toLowerCase() : null;
  const lim = Math.min(40, Math.max(1, Number(limit) || 15));

  if (k === "svg-icon" || k === "icon") {
    const list = (assets.iconsVault?.icons || [])
      .filter((ic) => !catL || ic.family.toLowerCase() === catL)
      .map((ic) => ({ item: ic, s: scoreMatch(`${ic.id} ${ic.family} ${ic.name}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return {
      kind: "svg-icon",
      query: q,
      totalBundled: (assets.iconsVault?.icons || []).length,
      upstreamCatalogTotal: assets.iconsVault?.upstreamCatalogTotal || 0,
      families: Object.keys(assets.iconsVault?.meta?.families || {}),
      results: list.map(({ item }) => ({
        id: item.id,
        family: item.family,
        name: item.name,
        viewBox: item.vb,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${item.vb}" width="24" height="24" aria-hidden="true">${item.body}</svg>`
      }))
    };
  }

  if (k === "phosphor-icon") {
    const list = (assets.phosphorIcons || [])
      .filter((ic) => !catL || ic.categories.some((c) => c.toLowerCase().includes(catL)))
      .map((ic) => ({ item: ic, s: scoreMatch(`${ic.name} ${ic.pascal} ${ic.categories.join(" ")} ${ic.tags.join(" ")}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: k, query: q, totalCatalog: (assets.phosphorIcons || []).length, results: list.map((x) => x.item) };
  }

  if (k === "curated-icon") {
    const list = (assets.curatedIcons || [])
      .filter((ic) => !catL || String(ic.Category || "").toLowerCase().includes(catL))
      .map((ic) => ({ item: ic, s: scoreMatch(`${ic["Icon Name"]} ${ic.Category} ${ic.Keywords} ${ic.Usage} ${ic["Best For"]}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: k, query: q, totalCatalog: (assets.curatedIcons || []).length, results: list.map((x) => x.item) };
  }

  if (k === "google-font" || k === "font") {
    const list = (assets.googleFonts || [])
      .filter((f) => !catL || f.category.toLowerCase().includes(catL) || f.subsets.toLowerCase().includes(catL))
      .map((f) => ({ item: f, s: scoreMatch(`${f.family} ${f.category} ${f.keywords} ${f.subsets} ${f.variableAxes}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.item.popularity - b.item.popularity)
      .slice(0, lim);
    return { kind: "google-font", query: q, totalCatalog: (assets.googleFonts || []).length, results: list.map((x) => x.item) };
  }

  if (k === "brand-logo" || k === "logo") {
    const list = (assets.logos || [])
      .filter((l) => !catL || `${l.industry} ${l.markType} ${l.primaryFamily}`.toLowerCase().includes(catL))
      .map((l) => ({ item: l, s: scoreMatch(`${l.brand} ${l.industry} ${l.markType} ${l.subject} ${(l.techniques || []).join(" ")} ${(l.mood || []).join(" ")}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: "brand-logo", query: q, totalCatalog: (assets.logos || []).length, benchmarks: assets.logoStats, results: list.map((x) => x.item) };
  }

  if (k === "ui-style" || k === "style") {
    const list = (assets.styles || [])
      .map((st) => ({ item: st, s: scoreMatch(`${st["Style Category"]} ${st.Keywords} ${st["Best For"]} ${st["CSS/Technical Keywords"]} ${st.Aliases}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: "ui-style", query: q, totalCatalog: (assets.styles || []).length, results: list.map((x) => x.item) };
  }

  if (k === "chart") {
    const list = (assets.charts || [])
      .map((c) => ({ item: c, s: scoreMatch(`${c["Data Type"]} ${c.Keywords} ${c["Best Chart Type"]} ${c["When to Use"]} ${c["Library Recommendation"]}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: k, query: q, totalCatalog: (assets.charts || []).length, results: list.map((x) => x.item) };
  }

  if (k === "motion") {
    const list = (assets.motion || [])
      .map((m) => ({ item: m, s: scoreMatch(`${m.Category} ${m.Keywords} ${m.Trigger} ${m["GSAP Snippet"]} ${m.Do}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: k, query: q, totalCatalog: (assets.motion || []).length, results: list.map((x) => x.item) };
  }

  if (k === "landing") {
    const list = (assets.landing || [])
      .map((l) => ({ item: l, s: scoreMatch(`${l["Pattern Name"]} ${l.Keywords} ${l["Section Order"]} ${l["Color Strategy"]} ${l.Aliases}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: k, query: q, totalCatalog: (assets.landing || []).length, results: list.map((x) => x.item) };
  }

  if (k === "ux-guideline") {
    const list = (assets.uxGuidelines || [])
      .filter((u) => !catL || `${u.Category} ${u.Platform}`.toLowerCase().includes(catL))
      .map((u) => ({ item: u, s: scoreMatch(`${u.Category} ${u.Issue} ${u.Description} ${u.Do} ${u["Don't"]}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: k, query: q, totalCatalog: (assets.uxGuidelines || []).length, results: list.map((x) => x.item) };
  }

  if (k === "react-perf") {
    const list = (assets.reactPerf || [])
      .map((r) => ({ item: r, s: scoreMatch(`${r.Category} ${r.Issue} ${r.Keywords} ${r.Description} ${r.Do}`, ql, toks) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, lim);
    return { kind: k, query: q, totalCatalog: (assets.reactPerf || []).length, results: list.map((x) => x.item) };
  }

  if (k === "stack-guideline") {
    const stacks = assets.stacks || {};
    const targetStack = stack ? String(stack).toLowerCase() : null;
    const keys = targetStack && stacks[targetStack] ? [targetStack] : Object.keys(stacks);
    const hits = [];
    for (const sk of keys) {
      for (const row of stacks[sk] || []) {
        const s = scoreMatch(`${sk} ${row.Category} ${row.Guideline} ${row.Description} ${row.Do}`, ql, toks);
        if (s > 0) hits.push({ stack: sk, s, item: row });
      }
    }
    hits.sort((a, b) => b.s - a.s);
    return {
      kind: k,
      query: q,
      availableStacks: Object.keys(stacks),
      totalMatched: hits.length,
      results: hits.slice(0, lim).map(({ stack: stName, item }) => ({ stack: stName, ...item }))
    };
  }

  return { error: `Unsupported asset kind '${kind}'. Valid kinds: svg-icon, phosphor-icon, curated-icon, google-font, brand-logo, ui-style, chart, motion, landing, ux-guideline, react-perf, stack-guideline.` };
}
