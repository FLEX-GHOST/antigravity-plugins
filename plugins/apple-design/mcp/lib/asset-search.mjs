import { tokenize, extractTrigrams } from "./search.mjs";

function trigramOverlap(qGrams, hay) {
  if (!qGrams.size) return 0;
  const hGrams = extractTrigrams(hay);
  let hit = 0;
  for (const g of qGrams) if (hGrams.has(g)) hit++;
  return hit / qGrams.size;
}

export function searchSfSymbols(assets, query, category, includePrivate = false, limit = 25) {
  const qLower = String(query || "").trim().toLowerCase();
  const qToks = tokenize(qLower);
  const qGrams = qLower.length >= 3 ? extractTrigrams(qLower) : new Set();
  const catLower = category ? String(category).toLowerCase() : "";
  const hits = [];

  for (const [name, year, cats, keywords, isPriv] of assets.sfSymbols) {
    if (isPriv && !includePrivate) continue;
    if (catLower && !cats.includes(catLower)) continue;
    const nLower = name.toLowerCase();
    let score = 0;
    if (!qLower) {
      score = 1;
    } else {
      if (nLower === qLower) score += 20;
      else if (nLower.startsWith(qLower)) score += 12;
      else if (nLower.includes(qLower)) score += 7;
      for (const tok of qToks) {
        if (nLower.includes(tok)) score += 3.5;
        if (keywords.some((k) => k.toLowerCase() === tok)) score += 5.0;
        else if (keywords.some((k) => k.toLowerCase().includes(tok))) score += 2.2;
        if (cats.some((c) => c.includes(tok))) score += 1.5;
      }
      if (score === 0 && qGrams.size >= 3) {
        const ov = trigramOverlap(qGrams, `${nLower} ${keywords.join(" ")}`);
        if (ov >= 0.55) score = ov * 4;
      }
    }
    if (score > 0) {
      hits.push({
        name, availability: year, releases: assets.sfYearToRelease[year] || null,
        categories: cats, keywords, isPrivate: Boolean(isPriv), score: +score.toFixed(2)
      });
    }
  }
  hits.sort((a, b) => b.score - a.score || a.name.length - b.name.length);
  return hits.slice(0, Math.min(80, Math.max(1, limit)));
}

export function searchColors(assets, query, category, limit = 30) {
  const qLower = String(query || "").trim().toLowerCase();
  const qToks = tokenize(qLower);
  const catLower = category ? String(category).toLowerCase() : "";
  const hits = [];
  for (const [catalog, entries] of Object.entries(assets.colors || {})) {
    if (catLower && !catalog.toLowerCase().includes(catLower)) continue;
    const osKey = catalog.split("/")[0];
    for (const [name, info] of Object.entries(entries || {})) {
      const hay = `${catalog} ${name} ${info.hex || ""}`.toLowerCase();
      if (!qLower || hay.includes(qLower) || (qToks.length > 0 && qToks.every((t) => hay.includes(t)))) {
        const isStd = /DarkStandard|LightStandard/i.test(catalog) ? 2 : 0;
        const score = (name.toLowerCase() === qLower ? 20 : name.toLowerCase().includes(qLower) ? 10 : 2) + isStd;
        hits.push({ catalog, osKey, name, ...info, score });
      }
    }
  }
  hits.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const cap = Math.min(80, Math.max(1, limit));
  if (catLower || hits.length <= cap) return hits.slice(0, cap).map(({ osKey, ...r }) => r);
  const buckets = new Map();
  for (const h of hits) {
    if (!buckets.has(h.osKey)) buckets.set(h.osKey, []);
    buckets.get(h.osKey).push(h);
  }
  const out = [];
  let idx = 0;
  while (out.length < cap) {
    let added = false;
    for (const arr of buckets.values()) {
      if (idx < arr.length && out.length < cap) {
        const { osKey, ...clean } = arr[idx];
        out.push(clean);
        added = true;
      }
    }
    if (!added) break;
    idx++;
  }
  return out;
}

export function searchFonts(assets, query, category, limit = 25) {
  const qLower = String(query || "").trim().toLowerCase();
  const qToks = tokenize(qLower);
  const catLower = category ? String(category).toLowerCase() : "";
  const matches = [];
  for (const vf of assets.fonts?.variable_fonts || []) {
    const hay = `${vf.file} ${vf.family} ${(vf.axes || []).map((a) => a.tag).join(" ")}`.toLowerCase();
    if (catLower && !hay.includes(catLower)) continue;
    if (!qLower || hay.includes(qLower) || (qToks.length > 0 && qToks.every((t) => hay.includes(t)))) {
      matches.push({ ...vf, variable: true, score: hay.includes(qLower) ? 12 : 5 });
    }
  }
  for (const [catName, list] of Object.entries(assets.fonts?.categories || {})) {
    if (catLower && !catName.toLowerCase().includes(catLower)) continue;
    const arr = Array.isArray(list) ? list : (list?.files || []);
    for (const item of arr) {
      const hay = `${catName} ${typeof item === "string" ? item : JSON.stringify(item)}`.toLowerCase();
      if (!qLower || hay.includes(qLower) || (qToks.length > 0 && qToks.every((t) => hay.includes(t)))) {
        matches.push({ category: catName, entry: item, variable: false, score: hay.includes(qLower) ? 6 : 2 });
      }
    }
  }
  matches.sort((a, b) => b.score - a.score);
  return { summary: assets.fonts?.summary || {}, matches: matches.slice(0, Math.min(60, Math.max(1, limit))) };
}

export function searchHaptics(assets, query, category, limit = 15) {
  const qLower = String(query || "").trim().toLowerCase();
  const qToks = tokenize(qLower);
  const catLower = category ? String(category).toLowerCase() : "";
  const hits = [];
  for (const h of assets.haptics || []) {
    if (catLower && !h.category.toLowerCase().includes(catLower)) continue;
    const hay = `${h.name} ${h.category} ${h.description || ""}`.toLowerCase();
    if (!qLower || hay.includes(qLower) || (qToks.length > 0 && qToks.every((t) => hay.includes(t)))) {
      const score = h.name.toLowerCase() === qLower ? 20 : h.name.toLowerCase().includes(qLower) ? 10 : 3;
      hits.push({ ...h, score });
    }
  }
  hits.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return hits.slice(0, Math.min(40, Math.max(1, limit)));
}

export function searchWeatherGradients(assets, query) {
  const w = assets.weather || {};
  const qLower = String(query || "").trim().toLowerCase();
  const matchedConditions = {}, matchedTables = {};
  for (const [cond, tbl] of Object.entries(w.condition_to_gradient_table || {})) {
    if (!qLower || cond.toLowerCase().includes(qLower) || String(tbl).toLowerCase().includes(qLower)) matchedConditions[cond] = tbl;
  }
  const wanted = new Set(Object.values(matchedConditions));
  for (const [tName, stops] of Object.entries(w.sky_gradient_tables || {})) {
    if (!qLower || tName.toLowerCase().includes(qLower) || wanted.has(tName)) matchedTables[tName] = stops;
  }
  return {
    build: w.build, shader_constants: w.shader_constants, preferred_fps_by_condition: w.preferred_fps_by_condition,
    matched_conditions: matchedConditions, matched_tables: matchedTables
  };
}
