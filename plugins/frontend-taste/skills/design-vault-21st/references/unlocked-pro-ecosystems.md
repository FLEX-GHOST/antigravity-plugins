# Unlocked Commercial-to-Free Frontend Ecosystems (`2024–2026` Exa-Verified)

Curated reference for high-impact UI systems, animated component kits, draggable Bento packers, rich-text editors, and enterprise scheduling grids that removed paid tiers or opened previously commercial/closed codebases — paired with strict license-trap verification so agents never recommend a restricted dependency as "free MIT."

---

## 1. Signature Interactive UI & Spatial Layouts

### A. Cult UI — 58 Formerly Paid `Cult Pro` Components Now Free MIT (`Sep 30, 2026`)
- **What Changed:** Paid `Cult Pro` (`pro.cult-ui.com`) was retired on September 30, 2026, and all **58 formerly Pro components** were merged into the public **MIT** `shadcn`-compatible registry (`150+` components total).
- **Signature High-Impact Pieces:** `Dynamic Island` (fluid spring state pill), `Family-style Drawer`, interactive Apple hardware mockups (`iPhone 17 Pro Max`, `Apple Watch Ultra`, `Pro Display XDR`), `Globe`, texture cards, and animated Kanban boards.
- **Install & Scope Boundary:**
  ```bash
  npx shadcn@latest add @cult-ui/dynamic-island
  ```
  Always install via `shadcn` registry CLI (`npm` init can fail because components are distributed as registry source you own). Note: legacy full-page `Cult Pro` site templates remain under prior buyer licensing, while monetization shifted to backend `AI SDK Agents`.
- **Engineering Rules When Implementing `Dynamic Island` / `Family Drawer` Architecture:**
  - Keep a stable anchor width/position container so the morphing capsule (`border-radius` + compositor `transform` or smooth bounded inset transition) never shifts neighboring page content (`CLS = 0`).
  - Pre-mount or cross-fade state layers (`scale(0.92) + opacity + blur(4px)`) rather than swapping sharp heights mid-frame, and pause ambient rings under `prefers-reduced-motion: reduce`.

### B. Packery v3 — Gapless Draggable Bento / Masonry Grid Now MIT (`2025`, Metafizzy)
- **What Changed:** Versions 1 and 2 required a commercial license for proprietary apps; **Packery v3** switched strictly to the **MIT License**, eliminating dual-licensing for commercial & closed-source websites (`packery.metafizzy.co/license`).
- **Use Case:** Variable-span Bento feature grids (`1×1`, `2×1`, `1×2`) and draggable portfolio/dashboard layouts with gap-free bin-packing.
- **Critical Sibling Warning:** **Isotope** and **Flickity v2** from the same vendor (Metafizzy) **still retain GPLv3 / paid commercial licenses** — do not assume Packery's MIT transition applies to Isotope or Flickity.
- **Zero-Glitch Layout & Zero-Clip Containment Choreography:** Pair reorder shifts with **FLIP (`First-Last-Invert-Play`)** so reflowed tiles glide over `transform: translate3d(...)` (`340ms cubic-bezier(0.22, 1, 0.36, 1)`) instead of snapping instantly, debounce `ResizeObserver` relayouts, and **NEVER put a fixed pixel row height (like `grid-auto-rows: 86px`) on variable-copy Bento tiles**: use `grid-auto-rows: minmax(104px, auto);` with `min-width: 0; height: auto; overflow-wrap: anywhere;` and span cycles aligned to column count (`[wide, tall, std, std, wide, std]` on `repeat(3, minmax(0, 1fr))`) so copy wraps naturally without clipping behind adjacent rows or spilling past the card border. For live JSON/config previews under widgets, format keys with spaces (`{ "key": val }`) and enforce `display: block; box-sizing: border-box; width: 100%; max-width: 100%; white-space: pre-wrap; overflow-wrap: anywhere;`.
- **Photorealistic Horology (`WatchHandsPlugin` Specimen Bar):** Never render a flat 2D `<svg>` circle with stick `<line>` hands, an `<ellipse>` floor blob, and a CSS `drop-shadow` orange glow behind a timepiece preview. Build either a genuine PBR `ThreeViewer`/`MeshPhysicalMaterial` watch scene or a high-DPI procedural horology canvas featuring lugged stainless steel case geometry, knurled winding crown, rotary conical metallic `Anisotropy` bow-tie brushing on the bezel & sunburst dial (`createConicGradient` driven by pointer azimuth), 60-tick railway chapter track with beveled indices, faceted diamond-cut **Dauphine** light/shadow split hands with **`8 bps` (`28,800 vph`) mechanical sweep**, dial-cast directional **Soft Shadows**, and clipped (`clip()`) oblique sapphire crystal **`SSReflection`** + tight specular **`HDR Bloom`** catchlights.

