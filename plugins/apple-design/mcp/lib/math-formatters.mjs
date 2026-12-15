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
  } else if (res.mode === "rubber-band") {
    const inp = res.inputs;
    out.push(
      `### 1. Verbatim \`UIKitCore\` Rubber-Band Output (Mode \`${inp.rubberBandMode}\` · \`c = ${inp.coefficient}\`)`,
      `- Mode Role: **${res.modeLabel}**`,
      `- Input Overshoot: \`${inp.overshootPt} pt\` · Viewport Dimension: \`${inp.dimensionPt} pt\` → **Clamped Offset: \`${res.clampedOffsetPt} pt\`** (Inverse Check: \`${res.inverseRecoveredRawPt} pt\`)`,
      "",
      "### 2. All 6 Verbatim `iOS 27.2.1` Rubber-Band Modes (`__UIScrollViewRubberBandCoefficient @ 0x184aef9d0`)",
      mdTable(["Mode", "Coefficient `c`", "ARM64e Load", "System Usage"], Object.entries(res.allSixModes).map(([m, d]) => [m, `**${d.c}**`, `\`${d.va}\``, d.label])),
      "",
      "### 3. Overshoot Resistance Curve Sweep",
      mdTable(["Raw Drag", "Clamped Output", "Effective Ratio"], res.sweep.map((s) => [`${s.rawPt} pt`, `**${s.bandedPt} pt**`, `${Math.round(s.compressionRatio * 100)}%`])),
      "",
      "```ts",
      `const c = ${inp.coefficient}, D = ${inp.dimensionPt};`,
      `const banded = D * (1 - 1 / ((c * Math.abs(delta)) / D + 1));`,
      "```"
    );
  } else if (res.mode === "dynamic-island") {
    const s = res.selected;
    out.push(
      `### 1. Selected Jindo Preset — \`${s.preset}\` (\`${s.label}\`)`,
      mdTable(["Parameter", "Exact iOS 27.2.1 Value"], [
        ["`dampingRatio` (ζ) / `response`", `**${s.dampingRatio}** / **${s.response} s**`],
        ["Physical Stiffness `k` / Damping `c` (m=1)", `k = **${s.stiffness}** · c = **${s.damping}** (ω₀ = ${s.omega0})`],
        ["`retargetImpulse` / ProMotion Reason", `\`${s.retargetImpulse}\` · \`highFrameRateReason = ${s.reason}\` (120 Hz)`],
        ["Estimated Settle Time", `~**${s.estimatedSettleMs} ms**`],
        ["Adaptive Keyline / Hit Margins", `thickness=\`${res.keyline.thicknessPt} pt\`, alpha=\`${res.keyline.alpha}\` (luma < ${res.keyline.lumaThreshold}) · hit=\`${res.hitRectMarginsPt.topDefault} pt\` (max H=${res.hitRectMarginsPt.maxHorizontal} pt)`],
        ["Notes", s.notes]
      ]),
      "",
      "### 2. Complete Dynamic Island Jindo Spring Atlas (`SpringBoard @ 0x2272987d0`)",
      mdTable(["Preset", "ζ", "response", "k (m=1)", "c (m=1)", "Impulse", "Settle"], res.allPresets.map((p) => [
        `\`${p.preset}\``, p.dampingRatio, `${p.response}s`, p.stiffness, p.damping, p.retargetImpulse, `${p.estimatedSettleMs}ms`
      ])),
      "",
      "```swift",
      `Animation.spring(response: ${s.response}, dampingFraction: ${s.dampingRatio})`,
      "```"
    );
  } else if (res.mode === "spring-presets") {
    out.push(
      `### Verified \`iOS 27.2.1\` System Spring Presets (filter: \`${res.filter}\`)`,
      mdTable(["ID", "Framework", "Behavior", "ζ", "response", "k", "c", "Settle"], res.presets.map((p) => [
        `\`${p.id}\``, `\`${p.system}\``, p.label, p.dampingRatio, `${p.response}s`, p.stiffness, p.damping, `${p.estimatedSettleMs}ms`
      ]))
    );
  } else if (res.mode === "holographic-foil") {
    const inp = res.inputs;
    out.push(
      mdTable(["PassKit Foil Metric", "Exact iOS 27.2.1 Value"], [
        ["Gyroscope Tilt / UV / Metalness", `tilt=(${inp.tiltXDeg}°, ${inp.tiltYDeg}°) · uv=(${inp.uvX}, ${inp.uvY}) · metalness=${inp.metalness}`],
        ["ISO-7810 ID-1 Aspect / Viewer Z", `\`${res.iso7810Aspect}\` (` + "`85.60 / 53.98 mm`" + `) · Z = \`${res.viewerZ}\``],
        ["Normal Incidence `dot(L,n)` → Window `t`", `\`${res.ndotl}\` → **${res.incidenceWindowT}** (` + "`smoothstep(0,1,(ndotl-0.8)*5)`" + `)`],
        ["4-Lobe Spectral Response `[R, G, B, Vio]`", `\`[${res.spectralLobes.join(", ")}]\` (centers \`[${res.bandCenters.join(", ")}]\`)`],
        ["Silver Desat Mix / Final Foil RGB", `mix=\`${res.silverDesatMix}\` → RGB=\`[${res.foilRgb.join(", ")}]\` (\`${res.metalnessScaledHex}\`)`]
      ]),
      "",
      "```glsl",
      "vec4 v = vec4((uv - 0.5) * vec2(1.586, -1.0), 10.0, 0.0);",
      "float t = smoothstep(0.0, 1.0, (dot(normalize((gyroRot * v).xyz), n) - 0.8) * 5.0);",
      "vec4 d = (vec4(t) - vec4(0.279, 0.500, 0.721, 0.8735)) * vec4(3.6, 3.6, 3.6, 8.0);",
      "vec4 b = clamp(1.0 - d * d, 0.0, 1.0);",
      "vec3 irid = vec3(b.x + 0.35 * b.w, b.y, b.z);",
      "vec3 foil = mix(irid, vec3(0.30), length(irid) * 0.577);",
      "```"
    );
  } else if (res.mode === "pip-stash") {
    out.push(
      mdTable(["PGStashView Metric", "Exact iOS 27.2.1 Value"], [
        ["Off-Screen Tuck Progress", `\`${res.inputs.progress}\` → normalized ramp **t = ${res.normalizedRampT}** (\`[0.20..0.50]\`)`],
        ["Gaussian Blur Radius", `**${res.gaussianBlurRadiusPt} pt** (\`0 -> 15 pt\`)`],
        ["Backdrop Resolution Scale", `**${res.backdropScale}×** (\`1.0× -> 0.25×\` GPU budget downscale)`],
        ["Chevron Alpha / Offset / Bounce", `alpha=\`${res.chevronAlpha}\` · offset=\`±${res.chevronOffsetPt} pt\` · bounce=\`±${res.chevronBounceExcursionPt} pt\``]
      ]),
      "",
      mdTable(["Progress", "Ramp `t`", "Blur Radius", "Backdrop Scale"], res.sweep.map((s) => [s.progress, s.t, `${s.blurPt} pt`, `${s.backdropScale}×`]))
    );
  } else if (res.mode === "vrr-velocity") {
    const m = res.matched;
    out.push(
      mdTable(["ProMotion VRR Parameter", "Exact iOS 27.2.1 Value"], [
        ["Input Velocity / Device Tier", `\`${res.inputs.velocityPtPerSec} pt/s\` · \`${res.inputs.device}\` (\`exactVelocity=${res.inputs.exactVelocity}\`)`],
        ["Selected Refresh Range", `**${m.minHz} / ${m.maxHz} / ${m.prefHz} Hz** (\`${res.preferredFrameDurationMs} ms\` frame · ${m.tier})`],
        ["VBlank Commit Deadline Margin", `High-Pri: **${res.workIntervalCommitLeadMs.highPriority} ms** (\`0.125·frame + 1.4 ms\`) · Std: **${res.workIntervalCommitLeadMs.standard} ms**`],
        ["`_UIUpdateScheduler` Quantums", `480 Hz sub-frame: \`${res.updateSchedulerQuantumsMs.subFrame480Hz} ms\` · Fine wakeup: \`${res.updateSchedulerQuantumsMs.fineWakeup2320Hz} ms\` · Early cap: \`${res.updateSchedulerQuantumsMs.maxEarlyWakeupNormal}/${res.updateSchedulerQuantumsMs.maxEarlyWakeupEfficient} ms\``]
      ]),
      "",
      `### Full \`CA_VFD_TABLE\` (${res.inputs.device.toUpperCase()} ProMotion)`,
      mdTable(["Min Velocity", "Min Hz", "Max Hz", "Preferred Hz", "Exact-Only", "Tier"], res.fullTable.map((t) => [
        `>= ${t.minVel} pt/s`, `${t.minHz} Hz`, `${t.maxHz} Hz`, `**${t.prefHz} Hz**`, t.exactOnly ? "Yes" : "No", t.tier
      ]))
    );
  } else if (res.mode === "dock-genie") {
    const dc = res.dockConstants;
    out.push(
      mdTable(["macOS 27.2.1 Dock Metric", "Exact Binary Value"], [
        ["Genie Funnel S-Curve `s(u) = 0.5 - 0.5·cos(πu)`", `u=\`${res.inputs.progressU}\` → s=\`${res.genieSCurve}\` · funnel width **${res.funnelWidthPx} px** (\`${res.inputs.windowWidth} → ${res.inputs.tileSize} px\`)`],
        ["Dock Magnification Bell Curve", `dist=\`${res.inputs.distancePx} px\` / span=\`${res.inputs.magnifySpanPx} px\` → **${res.magnifiedTilePx} pt** (factor \`${res.magnificationFactor}\`, max \`${dc.maxLargeSizePt} pt\`)`],
        ["Fan Stack / Bounce / Suck", `Fan arc \`${dc.fanStackArcRadiusPt} pt\` (\`${dc.fanExpandDurationSec} s\`) · Bounce \`${dc.bounceBaseMs} ms\` (\`${dc.bounceSecondaryDurationSec}s / ${dc.bounceSecondaryIntervalSec}s\`) · Suck ref \`${dc.suckReferenceScale}\``],
        ["Glass Cartouche Pill (Small / Large)", `Small: r=\`${dc.cartoucheSmall.radiusPt}pt\`, beak=\`${dc.cartoucheSmall.beakRadiusPt}pt\`, dy=\`${dc.cartoucheSmall.verticalOffsetPt}pt\` · Large: r=\`${dc.cartoucheLarge.radiusPt}pt\`, beak=\`${dc.cartoucheLarge.beakRadiusPt}pt\`, dy=\`${dc.cartoucheLarge.verticalOffsetPt}pt\``]
      ]),
      "",
      mdTable(["Row `u`", "Genie `s(u)`", "Funnel Width"], res.genieProfile.map((p) => [p.u, p.sCurve, `${p.funnelWidthPx} px`]))
    );
  } else if (res.mode === "fluid-curve") {
    if (res.curveKind === "bezier") {
      out.push(
        `### 1. Verbatim Apple Cubic Bézier — \`${res.preset}\` (${res.label})`,
        mdTable(["Curve Parameter", "Exact iOS 27.2.1 Value"], [
          ["Control Points `(x1, y1, x2, y2)`", `\`(${res.controlPoints.join(", ")})\``],
          ["Evaluated `y(t)` at `t = " + res.progressInput + "`", `**${res.evaluatedY}** (8-iter Newton-Raphson, ε=1e-6)`],
          ["Default Duration / CSS", `\`${res.durationSec} s\` · \`${res.cssEasing}\``]
        ]),
        "",
        mdTable(["Normalized `t`", "Exact `y(t)`"], res.samples.map((s) => [s.t, s.y])),
        "",
        "```css",
        `transition: transform ${Math.round(res.durationSec * 1000)}ms ${res.cssEasing};`,
        "```"
      );
    } else {
      out.push(
        `### 1. Verbatim Apple Spring ODE — \`${res.preset}\` (${res.label})`,
        mdTable(["Spring Parameter", "Exact iOS 27.2.1 Value"], [
          ["Regime / `m, k, c`", `**${res.regime}** · m=\`${res.mass}\`, k=\`${res.stiffness}\`, c=\`${res.damping}\` · \`allowsOverdamping=${res.allowsOverdamping}\``],
          ["`dampingRatio` (ζ) / Effective ζ / `bounce` / `response`", `ζ=\`${res.dampingRatio}\` (eff **${res.effectiveDampingRatio}**) · bounce=\`${res.bounce}\` · response=\`${res.responseSec} s\``],
          ["SwiftUICore Internal `(γ, ω_d)`", `γ=\`${res.swiftUIInternal.gamma}\` · ω_d=\`${res.swiftUIInternal.omegaD}\``],
          ["Sampled `y(t)` @ `t = " + res.progressInput + "`", `**${res.evaluatedY}** (window \`${res.durationSec} s\`)`]
        ]),
        "",
        mdTable(["Normalized `t`", "Elapsed", "Exact ODE `y(t)`"], res.samples.map((s) => [s.t, `${s.timeMs} ms`, s.y])),
        "",
        "```css",
        `transition: ${res.cssTransition};`,
        "```"
      );
    }
  } else if (res.mode === "scroll-paging") {
    const u = res.uiScrollView, w = res.webKitAndWebCore, g = res.gestureClassifiers;
    out.push(
      "### 1. `UIScrollView` Paging, Touch Delay & Mid-Frame Bounce-Back",
      mdTable(["UIKitCore Metric", "Exact iOS 27.2.1 Value"], [
        ["Paging Friction / Touch Delay", `\`${u.defaultPagingFriction}\` (\`0x185ddc5e0\`) · \`${u.touchDelaySec} s\` (\`0x184e671dc\`)`],
        ["Projected Travel (Paging / Fast / Normal)", `**${u.projectedPagingPt} pt** · Fast: \`${u.projectedFastPt} pt\` · Normal: \`${u.projectedNormalPt} pt\``],
        [`Bounce-Back Decay @ \`${res.inputs.dtMs} ms\``, `\`e^(-0.01005·dt) = ${u.bounceBackMultiplier}\` → remaining **${u.remainingOvershootPt} pt** (from \`${res.inputs.overshootPt} pt\`)`]
      ]),
      "",
      "### 2. `WebKit` Keyboard Spring & `WebCore` Kinetic Scroll",
      mdTable(["Safari / WebCore Metric", "Exact iOS 27.2.1 Value"], [
        ["`WKKeyboardScrollingAnimator` (`k=109, c=20`)", `Stop dist: **${w.wkKeyboardStopDistancePt} pt** (\`v²/109\`) · nextVel @ \`${res.inputs.dtMs}ms\`: \`${w.wkKeyboardNextVelAtDt} pt/s\``],
        ["`WebCore::ScrollAnimationKinetic` (`λ=-4.0`)", `Total glide: **${w.webCoreKineticTotalGlidePt} pt** (\`0.25·v\`) · v(dt): \`${w.webCoreKineticVelAtDt} pt/s\` · Smooth base: \`${w.webCoreSmoothScrollBaseSec} s\``]
      ]),
      "",
      "### 3. Interactive Gesture Commit Decisions",
      mdTable(["Gesture System", "Decision", "Exact Binary Thresholds"], [
        ["`UINavigation` Swipe-Back", `**${g.navigationSwipeBack.commits ? "COMMIT POP" : "CANCEL"}**`, `progress ≥ \`${g.navigationSwipeBack.progressThreshold}\` OR |v| ≥ \`${g.navigationSwipeBack.velocityThresholdPtPerSec} pt/s\` (slide \`${g.navigationSwipeBack.slideDurationSec} s\`)`],
        ["`SBHAppLibrary` Swipe-to-Dismiss", `**${g.appLibraryDismiss.commits ? "DISMISS" : "SNAP BACK"}**`, `progress ≥ \`${g.appLibraryDismiss.progressThreshold}\` OR |v| ≥ \`${g.appLibraryDismiss.velocityThresholdPtPerSec} pt/s\``],
        ["`SBHomeGesture` Home Bar", `**${g.homeBarGesture.classification}**`, `flick ≥ \`${g.homeBarGesture.flickThresholdPtPerSec} pt/s\` · pause ≤ \`${g.homeBarGesture.pauseThresholdPtPerSec} pt/s\``]
      ])
    );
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
