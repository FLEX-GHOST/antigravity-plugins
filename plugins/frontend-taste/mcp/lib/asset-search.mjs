import {
  loadManifest, loadThemesShard, loadAssetsShard, loadTemplatesShard, loadComponentIndexShard, loadComponentGroupShard
} from "./vault.mjs";
import { HybridIndex, mmrRerank, tokenize, normalizeArabic } from "./search.mjs";
import { extractIntentFacets } from "./nlp.mjs";

function isTsxFormat(fmt) {
  return fmt === "tsx" || fmt === "verbatim-tsx";
}

function getOrBuildIndex(holder, key, docs, fields) {
  if (!holder.subIndexes) holder.subIndexes = {};
  if (!holder.subIndexes[key]) {
    holder.subIndexes[key] = new HybridIndex(docs, fields);
  }
  return holder.subIndexes[key];
}

function jaccardSet(a, b) {
  if (!a.length || !b.length) return 0;
  const sb = new Set(b);
  let inter = 0;
  for (const x of a) if (sb.has(x)) inter++;
  const union = new Set([...a, ...b]).size;
  return union ? inter / union : 0;
}

function componentSim(a, b) {
  let sim = 0;
  if ((a.rawName || a.name || "").toLowerCase() === (b.rawName || b.name || "").toLowerCase()) sim += 0.45;
  if (a.category === b.category) sim += 0.22;
  if (a.primarySymbol && a.primarySymbol === b.primarySymbol) sim += 0.2;
  sim += jaccardSet(a.tags || [], b.tags || []) * 0.25;
  return Math.min(1, sim);
}

function themeSim(a, b) {
  let sim = 0;
  if (a.primaryFamily && a.primaryFamily === b.primaryFamily) sim += 0.25;
  if (a.surfaceFamily && a.surfaceFamily === b.surfaceFamily) sim += 0.15;
  if (a.polarity && a.polarity === b.polarity) sim += 0.18;
  sim += jaccardSet(a.paletteFamilies || [], b.paletteFamilies || []) * 0.22;
  sim += jaccardSet(a.styleCategories || a.categories || [], b.styleCategories || b.categories || []) * 0.2;
  return Math.min(1, sim);
}

