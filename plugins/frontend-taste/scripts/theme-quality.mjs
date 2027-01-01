import { parseColor, wcagContrastRatio, apcaLc, deltaEOk } from "../mcp/lib/math-engine.mjs";
import { getBilingualTagsForText } from "../mcp/lib/nlp.mjs";
import {
  TW_FAMILIES, matchTailwindColor, matchTailwindFamiliesFromColors, analyzeThemePalette
} from "../mcp/lib/tailwind-palette.mjs";

export { TW_FAMILIES, matchTailwindColor, analyzeThemePalette };

const CORE_TOKEN_KEYS = [
  "--background", "--foreground", "--card", "--card-foreground",
  "--popover", "--popover-foreground", "--primary", "--primary-foreground",
  "--secondary", "--secondary-foreground", "--muted", "--muted-foreground",
  "--accent", "--accent-foreground", "--destructive", "--destructive-foreground",
  "--border", "--input", "--ring",
  "--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5",
  "--sidebar", "--sidebar-foreground", "--sidebar-primary", "--sidebar-primary-foreground",
  "--sidebar-accent", "--sidebar-accent-foreground", "--sidebar-border", "--sidebar-ring"
];

const CONTRAST_PAIRS = [
  { name: "bg/fg", fg: "--foreground", bg: "--background", min: 4.5, weight: 24 },
  { name: "card/fg", fg: "--card-foreground", bg: "--card", min: 4.5, weight: 14 },
  { name: "primary/fg", fg: "--primary-foreground", bg: "--primary", min: 4.5, weight: 18 },
  { name: "muted/bg", fg: "--muted-foreground", bg: "--background", min: 3.0, weight: 10 },
  { name: "secondary/fg", fg: "--secondary-foreground", bg: "--secondary", min: 4.5, weight: 8 },
  { name: "destructive/fg", fg: "--destructive-foreground", bg: "--destructive", min: 3.0, weight: 6 }
];

export function classifyChromaTier(oklch) {
  if (!oklch || oklch.C < 0.07) return "muted";
  if (oklch.C <= 0.15) return "balanced";
  return "vivid";
}

export function classifyLightnessTier(oklch) {
  if (!oklch) return "mid";
  if (oklch.L < 0.4) return "dark";
  if (oklch.L <= 0.7) return "mid";
  return "light";
}

function evalModeContrast(vars) {
  const details = [];
  let earned = 0;
  let possible = 0;
  let minRatio = 99;
  for (const pair of CONTRAST_PAIRS) {
    const fg = parseColor(vars?.[pair.fg]);
    const bg = parseColor(vars?.[pair.bg]);
    if (!fg || !bg) continue;
    const ratio = wcagContrastRatio(fg, bg);
    const lc = Math.abs(apcaLc(fg.rgb, bg.rgb));
    possible += pair.weight;
    if (ratio >= pair.min) earned += pair.weight;
    else if (ratio >= pair.min * 0.72) earned += pair.weight * 0.55;
    if (ratio < minRatio) minRatio = ratio;
    details.push({ pair: pair.name, wcag: ratio, apcaAbs: Number(lc.toFixed(1)), pass: ratio >= pair.min });
  }
  return {
    score: possible > 0 ? Math.round((earned / possible) * 100) : 0,
    minRatio: minRatio === 99 ? 0 : minRatio,
    details
  };
}

export function classifyThemePolarity(theme) {
  const slug = String(theme.slug || "").toLowerCase();
  const name = String(theme.name || "").toLowerCase();
  if (/\bdark\b/.test(slug) || /\bdark\b/.test(name) || /midnight|obsidian|void|noir|night|cyberpunk|dracula|tokyo-night|monokai/.test(slug)) {
    return "dark-signature";
  }
  if (/\blight\b/.test(slug) || /\blight\b/.test(name) || /paper|cream|ivory|snow|day|linen|alabaster/.test(slug)) {
    return "light-signature";
  }
  const lBg = parseColor(theme.light?.["--background"]);
  const dBg = parseColor(theme.dark?.["--background"]);
  if (lBg && lBg.oklch.L < 0.35) return "dark-signature";
  const vibe = String(theme.vibe || "").toLowerCase();
  if (/^dark\b|\bdark[-\s](?:mode|first|zinc|slate|theme|only|surface|obsidian|void)/i.test(vibe)) {
    return "dark-signature";
  }
  if (lBg && dBg && lBg.oklch.L > 0.88 && dBg.oklch.L < 0.28) return "dual-balanced";
  return "dual-balanced";
}

