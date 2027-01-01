import { loadManifest, loadThemesShard } from "./vault.mjs";
import { parseColor } from "./math-engine.mjs";

const round = (v, n = 4) => Number(Number(v).toFixed(n));

function normOklchCss(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  if (s.startsWith("#") || s.startsWith("oklch(") || s.startsWith("rgb") || s.startsWith("hsl") || s.endsWith("rem") || s.endsWith("px") || s.includes(",")) return s;
  if (/^[\d.]+\s+[\d.]+\s+[\d.]+/.test(s)) return `oklch(${s})`;
  return s;
}

function isColorToken(key, val) {
  if (/font|radius|shadow|tracking|spacing/i.test(key)) return false;
  return /^#|^oklch\(|^rgb|^hsl|^[\d.]+\s+[\d.]+\s+[\d.]+/.test(String(val || "").trim());
}

function toDtcgColor(rawVal) {
  const p = parseColor(rawVal);
  if (!p) return null;
  const H = p.oklch.C < 1e-4 ? "none" : round(p.oklch.H >= 360 ? 0 : p.oklch.H, 2);
  return {
    $type: "color",
    $value: {
      colorSpace: "oklch",
      components: [round(p.oklch.L, 4), round(p.oklch.C, 4), H],
      alpha: round(p.alpha ?? 1, 4),
      hex: p.hex
    }
  };
}

function toDtcgDimension(rawVal) {
  const s = String(rawVal || "").trim();
  const m = s.match(/^(-?[\d.]+)(px|rem)$/i);
  if (!m) return null;
  return {
    $type: "dimension",
    $value: {
      value: Number(m[1]),
      unit: m[2].toLowerCase()
    }
  };
}

