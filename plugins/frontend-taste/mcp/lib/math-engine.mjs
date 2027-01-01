const round = (v, n = 4) => Number(Number(v).toFixed(n));
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const linearToSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055);

export function oklchToOklab(L, C, Hdeg) {
  const h = (Hdeg * Math.PI) / 180;
  return { L, a: C * Math.cos(h), b: C * Math.sin(h) };
}

export function deltaEOk(parsedA, parsedB) {
  if (!parsedA?.oklch || !parsedB?.oklch) return 1;
  const A = oklchToOklab(parsedA.oklch.L, parsedA.oklch.C, parsedA.oklch.H || 0);
  const B = oklchToOklab(parsedB.oklch.L, parsedB.oklch.C, parsedB.oklch.H || 0);
  return round(Math.hypot(A.L - B.L, A.a - B.a, A.b - B.b), 5);
}

export function oklchToLinearSrgb(L, C, Hdeg) {
  const h = (Hdeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ];
}

export function linearSrgbToOklch(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.hypot(A, B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  if (H >= 360) H -= 360;
  return { L: round(clamp01(L), 4), C: round(Math.max(0, C), 4), H: C < 1e-5 ? 0 : round(H, 2) };
}

export function rgbToHex([r, g, b]) {
  const h = (v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function parseColor(input) {
  const raw = String(input || "").trim();
  const hexMatch = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hexMatch) {
    let h = hexMatch[1];
    let alpha = 1;
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length === 8) {
      alpha = round(parseInt(h.slice(6, 8), 16) / 255, 4);
      h = h.slice(0, 6);
    }
    const rgb = [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
    const lin = rgb.map(srgbToLinear);
    return { rgb, linear: lin, alpha, hex: `#${h.toLowerCase()}`, oklch: linearSrgbToOklch(...lin), inSrgbGamut: true };
  }
  const rgbMatch = raw.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?/i);
  if (rgbMatch) {
    const rgb = [Number(rgbMatch[1]) / 255, Number(rgbMatch[2]) / 255, Number(rgbMatch[3]) / 255].map(clamp01);
    const alphaRaw = rgbMatch[4];
    const alpha = alphaRaw !== undefined ? (alphaRaw.endsWith("%") ? clamp01(Number(alphaRaw.slice(0, -1)) / 100) : clamp01(Number(alphaRaw))) : 1;
    const lin = rgb.map(srgbToLinear);
    return { rgb, linear: lin, alpha: round(alpha, 4), hex: rgbToHex(rgb), oklch: linearSrgbToOklch(...lin), inSrgbGamut: true };
  }
  const okMatch = raw.match(/^(?:oklch\(\s*)?([\d.]+)(%)?\s+([\d.]+)\s+([\d.]+|none)(?:deg)?(?:\s*\/\s*([\d.]+%?))?/i);
  if (okMatch) {
    const L = clamp01(okMatch[2] ? Number(okMatch[1]) / 100 : Number(okMatch[1]));
    const C = Math.max(0, Number(okMatch[3]));
    const Hraw = okMatch[4].toLowerCase() === "none" ? 0 : Number(okMatch[4]);
    const H = ((Hraw % 360) + 360) % 360;
    const alphaRaw = okMatch[5];
    const alpha = alphaRaw !== undefined ? (alphaRaw.endsWith("%") ? clamp01(Number(alphaRaw.slice(0, -1)) / 100) : clamp01(Number(alphaRaw))) : 1;
    const lin = oklchToLinearSrgb(L, C, H);
    const inSrgbGamut = lin.every((v) => v >= -0.0005 && v <= 1.0005);
    const rgb = lin.map((v) => clamp01(linearToSrgb(clamp01(v))));
    return {
      rgb,
      linear: lin.map(clamp01),
      alpha: round(alpha, 4),
      hex: rgbToHex(rgb),
      oklch: { L: round(L, 4), C: round(C, 4), H: C < 1e-5 ? 0 : round(H >= 360 ? 0 : H, 2) },
      inSrgbGamut
    };
  }
  const hslMatch = raw.match(/^hsla?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?/i);
  if (hslMatch) {
    const h = (((Number(hslMatch[1]) % 360) + 360) % 360) / 360;
    const s = clamp01(Number(hslMatch[2]) / 100);
    const l = clamp01(Number(hslMatch[3]) / 100);
    const alphaRaw = hslMatch[4];
    const alpha = alphaRaw !== undefined ? (alphaRaw.endsWith("%") ? clamp01(Number(alphaRaw.slice(0, -1)) / 100) : clamp01(Number(alphaRaw))) : 1;
    const hue2rgb = (p, q, t) => {
      let x = t;
      if (x < 0) x += 1;
      if (x > 1) x -= 1;
      if (x < 1 / 6) return p + (q - p) * 6 * x;
      if (x < 1 / 2) return q;
      if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const rgb = s === 0 ? [l, l, l] : [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)];
    const lin = rgb.map(srgbToLinear);
    return { rgb, linear: lin, alpha: round(alpha, 4), hex: rgbToHex(rgb), oklch: linearSrgbToOklch(...lin), inSrgbGamut: true };
  }
  return null;
}

export function wcagContrastRatio(fgParsed, bgParsed) {
  if (!fgParsed || !bgParsed) return 0;
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const L1 = Math.max(lum(fgParsed.linear), lum(bgParsed.linear));
  const L2 = Math.min(lum(fgParsed.linear), lum(bgParsed.linear));
  return round((L1 + 0.05) / (L2 + 0.05), 2);
}

export function apcaLc(fgRgb, bgRgb) {
  const y = (rgb) => 0.2126729 * Math.pow(rgb[0], 2.4) + 0.7151522 * Math.pow(rgb[1], 2.4) + 0.0721750 * Math.pow(rgb[2], 2.4);
  const soft = (v) => (v > 0.022 ? v : v + Math.pow(0.022 - v, 1.414));
  const Yt = soft(y(fgRgb)), Yb = soft(y(bgRgb));
  if (Math.abs(Yb - Yt) < 0.0005) return 0;
  let sapc = Yb > Yt
    ? (Math.pow(Yb, 0.56) - Math.pow(Yt, 0.57)) * 1.14
    : (Math.pow(Yb, 0.65) - Math.pow(Yt, 0.62)) * 1.14;
  if (Math.abs(sapc) < 0.1) return 0;
  sapc = sapc > 0 ? (sapc - 0.027) * 100 : (sapc + 0.027) * 100;
  return round(sapc, 1);
}

function solveSpringLinear({ stiffness, damping, mass = 1, duration, bounce }) {
  let k = Number(stiffness), c = Number(damping), m = Math.max(0.1, Number(mass) || 1);
  if ((!Number.isFinite(k) || !Number.isFinite(c)) && Number.isFinite(Number(duration))) {
    const dur = Math.max(0.08, Number(duration));
    const b = Math.max(-0.5, Math.min(0.85, Number(bounce ?? 0.15)));
    const zeta = b >= 0 ? Math.max(0.12, 1 - b) : 1 - b;
    const wn = (2 * Math.PI) / dur;
    k = m * wn * wn;
    c = 2 * zeta * Math.sqrt(k * m);
  }
  if (!Number.isFinite(k) || !Number.isFinite(c)) {
    k = 320; c = 28; m = 1;
  }
  const wn = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  const regime = zeta < 0.995 ? "underdamped" : zeta <= 1.005 ? "critically-damped" : "overdamped";

  const dt = 0.002;
  let x = 0, v = 0, t = 0, peak = 0;
  const trace = [[0, 0]];
  let settledTime = 0.4;
  let belowCount = 0;
  for (let i = 1; i <= 2500; i++) {
    const a = (-k * (x - 1) - c * v) / m;
    v += a * dt;
    x += v * dt;
    t = i * dt;
    if (x > peak) peak = x;
    trace.push([t, x]);
    if (Math.abs(1 - x) < 0.0015 && Math.abs(v) < 0.008) {
      belowCount++;
      if (belowCount >= 12) { settledTime = t; break; }
    } else {
      belowCount = 0;
      settledTime = t;
    }
  }
  const totalT = Math.max(0.12, settledTime);
  const stops = 32;
  const vals = [];
  for (let s = 0; s <= stops; s++) {
    const targetT = (s / stops) * totalT;
    const idx = Math.min(trace.length - 1, Math.round(targetT / dt));
    vals.push(s === 0 ? 0 : s === stops ? 1 : round(trace[idx][1], 4));
  }
  const cssLinear = `linear(${vals.join(", ")})`;
  const durationMs = Math.round(totalT * 1000);
  return {
    mode: "spring-linear",
    inputs: { stiffness: round(k, 2), damping: round(c, 2), mass: round(m, 2) },
    dampingRatioZeta: round(zeta, 4),
    naturalFrequencyRadS: round(wn, 3),
    regime,
    settlingTimeMs: durationMs,
    overshootPct: round(Math.max(0, (peak - 1) * 100), 2),
    cssLinear,
    cssTransition: `transform ${durationMs}ms ${cssLinear}`
  };
}

const TYPE_RATIOS = {
  "minor-second": 1.067,
  "major-second": 1.125,
  "minor-third": 1.2,
  "major-third": 1.25,
  "perfect-fourth": 1.333,
  "augmented-fourth": 1.414,
  "perfect-fifth": 1.5,
  "golden": 1.618
};

export function computeFrontendMath(args = {}) {
  const mode = String(args.mode || "").trim().toLowerCase();
  if (!mode) return { error: "Parameter 'mode' is required (contrast | oklch | fluid-clamp | type-scale | concentric | spring-linear | webgl-budget | arabic-rtl | cwv-grade | spacing-scale)." };

  if (mode === "contrast") {
    const fg = parseColor(args.foreground || args.fg || "#111111");
    const bg = parseColor(args.background || args.bg || "#ffffff");
    if (!fg || !bg) return { error: "Invalid foreground or background color. Use Hex, rgb(), hsl(), oklch(L C H), or 'L C H'." };
    const ratio = wcagContrastRatio(fg, bg);
    const lc = apcaLc(fg.rgb, bg.rgb);
    const absLc = Math.abs(lc);
    return {
      mode,
      foreground: { input: args.foreground || "#111111", hex: fg.hex, oklch: `oklch(${fg.oklch.L} ${fg.oklch.C} ${fg.oklch.H})` },
      background: { input: args.background || "#ffffff", hex: bg.hex, oklch: `oklch(${bg.oklch.L} ${bg.oklch.C} ${bg.oklch.H})` },
      wcagRatio: ratio,
      deltaEOk: deltaEOk(fg, bg),
      wcagPass: {
        uiComponent3_1: ratio >= 3.0,
        largeTextAA: ratio >= 3.0,
        normalTextAA: ratio >= 4.5,
        largeTextAAA: ratio >= 4.5,
        normalTextAAA: ratio >= 7.0
      },
      apcaLc: lc,
      apcaLevel: absLc >= 90 ? "Body text preferred (Lc>=90)" : absLc >= 75 ? "Body text minimum (Lc>=75)" : absLc >= 60 ? "Content/large text (Lc>=60)" : absLc >= 45 ? "Headlines/UI (Lc>=45)" : "Fails text readability (<45 Lc)"
    };
  }

  if (mode === "oklch") {
    const parsed = parseColor(args.color || args.hex || args.oklch || "oklch(0.55 0.22 264)");
    if (!parsed) return { error: "Invalid 'color'. Pass Hex, rgb(), hsl(), oklch(0.55 0.22 264), or bare '0.55 0.22 264'." };
    const steps = [
      [50, 0.97, 0.16], [100, 0.93, 0.28], [200, 0.87, 0.45], [300, 0.78, 0.68], [400, 0.68, 0.88],
      [500, parsed.oklch.L, 1.0], [600, Math.max(0.18, parsed.oklch.L - 0.1), 0.95], [700, Math.max(0.15, parsed.oklch.L - 0.2), 0.84],
      [800, Math.max(0.12, parsed.oklch.L - 0.29), 0.68], [900, Math.max(0.10, parsed.oklch.L - 0.36), 0.50], [950, 0.14, 0.34]
    ];
    const ramp = steps.map(([step, L, cMul]) => {
      const C = round(parsed.oklch.C * cMul, 4);
      const lin = oklchToLinearSrgb(L, C, parsed.oklch.H);
      const rgb = lin.map((v) => clamp01(linearToSrgb(clamp01(v))));
      return { step, oklch: `oklch(${round(L, 3)} ${C} ${parsed.oklch.H})`, hex: rgbToHex(rgb), inSrgb: lin.every((v) => v >= -0.0005 && v <= 1.0005) };
    });
    return {
      mode,
      hex: parsed.hex,
      rgb: parsed.rgb.map((v) => Math.round(v * 255)),
      oklch: parsed.oklch,
      cssOklch: `oklch(${parsed.oklch.L} ${parsed.oklch.C} ${parsed.oklch.H})`,
      inSrgbGamut: parsed.inSrgbGamut,
      perceptualRamp: ramp
    };
  }

  if (mode === "fluid-clamp") {
    const minPx = Number(args.minPx ?? 16);
    const maxPx = Number(args.maxPx ?? 48);
    const minVw = Number(args.minVw ?? 375);
    const maxVw = Number(args.maxVw ?? 1440);
    const rootPx = Number(args.rootPx ?? 16);
    if (maxVw <= minVw) return { error: "maxVw must be greater than minVw." };
    const slope = (maxPx - minPx) / (maxVw - minVw);
    const interceptPx = minPx - slope * minVw;
    const minRem = round(minPx / rootPx, 4);
    const maxRem = round(maxPx / rootPx, 4);
    const interceptRem = round(interceptPx / rootPx, 4);
    const slopeVi = round(slope * 100, 4);
    const sign = slopeVi >= 0 ? "+" : "-";
    const css = `clamp(${minRem}rem, ${interceptRem}rem ${sign} ${Math.abs(slopeVi)}vi, ${maxRem}rem)`;
    const zoomSafe = maxPx <= minPx * 2.5;
    return {
      mode,
      inputs: { minPx, maxPx, minVw, maxVw, rootPx },
      css,
      wcag144ZoomSafe: zoomSafe,
      zoomNote: zoomSafe ? "Passes WCAG 1.4.4 200% text resize criterion." : "WARNING: maxPx > 2.5x minPx can violate WCAG 1.4.4 at 200% zoom — tighten range or raise minPx."
    };
  }

  if (mode === "type-scale") {
    const basePx = Number(args.basePx ?? 16);
    const ratio = Number(args.ratio) || TYPE_RATIOS[String(args.preset || "major-third").toLowerCase()] || 1.25;
    const steps = [
      ["xs", -2], ["sm", -1], ["base", 0], ["lg", 1], ["xl", 2], ["2xl", 3], ["3xl", 4], ["4xl", 5], ["5xl", 6]
    ].map(([name, exp]) => {
      const px = round(basePx * Math.pow(ratio, exp), 2);
      const rem = round(px / 16, 4);
      const lineHeight = px >= 40 ? 1.08 : px >= 28 ? 1.18 : px >= 20 ? 1.32 : 1.5;
      const trackingEm = px >= 40 ? -0.035 : px >= 28 ? -0.025 : px >= 20 ? -0.015 : 0;
      return { token: `--text-${name}`, px, rem: `${rem}rem`, lineHeight, trackingLatin: `${trackingEm}em`, trackingArabic: "0" };
    });
    return { mode, basePx, ratio: round(ratio, 3), scale: steps };
  }

  if (mode === "concentric") {
    const outerRadius = Number(args.outerRadius ?? 24);
    const paddings = Array.isArray(args.paddings) ? args.paddings.map(Number) : [Number(args.padding ?? 8)];
    const controlHeight = Number(args.controlHeight ?? 44);
    let cur = outerRadius;
    const layers = paddings.map((pad, idx) => {
      const inner = Math.max(0, round(cur - pad, 2));
      const row = { layer: idx + 1, outerRadius: cur, padding: pad, innerRadius: inner };
      cur = inner;
      return row;
    });
    return {
      mode,
      outerRadius,
      layers,
      touchTarget: {
        heightPx: controlHeight,
        ios44ptPass: controlHeight >= 44,
        material48dpPass: controlHeight >= 48,
        wcag258Min24pxPass: controlHeight >= 24
      }
    };
  }

  if (mode === "spring-linear") return solveSpringLinear(args);

  if (mode === "webgl-budget") {
    const width = Number(args.width ?? 1440);
    const height = Number(args.height ?? 900);
    const rawDpr = Number(args.dpr ?? 2);
    const cappedDpr = Math.min(rawDpr, 2);
    const targetFps = Number(args.fps ?? 60);
    const activeContexts = Number(args.activeContexts ?? 1);
    const texCount = Number(args.textures ?? 4);
    const texDim = Number(args.textureSize ?? 1024);
    const frameBudgetMs = round(1000 / targetFps, 2);
    const pixels = Math.round(width * cappedDpr * height * cappedDpr);
    const vramMB = round((texCount * texDim * texDim * 4) / (1024 * 1024), 2);
    return {
      mode,
      viewport: `${width}x${height}`,
      rawDpr,
      recommendedDpr: cappedDpr,
      backingStorePixels: pixels,
      targetFps,
      frameBudgetMs,
      activeContexts,
      contextBudgetPass: activeContexts <= 2,
      estimatedTextureVramMB: vramMB,
      mandatoryGuards: [
        "Cap DPR at Math.min(window.devicePixelRatio, 2)",
        "Pause rAF on IntersectionObserver(!isIntersecting) + document.hidden",
        "Keep active WebGL contexts <= 2 (use offscreen snapshots for idle cards)",
        "Never read getBoundingClientRect() inside rAF; cache in ResizeObserver"
      ]
    };
  }

  if (mode === "arabic-rtl") {
    const fontFamily = String(args.fontFamily || "IBM Plex Sans Arabic");
    const fontSizePx = Number(args.fontSizePx ?? 32);
    const isCalligraphic = /amiri|scheherazade|aref ruqaa|noto naskh|reem kufi/i.test(fontFamily);
    const lineHeight = isCalligraphic ? (fontSizePx >= 24 ? 1.52 : 1.65) : (fontSizePx >= 28 ? 1.38 : 1.6);
    const paddingBlockEm = isCalligraphic ? 0.14 : 0.04;
    return {
      mode,
      fontFamily,
      fontSizePx,
      scriptStyle: isCalligraphic ? "calligraphic-naskh" : "modern-arabic-sans",
      recommendedCss: {
        dir: "rtl",
        lang: "ar",
        letterSpacing: "0",
        fontStyle: "normal",
        lineHeight,
        paddingBlock: `${paddingBlockEm}em`,
        textAlign: "start"
      },
      bidiRules: [
        "Wrap LTR tokens (URLs, emails, handles, code, currency) in <bdi dir=\"ltr\">...</bdi>",
        "Use CSS logical properties (margin-inline-start, padding-inline, inset-inline) instead of left/right",
        "Mirror only directional icons (arrows, chevrons, back/forward); never flip checkmarks, clocks, or media play buttons"
      ]
    };
  }

  if (mode === "cwv-grade") {
    const lcp = args.lcpMs !== undefined ? Number(args.lcpMs) : null;
    const inp = args.inpMs !== undefined ? Number(args.inpMs) : null;
    const cls = args.cls !== undefined ? Number(args.cls) : null;
    const ttfb = args.ttfbMs !== undefined ? Number(args.ttfbMs) : null;
    const grade = (val, good, poor) => val === null ? "not-provided" : val <= good ? "Good" : val <= poor ? "Needs Improvement" : "Poor";
    const grades = {
      LCP: { value: lcp !== null ? `${lcp} ms` : null, thresholds: "<=2500ms Good / >4000ms Poor", status: grade(lcp, 2500, 4000) },
      INP: { value: inp !== null ? `${inp} ms` : null, thresholds: "<=200ms Good / >500ms Poor", status: grade(inp, 200, 500) },
      CLS: { value: cls, thresholds: "<=0.10 Good / >0.25 Poor", status: grade(cls, 0.1, 0.25) },
      TTFB: { value: ttfb !== null ? `${ttfb} ms` : null, thresholds: "<=800ms Good / >1800ms Poor", status: grade(ttfb, 800, 1800) }
    };
    const fixes = [];
    if (grades.LCP.status !== "Good" && lcp !== null) fixes.push("Preload hero AVIF/WebP with fetchpriority='high', inline critical CSS, eliminate render-blocking fonts.");
    if (grades.INP.status !== "Good" && inp !== null) fixes.push("Yield long tasks (>50ms) via scheduler.yield(), remove sync layout reads in event handlers, defer hydration.");
    if (grades.CLS.status !== "Good" && cls !== null) fixes.push("Set explicit aspect-ratio/width/height on media, reserve dynamic slot min-heights, use font-display: swap with metric overrides.");
    if (grades.TTFB.status !== "Good" && ttfb !== null) fixes.push("Enable CDN edge caching, stale-while-revalidate, HTTP/3 + 103 Early Hints.");
    return { mode, grades, overallPass: Object.values(grades).every((g) => g.status === "Good" || g.status === "not-provided"), recommendations: fixes };
  }

  if (mode === "spacing-scale") {
    const base = Number(args.basePx ?? 4);
    const multipliers = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24];
    return {
      mode,
      basePx: base,
      lawOfProximity: {
        intraGroupGapPx: base * 2,
        interGroupGapPx: base * 6,
        sectionGapPx: base * 12,
        ratioRule: "Inter-group gap must be >= 2x intra-group gap so grouping reads without borders."
      },
      tokens: multipliers.map((m) => ({ token: `--space-${m}`, px: base * m, rem: `${round((base * m) / 16, 4)}rem` }))
    };
  }

  return { error: `Unsupported math mode '${mode}'. Valid modes: contrast, oklch, fluid-clamp, type-scale, concentric, spring-linear, webgl-budget, arabic-rtl, cwv-grade, spacing-scale.` };
}
