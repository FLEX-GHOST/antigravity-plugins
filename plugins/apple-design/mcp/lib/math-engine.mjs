import { loadAssetsShard } from "./vault.mjs";

const r4 = (n) => Math.round(n * 10000) / 10000;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;

function parseHexRgba(str) {
  const s = String(str || "").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) return null;
  const r = parseInt(s.slice(0, 2), 16) / 255;
  const g = parseInt(s.slice(2, 4), 16) / 255;
  const b = parseInt(s.slice(4, 6), 16) / 255;
  const a = s.length === 8 ? parseInt(s.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a, hex: `#${s.toLowerCase()}` };
}

function resolveColorInput(val, catalogHint) {
  const direct = parseHexRgba(val);
  if (direct) return { ...direct, source: "hex" };
  const { data } = loadAssetsShard();
  const ql = String(val || "").trim().toLowerCase();
  const hint = String(catalogHint || "iOSRepositories/DarkStandard").toLowerCase();
  for (const [cat, entries] of Object.entries(data.assets?.colors || {})) {
    if (hint && !cat.toLowerCase().includes(hint)) continue;
    for (const [nm, info] of Object.entries(entries || {})) {
      if (nm.toLowerCase() === ql) {
        const [r, g, b, a] = info.rgba;
        return { r, g, b, a, hex: info.hex, source: `${cat}:${nm}` };
      }
    }
  }
  for (const [cat, entries] of Object.entries(data.assets?.colors || {})) {
    for (const [nm, info] of Object.entries(entries || {})) {
      if (nm.toLowerCase() === ql) {
        const [r, g, b, a] = info.rgba;
        return { r, g, b, a, hex: info.hex, source: `${cat}:${nm}` };
      }
    }
  }
  return null;
}