export function searchComponents({
  query = "", category = null, group = null, tier = "all",
  dep = null, hook = null, prop = null, colorFamily = null, hue = null, sizeTier = null,
  hasA11y = null, maxBytes = null, diverse = true, offset = 0,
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
  const rawFam = colorFamily || hue;
  const famL = rawFam && rawFam !== "all" ? String(rawFam).trim().toLowerCase() : null;
  const sizeL = sizeTier && sizeTier !== "all" ? String(sizeTier).trim().toLowerCase() : null;
  const a11yOnly = hasA11y === true || hasA11y === "true";
  const maxB = maxBytes ? Math.max(500, Number(maxBytes)) : null;
  const off = Math.max(0, Number(offset) || 0);
  const lim = Math.min(40, Math.max(1, Number(limit) || 12));
  const useDiverse = diverse !== false && diverse !== "false" && off === 0;

  const filterFn = (doc) => {
    if (catL && doc.category !== catL && !(doc.tags || []).includes(catL)) return false;
    if (grpL && doc.group !== grpL) return false;
    if (tierL && doc.tier !== tierL) return false;
    if (famL) {
      const fams = doc.dominantFamilies || [];
      const matchesFam = famL === "neutral"
        ? (!fams.length || doc.primaryFamily === "neutral")
        : (fams.includes(famL) || doc.primaryFamily === famL);
      if (!matchesFam) return false;
    }
    if (sizeL && doc.sizeTier !== sizeL) return false;
    if (depL && !(doc.deps || []).some((d) => d.toLowerCase().includes(depL))) return false;
    if (hookL && !(doc.hooks || []).some((h) => h.toLowerCase() === hookL || h.toLowerCase().includes(hookL))) return false;
    if (propL && !(doc.props || []).some((p) => p.toLowerCase() === propL || p.toLowerCase().includes(propL))) return false;
    if (a11yOnly && !doc.hasA11y && !(doc.aria || []).length) return false;
    if (maxB && doc.bytes > maxB) return false;
    return true;
  };

  let hits = [];
  let totalMatched = 0;
  let abstained = false;

  if (q) {
    const qToks = tokenize(q);
    const qNorm = normalizeArabic(q).toLowerCase();
    const poolSize = Math.max((off + lim) * 4, 80);
    const rawHits = componentIndex.search(q, { filter: filterFn, limit: poolSize, minScore: 4.5, requireBaseHit: true });
    if (!rawHits.length) {
      abstained = true;
    } else {
      const scored = rawHits.map(({ doc, score, signals = [], coverage = 0 }) => {
        const sigs = [...signals];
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

        const catExact = qToks.some((t) => doc.category === t) ? 3.5 : 0;
        const nameExact = String(doc.rawName || doc.name || "").toLowerCase() === qNorm ? 5.0 : 0;
        const primaryExact = String(doc.primarySymbol || "").toLowerCase() === qNorm ? 4.5 : 0;
        const tsxBonus = isTsxFormat(doc.format) ? 3.2 : 0;
        const featBonus = doc.tier === "featured" ? 2.0 : 0;
        const symBonus = (doc.symbols || []).length >= 2 ? 0.5 : 0;
        const a11yBonus = doc.hasA11y ? 0.4 : 0;
        const cleanSizeBonus = doc.bytes >= 1200 && doc.bytes <= 30000 ? 0.5 : 0;
        const popBoost = Math.log10((doc.bookmarks || 0) + 1) * 0.4;
        const qualityBoost = ((doc.qualityScore || 70) - 70) * 0.05;

        return {
          ...doc,
          matchedSignals: sigs,
          coverage,
          score: +(score + contractBonus + catExact + nameExact + primaryExact + tsxBonus + featBonus + symBonus + a11yBonus + cleanSizeBonus + popBoost + qualityBoost).toFixed(2)
        };
      }).sort((a, b) => b.score - a.score);
      totalMatched = scored.length;
      hits = useDiverse
        ? mmrRerank(scored, { lambda: 0.68, limit: lim, simFn: componentSim })
        : scored.slice(off, off + lim);
    }
  } else {
    const filtered = catalog
      .filter(filterFn)
      .sort((a, b) =>
        (isTsxFormat(b.format) ? 1 : 0) - (isTsxFormat(a.format) ? 1 : 0) ||
        (b.tier === "featured" ? 1 : 0) - (a.tier === "featured" ? 1 : 0) ||
        (b.qualityScore || 0) - (a.qualityScore || 0) ||
        (b.bookmarks || 0) - (a.bookmarks || 0) ||
        a.id.localeCompare(b.id)
      );
    totalMatched = filtered.length;
    const mapped = filtered.map((doc) => ({
      ...doc,
      matchedSignals: ["contract-filter"],
      score: doc.tier === "featured" ? 10 : +(Math.log10((doc.bookmarks || 0) + 1) + (doc.qualityScore || 50) / 50).toFixed(2)
    }));
    hits = useDiverse
      ? mmrRerank(mapped.slice(0, Math.max(lim * 5, 60)), { lambda: 0.65, limit: lim, simFn: componentSim })
      : mapped.slice(off, off + lim);
  }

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
      rawName: h.rawName || h.name || h.slug,
      slug: h.slug,
      primarySymbol: h.primarySymbol || h.name || h.slug,
      format: h.format || "restored-js",
      category: h.category,
      group: h.group,
      shard: h.shard,
      tier: h.tier,
      primaryFamily: h.primaryFamily || "neutral",
      dominantFamilies: h.dominantFamilies || [],
      sizeTier: h.sizeTier || "standard",
      qualityScore: h.qualityScore ?? null,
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
    filters: { dep: depL || "all", hook: hookL || "all", prop: propL || "all", colorFamily: famL || "all", sizeTier: sizeL || "all", hasA11y: a11yOnly, maxBytes: maxB },
    diverse: useDiverse,
    offset: off,
    totalMatched,
    includeCode: Boolean(includeCode),
    abstained,
    totalIndexed: catalog.length,
    categoriesCount: manifest.meta.verifiedStats?.componentCategoriesCovered || 794,
    loadedShardsForStage2: [...loadedShardFiles.keys()],
    results
  };
}

