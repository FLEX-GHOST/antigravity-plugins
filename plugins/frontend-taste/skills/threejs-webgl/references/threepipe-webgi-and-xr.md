# Threepipe, `@threepipe/webgi-plugins`, Paper Shaders & Open WebGL/XR Tools (`2024–2026`)

Verified reference for commercial-grade 3D product configurators, photorealistic WebGL shaders, visual node editors, and browser WebAR using tools that transitioned from paid/closed tiers or ship under permissive commercial-safe licenses.

---

## 1. Threepipe SDK + `@threepipe/webgi-plugins` (Formerly Paid `webgi SDK v0`)

Previously sold commercially at `webgi.xyz`, the rendering core is now open source under **Apache 2.0** ([`repalash/threepipe`](https://github.com/repalash/threepipe)) and the realistic post-processing suite is free forever under `@threepipe/webgi-plugins`.

### Licensing Boundary (Verify Before Shipping)
- **`threepipe`:** **Apache-2.0** open source. Free for personal, agency, SaaS, and commercial e-commerce configurators.
- **`@threepipe/webgi-plugins` (`v0.8.0+` / `Free Forever License`):** Free forever for personal and commercial sites/apps (including closed-source) with **no limits on clients, traffic, or revenue** and no mandatory visible badge. Keep license attribution in `THIRD_PARTY_LICENSES`.
  - **Restriction:** You may bundle plugins in applications/sites/viewers, but may **not** republish or distribute `@threepipe/webgi-plugins` as your own competing SDK/package/library for third-party developers.
- **What Remains Paid:** Specialized jewelry/gemstone diamond refraction & dispersion shaders moved to **`@ijewel3d/threepipe-plugins`** (requires iJewel3D SDK License). Earlier `< 0.8.0` releases carry GNU GPL v3 — **always install `>= 0.8.0`** (`npm install threepipe @threepipe/webgi-plugins`).

### Photorealistic Product Viewer Pattern
```js
import {
  ThreeViewer,
  LoadingScreenPlugin,
  GBufferPlugin,
  BaseGroundPlugin,
  SSAAPlugin,
  SSAOPlugin,
} from "threepipe";
import {
  BloomPlugin,
  SSReflectionPlugin,
  TemporalAAPlugin,
  DepthOfFieldPlugin,
  SSContactShadowsPlugin,
  AnisotropyPlugin,
} from "@threepipe/webgi-plugins";

const viewer = new ThreeViewer({
  canvas: document.getElementById("product-canvas"),
  renderScale: "auto",
  msaa: true,
  plugins: [
    LoadingScreenPlugin,
    GBufferPlugin,
    BloomPlugin,
    SSAAPlugin,
    SSAOPlugin,
    SSReflectionPlugin,
    TemporalAAPlugin,
    DepthOfFieldPlugin,
    SSContactShadowsPlugin,
    AnisotropyPlugin,
    BaseGroundPlugin,
  ],
});

await viewer.load("/assets/watch.glb");

const ssrefl = viewer.getPlugin(SSReflectionPlugin);
ssrefl.enabled = true;
ssrefl.pass.intensity = 1;
ssrefl.pass.tolerance = 0.8;

const taa = viewer.getPlugin(TemporalAAPlugin);
taa.enabled = true;
taa.pass.feedBack.set(0.88, 0.97);
```

### Key Production Advantages Over Bare Three.js for Product Showcases
- **Available Free Plugins (`@threepipe/webgi-plugins`):** `TemporalAAPlugin` (motion jitter smoothing), `VelocityBufferPlugin`, `BloomPlugin` (object-independent HDR bloom), `SSReflectionPlugin`, `SSContactShadowsPlugin`, `DepthOfFieldPlugin`, `SSGIPlugin` (screen-space global illumination), `AnisotropyPlugin` (brushed watch bezels/metals), `AdvancedGroundPlugin` (baked shadows + planar/SSR ground reflections), `OutlinePlugin` (selection highlights), and `WatchHandsPlugin` (real-time animated watch hands).
- **Zero-Code Scene Config & `.glb` Serialization:** Configure post-processing visually in the companion Threepipe Editor and serialize settings directly inside `.glb` or separate `vjson` presets loaded at runtime via `viewer.load('/preset.vjson')`.
- **Automatic GPU Cleanup:** Automatically tracks and disposes Three.js geometries, materials, and render targets. Still obey **1–2 active WebGL contexts per viewport** and pause when off-screen or hidden.

---

## 2. Paper Shaders (`@paper-design/shaders` — `Apache-2.0`)

Zero-dependency animated canvas shaders built by the Paper design team (`@paper-design/shaders` + `@paper-design/shaders-react`). Best free code-owned replacement for subscription WebGL embed SaaS tools such as Unicorn Studio (`$14–$20/mo`).

- **Built-in Presets (30 effects):** `MeshGradient`, `GrainGradient`, `FlutedGlass`, `LiquidMetal`, `Dithering`, `HalftoneDots`, `HalftoneCmyk`, `GodRays`, `Voronoi`, `PerlinNoise`, `SimplexNoise`, `Metaballs`, `NeuroNoise`, `Waves`, `Spiral`, `Swirl`, `Warp`, `SmokeRing`, `PulsingBorder`, `ColorPanels`.
- **Critical Version Pinning Rule:** Packages ship on `0.0.x` semver — **always pin the exact version** in `package.json` (`"@paper-design/shaders-react": "0.0.x"`) so minor updates never break shader uniforms.
- **Perf Budget:** Mount inside a single bounded hero/accent container (`<= 1–2` WebGL canvases per viewport), cap `maxPixelCount`, pause animation speed when `IntersectionObserver` detects off-screen state or `prefers-reduced-motion: reduce`, and keep text contrast `>= 4.5:1` with a tonal scrim when layered behind UI copy.

---

## 3. Newly Open-Sourced Visual 3D, Node & WebAR Platforms (`2024–2026`)

| Tool | Transition Date | Previous Gate | Current License & Stack | Best Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **`cables.gl`** | Aug 7, 2024 | Cloud-locked visual node editor | **MIT** + offline desktop download + `npm` module support | Rapid node-based WebGL/WebGPU hero scenes, audio-reactive visuals, shader prototyping |
| **`PlayCanvas Editor Frontend`** | Jul 30, 2025 | Proprietary closed game/3D editor (`Engine` was already OSS) | **Open Source** visual WebGL / WebGPU / WebXR scene editor (`github.com/playcanvas/editor`) | Custom 3D/WebXR configurators and interactive spatial brand experiences needing a full scene editor |
| **`8th Wall` (`8thwall.org`)** | Feb 28, 2026 | Expensive monthly commercial WebAR subscriptions | **MIT** for `Image Targets`, `Face Effects`, `Sky Effects`, `XR Extras`; free commercial `XR Engine` binary (`no account`, integrates with Three.js, Babylon.js, PlayCanvas, A-Frame) | Browser-based **WebAR** (virtual try-on, face/sky filters, surface placement) with zero app install |
| **`phoria2`** | Dec 2026 | — (New lightweight OSS WebGL 2 lib) | **Open Source** plain ES modules, zero dependencies (`phoria2`, `phoria2/charts`, `phoria2/gltf`) | 3D business charts, glTF viewers, multi-tile dashboard views (`redraw-on-change` battery-friendly loop) |

### Anti-Trap License Check (Creative Tools That Are NOT Unrestricted Free)
- **Unicorn Studio / Spline / Rive:** All retain paid plans (`$9–$20/mo`) to remove export branding/splash screens or unlock commercial self-hosted JSON export (`unicornstudio.js`). Use **Three.js + TSL**, **`TSLFX` (`MIT`)**, **Paper Shaders (`Apache-2.0`)**, **`Shaders` (`MIT` v4.0 engine/components)**, **`Vysmo` (`MIT`)**, **Threepipe (`Apache-2.0` + `Free Forever`)**, **`Canvas UI` (OSS)**, or **`cables.gl` (`MIT`)** when shipping unrestricted client sites at `$0`.
- **Theatre.js:** `@theatre/core` is `Apache-2.0`, `@theatre/studio` dev editor is `AGPL-3.0-only` (never bundle Studio into production builds; note public `1.0` activity slowed in private branch — evaluate **GSAP 3.13** first for timelines).
- **`lygia` Shader Library:** Uses **Prosperity Public License 3.0** (free for non-commercial work + 30-day commercial trial, then requires commercial license) — **do not treat `lygia` as MIT in client apps**.

---

## 4. Composable WebGPU (`TSLFX`, `Shaders`, `Vysmo`) & Optical Caustics Physics (`2025–2026`)
- **`TSLFX` (`github.com/verekia/tslfx`, `MIT`) & Three.js WebGPU `castShadowNode`:** Composable TSL shader nodes (`pipe`, `blendAlpha`, SDF shapes, easing) for `WebGPURenderer`; for refractive glass caustics, project refracted R/G/B UVs (`refract(-viewDir, normalView, 1 / ior)` + chromatic offset `normalView.z.pow(-0.9) * 0.004`) combined with Beers-Lambert depth absorption `exp(-attenuationRgb * liquidPath)` (`we.inc`, `Aureliengmz/glasslight`).
- **`Shaders` (`shader-effects-inc/shaders` `v4.0+`, `MIT` engine/components) & `Vysmo` (`MIT`):** Compose GPU shader layers (`PrismaticGlass` dispersion/caustics, `LiquidMetal`, halftone/dithering) cleanly inside single-pass render trees. Always design opaque fallback surfaces behind WebGPU canvases (unsupported drivers render transparent canvas with zero console errors), cap buffer pixel budgets (`<= 1.5 DPR`, adaptive step-down above `16ms`), and pause offscreen/hidden loops cleanly.
- **`blakecyze/ittybitty-shaders` (`MIT`, 74 WebGL2 ES modules) & `hatimhtm/maison-brume-site` (`BrumeFog.astro`):** For luxury studio photography backdrops, prefer single-quad fragment shaders (`rays.js`, `folds.js`, `silk.js`, `glow.js`, `grain.js`, `BrumeFog`) with offscreen/hidden `rAF` pause, DPR cap `<= 1.5`, reduced-motion static frame, exponential roll-off `1.0 - exp(-k * c)`, and `bottleFocus` masks keeping typography columns untouched — never overlay coarse vertex-mesh triangles or loud chromatic stripes over HUD text.
- **`jeantimex/glass` (`MeshGlassMaterial` + `GlassCaustics`) & `sachaa/caustic-light` (`MIT` WebGL2) & `zqkra/caustic` (`#version 300 es` SDF Refraction):** For physical 3D glass & floor caustics in Three.js WebGPU/WGSL, use `MeshGlassMaterial` (unpolarized Cook–Torrance dielectric Fresnel, CIE 1931 Fraunhofer dispersion `6–24` bands, Beer–Lambert volumetric absorption) paired with wavelength-traced `GlassCaustics` (`GlassLayers` for glass-behind-glass). For standalone caustic walls (not over UI text), `caustic-light` combines an indexed ray grid (`dFdx/dFdy` area compression) with fold-photon point splats and multi-level Gaussian blur FBOs.
