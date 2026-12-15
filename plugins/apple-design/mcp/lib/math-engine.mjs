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

const RUBBER_BAND_MODES = {
  0: { c: 0.55, va: "0x1865166d0", label: "Default UIScrollView / UICollectionView / Notification Stack" },
  1: { c: 0.715, va: "0x18651ffd0", label: "High-Elasticity Sheet / Loose Over-Scroll" },
  2: { c: 0.17, va: "0x186518a58", label: "Tight Constrained Detent Resistance" },
  3: { c: 0.4, va: "0x1865163d8", label: "Medium-Firm Interactive Paging" },
  4: { c: 0.17, va: "0x186518a58", label: "Minimal Over-Scroll Detent Resistance" },
  5: { c: 0.5, va: "fmov #0.5", label: "Balanced Half-Stiffness Spring Rubber-Band" }
};

const JINDO_PRESETS = {
  expand: { label: "expandBehaviorSettings", dampingRatio: 0.85, response: 0.525, retargetImpulse: 0.02, reason: 25, notes: "Expand Live Activity pill" },
  contract: { label: "contractBehaviorSettings", dampingRatio: 1.0, response: 0.8, retargetImpulse: 0, reason: 25, notes: "Critically damped collapse back to resting pill" },
  default: { label: "SBSystemApertureTransitionSettings", dampingRatio: 0.816, response: 0.512, retargetImpulse: 0.008, reason: 25, notes: "Default interactive Jindo morph" },
  tracking: { label: "SBSystemApertureTransitionSettings.tracking", dampingRatio: 0.456, response: 0.35, retargetImpulse: 0.016, reason: 25, notes: "Finger dragging/stretching Dynamic Island" },
  mitosis: { label: "mitosisSecondaryBoundsSettings", dampingRatio: 0.141, response: 0.222, retargetImpulse: 0, reason: 25, notes: "Split into pill + detached circle (130 ms headstartDelay)" },
  recombine: { label: "recombinationSecondaryBoundsYSettings", dampingRatio: 0.6, response: 0.222, retargetImpulse: 0.008, reason: 25, notes: "Secondary circle recombining into main pill" },
  bump: { label: "bumpAnimationScaleUp / ScaleDown", dampingRatio: 0.4, response: 0.4, retargetImpulse: 0, reason: 25, notes: "Inert tap bump: X=1.015x, Y=1.03x -> scaleDown (zeta=1.0, r=0.85s)" },
  "auth-shake": { label: "jindoAuthErrorShakeInitialKick", dampingRatio: 0.141, response: 0.222, retargetImpulse: 0.02, reason: 25, notes: "Face ID fail shake: 8pt displacement, 22pt sensor expand, stretchOut (1.0/0.23s)" },
  prominent: { label: "transitionToProminentPillSettings", dampingRatio: 0.55, response: 0.45, retargetImpulse: 0, reason: 25, notes: "Prominent pill scale=1.554545, contentScale=1.3" },
  acceptance: { label: "acceptanceBounceStretch", dampingRatio: 0.714, response: 0.5, retargetImpulse: 0.08, reason: 25, notes: "App swoop into island: YStretch=17pt, overshoot=1.06, rebound (1.0/0.35s)" },
  ejection: { label: "ejectionContractionSettings", dampingRatio: 1.0, response: 0.513, retargetImpulse: 0, reason: 25, notes: "App ejection out of island: xStretch=0.08, maxCornerRadius=38.667pt" },
  swoop: { label: "SBSwitcherSystemApertureSettings", dampingRatio: 0.912, response: 0.574, retargetImpulse: 0.02, reason: 1, notes: "Switcher card-to-island swoop (inner corner: 0.745 / 0.468s)" }
};