export function searchThemes({
  kind = "all", query = "", category = null, polarity = null,
  colorFamily = null, surfaceFamily = null, hue = null, harmony = null,
  chroma = null, contrastMode = null, diverse = true, offset = 0, limit = 10
} = {}) {
  const thHolder = loadThemesShard();
  const { data, themeIndex } = thHolder;
  const q = String(query || "").trim();
  const catL = category && category !== "all" ? String(category).trim().toLowerCase() : null;
  const famRaw = colorFamily || hue;
  const famL = famRaw && famRaw !== "all" ? String(famRaw).trim().toLowerCase() : null;
  const surfL = surfaceFamily && surfaceFamily !== "all" ? String(surfaceFamily).trim().toLowerCase() : null;
  const harmL = harmony && harmony !== "all" ? String(harmony).trim().toLowerCase() : null;
  const chromaL = chroma && chroma !== "all" ? String(chroma).trim().toLowerCase() : null;
  const conL = contrastMode && contrastMode !== "all" ? String(contrastMode).trim().toLowerCase() : null;
  const off = Math.max(0, Number(offset) || 0);
  const k = String(kind || "all").toLowerCase();
  const lim = Math.min(k === "builtin-preset" ? 100 : 60, Math.max(1, Number(limit) || 10));
  const facets = extractIntentFacets(q);
  const desiredPolarity = polarity && polarity !== "all" ? String(polarity).toLowerCase() : facets.polarity;
  const useDiverse = diverse !== false && diverse !== "false" && off === 0;
  const out = {
    kind: k, query: q, category: catL || "all", polarity: desiredPolarity || "all",
    colorFamily: famL || "all", surfaceFamily: surfL || "all", harmony: harmL || "all",
    chroma: chromaL || "all", offset: off, abstained: false
  };

  if (k === "all" || k === "oklch-theme" || k === "theme") {
    const tFilter = (doc) => {
      if (catL) {
        const sc = doc.styleCategories || doc.categories || [];
        if (!sc.includes(catL) && !(doc.rawCategories || []).includes(catL) && !(doc.tags || []).includes(catL)) return false;
      }
      if (famL) {
        if (famL === "neutral") {
          if (doc.primaryFamily !== "neutral" && (doc.brandFamilies || []).length > 0) return false;
        } else if (
          doc.primaryFamily !== famL &&
          !(doc.brandFamilies || []).includes(famL) &&
          !(doc.paletteFamilies || []).includes(famL)
        ) return false;
      }
      if (surfL && doc.surfaceFamily !== surfL && doc.darkSurfaceFamily !== surfL) return false;
      if (harmL && (doc.harmony?.type || "achromatic") !== harmL) return false;
      if (chromaL && doc.chromaTier !== chromaL) return false;
      if (conL === "pass" && (doc.qualityScore ?? 0) < 80) return false;
      if (conL === "warn" && !doc.contrastWarning) return false;
      if (polarity && polarity !== "all") {
        const pL = String(polarity).toLowerCase();
        if (pL === "dual-balanced" || pL === "dark-signature" || pL === "light-signature") {
          if (doc.polarity !== pL) return false;
        } else if (pL === "dark" && doc.polarity === "light-signature") return false;
        else if (pL === "light" && doc.polarity === "dark-signature") return false;
      }
      return true;
    };
    let ranked = [];
    if (q) {
      const raw = themeIndex.search(q, { filter: tFilter, limit: Math.max((off + lim) * 4, 80), minScore: 4.0, requireBaseHit: true });
      if (!raw.length) {
        if (k !== "all") out.abstained = true;
      } else {
        const scored = raw.map((r) => {
          const t = r.doc;
          let bonus = 0;
          if (desiredPolarity === "dark" || desiredPolarity === "dark-signature") {
            if (t.polarity === "dark-signature") bonus += 6.5;
            else if (t.polarity === "light-signature") bonus -= 5.0;
          } else if (desiredPolarity === "light" || desiredPolarity === "light-signature") {
            if (t.polarity === "light-signature") bonus += 6.5;
            else if (t.polarity === "dark-signature") bonus -= 5.0;
          }
          for (const fc of facets.categories) if ((t.styleCategories || t.categories || []).includes(fc)) bonus += 2.2;
          for (const cf of facets.colorFamilies) {
            if (t.primaryFamily === cf) bonus += 3.5;
            else if ((t.brandFamilies || []).includes(cf)) bonus += 2.2;
            else if ((t.paletteFamilies || []).includes(cf)) bonus += 1.0;
          }
          for (const sf of facets.surfaceFamilies) {
            if (t.surfaceFamily === sf || t.darkSurfaceFamily === sf) bonus += 1.8;
          }
          if (/\bdark\b/i.test(t.slug) && desiredPolarity === "dark") bonus += 2.5;
          if (/\blight\b/i.test(t.slug) && desiredPolarity === "light") bonus += 2.5;
          if (/\blight\b/i.test(t.slug) && desiredPolarity === "dark") bonus -= 4.5;
          if (/\bdark\b/i.test(t.slug) && desiredPolarity === "light") bonus -= 4.5;
          const qBoost = ((t.qualityScore ?? 75) - 70) * 0.08;
          return { ...t, score: +(r.score + bonus + qBoost).toFixed(2) };
        }).sort((a, b) => b.score - a.score);
        out.oklchThemesMatched = scored.length;
        ranked = useDiverse
          ? mmrRerank(scored, { lambda: 0.72, limit: lim, simFn: themeSim })
          : scored.slice(off, off + lim);
      }
    } else {
      const pool = (data.themes || []).filter(tFilter).sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0));
      out.oklchThemesMatched = pool.length;
      ranked = useDiverse
        ? mmrRerank(pool.slice(0, Math.max(lim * 4, 80)).map((t) => ({ ...t, score: t.qualityScore ?? 70 })), { lambda: 0.65, limit: lim, simFn: themeSim })
        : pool.slice(off, off + lim);
    }

    out.oklchThemesTotal = (data.themes || []).length;
    out.availableStyleCategories = (data.styleCategories || (data.categories || []).filter((c) => c !== "dark" && c !== "light"));
    out.oklchThemes = ranked.map((t) => ({
      name: t.name,
      slug: t.slug,
      styleCategories: t.styleCategories || (t.categories || []).filter((c) => c !== "dark" && c !== "light"),
      categories: t.categories || [],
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
      chromaTier: t.chromaTier || "muted",
      lightnessTier: t.lightnessTier || "light",
      qualityScore: t.qualityScore ?? null,
      contrastWarning: Boolean(t.contrastWarning),
      contrastSummary: t.contrastSummary || null,
      vibe: t.vibe,
      best_for: t.best_for,
      tags: t.tags,
      lightPreview: {
        background: t.light?.["--background"],
        foreground: t.light?.["--foreground"],
        primary: t.light?.["--primary"],
        accent: t.light?.["--accent"],
        border: t.light?.["--border"]
      },
      darkPreview: {
        background: t.dark?.["--background"],
        foreground: t.dark?.["--foreground"],
        primary: t.dark?.["--primary"],
        accent: t.dark?.["--accent"],
        border: t.dark?.["--border"]
      }
    }));
  }

  if (k === "builtin-preset" || k === "preset") {
    const presets = (data.builtinPresets || []).map((name, i) => ({
      name,
      slug: String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      index: i + 1
    }));
    const idx = getOrBuildIndex(thHolder, "presets", presets, [{ key: "name", weight: 6 }, { key: "slug", weight: 5 }]);
    const hits = q ? idx.search(q, { limit: lim + off, minScore: 2.5, requireBaseHit: true }).map((r) => r.doc) : presets;
    out.builtinPresetsTotal = presets.length;
    out.builtinPresets = hits.slice(off, off + lim);
  }

  if (k === "editor-font") {
    const ef = [];
    for (const [role, list] of Object.entries(data.editorFonts || {})) {
      for (const fam of list || []) ef.push({ family: fam, role });
    }
    const idx = getOrBuildIndex(thHolder, "editor-fonts", ef, [{ key: "family", weight: 6 }, { key: "role", weight: 3 }]);
    const hits = q ? idx.search(q, { limit: lim + off, minScore: 2.5, requireBaseHit: true }).map((r) => r.doc) : ef;
    out.editorFontsTotal = ef.length;
    out.editorFonts = hits.slice(off, off + lim);
  }

  if (k === "all" || k === "editorial-palette") {
    const idx = getOrBuildIndex(thHolder, "ed-palettes", data.editorialPalettes || [], [
      { key: "id", weight: 4.5 }, { key: "name", weight: 4.5 }, { key: "tags", weight: 3.5 },
      { key: "trades", weight: 3.8 }, { key: "note", weight: 1.5 }
    ]);
    const hits = q ? idx.search(q, { limit: lim + off, minScore: 3.5, requireBaseHit: true }).map((x) => x.doc) : (data.editorialPalettes || []);
    out.editorialPalettesTotal = (data.editorialPalettes || []).length;
    out.editorialPalettes = hits.slice(off, off + lim);
  }

  if (k === "all" || k === "product-palette") {
    const idx = getOrBuildIndex(thHolder, "prod-palettes", data.productPalettes || [], [
      { key: "Product Type", weight: 5.0 }, { key: "Notes", weight: 2.0 }, { key: "Primary", weight: 1.0 }
    ]);
    const hits = q ? idx.search(q, { limit: lim + off, minScore: 3.5, requireBaseHit: true }).map((x) => x.doc) : (data.productPalettes || []);
    out.productPalettesTotal = (data.productPalettes || []).length;
    out.productPalettes = hits.slice(off, off + lim);
  }

  if (k === "all" || k === "type-pairing") {
    const edIdx = getOrBuildIndex(thHolder, "ed-type", (data.editorialType || []).map((t) => ({
      ...t, displayFamily: t.display?.family || "", textFamily: t.text?.family || ""
    })), [
      { key: "id", weight: 4.5 }, { key: "class", weight: 3.8 }, { key: "moods", weight: 3.5 },
      { key: "displayFamily", weight: 4.0 }, { key: "textFamily", weight: 3.5 }, { key: "suits", weight: 2.0 }
    ]);
    const pairIdx = getOrBuildIndex(thHolder, "font-pairings", data.fontPairings || [], [
      { key: "Font Pairing Name", weight: 5.0 }, { key: "Category", weight: 3.5 },
      { key: "Heading Font", weight: 4.0 }, { key: "Body Font", weight: 3.5 },
      { key: "Mood/Style Keywords", weight: 3.0 }, { key: "Best For", weight: 2.5 }
    ]);
    const edHits = q ? edIdx.search(q, { limit: Math.ceil(lim / 2) + off, minScore: 3.5, requireBaseHit: true }).map((x) => x.doc) : (data.editorialType || []);
    const pairHits = q ? pairIdx.search(q, { limit: lim + off, minScore: 3.5, requireBaseHit: true }).map((x) => x.doc) : (data.fontPairings || []);
    out.editorialTypeTotal = (data.editorialType || []).length;
    out.fontPairingsTotal = (data.fontPairings || []).length;
    out.editorialType = edHits.slice(off, off + Math.ceil(lim / 2));
    out.fontPairings = pairHits.slice(off, off + lim);
  }

  if (
    q &&
    !out.oklchThemes?.length &&
    !out.builtinPresets?.length &&
    !out.editorFonts?.length &&
    !out.editorialPalettes?.length &&
    !out.productPalettes?.length &&
    !out.editorialType?.length &&
    !out.fontPairings?.length
  ) {
    out.abstained = true;
  }

  return out;
}

