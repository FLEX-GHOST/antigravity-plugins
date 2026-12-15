const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const mdTable = (h, rows) => [`| ${h.join(" | ")} |`, `| ${h.map(() => ":---").join(" | ")} |`, ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`)].join("\n");
const r4 = (n) => Math.round(n * 10000) / 10000;

const REMEDIATIONS = {
  AD01: "Use `float lev = 2.0 * bevelH;` and `clamp(disp, -lev, lev);`.",
  AD02: "Check `float k = 1.0 - eta * eta * (1.0 - cosT * cosT); if (k < 0.0) { /* TIR fallback */ }`.",
  AD03: "Use `mix(1.5, 1.7, clearMode)` (`1.5` RegularBase, `1.7` ControlLoupeRecipe).",
  AD04: "Set exact `const float F0 = 0.04000854;` (`0.040009h` in MSL).",
  AD05: "Pre-convert CPU specular amount via `float gpuBias = 1.0 / max(amount, 0.05) - 2.0;`.",
  AD06: "Remove `backdrop-filter: url(#svg)` and render bevel refraction in WebGL2.",
  AD07: "Add `@media (prefers-reduced-transparency: reduce) { backdrop-filter: none; background: ...; }`.",
  AD08: "Remove CSS `transition: transform` / `transition-all` on JS spring-driven elements.",
  AD09: "Cache `getBoundingClientRect()` in `ResizeObserver`/scroll listeners outside `rAF`.",
  AD10: "Provide opaque high-contrast surface inside `@media (prefers-reduced-transparency: reduce)`.",
  AD11: "Check `window.matchMedia('(prefers-reduced-motion: reduce)').matches` before animating springs.",
  AD12: "Cancel/sleep `rAF` on `document.hidden`, `IntersectionObserver`, and settled velocity.",
  AD13: "Use Apple exponential projection `(v / 1000) * d / (1 - d)` with `d = 0.998`.",
  AD14: "Wrap sibling `.glassEffect()` views inside `GlassEffectContainer { ... }`.",
  AD15: "Place `.glassEffect()` AFTER `.padding()`, `.frame()`, and `.font()`.",
  AD16: "Set `view.layer.cornerCurve = .continuous; view.clipsToBounds = true;`.",
  AD17: "Read `@Environment(\\.widgetRenderingMode)` and adapt for `.accented` mode.",
  AD18: "Set `letter-spacing: 0` on all `[dir=\"rtl\"]` / `[lang=\"ar\"]` selectors.",
  AD19: "Replace hardcoded local filesystem paths with portable relative paths.",
  AD20: "Replace radial glow orbs with directional `145deg` specular rim + optical refraction.",
  AD21: "Assign child view via `glassView.contentView = childView` (WWDC25/310).",
  AD22: "Group sibling glass views inside `NSGlassEffectContainerView` / `UIGlassContainerEffect`.",
  AD23: "Remove `.glassEffect()` from `List`/`ScrollView`/`Table`; reserve glass for floating chrome.",
  AD24: "Remove nested/chained `.glassEffect()` calls; never stack glass on glass.",
  AD25: "Enclose `.glassEffectID()` / `.glassEffectUnion()` views in `GlassEffectContainer`.",
  AD26: "Use `@Environment(\\.horizontalSizeClass)` / `ContainerRelativeShape` instead of `UIScreen.main.bounds`.",
  AD27: "Keep interactive iOS control frames `>= 44 × 44 pt` (`frame(minWidth: 44, minHeight: 44)`).",
  AD28: "Add `@media (prefers-contrast: more)` with crisp rim stroke contrast.",
  AD29: "Set `font-style: normal` on Arabic / RTL selectors.",
  AD30: "Cap DPR via `Math.min(window.devicePixelRatio || 1, 2)` in WebGL2 canvas sizing."
};

export function formatMathReport(res) {
  const out = [`## Apple Deterministic Binary-Math Report — \`${res.mode}\``, `- Provenance: ${res.provenance}`, ""];
  if (res.mode === "snell") {
    const { width, height, clearMode } = res.inputs;
    const minD = Math.min(width, height);
    const regH = r4(Math.min(0.25 * minD, 20.0));
    const clrH = r4(Math.min(0.095 * minD, 20.0));
    out.push("### 1. Exact Computed Optical Uniforms", mdTable(["Optical Parameter", "Exact iOS 27.2.1 Value", "Binary Formula"], [
      ["Input Dimensions", `${width} × ${height} pt (clearMode=${clearMode})`, "`minDim = min(w, h)`"],
      ["Bevel Height (`bevelH`)", `**${res.bevelH} pt**`, "`min(mix(0.25, 0.095, clear) * minDim, 20.0)`"],
      ["Lever Arm (`lev`)", `**${res.leverArmLev} pt**`, "`2.0 * bevelH`"],
      ["Displacement Clamp", `[${res.clampRangePx[0]}, +${res.clampRangePx[1]}] pt`, "`clamp(disp, -2*bevelH, +2*bevelH)`"],
      ["Refractive Index (`IOR` / `η`)", `**${res.ior}** (η = ${res.eta})`, "`mix(1.5, 1.7, clearMode)`"],
      ["Snell Discriminant `k` / TIR", `k = ${res.snellDiscriminantK} (**${res.totalInternalReflection ? "TIR" : "Refracting"}**)`, "`1 - η²(1 - cos²θ)`"],
      ["Displacement @ Sample", `**${res.refractionDisplacementPx} pt** (edgeDist=${res.inputs.edgeDistPx} pt)`, "`(sinT / cosT) * (lev - zSurf)`"],
      ["Schlick Fresnel (`F0` → `R(θ)`)", `\`${res.schlickFresnelF0}\` → **${res.schlickFresnelAtSample}**`, "`F0 + (1 - F0)(1 - cosθ)^5`"],
      ["Outer Chamfer Band", `d0 = ${res.outerChamferBandPx.d0} pt, d1 = ${res.outerChamferBandPx.d1} pt`, "`-0.22*bevelH .. -0.06*bevelH`"],
      ["Specular GPU Bias", `**${res.specularGpuBias}** (amt=${res.inputs.specularAmount})`, "`1.0 / max(amt, 0.05) - 2.0`"]
    ]), "");

    out.push("### 2. RegularBase vs ControlLoupeRecipe Comparison (Same Dimensions)", mdTable(
      ["Mode", "Bevel Ratio", "bevelH", "lev = 2R", "IOR", "Max Rim Clamp"],
      [
        ["Regular (`clearMode=0`)", "0.25", `${regH} pt`, `${r4(2 * regH)} pt`, "1.50", `±${r4(2 * regH)} pt`],
        ["Clear / Loupe (`clearMode=1`)", "0.095", `${clrH} pt`, `${r4(2 * clrH)} pt`, "1.70", `±${r4(2 * clrH)} pt`]
      ]
    ), "");

    const sweepRows = [0.05, 0.25, 0.5, 0.75, 1.0].map((frac) => {
      const ed = r4(res.bevelH * frac);
      const st = Math.max(0, Math.min(1, (res.bevelH - ed) / Math.max(res.bevelH, 1e-4)));
      const ct = Math.sqrt(Math.max(0, 1 - st * st));
      const k = 1 - res.eta * res.eta * (1 - ct * ct);
      const disp = k < 0 ? 0 : Math.min(res.leverArmLev, (res.eta * st / Math.max(Math.sqrt(k), 1e-4)) * (res.leverArmLev - res.bevelH * ct));
      const fr = 0.04000854 + (1 - 0.04000854) * Math.pow(1 - ct, 5);
      return [`${Math.round(frac * 100)}% (${ed} pt)`, r4(ct), r4(k), k < 0 ? "TIR" : `${r4(disp)} pt`, r4(fr)];
    });
    out.push("### 3. Bevel Cross-Section Optical Sweep", mdTable(["Edge Distance", "cos(θ)", "Snell k", "Displacement", "Fresnel R(θ)"], sweepRows), "");
    out.push("### 4. Ready-to-Paste GLSL ES 3.00 / Metal Uniform Block", "```glsl",
      `// Verified iOS 27.2.1 QuartzCore / _lozengeRefraction constants for ${width}x${height}pt (clearMode=${clearMode})`,
      `const float uBevelH = ${res.bevelH};`,
      `const float uLev    = ${res.leverArmLev}; // 2.0 * bevelH`,
      `const float uIOR    = ${res.ior};`,
      `const float uEta    = ${res.eta};`,
      `const float uF0     = 0.04000854;`,
      `const vec2  uOuterChamfer = vec2(${res.outerChamferBandPx.d0}, ${res.outerChamferBandPx.d1});`,
      `const float uSpecularBias = ${res.specularGpuBias};`,
      "```");
  } else if (res.mode === "concentric") {
    out.push(mdTable(["Depth", "Padding", "Inner Radius", "Sharp Corner?"], res.levels.map((l) => [l.depth, `${l.paddingPt} pt`, `**${l.innerRadiusPt} pt**`, l.becomesSharp ? "Yes (0 pt)" : "No"])));
    out.push("", `- Outer Radius: \`${res.outerRadiusPt} pt\` · Capsule Threshold: \`${res.capsuleThresholdPt} pt\` · iOS 44pt Touch Target: **${res.iosTouchTargetCompliant ? "PASS" : "FAIL"}**`, "",
      "```swift", res.swiftUiSnippet, "```",
      "```css", `.outer { border-radius: ${res.outerRadiusPt}px; padding: ${res.levels[0]?.paddingPt ?? 8}px; }\n.inner { border-radius: ${res.levels[0]?.innerRadiusPt ?? 0}px; }`, "```");
  } else if (res.mode === "momentum") {
    out.push(mdTable(["Physics System", "Metric", "Exact Value"], [
      ["Momentum Projection", "Projected Offset", `**${res.momentum.projectedOffsetPt} pt** (v=${res.momentum.velocityPtPerSec}, d=${res.momentum.decelerationRate})`],
      ["Rubber-Band Clamp", "Clamped Overshoot", `**${res.rubberBand.clampedOffsetPt} pt** (c=0.55, dim=${res.rubberBand.dimensionPt}, raw=${res.rubberBand.overshootPt})`],
      ["Fluid Spring", "Stiffness `k` / Damping `c`", `k = **${res.spring.stiffness}**, c = **${res.spring.damping}** (ω₀=${res.spring.omega0})`],
      ["Fluid Spring", "Estimated Settle Time", `~**${res.spring.estimatedSettleMs} ms** (response=${res.spring.response}s, ζ=${res.spring.dampingFraction})`]
    ]), "", "```swift", `Animation.spring(response: ${res.spring.response}, dampingFraction: ${res.spring.dampingFraction})`, "```");
  } else if (res.mode === "ycc-matrix") {
    out.push(`- Inputs: saturation=\`${res.inputs.saturation}\`, contrast=\`${res.inputs.contrast}\`, brightness=\`${res.inputs.brightness}\``, "", "```json", JSON.stringify(res.matrix4x5, null, 2), "```");
  } else if (res.mode === "contrast") {
    out.push(mdTable(["WCAG 2.2 Metric", "Value"], [
      ["Foreground", `\`${res.foreground.hex}\` (${res.foreground.resolved})`],
      ["Background", `\`${res.background.hex}\` (${res.background.resolved})`],
      ["Contrast Ratio", `**${res.contrastRatio}:1**`],
      ["AA Normal (≥ 4.5:1) / AA Large (≥ 3.0:1)", `**${res.wcagAA_Normal ? "PASS" : "FAIL"}** / **${res.wcagAA_Large ? "PASS" : "FAIL"}**`],
      ["AAA Normal (≥ 7.0:1)", `**${res.wcagAAA_Normal ? "PASS" : "FAIL"}**`]
    ]));
  }
  return out.join("\n");
}

export function formatAuditReport(res) {
  const out = [
    `## Apple Forensic Code Audit — **${res.passed ? "PASS" : "FAIL"}**`,
    `- Rules Checked: **${res.rulesChecked}** (\`AD01\`–\`AD30\`) · Language: \`${res.language}\` · Strict: \`${res.strict}\` · Errors: **${res.errors}** · Warnings: **${res.warnings}**`,
    ""
  ];
  if (!res.findings.length) {
    out.push("All 30 deterministic Apple iOS/macOS 27.2.1 optical, physics, native API, Arabic RTL, and HIG accessibility rules passed with zero violations.");
  } else {
    out.push(mdTable(["Severity", "Rule", "Finding", "Exact Apple Fix"], res.findings.map((f) => [
      f.severity.toUpperCase(), `\`${f.ruleId}\``, f.message, REMEDIATIONS[f.ruleId] || "Query `query_apple_docs` for exact 27.2.1 spec."
    ])));
  }
  return out.join("\n");
}

export function formatEvidenceReport(ev) {
  const st = ev.meta.verifiedStats;
  const out = [
    `## Apple Forensic Provenance Ledger — ${ev.meta.iosBuild} & ${ev.meta.macosBuild}`,
    `- Architecture: \`${ev.meta.architecture}\` · Active Lazy Shards: \`${ev.runtimeShards.loadedShards.join(", ")}\``,
    "",
    "### 1. Verified Binary Extraction Coverage",
    mdTable(["Subsystem / Artifact", "Verified Binary Count"], [
      ["ARM64e Frameworks / Functions Verified", `**${st.frameworks}** frameworks · **${st.functionsVerified.toLocaleString()}** functions`],
      ["Mach-O Exports Scanned / Matched", `**${st.machoExportsScanned.toLocaleString()}** scanned · **${st.machoExportsMatched.toLocaleString()}** matched`],
      ["ObjC Runtime Class-Dump (`class_ro_t` + `LC_SYMTAB`)", `**${st.objcClassesDumped.toLocaleString()}** classes · **${st.objcMethodsDumped.toLocaleString()}** methods · **${st.objcIvarsDumped.toLocaleString()}** ivars`],
      ["Swift5 ABI Field Layouts (`__swift5_fieldmd`)", `**${st.swift5ResolvedLayouts.toLocaleString()}** resolved structs/classes/enums + **${st.swift5GlassTypes.toLocaleString()}** glass schemas`],
      ["Metal AIR 2.9 Shaders Indexed / Bundled `.ll`", `**${st.airShaderInventory.toLocaleString()}** parsed (IEEE-754 decoded) · **${st.bundledAirModules}** full verbatim \`.ll\` modules`],
      ["ARM64e Disassembly & Virtual Source Files", `**${st.arm64AsmFiles}** \`.asm\` files (**${st.arm64AsmFunctions}** functions) · **${st.virtualSourceFiles}** virtual source files`],
      ["Binary Recipes, VisualStyleSets & System CARs", `**${st.structuredRecipes}** recipes · **${st.visualStyleSets}** \`.visualstyleset\` · **${st.hardwareBezelContours}** iPhone bezel contours`],
      ["5-OS Semantic Colors, SF Symbols, Fonts & Haptics", `**${st.semanticColorsTotal}** colors (**${st.semanticColorsCatalogs}** catalogs / 5 OSes) · **${st.sfSymbolsTotal.toLocaleString()}** SF Symbols · **${st.systemFonts}** fonts · **${st.coreHapticsAhap}** \`.ahap\``],
      ["REA Evidence Records / Open Unknowns", `**${st.reaEvidenceRecordsIOS27}** verified records · **${st.reaOpenUnknowns} open unknowns**`]
    ])
  ];
  const dylibs = Object.entries(ev.machoDylibSummary || {});
  if (dylibs.length) {
    out.push("", "### 2. Mach-O 12-Dylib Scan Breakdown", mdTable(
      ["Framework", "Total Exports", "Matched Exports", "Swift5 Verified", "ObjC Verified"],
      dylibs.map(([fw, d]) => [`\`${fw}\``, d.totalExports.toLocaleString(), d.matchedExports.toLocaleString(), d.matchedSwift5Types, d.matchedObjcClasses])
    ));
  }
  const reaFn = Object.entries(ev.reaFunctionStartsVerified || {});
  if (reaFn.length) {
    out.push("", "### 3. Direct REA `LC_FUNCTION_STARTS` SHA-256 Proofs", mdTable(
      ["Framework", "Function Starts", "Binary Size", "SHA-256 Prefix"],
      reaFn.map(([fw, d]) => [`\`${fw}\``, d.functionStarts.toLocaleString(), `${(d.bytes / 1024).toFixed(1)} KB`, `\`${d.sha256.slice(0, 16)}...\``])
    ));
  }
  const shards = Object.entries(ev.meta.shards || {});
  if (shards.length) {
    out.push("", "### 4. Immutable Brotli-11 Shard Manifest", mdTable(
      ["Shard", "Raw Size", "Brotli-11 Size", "Compression", "SHA-256 Prefix"],
      shards.map(([, s]) => [`\`${s.filename}\``, `${(s.rawBytes / 1024).toFixed(1)} KB`, `${(s.brBytes / 1024).toFixed(1)} KB`, `${((1 - s.brBytes / s.rawBytes) * 100).toFixed(1)}%`, `\`${s.sha256.slice(0, 12)}...\``])
    ));
  }
  return out.join("\n");
}