export function scoreTheme(theme) {
  const light = theme.light || {};
  const dark = theme.dark || {};
  const presentKeys = CORE_TOKEN_KEYS.filter((k) => {
    const lk = light[k] || (k.startsWith("--chart-") ? light[k.replace("--chart-", "--chart")] : k === "--sidebar" ? light["--sidebar-background"] : null);
    const dk = dark[k] || (k.startsWith("--chart-") ? dark[k.replace("--chart-", "--chart")] : k === "--sidebar" ? dark["--sidebar-background"] : null);
    return Boolean(lk) && Boolean(dk);
  }).length;
  const completeness = Math.round((presentKeys / CORE_TOKEN_KEYS.length) * 100);
  const lightEval = evalModeContrast(light);
  const darkEval = evalModeContrast(dark);
  const primary = parseColor(light["--primary"]) || parseColor(dark["--primary"]);
  const lBg = parseColor(light["--background"]);
  const accentIsChromatic = Boolean(primary && primary.oklch.C >= 0.04);
  const hasMeta = Boolean(theme.vibe && (theme.categories || []).length && (theme.best_for || []).length);
  const qualityScore = Math.max(
    0,
    Math.min(100, Math.round(lightEval.score * 0.34 + darkEval.score * 0.34 + completeness * 0.22 + (hasMeta ? 10 : 0)))
  );
  const polarity = classifyThemePolarity(theme);
  const bgFgL = lightEval.details.find((d) => d.pair === "bg/fg")?.wcag ?? 0;
  const bgFgD = darkEval.details.find((d) => d.pair === "bg/fg")?.wcag ?? 0;
  const rawCategories = theme.rawCategories || [...(theme.categories || [])];
  const styleCategories = [...new Set(rawCategories.filter((c) => c !== "dark" && c !== "light"))];
  const cleanedCategories = [...styleCategories];
  if (polarity === "dark-signature") cleanedCategories.push("dark");
  else if (polarity === "light-signature") cleanedCategories.push("light");
  else cleanedCategories.push("dark", "light");

  const analysis = analyzeThemePalette(theme);
  const chromaTier = classifyChromaTier(primary?.oklch);
  const lightnessTier = classifyLightnessTier(lBg?.oklch);

  return {
    polarity,
    qualityScore,
    completeness,
    contrastWarning: qualityScore < 60,
    incompleteTokens: completeness < 80,
    rawCategories,
    styleCategories,
    categories: [...new Set(cleanedCategories)],
    primaryFamily: analysis.primaryFamily,
    surfaceFamily: analysis.surfaceFamily,
    darkSurfaceFamily: analysis.darkSurfaceFamily,
    brandFamilies: analysis.brandFamilies,
    chartFamilies: analysis.chartFamilies,
    destructiveFamily: analysis.destructiveFamily,
    paletteFamilies: analysis.paletteFamilies,
    harmony: analysis.harmony,
    shape: analysis.shape,
    chromaTier,
    lightnessTier,
    accentChroma: primary ? Number(primary.oklch.C.toFixed(4)) : 0,
    accentIsChromatic,
    contrastSummary: {
      lightBgFg: bgFgL,
      darkBgFg: bgFgD,
      lightPassRate: lightEval.score,
      darkPassRate: darkEval.score
    },
    lightEval,
    darkEval
  };
}

export function themeSignature(theme) {
  return {
    lBg: parseColor(theme.light?.["--background"]),
    lPri: parseColor(theme.light?.["--primary"]),
    dBg: parseColor(theme.dark?.["--background"]),
    dPri: parseColor(theme.dark?.["--primary"])
  };
}

export function themeDistanceOk(themeA, themeB) {
  const a = themeSignature(themeA);
  const b = themeSignature(themeB);
  const parts = [
    deltaEOk(a.lBg, b.lBg),
    deltaEOk(a.lPri, b.lPri) * 1.4,
    deltaEOk(a.dBg, b.dBg),
    deltaEOk(a.dPri, b.dPri) * 1.4
  ];
  return Number((parts.reduce((acc, v) => acc + v, 0) / 4.8).toFixed(5));
}