const SYSTEM_SPRINGS = [
  { id: "swiftui-smooth", system: "SwiftUICore", label: "Animation.smooth (bounce: 0)", dampingRatio: 1.0, response: 0.5, retargetImpulse: 0 },
  { id: "swiftui-snappy", system: "SwiftUICore", label: "Animation.snappy (bounce: 0.15)", dampingRatio: 0.85, response: 0.5, retargetImpulse: 0 },
  { id: "swiftui-bouncy", system: "SwiftUICore", label: "Animation.bouncy (bounce: 0.30)", dampingRatio: 0.7, response: 0.5, retargetImpulse: 0 },
  { id: "uikit-zoom", system: "UIKitCore", label: "_UIZoomTransitionAnimationSpec (decel 0.996)", dampingRatio: 1.0, response: 0.4, retargetImpulse: 0 },
  { id: "jindo-expand", system: "SpringBoard", label: "Dynamic Island Expand", dampingRatio: 0.85, response: 0.525, retargetImpulse: 0.02 },
  { id: "jindo-mitosis", system: "SpringBoard", label: "Dynamic Island Mitosis Split (130ms delay)", dampingRatio: 0.141, response: 0.222, retargetImpulse: 0 },
  { id: "switcher-tracking", system: "SpringBoard", label: "Fluid Switcher Layout Tracking", dampingRatio: 0.577, response: 0.145, retargetImpulse: 0.008 },
  { id: "medusa-drag", system: "SpringBoard", label: "Medusa Window Drag Tracking", dampingRatio: 0.92, response: 0.1, retargetImpulse: 0 },
  { id: "medusa-settle", system: "SpringBoard", label: "Medusa Multitasking Settle", dampingRatio: 0.92, response: 0.457, retargetImpulse: 0 },
  { id: "home-pull-search", system: "SpringBoardHome", label: "Pull-to-Search (75pt travel, 37.5pt trigger)", dampingRatio: 1.0, response: 0.54, retargetImpulse: 0 },
  { id: "cc-paging", system: "ControlCenterUI", label: "Control Center Fluid Paging", dampingRatio: 0.7, response: 0.4, retargetImpulse: 0 },
  { id: "cc-settling", system: "ControlCenterUI", label: "Control Center Page Settle", dampingRatio: 0.8, response: 0.5, retargetImpulse: 0.04 },
  { id: "cc-overscroll", system: "ControlCenterUI", label: "Control Center Invoke Overscroll", dampingRatio: 0.5, response: 0.44, retargetImpulse: 0 },
  { id: "notif-stack", system: "UserNotificationsUIKit", label: "Notification Stack Base Spring", dampingRatio: 0.845, response: 0.531, retargetImpulse: 0 },
  { id: "notif-pop-x", system: "UserNotificationsUIKit", label: "Notification Insertion ScaleX", dampingRatio: 0.69762, response: 0.728, retargetImpulse: 0 },
  { id: "notif-pop-y", system: "UserNotificationsUIKit", label: "Notification Insertion ScaleY", dampingRatio: 0.62275, response: 0.48669, retargetImpulse: 0 },
  { id: "coversheet-wallpaper", system: "CoverSheet", label: "Lock Screen Wallpaper Zoom (1.4x)", dampingRatio: 1.0, response: 0.75, retargetImpulse: 0 },
  { id: "waveform-active", system: "MediaControls", label: "Now Playing 6-Bar Waveform Active", dampingRatio: 0.8, response: 0.325, retargetImpulse: 0 },
  { id: "waveform-paused", system: "MediaControls", label: "Now Playing 6-Bar Waveform Paused", dampingRatio: 1.0, response: 1.0, retargetImpulse: 0 },
  { id: "photos-delete", system: "PhotosUIPrivate", label: "Photos Delete / Reflow (scale 0.8, alpha 0)", dampingRatio: 0.85, response: 0.3, retargetImpulse: 0 },
  { id: "wallet-default-snap", system: "PassKitUI", label: "Apple Pay 01-DefaultCard Snap (m=2, k=877.3, d=251.33)", dampingRatio: 3.0, response: 0.3, retargetImpulse: 0 },
  { id: "wallet-default-settle", system: "PassKitUI", label: "Apple Pay 01-DefaultCard Settle (m=2, k=219.33, d=50)", dampingRatio: 1.194, response: 0.6, retargetImpulse: 0 },
  { id: "wallet-transit-ring", system: "PassKitUI", label: "Apple Pay 02-TransitExpress StrokeEnd (k=184.38, d=27.16)", dampingRatio: 1.0, response: 0.463, retargetImpulse: 0 },
  { id: "wallet-transit-glide", system: "PassKitUI", label: "Apple Pay 02-TransitExpress Pass Glide (k=112.65, d=21.23)", dampingRatio: 1.0, response: 0.592, retargetImpulse: 0 },
  { id: "wallet-doubleclick", system: "PassKitUI", label: "Apple Pay 03-DoubleClick Nudge (k=157.91, d=35.90)", dampingRatio: 1.428, response: 0.5, retargetImpulse: 0 },
  { id: "wallet-autofill-hero", system: "PassKitUI", label: "Wallet AutoFillHero Reveal (m=2.5, k=300, d=35)", dampingRatio: 0.639, response: 0.573, retargetImpulse: 0 },
  { id: "playground-blob", system: "ImagePlayground", label: "LoadingBlobAsset.ca Breathing Cloud (k=4.386, d=0.838)", dampingRatio: 0.2, response: 3.0, retargetImpulse: 0 }
];