function relLuminance(r, g, b) {
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function computeSnell(args) {
  const width = Math.max(1, Number(args.width) || 320);
  const height = Math.max(1, Number(args.height) || 56);
  const clearMode = clamp(Number(args.clearMode) || 0, 0, 1);
  const minDim = Math.min(width, height);
  const bevelRatio = mix(0.25, 0.095, clearMode);
  const bevelH = Math.min(bevelRatio * minDim, 20.0);
  const lev = 2.0 * bevelH;
  const ior = mix(1.5, 1.7, clearMode);
  const eta = 1.0 / ior;
  const edgeDist = args.edgeDistPx !== undefined ? clamp(Number(args.edgeDistPx), 0, bevelH) : bevelH * 0.25;
  const sinTheta = clamp((bevelH - edgeDist) / Math.max(bevelH, 1e-4), 0, 1);
  const cosTheta = Math.sqrt(Math.max(0, 1 - sinTheta * sinTheta));
  const k = 1.0 - eta * eta * (1.0 - cosTheta * cosTheta);
  const tir = k < 0;
  let dispPx = 0;
  if (!tir) {
    const sinT = eta * sinTheta;
    const cosT = Math.sqrt(k);
    const zSurf = bevelH * cosTheta;
    dispPx = clamp((sinT / Math.max(cosT, 1e-4)) * (lev - zSurf), -lev, lev);
  }
  const f0 = 0.04000854;
  const fresnel = f0 + (1 - f0) * Math.pow(1 - cosTheta, 5);
  const specAmt = clamp(Number(args.specularAmount) || 0.25, 0.01, 1);
  return {
    mode: "snell",
    provenance: "iOS 27.2.1 (24B156) QuartzCore glass_background_base + CoreImage _lozengeRefraction",
    inputs: { width, height, clearMode, edgeDistPx: r4(edgeDist), specularAmount: specAmt },
    bevelRatio: r4(bevelRatio),
    bevelH: r4(bevelH),
    leverArmLev: r4(lev),
    clampRangePx: [-r4(lev), r4(lev)],
    ior: r4(ior),
    eta: r4(eta),
    cosTheta: r4(cosTheta),
    sinTheta: r4(sinTheta),
    snellDiscriminantK: r4(k),
    totalInternalReflection: tir,
    refractionDisplacementPx: r4(dispPx),
    schlickFresnelF0: f0,
    schlickFresnelAtSample: r4(fresnel),
    outerChamferBandPx: { d0: r4(-0.22 * bevelH), d1: r4(-0.06 * bevelH) },
    specularGpuBias: r4(1.0 / specAmt - 2.0)
  };
}

function computeConcentric(args) {
  const outerRadius = Math.max(0, Number(args.outerRadius) || 28);
  const paddings = Array.isArray(args.paddings) ? args.paddings.map(Number) : [Number(args.padding) || 8];
  const minControlDim = Number(args.controlHeight) || 44;
  const levels = [];
  let r = outerRadius;
  for (let i = 0; i < paddings.length; i++) {
    const pad = Math.max(0, paddings[i] || 0);
    r = Math.max(0, r - pad);
    levels.push({ depth: i + 1, paddingPt: pad, innerRadiusPt: r4(r), becomesSharp: r === 0 });
  }
  return {
    mode: "concentric",
    provenance: "iOS 27.2.1 SwiftUICore ConcentricRectangle / UIKitCore ConcentricCorner + Apple HIG",
    outerRadiusPt: outerRadius,
    capsuleThresholdPt: r4(minControlDim / 2),
    levels,
    iosTouchTargetCompliant: minControlDim >= 44,
    swiftUiSnippet: `ConcentricRectangle(corners: .concentric(minimum: ${levels.at(-1)?.innerRadiusPt || 0}))`
  };
}

function computeMomentum(args) {
  const v = Number(args.velocity) || 1200;
  const d = args.decelerationRate === "fast" ? 0.990 : Number(args.decelerationRate) || 0.998;
  const projectedOffset = (v / 1000) * d / (1 - d);
  const overshoot = Math.max(0, Number(args.overshoot) || 0);
  const dim = Math.max(1, Number(args.dimension) || 390);
  const rubberBanded = (overshoot * dim * 0.55) / (dim + 0.55 * overshoot);
  const response = Math.max(0.05, Number(args.response) || 0.35);
  const dampingFraction = clamp(Number(args.dampingFraction) || 0.82, 0.05, 2.0);
  const omega0 = (2 * Math.PI) / response;
  const stiffness = omega0 * omega0;
  const damping = 2 * dampingFraction * omega0;
  const settleMs = dampingFraction < 1 ? (4.6 / (dampingFraction * omega0)) * 1000 : (6.0 / omega0) * 1000;
  return {
    mode: "momentum",
    provenance: "Apple WWDC Fluid Interfaces + SwiftUICore FluidSpringAnimation / UIKitCore _UIFlexInteraction",
    momentum: { velocityPtPerSec: v, decelerationRate: d, projectedOffsetPt: r4(projectedOffset), formula: "(v / 1000) * d / (1 - d)" },
    rubberBand: { overshootPt: overshoot, dimensionPt: dim, constantC: 0.55, clampedOffsetPt: r4(rubberBanded) },
    spring: { response, dampingFraction, stiffness: r4(stiffness), damping: r4(damping), omega0: r4(omega0), estimatedSettleMs: Math.round(settleMs) }
  };
}

function computeYccMatrix(args) {
  const sat = args.saturation !== undefined ? Number(args.saturation) : 1.35;
  const contrast = args.contrast !== undefined ? Number(args.contrast) : 1.0;
  const brightness = args.brightness !== undefined ? Number(args.brightness) : 0.0;
  const [lr, lg, lb] = [0.2126, 0.7152, 0.0722];
  const s = sat;
  const sr = (1 - s) * lr, sg = (1 - s) * lg, sb = (1 - s) * lb;
  const c = contrast;
  const bias = 0.5 * (1 - c) + brightness;
  const m = [
    [r4((sr + s) * c), r4(sg * c), r4(sb * c), 0, r4(bias)],
    [r4(sr * c), r4((sg + s) * c), r4(sb * c), 0, r4(bias)],
    [r4(sr * c), r4(sg * c), r4((sb + s) * c), 0, r4(bias)],
    [0, 0, 0, 1, 0]
  ];
  return {
    mode: "ycc-matrix",
    provenance: "iOS 27.2.1 QuartzCore CA::ColorMatrix::set_ycc_composite (BT.709 luminance weights)",
    inputs: { saturation: sat, contrast, brightness },
    matrix4x5: m,
    flat20: m.flat()
  };
}

function computeContrast(args) {
  const fg = resolveColorInput(args.foreground || "labelColor", args.catalog);
  const bg = resolveColorInput(args.background || "systemBackgroundColor", args.catalog);
  if (!fg || !bg) return { error: `Could not resolve colors: foreground='${args.foreground}', background='${args.background}'. Pass #RRGGBB or an Apple semantic color name.` };
  const cr = fg.r * fg.a + bg.r * (1 - fg.a);
  const cg = fg.g * fg.a + bg.g * (1 - fg.a);
  const cb = fg.b * fg.a + bg.b * (1 - fg.a);
  const l1 = relLuminance(cr, cg, cb);
  const l2 = relLuminance(bg.r, bg.g, bg.b);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return {
    mode: "contrast",
    provenance: "WCAG 2.2 Relative Luminance + iOS/macOS 27.2.1 CoreUI .car Semantic Colors",
    foreground: { input: args.foreground, resolved: fg.source, hex: fg.hex },
    background: { input: args.background, resolved: bg.source, hex: bg.hex },
    contrastRatio: r4(ratio),
    wcagAA_Normal: ratio >= 4.5,
    wcagAA_Large: ratio >= 3.0,
    wcagAAA_Normal: ratio >= 7.0
  };
}

export function computeAppleMath(rawArgs = {}) {
  const mode = String(rawArgs.mode || "snell").toLowerCase();
  if (mode === "snell") return computeSnell(rawArgs);
  if (mode === "concentric") return computeConcentric(rawArgs);
  if (mode === "momentum" || mode === "spring") return computeMomentum(rawArgs);
  if (mode === "ycc-matrix" || mode === "ycc") return computeYccMatrix(rawArgs);
  if (mode === "contrast") return computeContrast(rawArgs);
  return { error: `Unsupported mode '${mode}'. Valid: snell, concentric, momentum, ycc-matrix, contrast.` };
}