export function findNearDuplicateThemes(candidate, existingThemes, threshold = 0.022) {
  const hits = [];
  for (const t of existingThemes) {
    if (t.slug === candidate.slug) {
      hits.push({ slug: t.slug, distance: 0, exactSlug: true });
      continue;
    }
    const d = themeDistanceOk(candidate, t);
    if (d <= threshold) hits.push({ slug: t.slug, distance: d, exactSlug: false });
  }
  hits.sort((a, b) => a.distance - b.distance);
  return hits;
}

export function scoreComponent(comp) {
  let score = 48;
  if (comp.format === "tsx" || comp.format === "verbatim-tsx") score += 22;
  if (comp.tier === "featured") score += 12;
  if (comp.hasA11y || (comp.aria || []).length) score += 8;
  if ((comp.props || []).length >= 2) score += 5;
  if ((comp.deps || []).includes("zero-dep")) score += 5;
  if (comp.bytes > 80000) score -= 8;
  if ((comp.bookmarks || 0) >= 20) score += 4;
  return Math.max(0, Math.min(100, score));
}

const GENERIC_NAME_RE = /^(default|demo|example|component|card|button|item|index|untitled|test|sizes|variants|disabled|switch|loader|spinner|accordion|dialog|checkbox|combobox|select|popover|input|modal|tabs?)\s*\d*$/i;
const BAD_PROP_TOKENS = new Set(["children", "className", "style", "ref", "key", "id", "true", "false", "null", "undefined", "default", "return", "const", "let", "var", "function", "async", "await", "if", "else", "for", "of", "in", "new", "this", "props"]);

function inferColorFamiliesFromText(src) {
  const rawColors = [];
  const matches = src.matchAll(/(?:#[0-9a-f]{6}\b|oklch\(\s*[\d.]+%?\s+[\d.]+\s+(?:[\d.]+|none)|hsl\(\s*[\d.]+\s*,?\s*[\d.]+%\s*,?\s*[\d.]+%)/gi);
  for (const m of matches) {
    rawColors.push(m[0]);
    if (rawColors.length >= 48) break;
  }
  const twClassHits = [];
  for (const m of src.matchAll(/\b(?:bg|text|border|from|to|via|ring|fill|stroke)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe)-\d{2,3}\b/gi)) {
    twClassHits.push(m[1].toLowerCase());
    if (twClassHits.length >= 24) break;
  }
  const fromLiterals = matchTailwindFamiliesFromColors(rawColors, 4);
  const counts = new Map();
  for (const f of fromLiterals) counts.set(f, (counts.get(f) || 0) + 2);
  for (const f of twClassHits) if (!["slate", "gray", "zinc", "neutral", "stone", "mauve", "olive", "mist", "taupe"].includes(f)) counts.set(f, (counts.get(f) || 0) + 1);
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f).slice(0, 4);
  return {
    dominantFamilies: ranked,
    primaryFamily: ranked[0] || "neutral"
  };
}

