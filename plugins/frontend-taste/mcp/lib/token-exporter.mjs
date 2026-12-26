import { loadThemesShard } from "./vault.mjs";
import { parseColor } from "./math-engine.mjs";

function normOklchCss(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  if (s.startsWith("#") || s.startsWith("oklch(") || s.startsWith("rgb") || s.startsWith("hsl") || s.endsWith("rem") || s.endsWith("px") || s.includes(",")) return s;
  if (/^[\d.]+\s+[\d.]+\s+[\d.]+/.test(s)) return `oklch(${s})`;
  return s;
}

function isColorToken(key, val) {
  if (/font|radius|shadow|tracking|spacing/i.test(key)) return false;
  return /^#|^oklch\(|^[\d.]+\s+[\d.]+\s+[\d.]+/.test(String(val || "").trim());
}

export function exportFrontendTokens(args = {}) {
  const format = String(args.format || "tailwind-v4").toLowerCase();
  const query = String(args.theme || args.name || args.query || "21st-platform").trim().toLowerCase();
  const filter = args.filter ? String(args.filter).toLowerCase() : null;
  const { data, themeIndex } = loadThemesShard();

  let theme = (data.themes || []).find((t) => t.slug.toLowerCase() === query || t.name.toLowerCase() === query);
  if (!theme) {
    const hit = themeIndex.search(query, { limit: 1 })[0];
    if (hit) theme = hit.doc;
  }

  if (!theme) {
    const pal = (data.editorialPalettes || []).find((p) => p.id.toLowerCase() === query || p.name.toLowerCase().includes(query));
    if (pal) {
      theme = {
        name: pal.name,
        slug: pal.id,
        origin: "tasteskill-palettes",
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
      };
    }
  }

  if (!theme) {
    return { error: `Theme '${args.theme || query}' not found. Call lookup_frontend_theme to browse all 47 OKLCH themes & 64 editorial palettes.` };
  }

  const lightEntries = Object.entries(theme.light || {}).filter(([k]) => !filter || k.toLowerCase().includes(filter));
  const darkMap = theme.dark || {};
  const tokenCount = lightEntries.length;

  if (format === "w3c-dtcg") {
    const dtcg = {
      $schema: "https://tr.designtokens.org/format/",
      $description: `${theme.name} (${theme.slug}) — Frontend Taste v5.0.0 verified OKLCH light/dark token set`,
      color: {},
      dimension: {}
    };
    for (const [k, rawLight] of lightEntries) {
      const name = k.replace(/^--/, "");
      const lightVal = normOklchCss(rawLight);
      const darkVal = normOklchCss(darkMap[k] ?? rawLight);
      if (isColorToken(k, rawLight)) {
        const parsedL = parseColor(rawLight);
        const parsedD = parseColor(darkMap[k] ?? rawLight);
        dtcg.color[name] = {
          $type: "color",
          $value: lightVal,
          $extensions: {
            "com.frontend-taste.modes": { light: lightVal, dark: darkVal },
            "com.frontend-taste.hexFallback": { light: parsedL?.hex || null, dark: parsedD?.hex || null }
          }
        };
      } else {
        dtcg.dimension[name] = { $type: "string", $value: lightVal };
      }
    }
    return { format, theme: theme.name, slug: theme.slug, origin: theme.origin || "21st.dev", tokenCount, code: JSON.stringify(dtcg, null, 2) };
  }

  if (format === "tailwind-v4") {
    const rootLines = lightEntries.map(([k, v]) => `  ${k}: ${normOklchCss(v)};`);
    const darkLines = lightEntries.map(([k, v]) => `  ${k}: ${normOklchCss(darkMap[k] ?? v)};`);
    const themeLines = lightEntries
      .filter(([k, v]) => isColorToken(k, v))
      .map(([k]) => `  --color-${k.replace(/^--/, "")}: var(${k});`);
    const code = [
      `/* Theme: ${theme.name} (${theme.slug}) · Tailwind CSS v4 */`,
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
    return { format, theme: theme.name, slug: theme.slug, origin: theme.origin || "21st.dev", tokenCount, code };
  }

  if (format === "css-vars" || format === "css-light-dark") {
    const lines = [
      `/* Theme: ${theme.name} (${theme.slug}) · Modern CSS light-dark() + .dark fallback */`,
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
      for (const [k, rawLight] of lightEntries) lines.push(`  ${k}: ${normOklchCss(darkMap[k] ?? rawLight)};`);
      lines.push(`}`);
    }
    return { format, theme: theme.name, slug: theme.slug, origin: theme.origin || "21st.dev", tokenCount, code: lines.join("\n") };
  }

  if (format === "json") {
    const obj = {
      name: theme.name,
      slug: theme.slug,
      vibe: theme.vibe || "",
      light: Object.fromEntries(lightEntries.map(([k, v]) => [k, normOklchCss(v)])),
      dark: Object.fromEntries(lightEntries.map(([k, v]) => [k, normOklchCss(darkMap[k] ?? v)]))
    };
    return { format, theme: theme.name, slug: theme.slug, origin: theme.origin || "21st.dev", tokenCount, code: JSON.stringify(obj, null, 2) };
  }

  return { error: `Unsupported token export format '${format}'. Use 'tailwind-v4', 'w3c-dtcg', 'css-vars', 'css-light-dark', or 'json'.` };
}