export function searchAssets({ kind = "svg-icon", query = "", category = null, stack = null, offset = 0, limit = 15 } = {}) {
  const k = String(kind || "svg-icon").toLowerCase();
  const q = String(query || "").trim();
  const catL = category ? String(category).toLowerCase() : null;
  const off = Math.max(0, Number(offset) || 0);
  const lim = Math.min(["local-font", "svg-icon", "icon", "animated-tsx-icon"].includes(k) ? 500 : 40, Math.max(1, Number(limit) || 15));

  const runHybrid = (holder, cacheKey, list, fields, filterFn = null) => {
    const idx = getOrBuildIndex(holder, cacheKey, list, fields);
    if (!q) {
      const pool = list.filter((x) => !filterFn || filterFn(x));
      return { hits: pool.slice(off, off + lim), totalMatched: pool.length };
    }
    const found = idx.search(q, { filter: filterFn, limit: off + lim, minScore: 3.0, requireBaseHit: true }).map((r) => r.doc);
    return { hits: found.slice(off, off + lim), totalMatched: found.length };
  };

  if (["fx-component", "fx-effect", "ui-fragment", "unslop-example", "showcase-script", "scene", "moment", "hero", "background", "diagram-preset", "object-3d", "showcase", "showcase-style", "dt-icon", "animated-tsx-icon", "impeccable-font", "curated-photo", "motion-demo"].includes(k)) {
    const th = loadTemplatesShard();
    const td = th.data;
    const map = {
      "fx-component": [td.fxComponents, [{ key: "name", weight: 5 }, { key: "id", weight: 5 }, { key: "keywords", weight: 3 }]],
      "fx-effect": [td.effects, [{ key: "name", weight: 5 }, { key: "family", weight: 4 }, { key: "look", weight: 2.5 }, { key: "keywords", weight: 3 }]],
      "ui-fragment": [td.uiFragments, [{ key: "name", weight: 5.5 }, { key: "id", weight: 5 }, { key: "look", weight: 2.5 }, { key: "useFor", weight: 3 }, { key: "keywords", weight: 3 }]],
      "unslop-example": [td.unslopExamples, [{ key: "name", weight: 5.5 }, { key: "id", weight: 5 }, { key: "keywords", weight: 3 }]],
      "showcase-script": [td.showcaseScripts, [{ key: "name", weight: 5.5 }, { key: "id", weight: 5 }, { key: "keywords", weight: 3 }]],
      "scene": [td.scenes, [{ key: "name", weight: 5 }, { key: "family", weight: 3.5 }, { key: "look", weight: 2.5 }, { key: "types", weight: 2.5 }, { key: "keywords", weight: 3 }]],
      "moment": [td.moments, [{ key: "name", weight: 5 }, { key: "kind", weight: 4 }, { key: "fits", weight: 3 }, { key: "look", weight: 2.5 }, { key: "keywords", weight: 3 }]],
      "hero": [td.heroes, [{ key: "name", weight: 5 }, { key: "id", weight: 4.5 }, { key: "job", weight: 2.5 }, { key: "keywords", weight: 3 }]],
      "background": [td.backgrounds, [{ key: "name", weight: 5 }, { key: "kind", weight: 3.5 }, { key: "mood", weight: 3 }, { key: "where", weight: 2.5 }, { key: "keywords", weight: 3 }]],
      "diagram-preset": [td.diagramPresets, [{ key: "name", weight: 5 }, { key: "layout", weight: 4 }, { key: "alt", weight: 3 }, { key: "types", weight: 2.5 }, { key: "keywords", weight: 3 }]],
      "object-3d": [td.objects3d, [{ key: "name", weight: 5 }, { key: "id", weight: 4.5 }, { key: "keywords", weight: 3 }]],
      "showcase": [td.showcaseSites, [{ key: "name", weight: 5 }, { key: "id", weight: 4.5 }, { key: "keywords", weight: 3 }]],
      "showcase-style": [td.showcaseStyles, [{ key: "name", weight: 5 }, { key: "id", weight: 4.5 }, { key: "keywords", weight: 3 }]],
      "dt-icon": [td.dtIcons, [{ key: "name", weight: 5.5 }, { key: "id", weight: 4.5 }, { key: "set", weight: 2.5 }]],
      "animated-tsx-icon": [td.animatedTsxIcons, [{ key: "name", weight: 5.5 }, { key: "id", weight: 4.5 }, { key: "set", weight: 3.0 }, { key: "keywords", weight: 2.5 }]],
      "impeccable-font": [td.impeccableFonts, [{ key: "family", weight: 6 }]],
      "curated-photo": [td.curatedPhotos, [{ key: "alt", weight: 5.5 }, { key: "subject", weight: 4.0 }, { key: "motif", weight: 3.5 }, { key: "trades", weight: 4.0 }, { key: "colours", weight: 3.0 }, { key: "keywords", weight: 3.0 }]],
      "motion-demo": [td.motionDemos, [{ key: "name", weight: 5.5 }, { key: "id", weight: 5.0 }, { key: "kind", weight: 3.5 }, { key: "keywords", weight: 3.0 }]]
    };
    const [list, fields] = map[k];
    const filterFn = catL
      ? (k === "dt-icon" || k === "animated-tsx-icon") ? (x) => x.set.toLowerCase() === catL
        : k === "curated-photo" ? (x) => (x.trades || []).some((t) => t.toLowerCase() === catL) || x.tone === catL
          : null
      : null;
    const { hits, totalMatched } = runHybrid(th, k, list || [], fields, filterFn);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: (list || []).length, results: hits };
  }

  const ah = loadAssetsShard();
  const assets = ah.data;

  if (k === "local-font") {
    const raw = assets.localFonts || [];
    const fontFilter = catL
      ? (f) => {
          if (catL === "arabic" || catL === "29lt" || catL === "arabic-latin") return f.script === "arabic-latin" || f.foundry === "29LT";
          if (catL === "latin" || catL === "bundled") return f.script === "latin";
          if (catL === "variable") return Boolean(f.variable);
          return `${f.format} ${f.foundry || ""} ${f.category || ""} ${f.classification || ""} ${f.family || ""}`.toLowerCase().includes(catL);
        }
      : null;
    const { hits, totalMatched } = runHybrid(ah, "local-font", raw, [
      { key: "family", weight: 6.0 }, { key: "fullName", weight: 5.0 }, { key: "category", weight: 4.0 },
      { key: "categoryAr", weight: 4.5 }, { key: "classification", weight: 3.5 }, { key: "foundry", weight: 3.5 },
      { key: "style", weight: 3.0 }, { key: "keywords", weight: 3.5 }, { key: "file", weight: 2.5 }, { key: "format", weight: 2.0 }
    ], fontFilter);
    return {
      kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length),
      totalCatalog: raw.length,
      familiesCount: new Set(raw.map((f) => f.family)).size,
      arabicCount: raw.filter((f) => f.script === "arabic-latin" || f.foundry === "29LT").length,
      latinCount: raw.filter((f) => f.script === "latin").length,
      variableCount: raw.filter((f) => f.variable).length,
      classifications: countBy(raw, (f) => f.classification || f.category || "Other"),
      results: hits
    };
  }

  if (k === "media-asset") {
    const raw = assets.mediaAssets || [];
    const { hits, totalMatched } = runHybrid(ah, "media-asset", raw, [
      { key: "name", weight: 5.5 }, { key: "group", weight: 4.0 }, { key: "file", weight: 4.0 }, { key: "ext", weight: 2.0 }
    ], catL ? (m) => m.ext.toLowerCase() === catL || m.group.toLowerCase().includes(catL) : null);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "svg-icon" || k === "icon") {
    const raw = assets.iconsVault?.icons || [];
    const { hits, totalMatched } = runHybrid(ah, "svg-icon", raw, [
      { key: "name", weight: 5.5 }, { key: "id", weight: 4.0 }, { key: "family", weight: 2.5 }, { key: "tags", weight: 2.8 }
    ], catL ? (catL === "animated" ? (ic) => Boolean(ic.animated) : (ic) => ic.family.toLowerCase() === catL) : null);
    return {
      kind: "svg-icon", query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length),
      totalBundled: raw.length,
      totalAnimated: raw.filter((i) => i.animated).length,
      upstreamCatalogTotal: assets.iconsVault?.upstreamCatalogTotal || 0,
      families: Object.keys(assets.iconsVault?.meta?.families || {}),
      results: hits.map((item) => ({
        id: item.id, family: item.family, name: item.name, viewBox: item.vb, animated: Boolean(item.animated),
        svg: item.svg
          ? item.svg
          : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${item.vb}" width="24" height="24" aria-hidden="true">${item.body}</svg>`
      }))
    };
  }

  if (k === "app-interface") {
    const raw = assets.appInterface || [];
    const { hits, totalMatched } = runHybrid(ah, "app-interface", raw, [
      { key: "Category", weight: 4 }, { key: "Issue", weight: 5 }, { key: "Keywords", weight: 4 },
      { key: "Description", weight: 2.5 }, { key: "Do", weight: 2 }
    ]);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "product-profile") {
    const raw = assets.products || [];
    const { hits, totalMatched } = runHybrid(ah, "product-profile", raw, [
      { key: "Product Type", weight: 5.5 }, { key: "Keywords", weight: 4.5 }, { key: "Primary Style Recommendation", weight: 3 },
      { key: "Dashboard Style (if applicable)", weight: 2.5 }, { key: "Key Considerations", weight: 2 }
    ]);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "ui-reasoning") {
    const raw = assets.reasoning || [];
    const { hits, totalMatched } = runHybrid(ah, "ui-reasoning", raw, [
      { key: "UI_Category", weight: 5.5 }, { key: "Recommended_Pattern", weight: 4 }, { key: "Style_Priority", weight: 3.5 },
      { key: "Color_Mood", weight: 3 }, { key: "Typography_Mood", weight: 2.5 }
    ]);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "phosphor-icon") {
    const raw = assets.phosphorIcons || [];
    const { hits, totalMatched } = runHybrid(ah, "phosphor-icon", raw, [
      { key: "name", weight: 5.5 }, { key: "pascal", weight: 4.5 }, { key: "categories", weight: 3.0 }, { key: "tags", weight: 3.2 }
    ], catL ? (ic) => ic.categories.some((c) => c.toLowerCase().includes(catL)) : null);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "curated-icon") {
    const raw = assets.curatedIcons || [];
    const { hits, totalMatched } = runHybrid(ah, "curated-icon", raw, [
      { key: "Icon Name", weight: 5.5 }, { key: "Category", weight: 3.5 }, { key: "Keywords", weight: 3.8 }, { key: "Usage", weight: 2.0 }, { key: "Best For", weight: 2.2 }
    ], catL ? (ic) => String(ic.Category || "").toLowerCase().includes(catL) : null);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "google-font" || k === "font") {
    const raw = assets.googleFonts || [];
    const { hits, totalMatched } = runHybrid(ah, "google-font", raw, [
      { key: "family", weight: 5.5 }, { key: "category", weight: 3.2 }, { key: "keywords", weight: 3.6 },
      { key: "subsets", weight: 4.0 }, { key: "variableAxes", weight: 2.0 }
    ], catL ? (f) => `${f.category} ${f.subsets}`.toLowerCase().includes(catL) : null);
    return { kind: "google-font", query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "brand-logo" || k === "logo") {
    const raw = assets.logos || [];
    const { hits, totalMatched } = runHybrid(ah, "brand-logo", raw, [
      { key: "brand", weight: 6.0 }, { key: "industry", weight: 3.2 }, { key: "markType", weight: 3.5 },
      { key: "subject", weight: 2.6 }, { key: "techniques", weight: 2.2 }, { key: "mood", weight: 2.4 }
    ], catL ? (l) => `${l.industry} ${l.markType} ${l.primaryFamily}`.toLowerCase().includes(catL) : null);
    return { kind: "brand-logo", query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, benchmarks: assets.logoStats, results: hits };
  }

  if (k === "ui-style" || k === "style") {
    const raw = assets.styles || [];
    const { hits, totalMatched } = runHybrid(ah, "ui-style", raw, [
      { key: "Style Category", weight: 5.5 }, { key: "Aliases", weight: 4.5 }, { key: "Keywords", weight: 3.5 },
      { key: "Best For", weight: 2.8 }, { key: "CSS/Technical Keywords", weight: 2.4 }
    ]);
    return { kind: "ui-style", query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "chart") {
    const raw = assets.charts || [];
    const { hits, totalMatched } = runHybrid(ah, "chart", raw, [
      { key: "Data Type", weight: 5.0 }, { key: "Keywords", weight: 4.0 }, { key: "Best Chart Type", weight: 4.5 },
      { key: "When to Use", weight: 2.0 }, { key: "Library Recommendation", weight: 2.8 }
    ]);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "motion") {
    const raw = assets.motion || [];
    const { hits, totalMatched } = runHybrid(ah, "motion", raw, [
      { key: "Category", weight: 4.5 }, { key: "Keywords", weight: 4.2 }, { key: "Trigger", weight: 3.2 },
      { key: "GSAP Snippet", weight: 1.8 }, { key: "Do", weight: 1.5 }
    ]);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "landing") {
    const raw = assets.landing || [];
    const { hits, totalMatched } = runHybrid(ah, "landing", raw, [
      { key: "Pattern Name", weight: 5.0 }, { key: "Aliases", weight: 4.2 }, { key: "Keywords", weight: 4.0 },
      { key: "Section Order", weight: 2.0 }, { key: "Color Strategy", weight: 1.8 }
    ]);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "ux-guideline") {
    const raw = assets.uxGuidelines || [];
    const { hits, totalMatched } = runHybrid(ah, "ux-guideline", raw, [
      { key: "Category", weight: 3.8 }, { key: "Issue", weight: 5.0 }, { key: "Description", weight: 2.2 },
      { key: "Do", weight: 1.8 }, { key: "Don't", weight: 1.5 }
    ], catL ? (u) => `${u.Category} ${u.Platform}`.toLowerCase().includes(catL) : null);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "react-perf") {
    const raw = assets.reactPerf || [];
    const { hits, totalMatched } = runHybrid(ah, "react-perf", raw, [
      { key: "Category", weight: 3.8 }, { key: "Issue", weight: 5.0 }, { key: "Keywords", weight: 4.0 },
      { key: "Description", weight: 2.0 }, { key: "Do", weight: 1.8 }
    ]);
    return { kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length), totalCatalog: raw.length, results: hits };
  }

  if (k === "stack-guideline") {
    const stacks = assets.stacks || {};
    const targetStack = stack ? String(stack).toLowerCase() : null;
    const flatDocs = [];
    const keys = targetStack && stacks[targetStack] ? [targetStack] : Object.keys(stacks);
    for (const sk of keys) {
      for (const row of stacks[sk] || []) flatDocs.push({ stack: sk, ...row });
    }
    const { hits, totalMatched } = runHybrid(ah, `stack:${targetStack || "all"}`, flatDocs, [
      { key: "stack", weight: 2.5 }, { key: "Category", weight: 3.8 }, { key: "Guideline", weight: 5.2 },
      { key: "Description", weight: 2.2 }, { key: "Do", weight: 1.8 }
    ]);
    return {
      kind: k, query: q, offset: off, totalMatched, abstained: Boolean(q && !hits.length),
      availableStacks: Object.keys(stacks), results: hits
    };
  }

  return { error: `Unsupported asset kind '${kind}'.` };
}