export function enrichComponentFromCode(comp, code, css = "") {
  const src = `${code || ""}\n${css || ""}`;
  let symbols = Array.isArray(comp.symbols) ? [...comp.symbols] : [];
  if (!symbols.length && code) {
    const found = new Set();
    for (const m of code.matchAll(/\b(?:export\s+(?:default\s+)?|)(?:function|class)\s+([A-Z][A-Za-z0-9_]{2,})/g)) {
      found.add(m[1]);
      if (found.size >= 12) break;
    }
    if (found.size < 6) {
      for (const m of code.matchAll(/\bconst\s+([A-Z][A-Za-z0-9_]{2,})\s*=\s*(?:React\.(?:memo|forwardRef)|\(|\w)/g)) {
        found.add(m[1]);
        if (found.size >= 12) break;
      }
    }
    if (found.size < 3) {
      for (const m of code.matchAll(/\bexport\s+(?:function|const)\s+([a-zA-Z_][a-zA-Z0-9_]{2,})/g)) {
        found.add(m[1]);
        if (found.size >= 8) break;
      }
    }
    symbols = [...found];
  }

  let props = Array.isArray(comp.props) ? [...comp.props] : [];
  if (!props.length && code) {
    const found = new Set();
    for (const m of code.matchAll(/(?:interface|type)\s+\w*Props\b[^{]*\{([^}]+)\}/gs)) {
      for (const pm of m[1].matchAll(/(?:^|[{;\n])\s*([a-zA-Z_][a-zA-Z0-9_]{1,24})\??\s*:/g)) {
        if (!BAD_PROP_TOKENS.has(pm[1])) found.add(pm[1]);
      }
    }
    for (const m of code.matchAll(/function\s+[A-Z]\w*\s*\(\s*\{([^{}]{2,240})\}/g)) {
      for (const seg of m[1].split(",")) {
        const key = seg.trim().split(/[:=\s]/)[0].replace(/^\.\.\./, "").trim();
        if (/^[a-zA-Z_][a-zA-Z0-9_]{1,24}$/.test(key) && !BAD_PROP_TOKENS.has(key)) found.add(key);
        if (found.size >= 16) break;
      }
    }
    for (const m of code.matchAll(/\bprops\.([a-zA-Z_][a-zA-Z0-9_]{1,24})\b/g)) {
      if (!BAD_PROP_TOKENS.has(m[1])) found.add(m[1]);
      if (found.size >= 16) break;
    }
    props = [...found].slice(0, 16);
  }

  let aria = Array.isArray(comp.aria) ? [...comp.aria] : [];
  if (!aria.length && code) {
    const found = new Set();
    for (const m of code.matchAll(/["']?(aria-[a-z-]+)["']?\s*[:=]/gi)) found.add(m[1].toLowerCase());
    if (/\brole\s*[:=]\s*["'][a-z-]+["']/i.test(code)) found.add("role");
    aria = [...found].slice(0, 12);
  }

  const tags = new Set([...(comp.tags || [])].map((t) => String(t).toLowerCase()));
  if (tags.size < 2) {
    if (comp.category) tags.add(comp.category.toLowerCase());
    if (comp.group) tags.add(comp.group.toLowerCase());
    for (const d of comp.deps || []) if (d && d !== "zero-dep") tags.add(d.replace(/[@/]/g, "-").toLowerCase());
    for (const h of (comp.hooks || []).slice(0, 2)) tags.add(h.toLowerCase());
    for (const sym of symbols.slice(0, 2)) {
      const words = sym.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase().split(/[-_]+/);
      for (const w of words) if (w.length >= 3) tags.add(w);
    }
  }

  const colorInfo = inferColorFamiliesFromText(src);
  const rawName = comp.rawName || comp.name || comp.slug;
  const aliases = new Set([...(comp.aliases || []), rawName, comp.slug]);
  let displayName = comp.name || comp.slug;
  const isGeneric = GENERIC_NAME_RE.test(displayName.trim());
  const isHashed = /(?:-[a-z]?\d{4,}|-\d{2,}$|^[a-z0-9]{8,}$)/i.test(comp.slug || "");
  if (isGeneric || isHashed) {
    const hintParts = [];
    const distinctSym = symbols.find((s) => s.toLowerCase() !== displayName.toLowerCase() && s.length >= 3 && s !== "DemoOne" && s !== "Component");
    if (distinctSym) hintParts.push(distinctSym.replace(/([a-z0-9])([A-Z])/g, "$1 $2"));
    else if (comp.category && comp.category.toLowerCase() !== displayName.toLowerCase()) hintParts.push(comp.category.replace(/-/g, " "));
    if (comp.deps?.[0] && comp.deps[0] !== "zero-dep") hintParts.push(comp.deps[0].split("/")[0]);
    if (hintParts.length) displayName = `${rawName} — ${hintParts.slice(0, 2).join(", ")}`;
  }

  const sizeTier = comp.bytes <= 8000 ? "compact" : comp.bytes <= 30000 ? "standard" : comp.bytes <= 50000 ? "large" : "bundle";
  const keywords = getBilingualTagsForText(`${displayName} ${comp.category} ${comp.group} ${[...tags].join(" ")} ${symbols.join(" ")} ${colorInfo.dominantFamilies.join(" ")}`);

  const out = {
    ...comp,
    name: displayName,
    rawName,
    aliases: [...aliases].filter(Boolean).slice(0, 8),
    symbols,
    props,
    aria,
    hasA11y: Boolean(comp.hasA11y || aria.length),
    tags: [...tags].slice(0, 14),
    dominantFamilies: colorInfo.dominantFamilies,
    primaryFamily: colorInfo.primaryFamily,
    sizeTier,
    keywords,
    qualityScore: scoreComponent({ ...comp, symbols, props, aria, hasA11y: Boolean(comp.hasA11y || aria.length) })
  };
  delete out.dominantHue;
  return out;
}