### C. Additional Newly Open-Sourced Component & Block Registries (`2025–2026`)
- **UI by Hampton.io (`Feb 9, 2026`, `MIT`):** 200+ React 19 / Tailwind v4 components, 20+ blocks, 7 layouts (`npx shadcn@latest add "https://ui.hampton.io/registry/..."`), shimmer/magnetic buttons, OTP fields, zero Pro paywalls.
- **Oxbow UI (`Oct 6, 2025`, `MIT`):** 427 Tailwind CSS + Alpine.js blocks (light/dark/system copy modes) made completely free MIT (`oxbowui.com`).
- **Tailgrids 3.0 (`Mar 7, 2026`):** Rebuilt 100+ TypeScript React components + CLI + design tokens made free open-source core (`All-Access` blocks/templates remain separate paid).

---

## 2. Full Dashboards, Design Systems, Rich-Text Editors & Scheduling Grids

| Library / System | Transition & Date | What Unlocked for Commercial Use | License & Scope Caveat |
| :--- | :--- | :--- | :--- |
| **Tremor Blocks** | **Jan 22, 2025** (Vercel acquired Tremor) | ~300 previously paid copy-paste dashboard, KPI, billing, chart, and analytics blocks (`github.com/tremorlabs/tremor-blocks`) | **MIT** source you own. Works alongside Tailwind v4 + React 19 (`Recharts` under the hood) |
| **Nuxt UI v4 (`@nuxt/ui`)** | **Sep 22–23, 2025** (NuxtLabs -> Vercel) | Merged paid **Nuxt UI Pro** into `@nuxt/ui`: **110–125+ components**, **12 templates** (SaaS, Dashboard, Docs, Chat, Portfolio, Changelog), full **2,000+ variant Figma Kit** | **MIT**; works for **Nuxt and standalone Vue 3** |
| **Tiptap v3 Extensions** | **Jun 6–25, 2025** (`v3.0.0-beta.10`) | 10 formerly paid Pro extension groups: `Details` (+ `Content`/`Summary`), `Emoji`, `DragHandle`, `FileHandler`, `InvisibleCharacters`, `Mathematics`, `TableOfContents`, `UniqueID` | **MIT**; gives Notion-grade rich editing without per-feature paywalls. **Cloud / AI / Realtime Collaboration stay paid** (free cloud tier was sunset) |
| **Bryntum 8 Community** | **Nov 12, 2026** (after 17 years paid-only) | Public npm MIT Community tier for **Grid**, **Scheduler**, **Gantt**, **Calendar**, and **Task Board** (with `Temporal` time-zone API & unified light/dark theme) | **MIT** on `*-community` packages (`@bryntum/gantt-community`). **Core & Enterprise tiers stay commercial** (baselines, critical paths, PDF export) |
| **Reshaped** | **Sep 8, 2025** (`reshaped.so`) | Full React design system source code + matching Figma library after 5 years commercial-only | Open-sourced on GitHub & Figma Community |
| **Ignite UI (Infragistics)** | **Dec 2025** | 50+ enterprise UI controls + dependency-free **`Grid Lite`** Web Component across React, Angular, Blazor, and Web Components | **MIT** core; full `Pivot Grid`, `Tree Grid`, `Excel`/`Spreadsheet` remain commercial |
| **Gravity UI** | **Dec 25, 2025** (Yandex Cloud) | Internal React design system: UIKit, Landing Page Builder, Figma library, ~600 icons, `ChartKit`, `Yagr` (`uPlot`-based streaming charts), 4 color schemes | Open-sourced publicly for free commercial UI & analytics apps |
| **Flatlogic Templates** | **Feb 5, 2025** | All 28 formerly commercial admin/e-commerce/accounting templates (React, Vue, Angular, Bootstrap) after 12 years of paid licenses | Free & open source on GitHub |
| **Shaders (`shader-effects-inc/shaders` `v4.0+`)** | **Oct 6, 2026** | WebGPU rendering engine, ~200 composable shader layers (`PrismaticGlass` refraction/caustics, metal, noise, blurs, cursor), CLI, and React/Vue/Svelte/Solid/JS bindings + visual editor code export | **MIT** for engine, components & bindings; **Pro Content** (`1,000+` presets & Pro templates) remains separate; WebGPU-only with silent transparent canvas fallback |
| **Vysmo (`vysmodev/vysmo`)** | **2026** | Six zero-dep GPU & typography packages: `@vysmo/transitions` (60 WebGL2 meshes), `@vysmo/effects` (30 4-pass HDR `RGBA16F` filters), `@vysmo/text` (`Intl.Segmenter`), `@vysmo/easings` (`.toCSSLinear()`), `@vysmo/scroll`, `@vysmo/flipbook` | **MIT**; pair `.toCSSLinear()` with compositor transforms |
| **EffectCraft & `elah` & `Motion FX Lab`** | **2025–2026** | Browser AE/Lottie WebGPU compositor (`EffectCraft`: Rust+WASM+WebGPU `.aep`->`lottie`, `MIT/Apache-2.0`), HTML-to-MP4 Chromium recorder (`elah`, `Apache-2.0`), and editable code-to-MP4 studio (`Motion FX Lab`, `0BSD`) | Avoid Remotion company-seat billing for automated reel/motion export |
| **Canvas UI & Pixerate Flair & NudaUI** | **2026** | HTML-in-Canvas WebGL/WebGPU overlays (`canvasui.dev`, OSS), 785 GLSL/SVG effects + 25 primitives (`@pixerate/flair`, OSS), and 1,503 `<1KB` pure CSS/JS animations (`nudaui.dev`, **MIT**) | Progressive HTML fallback where Chrome `html-in-canvas` is absent |
| **Triplex & Zoom Web UI Toolkit** | **2025–2026** | R3F/DOM visual 3D editor (`pmndrs/triplex`, Oct 2025) and prebuilt video/WebRTC UI (`developers.zoom.us/blog/web-uitoolkit-opensource`) | Both transitioned to **Open Source** |
| **Aegis & `Lisse` & `cornu-spline`** | **2025–2026** | Velocity-preserving WAAPI spring-to-`linear()` compiler (`aegisjs.com`), clothoid/Figma $G^2$ squircle math (`Lisse`), and Fresnel Euler-spiral $G^2$ SVG splines (`cornu-spline`) | Used directly in CSS springs & geometric SVG generation |

