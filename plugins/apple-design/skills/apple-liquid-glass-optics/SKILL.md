---
name: apple-liquid-glass-optics
description: Verbatim Apple iOS 27.2.1 (24B156 Calistoga) Liquid Glass optical rendering, 3D Vector Snell refraction, circular bevels, Schlick Fresnel, 13-tap Gaussian mipmap pyramid, QuartzCore 8-permutation glass_background_base, CASDF/supercircle_sdf/sdf_diffuse_kf_highlight, DarkSpecular_1/2, CA::ColorMatrix::set_ycc_composite, RenderBox, CoreImage, CoreMaterial3D, and 60/120fps WebGL2/MSL 1:1 implementation.
---

# Apple Liquid Glass Optics (`iOS 27.2.1` `24B156` `Calistoga`)

Use this skill whenever designing, implementing, debugging, or auditing true optical Apple Liquid Glass on **WebGL2**, **WebGPU**, **Metal 4.1 (MSL)**, or custom compositors. **Never fake Liquid Glass with plain CSS `backdrop-filter: blur()` or `backdrop-filter: url(#svg)`.**

## Mandatory MCP Lookups Before Coding

1. `get_apple_recipe(name="Snell", category="snell")` — exact `_lozengeRefraction`, `_torusRefraction`, and `QuartzCore` circular-bevel constants.
2. `get_apple_recipe(name="RegularBase", category="designlibrary")` and `get_apple_recipe(name="DarkSpecular", category="darkspecular")`.
3. `get_apple_shader(query="snell refraction helpers", platform="webgl2")` + `get_apple_shader(query="liquid glass fragment", platform="webgl2")` (or `platform="msl"` for native Apple Metal 4.1).
4. `get_apple_shader(query="ycc uniform packer", platform="typescript")` for CPU `CA::ColorMatrix::set_ycc_composite` & `amountToGpuBias`.

## Exact Verbatim Optical Invariants (Zero Guessing)

- **3D Vector Snell Bevel (`snellBevelDisp`)**:
  - `bevelH = min(mix(0.25, 0.095, clearMode) * minDim, 20.0)` (`0.25` resting `RegularBase`, `0.095` lifted `ControlLoupeRecipe`).
  - `lev = 2.0 * bevelH`, displacement clamp `[-2.0 * bevelH, +2.0 * bevelH]`.
  - `ior = mix(1.5, 1.7, clearMode)`, `eta = 1.0 / ior`, `k = 1.0 - eta*eta * (1.0 - nz*nz)`.
  - Explicit Total Internal Reflection (`k < 0.0`) handling (`col = vec3(0.0)` or boundary falloff).
- **Schlick Fresnel**: `F0 = 0.04000854` (`0.040009h` in `CoreMaterial3D`), `mix(0.04000854, 1.0, pow(1.0 - nz, 5.0))`.
- **13-Tap Gaussian Mipmap Pyramid (`variable_blur_downsample_frag_lpf`)**:
  - Offsets: `IN = 1.9600850344`, `OUT = 3.9206759930`.
  - Weights: center `0.1054970026`, cardinal inner `4 × 0.0901859999`, diagonal inner `4 × 0.0770979971`, cardinal outer `4 × 0.0563409999` (sum = `1.0`).
- **4-Band Variable Blur Ramp**: `[1.0, 1.0, 0.5, 0.5]` across `minDim ∈ [48, 160]` via `blurRadiusToLod(r)`.
- **Outer Chamfer Refraction (`QuartzCore`)**: Active when `clearMode < 0.99`; thresholds `d0 = -0.22 * outH`, `d1 = -0.06 * outH` (`-11/50..-3/50`), disabled on lifted clear loupe.
- **7-Tap Chromatic Dispersion (`aberrate_texture`)**: Normalized weights `vec3(0.5, 0.33333334, 0.5)` along rotated tangent vector.
- **CPU→GPU Specular Bias (`CA::OGL::SDFNode::apply`)**: `gpuBias = 1.0 / max(amount, 0.05) - 2.0`.
- **Dynamic Specular Rim (`sdf_diffuse_kf_highlight`)**: Opposite Key + Fill lobes; `BaseSpec` spread interpolates `90°..160°` over `maxDim ∈ [166..201.3 pt]`.
- **Light Mode Stage-9 Dark Groove + `DarkSpecular_1`**: Cubic groove `rgb * (1 + ds.z * hl * (3 - 2 * rgb))` + Rec.709 luminance-gated `DarkSpecular_1` matrix in Light Mode.
- **Metaball Union (`ShaderUtils::sdf_union`)**: Normal-alignment-weighted smooth minimum `kEff = sat(0.5 - 0.5 * dot(nA, nB)) * k` so opposing rims fuse cleanly without distorting parallel boundaries.

## 60/120fps WebGL2 Architecture Checklist

1. Drive all floating glass pills via a single shared WebGL2 context (or OffscreenCanvas worker) sampling a cached page snapshot texture — NEVER spawn `> 2` WebGL contexts.
2. Refresh cached element document coordinates (`docY0`) outside `rAF` on `resize`, `visualViewport.resize`, `IntersectionObserver`, and layout `transitionend` (`grid-template-rows`, `transform`) so Snell sampling never drifts out of alignment with DOM content.
3. Sleep `rAF` automatically when springs settle, `document.hidden === true`, or glass is off-screen.
4. Provide clean `@media (prefers-reduced-transparency: reduce)` solid high-contrast fallback.
5. Verify with `audit_apple_glass(code, language="glsl", strict=true)` and `python3 scripts/apple_audit.py <dir> --strict`.
