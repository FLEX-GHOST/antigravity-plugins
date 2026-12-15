const RULES = [
  {
    id: "AD01", severity: "error", langs: ["glsl", "msl", "ts", "js", "all"],
    check(c) {
      const m = c.match(/\blev\s*=\s*(?:bevelH\s*\*\s*)?(?:0\.\d+|1\.\d+)\b|\blim\s*=\s*(?:bevelH\s*\*\s*)?(?:0\.\d+|1\.\d+)\b/);
      return m && !/2\.0\s*\*\s*bevelH|bevelH\s*\*\s*2\.0/.test(m[0]) ? "Invented Snell leverage/clamp; iOS 27.2.1 mandates lev = 2.0 * bevelH and clamp ±2.0 * bevelH." : null;
    }
  },
  {
    id: "AD02", severity: "error", langs: ["glsl", "msl", "all"],
    check(c) {
      return /snellBevel|eta\s*=\s*1\.0\s*\/\s*.*ior/i.test(c) && !/k\s*<\s*0\.0|\btir\b|total.*internal/i.test(c) ? "Snell refraction shader missing Total Internal Reflection (TIR: k < 0.0) guard." : null;
    }
  },
  {
    id: "AD03", severity: "warning", langs: ["glsl", "msl", "ts", "all"],
    check(c) {
      const m = c.match(/\bior\w*\s*=\s*(\d+\.\d+)/i);
      if (!m) return null;
      const v = parseFloat(m[1]);
      return Math.abs(v - 1.5) > 0.01 && Math.abs(v - 1.7) > 0.01 && Math.abs(v - 1.333) > 0.01 ? `Non-Apple IOR constant (${v}); iOS 27.2.1 uses 1.5 (RegularBase) and 1.7 (ControlLoupeRecipe).` : null;
    }
  },
  {
    id: "AD04", severity: "warning", langs: ["glsl", "msl", "all"],
    check(c) {
      return /(?:fresnel[\s\S]{0,160}mix\s*\(\s*0\.04\s*,|F0\s*=\s*0\.04(?!\d))/i.test(c) ? "Approximate Fresnel F0 (0.04) used instead of Apple iOS 27.2.1 exact F0 = 0.04000854." : null;
    }
  },
  {
    id: "AD05", severity: "error", langs: ["glsl", "msl", "ts", "js", "all"],
    check(c) {
      return /(?:specularAmount|hlAmount)\s*\*\s*\(\s*1\.0\s*-\s*r/i.test(c) && !/1\.0\s*\/\s*.*-\s*2\.0|amountToGpuBias/i.test(c) ? "Raw specular amount used without QuartzCore CPU->GPU bias transform: 1.0 / max(amount, 0.05) - 2.0." : null;
    }
  },
  {
    id: "AD06", severity: "error", langs: ["css", "ts", "tsx", "html", "all"],
    check(c) { return /backdrop-filter\s*:[^;]*url\s*\(#/i.test(c) ? "Forbidden backdrop-filter: url(#svg); breaks Safari/Firefox and throttles Chromium." : null; }
  },
  {
    id: "AD07", severity: "warning", langs: ["css", "tsx", "html", "all"],
    check(c) { return /position\s*:\s*(?:fixed|sticky)/i.test(c) && /backdrop-filter\s*:\s*blur\(/i.test(c) && !/prefers-reduced-transparency/i.test(c) ? "Persistent backdrop-filter blur on fixed/sticky chrome without prefers-reduced-transparency fallback." : null; }
  },
  {
    id: "AD08", severity: "error", langs: ["css", "ts", "tsx", "js", "all"],
    check(c) { return /pointermove/i.test(c) && /style\.transform\s*=/.test(c) && /transition\s*:[^;]*transform|transition-all/i.test(c) ? "CSS transition: transform / transition-all fights JS pointermove style.transform." : null; }
  },
  {
    id: "AD09", severity: "error", langs: ["ts", "tsx", "js", "all"],
    check(c) {
      const m = c.match(/requestAnimationFrame\s*\([^)]*=>\s*\{([\s\S]{0,600})\}/);
      return m && /getBoundingClientRect\s*\(/.test(m[1]) && /\.style\.|requestAnimationFrame/.test(m[1]) ? "getBoundingClientRect() inside animated requestAnimationFrame loop forces layout thrashing." : null;
    }
  },
  {
    id: "AD10", severity: "warning", langs: ["css", "tsx", "all"],
    check(c) { return /liquid-glass|glass-pill|backdrop-filter/i.test(c) && !/prefers-reduced-transparency/i.test(c) ? "Missing @media (prefers-reduced-transparency: reduce) accessibility fallback." : null; }
  },
  {
    id: "AD11", severity: "warning", langs: ["css", "ts", "tsx", "all"],
    check(c) { return /stepFlexOsc|spring|requestAnimationFrame|rubberBand/i.test(c) && !/prefers-reduced-motion|reducedMotion/i.test(c) ? "Spring / gesture physics code missing prefers-reduced-motion check." : null; }
  },
  {
    id: "AD12", severity: "warning", langs: ["ts", "tsx", "js", "all"],
    check(c) { return /requestAnimationFrame\s*\(/.test(c) && !/document\.hidden|visibilitychange|IntersectionObserver|cancelAnimationFrame/.test(c) ? "Perpetual requestAnimationFrame loop without document.hidden / IntersectionObserver / idle sleep guard." : null; }
  },
  {
    id: "AD13", severity: "error", langs: ["ts", "tsx", "js", "swift", "all"],
    check(c) { return /project\w*\s*\([^)]*vel/i.test(c) && /vel\s*\*\s*vel\s*\/\s*\(\s*2/i.test(c) ? "Textbook v^2/(2a) momentum projection; Apple Fluid Interfaces uses (v / 1000) * d / (1 - d) with d = 0.998." : null; }
  },
  {
    id: "AD14", severity: "error", langs: ["swift", "all"],
    check(c) { const n = (c.match(/\.glassEffect\s*\(/g) || []).length; return n >= 2 && !/GlassEffectContainer/.test(c) ? `Found ${n} sibling .glassEffect() views without wrapping GlassEffectContainer.` : null; }
  },
  {
    id: "AD15", severity: "warning", langs: ["swift", "all"],
    check(c) { return /\.glassEffect\s*\([^)]*\)\s*\n\s*\.(?:padding|frame|font)\s*\(/.test(c) ? "SwiftUI .glassEffect() placed BEFORE .padding()/.frame()/.font() — apply AFTER layout and typography." : null; }
  },
  {
    id: "AD16", severity: "warning", langs: ["swift", "all"],
    check(c) { return /UIGlassEffect\s*\(/.test(c) && /cornerRadius/.test(c) && (!/clipsToBounds\s*=\s*true/.test(c) || !/cornerCurve\s*=\s*\.continuous/.test(c)) ? "UIKit UIGlassEffect view with cornerRadius requires layer.cornerCurve = .continuous and clipsToBounds = true." : null; }
  },
  {
    id: "AD17", severity: "warning", langs: ["swift", "all"],
    check(c) { return /containerBackground\s*\(\s*for\s*:\s*\.widget/.test(c) && !/widgetRenderingMode|widgetAccentable/.test(c) ? "WidgetKit view missing @Environment(\\.widgetRenderingMode) or .widgetAccentable() for accented mode." : null; }
  },
  {
    id: "AD18", severity: "error", langs: ["css", "tsx", "html", "all"],
    check(c) {
      const a = /(?:\[dir=["']rtl["']\]|\[lang=["']ar["']\])[^{]{0,80}\{[^}]*letter-spacing\s*:\s*(?!0(?:\.0+)?(?:px|em|rem)?\s*[;}])[+-]?(?:\d*\.\d+|[1-9]\d*)(?:px|em|rem)?/i;
      const b = /<[^>]*\b(?:dir=["']rtl["']|lang=["']ar["'])[^>]*\bclass(?:Name)?=["'][^"']*tracking-(?:wide|wider|widest)/i;
      return a.test(c) || b.test(c) ? "Non-zero letter-spacing on Arabic/RTL selector breaks cursive SF Arabic joins; enforce letter-spacing: 0." : null;
    }
  },
  {
    id: "AD19", severity: "error", langs: ["glsl", "msl", "ts", "tsx", "css", "swift", "all"],
    check(c) { return /(?:^|["'\s(])(?:\/(?:home|Us[e]rs)\/[A-Za-z0-9._-]+|\/r[o]ot\/|[A-Z]:\\Us[e]rs\\)/.test(c) ? "Hardcoded local host filesystem path detected — remove host paths before publishing." : null; }
  },
  {
    id: "AD20", severity: "warning", langs: ["css", "tsx", "all"],
    check(c) { return /blur-3xl|radial-gradient\s*\(\s*(?:circle|ellipse)/i.test(c) && /liquid-glass|appleGlass/i.test(c) ? "AI-slop radial glow orb detected on Apple Liquid Glass surface." : null; }
  },
  {
    id: "AD21", severity: "error", langs: ["swift", "all"],
    check(c) { return /NSGlassEffectView\s*\(/.test(c) && !/\.contentView\s*=/.test(c) ? "AppKit NSGlassEffectView MUST host child views via .contentView (WWDC25/310: never place behind content as sibling)." : null; }
  },
  {
    id: "AD22", severity: "warning", langs: ["swift", "all"],
    check(c) {
      const nNs = (c.match(/NSGlassEffectView\s*\(/g) || []).length;
      const nUi = (c.match(/UIGlassEffect\s*\(/g) || []).length;
      if (nNs >= 2 && !/NSGlassEffectContainerView/.test(c)) return "Multiple NSGlassEffectView instances without NSGlassEffectContainerView grouping.";
      if (nUi >= 2 && !/UIGlassContainerEffect/.test(c)) return "Multiple UIGlassEffect instances without UIGlassContainerEffect grouping.";
      return null;
    }
  },
  {
    id: "AD23", severity: "error", langs: ["swift", "all"],
    check(c) { return /(?:List|ScrollView|Table)\s*\{[\s\S]{0,400}\}\s*\n?\s*\.glassEffect\s*\(/.test(c) ? "HIG violation: never apply .glassEffect() directly to primary List/ScrollView/Table content canvases." : null; }
  },
  {
    id: "AD24", severity: "error", langs: ["swift", "all"],
    check(c) { return /\.glassEffect\s*\([^)]*\)\s*(?:\.[a-zA-Z0-9_]+\([^)]*\)\s*){0,2}\.glassEffect\s*\(/.test(c) ? "Double-stacked .glassEffect() detected — HIG strictly forbids stacking translucent Liquid Glass on Liquid Glass." : null; }
  },
  {
    id: "AD25", severity: "warning", langs: ["swift", "all"],
    check(c) { return /\.(?:glassEffectID|glassEffectUnion)\s*\(/.test(c) && !/GlassEffectContainer/.test(c) ? ".glassEffectID() / .glassEffectUnion() requires an enclosing GlassEffectContainer." : null; }
  },
  {
    id: "AD26", severity: "warning", langs: ["swift", "all"],
    check(c) { return /UIScreen\.main\.bounds|UIDevice\.current\.userInterfaceIdiom/.test(c) ? "Avoid hardcoded UIScreen.main.bounds / UIDevice idiom checks; adapt via horizontalSizeClass / ContainerRelativeShape." : null; }
  },
  {
    id: "AD27", severity: "warning", langs: ["swift", "all"],
    check(c) { return /Button\s*\([^)]*\)\s*\{[\s\S]{0,140}\}\s*\.frame\s*\([^)]*(?:width|height)\s*:\s*(?:[1-3]?\d|4[0-3])(?:\.0)?\b/.test(c) ? "Interactive iOS Button frame below 44x44pt Apple HIG touch target floor." : null; }
  },
  {
    id: "AD28", severity: "warning", langs: ["css", "all"],
    check(c) { return /apple-glass|liquid-glass/i.test(c) && /backdrop-filter/i.test(c) && !/prefers-contrast\s*:\s*more/i.test(c) ? "Apple Liquid Glass CSS missing @media (prefers-contrast: more) high-contrast rim reinforcement." : null; }
  },
  {
    id: "AD29", severity: "error", langs: ["css", "tsx", "html", "all"],
    check(c) {
      const a = /(?:\[dir=["']rtl["']\]|\[lang=["']ar["']\]|:lang\(ar\))[^{]{0,80}\{[^}]*font-style\s*:\s*italic/i;
      const b = /<[^>]*\b(?:dir=["']rtl["']|lang=["']ar["'])[^>]*\bclass(?:Name)?=["'][^"']*\bitalic\b/i;
      return a.test(c) || b.test(c) ? "Italic font-style on Arabic/RTL selector distorts SF Arabic / Naskh letterforms; enforce font-style: normal." : null;
    }
  },
  {
    id: "AD30", severity: "warning", langs: ["ts", "tsx", "js", "all"],
    check(c) { return /getContext\s*\(\s*["']webgl2["']/.test(c) && /devicePixelRatio/.test(c) && !/Math\.min\s*\([^)]*(?:devicePixelRatio|dpr)|clamp\w*\s*\([^)]*(?:devicePixelRatio|dpr)/i.test(c) ? "Uncapped window.devicePixelRatio in WebGL2 Liquid Glass canvas; cap DPR via Math.min(dpr, 2..3) for 120fps headroom." : null; }
  }
];

export function auditAppleCode(code, language = "all", strict = false) {
  const src = String(code || "");
  const lang = String(language || "all").toLowerCase();
  const findings = [];
  for (const rule of RULES) {
    if (lang !== "all" && !rule.langs.includes(lang) && !rule.langs.includes("all")) continue;
    const msg = rule.check(src);
    if (msg) findings.push({ ruleId: rule.id, severity: strict && rule.severity === "warning" ? "error" : rule.severity, message: msg });
  }
  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;
  return { passed: errors === 0 && (!strict || warnings === 0), language: lang, strict: Boolean(strict), rulesChecked: RULES.length, errors, warnings, findings };
}