---

## 3. Anti-Haste License Verification Trap Table (`2025–2026`)

Never confuse "trending on social media" or "freemium core" with a completed commercial open-source transition. Verify every package against these confirmed rules before recommending or installing:

| Tool / Library | Actual Status (Verified Dec 2026) | Engineering Decision Rule |
| :--- | :--- | :--- |
| **GSAP `3.13+`** | **Free Commercial** since Apr 30, 2025 (including all former Club plugins) under Webflow Standard No-Charge License | **Approve** for all client sites/apps; **Reject** only if building a visual no-code animation editor competing with Webflow |
| **Tailwind Plus (`Tailwind UI` + `Catalyst`)** | **Closed to new buyers on Sep 9, 2026** (Tailwind Labs joined Shopify); never became free | Use **`shadcn/ui`** (MIT, Base UI/Radix), **`coss ui`** (Base UI MIT), **`Preline`**, **`DaisyUI`**, or **`HyperUI`** instead. `Tailwind CSS`, `Headless UI`, and `Heroicons` remain MIT |
| **PrimeUI (`PrimeReact 11`, `PrimeVue 5`, `PrimeNG 22`)** | Moved **away** from pure MIT on next major versions (Commercial License `$599–$799/dev`, free Community eligibility only under `$1M` revenue & `< 5` devs) | Pin existing **MIT major versions** (`PrimeReact <=10`, `PrimeVue <=4`, `PrimeNG <=21`) OR verify client revenue eligibility before upgrading |
| **Motion (`motion`) & `Motion+`** | Core `motion` library (React/Vue/Vanilla) is **MIT** (spun out Nov 2024); **`Motion+` pack remains paid (`~$399`)** | Ship `motion` core freely; author your own components using `motion/react` or **Cult UI** / **Magic UI** free MIT layers |
| **`React Bits` / `Magic UI` / `Aceternity UI`** | Generous free components alongside **paid Pro registries (`$129–$199`)** | Watch licenses on non-Pro items too: `Aceternity` license and `React Bits` Commons Clause restrict resale/redistribution outside end products |
| **`Highcharts` & `ApexCharts`** | **Not unrestricted commercial OSS:** Highcharts stays non-commercial unless licensed. **ApexCharts (Dec 8, 2026 exception):** free (`OEM`-free) for OSI open-source repos, individuals, and orgs **under `$2M`** revenue/funding; commercial above `$2M` | For commercial analytics without revenue caps, pick **`Recharts` (MIT)**, **`Apache ECharts` (Apache-2.0)**, **`uPlot` / `Yagr` (MIT)**, **`Observable Plot` (ISC)**, **`phoria2`** (3D), or **`Tremor Blocks`** |
| **`AG Grid`** & **`Fancyapps`** | AG Grid Enterprise (pivoting, server row model, charts) & Fancybox v5/v6 (`fancyapps/ui`) remain **commercial** | Use `AG Grid Community` / `TanStack Table` / `Bryntum 8 Community` (MIT) / `Ignite UI Grid Lite` (MIT) and custom CSS/Popover or **PhotoSwipe (MIT)** |

---

## 4. Cross-References
- **Photorealistic 3D, WebGI Plugins, Paper Shaders, `cables.gl`, `PlayCanvas Editor`, `8th Wall`, `phoria2`:** [`threejs-webgl/references/threepipe-webgi-and-xr.md`](../../threejs-webgl/references/threepipe-webgi-and-xr.md)
- **3-Tier Smooth Scroll Gate & `Lenis v1.3.30+`:** [`gsap-scrolltrigger/references/smooth-scroll-and-lenis.md`](../../gsap-scrolltrigger/references/smooth-scroll-and-lenis.md)
- **Free Club GSAP Plugins (`SplitText v3.13`, `MorphSVG`, `DrawSVG`, `Flip`, `ScrollSmoother`):** [`gsap-plugins/SKILL.md`](../../gsap-plugins/SKILL.md)