function toDtcgFontFamily(rawVal) {
  const parts = String(rawVal || "")
    .split(",")
    .map((p) => p.trim().replace(/^['"]|['"]$/g, ""))
    .filter(Boolean);
  if (!parts.length) return null;
  return {
    $type: "fontFamily",
    $value: parts.length === 1 ? parts[0] : parts
  };
}

function buildDtcgGroup(entries) {
  const color = {};
  const dimension = {};
  const typography = {};
  const other = {};
  for (const [k, rawVal] of entries) {
    const name = k.replace(/^--/, "");
    if (isColorToken(k, rawVal)) {
      const c = toDtcgColor(rawVal);
      if (c) color[name] = c;
    } else if (/font/i.test(name)) {
      const f = toDtcgFontFamily(rawVal);
      if (f) typography[name] = f;
    } else {
      const d = toDtcgDimension(rawVal);
      if (d) dimension[name] = d;
      else other[name] = { $type: "string", $value: String(rawVal) };
    }
  }
  const group = {};
  if (Object.keys(color).length) group.color = color;
  if (Object.keys(dimension).length) group.dimension = dimension;
  if (Object.keys(typography).length) group.typography = typography;
  if (Object.keys(other).length) group.$extensions = { "com.frontend-taste.raw": other };
  return group;
}

function findThemeExactOrHigh(data, themeIndex, query) {
  const themes = data.themes || [];
  const exact = themes.find((t) => t.slug.toLowerCase() === query || t.name.toLowerCase() === query);
  if (exact) return { theme: exact, origin: "curated-vault" };

  const pal = (data.editorialPalettes || []).find((p) => p.id.toLowerCase() === query || p.name.toLowerCase() === query);
  if (pal) {
    return {
      origin: "editorial-palettes",
      theme: {
        name: pal.name,
        slug: pal.id,
        vibe: pal.note || "",
        categories: pal.tags || [],
        light: {
          "--background": pal.bg,
          "--foreground": pal.ink,
          "--card": pal.surface,
          "--card-foreground": pal.ink,
          "--muted-foreground": pal.muted,
          "--primary": pal.accent,
          "--primary-foreground": pal.accentInk
        },
        dark: {
          "--background": pal.fields?.[0]?.bg || "#111111",
          "--foreground": pal.fields?.[0]?.ink || "#f5f5f5",
          "--card": pal.fields?.[0]?.bg || "#18181b",
          "--card-foreground": pal.fields?.[0]?.ink || "#f5f5f5",
          "--muted-foreground": pal.muted,
          "--primary": pal.accent,
          "--primary-foreground": pal.accentInk
        }
      }
    };
  }

  const hits = themeIndex.search(query, { limit: 3, minScore: 6.5, requireBaseHit: true });
  if (hits.length && (hits[0].exact >= 9 || hits[0].coverage >= 0.8)) {
    return { theme: hits[0].doc, origin: "curated-vault" };
  }
  return { theme: null, suggestions: hits.map((h) => h.doc.slug) };
}

export function exportFrontendTokens(args = {}) {
  const format = String(args.format || "tailwind-v4").toLowerCase();
  const query = String(args.theme || args.name || args.query || "21st-platform").trim().toLowerCase();
  const filter = args.filter ? String(args.filter).toLowerCase() : null;
  const { data, themeIndex } = loadThemesShard();
  const version = loadManifest().data.meta.version;
  const totalThemes = (data.themes || []).length;
  const totalEditorial = (data.editorialPalettes || []).length;

  const lookup = findThemeExactOrHigh(data, themeIndex, query);
  if (!lookup.theme) {
    const hint = lookup.suggestions?.length ? ` Closest matches: ${lookup.suggestions.join(", ")}.` : "";
    return {
      error: `Theme '${args.theme || query}' not found across ${totalThemes} OKLCH themes and ${totalEditorial} editorial palettes.${hint} Call lookup_frontend_theme to browse.`
    };
  }

  const theme = lookup.theme;
  const origin = lookup.origin;
  const lightEntries = Object.entries(theme.light || {}).filter(([k]) => !filter || k.toLowerCase().includes(filter));
  const darkMap = theme.dark || {};
  const darkEntries = lightEntries.map(([k, v]) => [k, darkMap[k] ?? v]);
  const tokenCount = lightEntries.length;

  if (format === "w3c-dtcg") {
    const lightGroup = buildDtcgGroup(lightEntries);
    const darkGroup = buildDtcgGroup(darkEntries);
    const dtcg = {
      $description: `${theme.name} (${theme.slug}) — Frontend Taste v${version} W3C DTCG 2025.10`,
      $extensions: {
        "com.frontend-taste.meta": {
          specVersion: "2025.10",
          slug: theme.slug,
          mode: "light",
          categories: theme.categories || [],
          qualityScore: theme.qualityScore ?? null
        },
        "com.frontend-taste.modes": {
          light: lightGroup,
          dark: darkGroup
        }
      },
      ...lightGroup
    };
    return { format, theme: theme.name, slug: theme.slug, origin, tokenCount, spec: "DTCG-2025.10", code: JSON.stringify(dtcg, null, 2) };
  }

  if (format === "w3c-dtcg-resolver") {
    const lightGroup = buildDtcgGroup(lightEntries);
    const darkGroup = buildDtcgGroup(darkEntries);
    const resolver = {
      $schema: "https://www.designtokens.org/schemas/2025.10/resolver.json",
      name: `${theme.name} Theme Resolver`,
      version: "2025.10",
      description: `Frontend Taste v${version} official DTCG 2025.10 resolver for ${theme.slug}`,
      sets: {
        typography: {
          sources: [lightGroup.typography ? { typography: lightGroup.typography } : {}]
        },
        dimensions: {
          sources: [lightGroup.dimension ? { dimension: lightGroup.dimension } : {}]
        }
      },
      modifiers: {
        theme: {
          description: "Color mode (light / dark)",
          contexts: {
            light: [{ color: lightGroup.color || {} }],
            dark: [{ color: darkGroup.color || {} }]
          },
          default: "light"
        }
      },
      resolutionOrder: [
        { $ref: "#/sets/dimensions" },
        { $ref: "#/sets/typography" },
        { $ref: "#/modifiers/theme" }
      ]
    };
    return { format, theme: theme.name, slug: theme.slug, origin, tokenCount, spec: "DTCG-Resolver-2025.10", code: JSON.stringify(resolver, null, 2) };
  }

  if (format === "shadcn-registry") {
    const themeVars = {};
    const lightVars = {};
    const darkVars = {};
    for (const [k, rawL] of lightEntries) {
      const bare = k.replace(/^--/, "");
      const rawD = darkMap[k] ?? rawL;
      if (/^font-|^tracking-|^spacing$|^radius$/.test(bare) && !isColorToken(k, rawL)) {
        themeVars[bare] = normOklchCss(rawL);
      } else {
        lightVars[bare] = isColorToken(k, rawL) ? normOklchCss(rawL) : String(rawL);
        darkVars[bare] = isColorToken(k, rawD) ? normOklchCss(rawD) : String(rawD);
      }
    }
    const item = {
      $schema: "https://ui.shadcn.com/schema/registry-item.json",
      name: theme.slug,
      type: "registry:theme",
      title: theme.name,
      description: theme.vibe || `${theme.name} OKLCH light/dark theme`,
      categories: theme.categories || [],
      cssVars: {
        ...(Object.keys(themeVars).length ? { theme: themeVars } : {}),
        light: lightVars,
        dark: darkVars
      }
    };
    return { format, theme: theme.name, slug: theme.slug, origin, tokenCount, spec: "shadcn-registry-item", code: JSON.stringify(item, null, 2) };
  }

  if (format === "tailwind-v4") {
    const rootLines = lightEntries.map(([k, v]) => `  ${k}: ${normOklchCss(v)};`);
    const darkLines = darkEntries.map(([k, v]) => `  ${k}: ${normOklchCss(v)};`);
    const themeLines = lightEntries
      .filter(([k, v]) => isColorToken(k, v))
      .map(([k]) => `  --color-${k.replace(/^--/, "")}: var(${k});`);
    const code = [
      `@import "tailwindcss";`,
      ``,
      `:root {`,
      ...rootLines,
      `}`,
      ``,
      `.dark {`,
      ...darkLines,
      `}`,
      ``,
      `@theme inline {`,
      ...themeLines,
      `}`
    ].join("\n");
    return { format, theme: theme.name, slug: theme.slug, origin, tokenCount, code };
  }

  if (format === "css-vars" || format === "css-light-dark") {
    const lines = [
      `:root {`,
      `  color-scheme: light dark;`
    ];
    for (const [k, rawLight] of lightEntries) {
      const l = normOklchCss(rawLight);
      const d = normOklchCss(darkMap[k] ?? rawLight);
      if (isColorToken(k, rawLight) && format === "css-light-dark") {
        lines.push(`  ${k}: light-dark(${l}, ${d});`);
      } else {
        lines.push(`  ${k}: ${l};`);
      }
    }
    lines.push(`}`);
    if (format !== "css-light-dark") {
      lines.push(``, `.dark {`);
      for (const [k, d] of darkEntries) lines.push(`  ${k}: ${normOklchCss(d)};`);
      lines.push(`}`);
    }
    return { format, theme: theme.name, slug: theme.slug, origin, tokenCount, code: lines.join("\n") };
  }

  if (format === "json") {
    const obj = {
      name: theme.name,
      slug: theme.slug,
      vibe: theme.vibe || "",
      categories: theme.categories || [],
      qualityScore: theme.qualityScore ?? null,
      light: Object.fromEntries(lightEntries.map(([k, v]) => [k, normOklchCss(v)])),
      dark: Object.fromEntries(darkEntries.map(([k, v]) => [k, normOklchCss(v)]))
    };
    return { format, theme: theme.name, slug: theme.slug, origin, tokenCount, code: JSON.stringify(obj, null, 2) };
  }

  return { error: `Unsupported token export format '${format}'. Use 'tailwind-v4', 'w3c-dtcg', 'w3c-dtcg-resolver', 'shadcn-registry', 'css-vars', 'css-light-dark', or 'json'.` };
}
