import { loadAssetsShard } from "./vault.mjs";

const PLATFORM_CATALOGS = {
  ios: {
    light: "iOSRepositories/LightStandard",
    dark: "iOSRepositories/DarkStandard",
    darkHc: "iOSRepositories/DarkIncreasedContrast"
  },
  macos: {
    light: "macOS-27.2.1/macOSRepositories/LightStandard",
    dark: "macOS-27.2.1/macOSRepositories/DarkStandard",
    darkHc: "macOS-27.2.1/macOSRepositories/DarkIncreasedContrast"
  },
  tvos: {
    light: "tvOSRepositories/LightStandard",
    dark: "tvOSRepositories/DarkStandard",
    darkHc: "tvOSRepositories/DarkIncreasedContrast"
  },
  watchos: {
    light: "watchOSRepositories/LightStandard",
    dark: "watchOSRepositories/DarkStandard",
    darkHc: "watchOSRepositories/DarkIncreasedContrast"
  },
  carplay: {
    light: "CarPlayRepositories/LightStandard",
    dark: "CarPlayRepositories/DarkStandard",
    darkHc: "CarPlayRepositories/DarkIncreasedContrast"
  }
};

const DYNAMIC_TYPE_IOS = {
  largeTitle: { sizePt: 34, lineHeightPt: 41, trackingEm: 0.011 },
  title1: { sizePt: 28, lineHeightPt: 34, trackingEm: 0.013 },
  title2: { sizePt: 22, lineHeightPt: 28, trackingEm: 0.016 },
  title3: { sizePt: 20, lineHeightPt: 25, trackingEm: 0.019 },
  headline: { sizePt: 17, lineHeightPt: 22, weight: 600, trackingEm: -0.024 },
  body: { sizePt: 17, lineHeightPt: 22, weight: 400, trackingEm: -0.024 },
  callout: { sizePt: 16, lineHeightPt: 21, trackingEm: -0.02 },
  subhead: { sizePt: 15, lineHeightPt: 20, trackingEm: -0.016 },
  footnote: { sizePt: 13, lineHeightPt: 18, trackingEm: -0.006 },
  caption1: { sizePt: 12, lineHeightPt: 16, trackingEm: 0 },
  caption2: { sizePt: 11, lineHeightPt: 13, trackingEm: 0.006 }
};

const GLASS_CONSTANTS = {
  bevelRatioRegular: 0.25,
  bevelRatioClear: 0.095,
  bevelMaxPt: 20.0,
  leverArmMultiplier: 2.0,
  iorRegular: 1.5,
  iorClear: 1.7,
  schlickFresnelF0: 0.04000854,
  outerChamferD0Ratio: -0.22,
  outerChamferD1Ratio: -0.06,
  liquidLensHangMs: 220,
  luminanceSettleMs: 350
};