function solveSpring(response, dampingRatio) {
  const omega0 = (2 * Math.PI) / Math.max(0.02, response);
  const stiffness = omega0 * omega0;
  const damping = 2 * dampingRatio * omega0;
  const settleMs = dampingRatio < 1 ? (4.6 / (Math.max(0.05, dampingRatio) * omega0)) * 1000 : (6.0 / omega0) * 1000;
  return { omega0: r4(omega0), stiffness: r4(stiffness), damping: r4(damping), estimatedSettleMs: Math.round(settleMs) };
}

function computeRubberBand(args) {
  const modeKey = args.rubberBandMode !== undefined ? Number(args.rubberBandMode) : 0;
  const entry = RUBBER_BAND_MODES[modeKey] || RUBBER_BAND_MODES[0];
  const c = args.coefficient !== undefined ? clamp(Number(args.coefficient), 0.01, 2.0) : entry.c;
  const dim = Math.max(1e-16, Number(args.dimension) || 390);
  const overshoot = Math.max(0, Number(args.overshoot) || 120);
  const clamped = dim * (1.0 - 1.0 / ((c * overshoot) / dim + 1.0));
  const inverseRaw = clamped < dim ? (dim * clamped) / (c * (dim - clamped)) : Infinity;
  const sweep = [20, 60, 120, 240, 400].map((raw) => ({
    rawPt: raw,
    bandedPt: r4(dim * (1.0 - 1.0 / ((c * raw) / dim + 1.0))),
    compressionRatio: r4((dim * (1.0 - 1.0 / ((c * raw) / dim + 1.0))) / raw)
  }));
  return {
    mode: "rubber-band",
    provenance: "iOS 27.2.1 (24B156) UIKitCore __UIScrollViewRubberBandOffsetWithoutDecorationForOffset @ 0x184d4b80c + __UIScrollViewRubberBandCoefficient @ 0x184aef9d0",
    inputs: { rubberBandMode: modeKey in RUBBER_BAND_MODES ? modeKey : 0, coefficient: c, dimensionPt: dim, overshootPt: overshoot },
    modeLabel: entry.label,
    clampedOffsetPt: r4(clamped),
    inverseRecoveredRawPt: r4(inverseRaw),
    allSixModes: RUBBER_BAND_MODES,
    sweep
  };
}

function computeDynamicIsland(args) {
  const key = String(args.preset || "expand").toLowerCase();
  const sel = JINDO_PRESETS[key] || JINDO_PRESETS.expand;
  const solved = solveSpring(sel.response, sel.dampingRatio);
  const allSolved = Object.entries(JINDO_PRESETS).map(([k, p]) => ({
    preset: k, ...p, ...solveSpring(p.response, p.dampingRatio)
  }));
  return {
    mode: "dynamic-island",
    provenance: "iOS 27.2.1 (24B156) SpringBoard SBSystemApertureSettings @ 0x2272987d0 + SBSystemApertureTransitionSettings @ 0x227188768",
    selected: { preset: key in JINDO_PRESETS ? key : "expand", ...sel, ...solved },
    keyline: { alpha: 0.35, thicknessPt: 1.666667, lumaThreshold: 0.05 },
    hitRectMarginsPt: { topDefault: 10, topWide: 10, horizontal: 10, maxHorizontal: 75 },
    allPresets: allSolved
  };
}