function countBy(list, fn) {
  const map = {};
  for (const item of list || []) {
    const vals = fn(item);
    for (const v of Array.isArray(vals) ? vals : [vals]) {
      if (v === undefined || v === null || v === "") continue;
      map[v] = (map[v] || 0) + 1;
    }
  }
  return Object.fromEntries(Object.entries(map).sort((a, b) => b[1] - a[1]));
}

export function getCatalogFacets({ domain = "all", limit = 60, offset = 0 } = {}) {
  const d = String(domain || "all").toLowerCase();
  const off = Math.max(0, Number(offset) || 0);
  const lim = Math.min(200, Math.max(10, Number(limit) || 60));
  const out = { domain: d };

  if (d === "all" || d === "components") {
    const cat = loadComponentIndexShard().data.catalog || [];
    const allCats = Object.entries(countBy(cat, (c) => c.category));
    out.components = {
      total: cat.length,
      groups: countBy(cat, (c) => c.group),
      deps: countBy(cat, (c) => c.deps || []),
      dominantFamilies: countBy(cat, (c) => (c.dominantFamilies?.length ? c.dominantFamilies : ["neutral"])),
      sizeTiers: countBy(cat, (c) => c.sizeTier || "standard"),
      categoriesTotal: allCats.length,
      singletonCategoriesCount: allCats.filter(([, n]) => n === 1).length,
      categoriesPage: Object.fromEntries(allCats.slice(off, off + lim))
    };
  }
  if (d === "all" || d === "themes") {
    const td = loadThemesShard().data;
    const themes = td.themes || [];
    out.themes = {
      total: themes.length,
      builtinPresetsTotal: (td.builtinPresets || []).length,
      editorFontsTotal: Object.values(td.editorFonts || {}).reduce((s, a) => s + (a?.length || 0), 0),
      editorialPalettesTotal: (td.editorialPalettes || []).length,
      productPalettesTotal: (td.productPalettes || []).length,
      polarity: countBy(themes, (t) => t.polarity || "dual-balanced"),
      primaryFamilies: countBy(themes, (t) => t.primaryFamily || "neutral"),
      brandFamilies: countBy(themes, (t) => t.brandFamilies || []),
      paletteFamilies: countBy(themes, (t) => t.paletteFamilies || []),
      chartFamilies: countBy(themes, (t) => t.chartFamilies || []),
      surfaceFamilies: countBy(themes, (t) => t.surfaceFamily || "neutral"),
      harmonies: countBy(themes, (t) => t.harmony?.type || "achromatic"),
      chromaTiers: countBy(themes, (t) => t.chromaTier || "muted"),
      lightnessTiers: countBy(themes, (t) => t.lightnessTier || "light"),
      contrastWarningsCount: themes.filter((t) => t.contrastWarning).length,
      styleCategories: countBy(themes, (t) => t.styleCategories || (t.categories || []).filter((c) => c !== "dark" && c !== "light"))
    };
  }
  if (d === "all" || d === "templates") {
    const tm = loadTemplatesShard().data.meta;
    out.templates = tm;
  }
  if (d === "all" || d === "assets") {
    const ad = loadAssetsShard().data;
    out.assets = {
      inlineSvgIcons: (ad.iconsVault?.icons || []).length,
      phosphorIcons: (ad.phosphorIcons || []).length,
      curatedIcons: (ad.curatedIcons || []).length,
      googleFonts: (ad.googleFonts || []).length,
      brandLogos: (ad.logos || []).length,
      uiStyles: (ad.styles || []).length,
      productProfiles: (ad.products || []).length,
      uiReasoning: (ad.reasoning || []).length,
      charts: (ad.charts || []).length,
      motionPresets: (ad.motion || []).length,
      landingPatterns: (ad.landing || []).length,
      uxGuidelines: (ad.uxGuidelines || []).length,
      appInterfaceRules: (ad.appInterface || []).length,
      reactPerfRules: (ad.reactPerf || []).length,
      stacks: Object.fromEntries(Object.entries(ad.stacks || {}).map(([k, v]) => [k, v.length]))
    };
  }
  return out;
}