function kebab(s) {
  return String(s).replace(/Color$/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
}

function findCatalog(allColors, fragment) {
  const fl = fragment.toLowerCase();
  for (const [k, v] of Object.entries(allColors || {})) {
    if (k.toLowerCase().includes(fl)) return { catalog: k, entries: v || {} };
  }
  return { catalog: null, entries: {} };
}

function pickTokens(lightMap, darkMap, filter) {
  const fl = String(filter || "").trim().toLowerCase();
  const names = Array.from(new Set([...Object.keys(lightMap), ...Object.keys(darkMap)])).sort();
  const picked = [];
  for (const name of names) {
    if (fl && !name.toLowerCase().includes(fl)) continue;
    picked.push({ name, light: lightMap[name] || null, dark: darkMap[name] || null });
    if (picked.length >= 48) break;
  }
  return picked;
}

export function exportAppleTokens(rawArgs = {}) {
  const format = String(rawArgs.format || "css-vars").toLowerCase();
  const platform = String(rawArgs.platform || "ios").toLowerCase();
  const cfg = PLATFORM_CATALOGS[platform] || PLATFORM_CATALOGS.ios;
  const { data } = loadAssetsShard();
  const lightCat = findCatalog(data.assets?.colors, cfg.light);
  const darkCat = findCatalog(data.assets?.colors, cfg.dark);
  const hcCat = findCatalog(data.assets?.colors, cfg.darkHc);
  const tokens = pickTokens(lightCat.entries, darkCat.entries, rawArgs.filter);

  if (format === "w3c-dtcg") {
    const colorGroup = { $type: "color" };
    for (const t of tokens) {
      const ref = t.dark || t.light;
      colorGroup[t.name] = {
        $value: { colorSpace: "srgb", components: ref.rgba.slice(0, 3), alpha: ref.rgba[3], hex: ref.hex },
        $extensions: {
          "com.apple.design": {
            platform,
            lightHex: t.light?.hex || null,
            darkHex: t.dark?.hex || null,
            darkHighContrastHex: hcCat.entries[t.name]?.hex || null
          }
        }
      };
    }
    const payload = {
      $schema: "https://www.designtokens.org/tr/2025.10/format/",
      $description: `Apple ${platform.toUpperCase()} 27.2.1 Binary-Verified Semantic Colors, Dynamic Type & Liquid Glass Tokens`,
      apple: { color: colorGroup, dynamicType: DYNAMIC_TYPE_IOS, liquidGlass: GLASS_CONSTANTS }
    };
    return { format, platform, tokenCount: tokens.length, catalogsUsed: [lightCat.catalog, darkCat.catalog].filter(Boolean), code: JSON.stringify(payload, null, 2) };
  }

  if (format === "css-vars" || format === "tailwind-v4") {
    const lines = [
      format === "tailwind-v4" ? "@theme {" : ":root {",
      "  color-scheme: light dark;"
    ];
    for (const t of tokens) {
      const k = `--color-apple-${kebab(t.name)}`;
      if (t.light && t.dark) lines.push(`  ${k}: light-dark(${t.light.hex}, ${t.dark.hex});`);
      else lines.push(`  ${k}: ${(t.dark || t.light).hex};`);
    }
    lines.push(
      `  --apple-glass-bevel-regular: ${GLASS_CONSTANTS.bevelRatioRegular};`,
      `  --apple-glass-bevel-clear: ${GLASS_CONSTANTS.bevelRatioClear};`,
      `  --apple-glass-bevel-max: ${GLASS_CONSTANTS.bevelMaxPt}px;`,
      `  --apple-glass-ior-regular: ${GLASS_CONSTANTS.iorRegular};`,
      `  --apple-glass-ior-clear: ${GLASS_CONSTANTS.iorClear};`,
      `  --apple-glass-fresnel-f0: ${GLASS_CONSTANTS.schlickFresnelF0};`,
      "  --apple-font-sans: -apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"SF Arabic\", system-ui, sans-serif;",
      "  --apple-font-mono: \"SF Mono\", ui-monospace, monospace;",
      "}",
      "[dir=\"rtl\"], :lang(ar) { letter-spacing: 0; font-style: normal; }",
      "@media (prefers-reduced-transparency: reduce) { .apple-glass { backdrop-filter: none; background: var(--color-apple-system-background, #1c1c1e); } }",
      "@media (prefers-contrast: more) { .apple-glass { outline: 1px solid currentColor; } }"
    );
    return { format, platform, tokenCount: tokens.length, catalogsUsed: [lightCat.catalog, darkCat.catalog].filter(Boolean), code: lines.join("\n") };
  }

  if (format === "swiftui") {
    const lines = [
      "import SwiftUI",
      "",
      `public enum AppleDesignTokens_${platform.toUpperCase()} {`,
      "  public enum LiquidGlass {",
      `    public static let bevelRatioRegular: CGFloat = ${GLASS_CONSTANTS.bevelRatioRegular}`,
      `    public static let bevelRatioClear: CGFloat = ${GLASS_CONSTANTS.bevelRatioClear}`,
      `    public static let bevelMaxPt: CGFloat = ${GLASS_CONSTANTS.bevelMaxPt}`,
      `    public static let iorRegular: Double = ${GLASS_CONSTANTS.iorRegular}`,
      `    public static let iorClear: Double = ${GLASS_CONSTANTS.iorClear}`,
      `    public static let fresnelF0: Double = ${GLASS_CONSTANTS.schlickFresnelF0}`,
      "  }",
      "  public enum DarkColors {"
    ];
    for (const t of tokens) {
      const ref = t.dark || t.light;
      const [r, g, b, a] = ref.rgba;
      lines.push(`    public static let ${t.name} = Color(.sRGB, red: ${r}, green: ${g}, blue: ${b}, opacity: ${a})`);
    }
    lines.push("  }", "}");
    return { format, platform, tokenCount: tokens.length, catalogsUsed: [lightCat.catalog, darkCat.catalog].filter(Boolean), code: lines.join("\n") };
  }

  return { error: `Unsupported format '${format}'. Valid: w3c-dtcg, css-vars, tailwind-v4, swiftui.` };
}