function computeSpringPresets(args) {
  const q = String(args.system || args.preset || "").trim().toLowerCase();
  const filtered = q
    ? SYSTEM_SPRINGS.filter((s) => `${s.id} ${s.system} ${s.label}`.toLowerCase().includes(q))
    : SYSTEM_SPRINGS;
  const rows = (filtered.length ? filtered : SYSTEM_SPRINGS).map((s) => ({ ...s, ...solveSpring(s.response, s.dampingRatio) }));
  return {
    mode: "spring-presets",
    provenance: "iOS 27.2.1 (24B156) ARM64e System Spring Atlas (SwiftUICore, UIKitCore, SpringBoard, ControlCenterUI, UserNotificationsUIKit, MediaControls, PhotosUIPrivate, CoverSheet)",
    filter: q || "all",
    presets: rows
  };
}

function computeHolographicFoil(args) {
  const tiltX = Number(args.tiltXDeg ?? 14);
  const tiltY = Number(args.tiltYDeg ?? -8);
  const uvX = clamp(Number(args.uvX ?? 0.5), 0, 1);
  const uvY = clamp(Number(args.uvY ?? 0.5), 0, 1);
  const metalness = clamp(Number(args.metalness ?? 0.85), 0, 1);
  const rx = (tiltX * Math.PI) / 180;
  const ry = (tiltY * Math.PI) / 180;
  const vx = (uvX - 0.5) * 1.586;
  const vy = -(uvY - 0.5);
  const vz = 10.0;
  const y1 = vy * Math.cos(rx) - vz * Math.sin(rx);
  const z1 = vy * Math.sin(rx) + vz * Math.cos(rx);
  const x2 = vx * Math.cos(ry) + z1 * Math.sin(ry);
  const z2 = -vx * Math.sin(ry) + z1 * Math.cos(ry);
  const invLen = 1 / Math.hypot(x2, y1, z2);
  const lz = z2 * invLen;
  const u = clamp((lz - 0.8) * 5.0, 0, 1);
  const t = u * u * (3 - 2 * u);
  const centers = [0.279, 0.5, 0.721, 0.8735];
  const widths = [3.6, 3.6, 3.6, 8.0];
  const b = centers.map((c, i) => {
    const d = (t - c) * widths[i];
    return clamp(1 - d * d, 0, 1);
  });
  const irid = [b[0] + 0.35 * b[3], b[1], b[2]];
  const silverMix = Math.hypot(...irid) * 0.577;
  const foil = irid.map((ch) => r4(mix(ch, 0.3, silverMix)));
  const hex = `#${foil.map((v) => Math.round(clamp(v * metalness, 0, 1) * 255).toString(16).padStart(2, "0")).join("")}`;
  return {
    mode: "holographic-foil",
    provenance: "iOS 27.2.1 (24B156) PassKitUIFoundation/default.metallib :: texturedCard_fragment_cash.ll",
    inputs: { tiltXDeg: tiltX, tiltYDeg: tiltY, uvX, uvY, metalness },
    iso7810Aspect: 1.586,
    viewerZ: 10.0,
    ndotl: r4(lz),
    incidenceWindowT: r4(t),
    spectralLobes: b.map(r4),
    bandCenters: centers,
    bandWidths: widths,
    silverDesatMix: r4(silverMix),
    foilRgb: foil,
    metalnessScaledHex: hex
  };
}

function computePipStash(args) {
  const p = clamp(Number(args.progress ?? 0.35), 0, 1);
  const t = clamp((p - 0.2) / 0.3, 0, 1);
  const blur = t * 15.0;
  const scale = clamp(1.0 - 0.75 * t, 0.25, 1.0);
  const sweep = [0, 0.15, 0.2, 0.3, 0.35, 0.45, 0.5, 0.75, 1.0].map((v) => {
    const tv = clamp((v - 0.2) / 0.3, 0, 1);
    return { progress: v, t: r4(tv), blurPt: r4(tv * 15.0), backdropScale: r4(clamp(1.0 - 0.75 * tv, 0.25, 1.0)) };
  });
  return {
    mode: "pip-stash",
    provenance: "iOS 27.2.1 (24B156) Pegasus -[PGStashView setBlurProgress:] @ 0x1c4dc05d0",
    inputs: { progress: p },
    normalizedRampT: r4(t),
    gaussianBlurRadiusPt: r4(blur),
    backdropScale: r4(scale),
    chevronAlpha: r4(t),
    chevronOffsetPt: 18.0,
    chevronBounceExcursionPt: 30.0,
    sweep
  };
}

function computeVrrVelocity(args) {
  const vel = Math.abs(Number(args.velocity ?? 1200));
  const isIphone = String(args.device || "iphone").toLowerCase() !== "ipad";
  const exactOnly = args.exactVelocity !== false;
  const table = isIphone
    ? [
        { minVel: 4560, minHz: 80, maxHz: 120, prefHz: 80, exactOnly: true, tier: "Ultra-Fast Motion-Blur Power Step-Down" },
        { minVel: 960, minHz: 80, maxHz: 120, prefHz: 120, exactOnly: false, tier: "Peak Judder Sensitivity (Locked 120 Hz)" },
        { minVel: 480, minHz: 80, maxHz: 120, prefHz: 80, exactOnly: false, tier: "Medium Smooth Glide (80 Hz)" },
        { minVel: 240, minHz: 60, maxHz: 80, prefHz: 60, exactOnly: false, tier: "Gentle Deceleration Tail (60 Hz)" },
        { minVel: 0, minHz: 48, maxHz: 80, prefHz: 48, exactOnly: false, tier: "Slow LTPO Landing (48 Hz)" }
      ]
    : [
        { minVel: 5160, minHz: 80, maxHz: 120, prefHz: 80, exactOnly: true, tier: "Ultra-Fast Motion-Blur Power Step-Down" },
        { minVel: 1080, minHz: 80, maxHz: 120, prefHz: 120, exactOnly: false, tier: "Peak Judder Sensitivity (Locked 120 Hz)" },
        { minVel: 480, minHz: 80, maxHz: 120, prefHz: 80, exactOnly: false, tier: "Medium Smooth Glide (80 Hz)" },
        { minVel: 240, minHz: 60, maxHz: 80, prefHz: 60, exactOnly: false, tier: "Gentle Deceleration Tail (60 Hz)" },
        { minVel: 0, minHz: 48, maxHz: 80, prefHz: 48, exactOnly: false, tier: "Slow LTPO Landing (48 Hz)" }
      ];
  const matched = table.find((e) => (!e.exactOnly || exactOnly) && vel >= e.minVel) || table[table.length - 1];
  const frameMs = r4(1000 / matched.prefHz);
  const vblLeadMs = r4(frameMs * 0.125 + 1.4);
  return {
    mode: "vrr-velocity",
    provenance: "iOS 27.2.1 (24B156) QuartzCore CAFrameRateRangeForVelocity @ 0x1844a1050 (CA_VFD_TABLE @ 0x18467de04) + IOMFBDisplay::work_interval_deadline @ 0x184323670",
    inputs: { velocityPtPerSec: vel, device: isIphone ? "iphone" : "ipad", exactVelocity: exactOnly },
    matched,
    preferredFrameDurationMs: frameMs,
    workIntervalCommitLeadMs: { highPriority: vblLeadMs, standard: r4(frameMs * 0.125 + 1.0), minFloorMs: 0.1 },
    updateSchedulerQuantumsMs: { subFrame480Hz: 2.0833, fineWakeup2320Hz: 0.431, maxEarlyWakeupNormal: 4.0, maxEarlyWakeupEfficient: 1.0 },
    fullTable: table
  };
}

function computeDockGenie(args) {
  const u = clamp(Number(args.progress ?? 0.5), 0, 1);
  const windowWidth = Math.max(80, Number(args.windowWidth ?? args.width ?? 900));
  const tileSize = clamp(Number(args.tileSize ?? 50), 16, 128);
  const largeSize = clamp(Number(args.largeSize ?? 128), tileSize, 128);
  const distancePx = Math.abs(Number(args.distancePx ?? 0));
  const magnifySpanPx = Math.max(tileSize, Number(args.magnifySpanPx ?? tileSize * 3.6));
  const genieEase = 0.5 - 0.5 * Math.cos(Math.PI * u);
  const funnelWidthPx = windowWidth + (tileSize - windowWidth) * genieEase;
  const normDist = clamp(distancePx / magnifySpanPx, 0, 1);
  const magFactor = 0.5 + 0.5 * Math.cos(Math.PI * normDist);
  const magnifiedTilePx = tileSize + (largeSize - tileSize) * magFactor;
  const genieProfile = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0].map((v) => {
    const s = 0.5 - 0.5 * Math.cos(Math.PI * v);
    return { u: v, sCurve: r4(s), funnelWidthPx: r4(windowWidth + (tileSize - windowWidth) * s) };
  });
  return {
    mode: "dock-genie",
    provenance: "macOS 27.2.1 (26B131) Dock.app WAGenieAnimation @ 0x10006933c + DockBar Magnification @ 0x100026480 + ECCartoucheGlassLayerController @ 0x10018767c",
    inputs: { progressU: u, windowWidth, tileSize, largeSize, distancePx, magnifySpanPx },
    genieSCurve: r4(genieEase),
    funnelWidthPx: r4(funnelWidthPx),
    magnificationFactor: r4(magFactor),
    magnifiedTilePx: r4(magnifiedTilePx),
    dockConstants: {
      maxLargeSizePt: 128.0,
      baseRefTilePt: 50.0,
      suckReferenceScale: 70.0,
      fanStackArcRadiusPt: 3000.0,
      fanExpandDurationSec: 0.4,
      bounceBaseMs: 350.0,
      bounceSecondaryDurationSec: 60,
      bounceSecondaryIntervalSec: 3,
      cartoucheSmall: { radiusPt: 13.0, pointerSidePt: 16.0, beakRadiusPt: 2.5, verticalOffsetPt: 4.0 },
      cartoucheLarge: { radiusPt: 26.0, pointerSidePt: 24.0, beakRadiusPt: 5.0, verticalOffsetPt: 5.0 }
    },
    genieProfile
  };
}

export function computeAppleMath(rawArgs = {}) {
  const mode = String(rawArgs.mode || "snell").toLowerCase();
  if (mode === "snell") return computeSnell(rawArgs);
  if (mode === "concentric") return computeConcentric(rawArgs);
  if (mode === "momentum" || mode === "spring") return computeMomentum(rawArgs);
  if (mode === "rubber-band" || mode === "rubberband") return computeRubberBand(rawArgs);
  if (mode === "dynamic-island" || mode === "jindo") return computeDynamicIsland(rawArgs);
  if (mode === "spring-presets" || mode === "springs") return computeSpringPresets(rawArgs);
  if (mode === "ycc-matrix" || mode === "ycc") return computeYccMatrix(rawArgs);
  if (mode === "contrast") return computeContrast(rawArgs);
  if (mode === "holographic-foil" || mode === "foil" || mode === "wallet-foil") return computeHolographicFoil(rawArgs);
  if (mode === "pip-stash" || mode === "pip") return computePipStash(rawArgs);
  if (mode === "vrr-velocity" || mode === "vrr" || mode === "promotion") return computeVrrVelocity(rawArgs);
  if (mode === "dock-genie" || mode === "dock" || mode === "genie") return computeDockGenie(rawArgs);
  return { error: `Unsupported mode '${mode}'. Valid: snell, concentric, momentum, rubber-band, dynamic-island, spring-presets, holographic-foil, pip-stash, vrr-velocity, dock-genie, ycc-matrix, contrast.` };
}
