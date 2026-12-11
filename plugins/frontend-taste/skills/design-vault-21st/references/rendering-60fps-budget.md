# 60/120 FPS Chromium Rendering & WebGL Performance Budget (Exa-Verified)

Empirical compositor, GPU readback, WebGL context, and `requestAnimationFrame` performance laws distilled from 2025–2026 Blink/Skia engineering benchmarks (`willchan.me/blog/css-for-systems-that-are-slow-to-paint`, Chromium Issues `#404285923` & `#40241108`, `nothing.graphics/docs/wg/research/chromium/render-surfaces`, `motion.dev/magazine/surprising-findings-of-motion-performance-lab`, `yceffort.kr/en/2026/10/number-flow-compositor-performance`, `void.parthkapoor.me/docs/motion/webgl-canvas`).

---

## 1. The Twelve Jank Killers & Mandatory Replacements

| # | Jank Pattern (Banned) | Root Cause in Chromium / Blink | Mandatory 60/120 FPS Engineering Fix |
| :--- | :--- | :--- | :--- |
| **1** | `backdrop-filter: url(#svg-filter)` with `<feDisplacementMap>` | **Chromium Issue `#404285923` (2025):** Chrome 134+ sends full-size rasterized SVG filter bitmaps cross-process on every commit frame, stalling main-thread Commits and dropping FPS | **Never** pass `url(#...)` into `backdrop-filter`. Achieve liquid refraction via a bounded WebGL shader or pure compositor multi-stop inset specular rims (`0ms` commit cost). |
| **2** | `backdrop-filter: blur(...)` on full-width `position: sticky` headers, `position: fixed` sidebars/docks, OR 3D-tilted `clip-path: path(...)` cards | **Chromium Issue `#40241108` & `RenderSurfaceImpl`:** Chromium expands backdrop capture by `~3× radius` (`79M` px/s on scroll), and stacking `backdrop-filter` + arbitrary `clip-path: path(...)` + 3D `rotateX/Y` forces nested offscreen `SkCanvas::saveLayer` + custom mask layers every frame (`45 FPS`, `50ms` spikes) | Use crisp high-opacity satin/translucent surfaces (`92–96%`) + specular inset hairlines on persistent fixed sidebars/headers/docks. For 3D-tilted Bézier folders/cards, render silhouettes with a single inline `<svg>` multi-stop glaze + specular rim (zero CSS `clip-path: path()`, zero `backdrop-filter` readback). Reserve `backdrop-filter: blur(<= 14px)` strictly for static, axis-aligned, bounded modal scrims/widgets. |
| **3** | `backdrop-filter` layered directly over an animating `<canvas>` / WebGL surface | Forces GPU read-modify-write synchronization bubbles every frame | Paint glass chrome above WebGL with multi-stop translucent fills + specular inset borders (`0` backdrop reads over canvas). |
| **4** | Mounting `> 2` simultaneous WebGL contexts (e.g. inside `.map()` or hidden tabs/wallet stacks) | Browsers cap total WebGL contexts (`8–16`) and contend over GPU command queues during scroll | **Hard cap: `<= 2` active WebGL contexts per page.** Mount WebGL lazily when scrolled within `200px` (`IntersectionObserver`), move one live `<canvas>` to the active item, and paint inactive stacked/rear cards with lightweight CSS gradients or 1-shot offscreen WebGL-to-2D `<canvas>` snapshots (`WEBGL_lose_context`). |
| **5** | Perpetual `60fps` WebGL `rAF` loops without idle sleep or visibility gates | Burning `60` shader passes/sec off-screen or while stationary competes directly with wheel/touch scrolling | **True Demand-Driven Sleep:** Pause immediately (`cancelAnimationFrame`, never early-return skip) when `!isIntersecting`, `document.hidden`, or physics/springs have settled (`velocity < eps` & `ripples.length === 0`). Cap ambient motion at `30fps` and `dpr <= 1.25–1.5`. |
| **6** | `getBoundingClientRect()` or `getComputedStyle()` inside `requestAnimationFrame` | Triggers synchronous Forced Layout (`Layout Thrashing`) `60–120×/sec` | Measure element rects **only** inside `ResizeObserver` (wrapped in `requestAnimationFrame`), mode changes, or focus events — read cached coordinates inside `rAF`. |
| **7** | Per-frame heap allocations (`new Float32Array(...)`), unpooled multi-card GL snapshot compiles, or re-painting CPU `<canvas>` art on clicks | GC micro-stutters + multiple synchronous GPU shader compilations on load | Hoist typed uniform buffers once, pool **one** shared offscreen WebGL context across snapshot renders (`releaseSnapshotGl()`), compute fBm contrast with an `O(N)` 256-bin histogram in a time-sliced `6ms` queue, and cache canvases via `dataset` toggles. |
| **8** | Live `filter: blur(...)` on every card shadow, repeating CSS `radial-gradient` dot matrices, `contain: paint` on overflow-popping cards/docks, or global `html { scroll-behavior: smooth }` | Re-rasterizes blurs/dot shaders mid-scroll; `contain: paint` clips fanned folder papers & dock hover zoom | Replace repeating dot gradients with a single `22×22` inline SVG tile, use `contain: layout style` + `content-visibility: auto; contain-intrinsic-size: auto 920px;` on long multi-section pages to keep offscreen GPU layers low, and invoke `scrollIntoView({ behavior: "smooth" })` only on explicit anchor clicks. |
| **9** | Mutating CSS `width`/`height` or ancestor CSS custom properties (`--px`, `--drape`) inside `requestAnimationFrame` / `pointermove` | Triggers Blink Layout (`180+` reflows/sweep) or full-subtree `UpdateLayoutTree` style recalcs (`100ms+`) every frame (`yceffort.kr` benchmark) | Fix container geometry on `ResizeObserver` only; animate purely via direct `element.style.transform` (`translate3d`, `rotate`, `scale`) on targeted leaf nodes, and isolate live text captions with `contain: strict`. |
| **10** | Animating a non-promoted child (e.g. swinging tag, badge) inside a `will-change: transform` parent without its own layer, OR scattering idle `translate3d(0,0,0)` / permanent `will-change` across resting items | A moving non-promoted child dirties & re-rasterizes the entire large parent backing texture (`689 RasterTasks` per sweep!); conversely, idle `translate3d(0,0,0)` on 10+ resting items triggers Overlap Compositing layer explosions (`200+` layers) | Promote moving child sub-parts (e.g., tiny price tags) onto their own `will-change: transform` layer ONLY while the section is `data-inview="true"`; use pure 2D positioning (`left`/`top`/`translateY`) at rest so idle components hold `0` extra GPU layers. |
| **11** | Leaving static one-shot procedural `<canvas>` elements mounted in DOM cards/sheets | Chromium hardware-accelerates every `<canvas>` (`CompositingReason::kCanvas`), forcing sibling text overlays and `::after` scrims into overlap-composited GPU layers (`17+` wasted layers per 3 cards) | Export one-shot procedural `<canvas>` outputs (with `Path2D` silhouette clips, rims, and top contrast scrims baked once) to cached `data:image/png` / Blob `<img>` elements (`0` live canvas GPU layers, `0` `::after` overlap layers). |
| **12** | Animating `box-shadow`, `mix-blend-mode` inside tilted containers, or calling `void el.offsetWidth` to restart CSS animations | `box-shadow` repaints + re-uploads GPU textures every frame (Motion Lab); `mix-blend-mode` allocates `kBlendMode` offscreen render surfaces; `void offsetWidth` forces synchronous layout | Animate compositor `transform`/`opacity` only; replace `mix-blend-mode` sheen layers with clean alpha-blended linear gradients; restart one-shot micro-animations via Web Animations API (`el.animate(...)`) with `0` forced layouts. |
| **13** | Combining `perspective` + `rotateX`/`rotateY` on a hero product stage underneath a foreground 2D `<canvas>` particle overlay | Tilting a tall product (`rotateX > 0`) projects its upper edge forward into `+Z` space, causing Blink/WebKit GPU compositors to clip foreground `<canvas>` effects (e.g., perfume mist) sharply behind the tilted element despite higher `z-index` | Use pure 2D `translate3d` parallax on the hero stage with `isolation: isolate; z-index: 3;` (zero `perspective`/`rotateX` Z-piercing) and isolate the foreground `<canvas>` at `z-index: 10; isolation: isolate; transform: translate3d(0, 0, 0);`. |
| **14** | Double-driving **Lenis** (`autoRaf: true` + `gsap.ticker`/`Tempus`), stacking Lenis + `ScrollSmoother`, omitting `lenis.css`, or reading layout inside `useLenis`/`lenis.on('scroll')` | Ticks scroll interpolation twice per frame (violent stutter), steals frames from WebGL (`1-frame lag`), breaks sticky pinning via `overflow: hidden`, or triggers `60–120/s` forced layouts | Follow the 3-tier scroll gate & single-driver rules in `gsap-scrolltrigger/references/smooth-scroll-and-lenis.md`: Native CSS `scroll()`/`view()` by default; when using Lenis `v1.3.30+`, import `lenis/dist/lenis.css`, set `autoRaf: false` under GSAP/Tempus (`order: -1`)/Motion, use `overflow: clip` + `data-lenis-prevent`, and cache rects via `ResizeObserver`. |
| **15** | Animated or multi-image `filter: drop-shadow(...)`, full-viewport `transition: transform` fighting `pointermove`, or unthrottled Canvas2D `bezierCurveTo` particles during scroll | Blink disables cull-rect propagation across `drop-shadow`, forcing full `saveLayer` rasterization on every hover/scroll frame (`20ms+`); `transition: transform` restarts 400ms+ interpolations on every `pointermove`; per-frame vector bezier tessellation steals compositor budgets during wheel scroll | Remove `filter: drop-shadow` from moving multi-layer hero stacks and multi-card PNG galleries; drive subtle cursor parallax solely without conflicting CSS transform transitions; pre-bake particle silhouettes into tiny `28×28` offscreen sprite stamps (`drawImage` at `dpr: 1`), cap ambient idle cadence (`~30fps`), and pause drawing immediately during active scrolling (`scrollHold`). |

---

## 2. Canonical Zero-Thrash Demand-Driven WebGL Loop

```js
const uniformBuf = new Float32Array(16);
let raf = 0;
let visible = false;
let last = 0;

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  last = 0;
}

function wake() {
  if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
}

function tick(now) {
  raf = 0;
  if (!visible || document.hidden) { last = 0; return; }
  const dt = last ? Math.min(0.033, (now - last) / 1000) : 1 / 60;
  last = now;
  const active = stepSimulation(dt);
  drawWebGL(uniformBuf);
  if (active && !reducedMotion) raf = requestAnimationFrame(tick);
  else last = 0;
}

new IntersectionObserver(([e]) => {
  visible = Boolean(e?.isIntersecting);
  visible ? wake() : stop();
}, { rootMargin: "120px" }).observe(container);

document.addEventListener("visibilitychange", () => (document.hidden ? stop() : wake()));
```

---

## 3. Section Containment, Scroll Hygiene & Frame Verification

1. Isolate complex interactive subtrees with `contain: layout style;` (reserve `content-visibility: auto; contain-intrinsic-size: auto 720px;` strictly for long static text/list feeds — avoid unskipping WebGL/SVG/backdrop-filter hero modules mid-scroll), and pause background CPU prep tasks (`fBm` weave slices, `img.decode()` pre-warm) while passive scroll is active.
2. Wrap `ResizeObserver` callbacks that mutate element geometry in `requestAnimationFrame(...)` and coalesce `pointermove` CSS variables + Dock/Rail hit coordinates into cached rects so zero forced reflows occur.
3. **Deterministic Zero-Glitch Scroll-Spy (`threshold: 0` Set + `scrollend` + `AbortController` Lock):** Never pick active nav sections from a single IO callback's `entries` array with `threshold >= 0.15` (drops tall sections whose visible share is `< 15%`) and never let IO hijack an active pill mid-smooth-scroll. Maintain a persistent `visibleSet` at `threshold: 0` with `rootMargin` aligned below sticky headers (`scroll-margin-top`), resolve active section in DOM order (+ top/bottom boundary checks), lock UI updates on programmatic clicks with `AbortController` + native `scrollend` (`wheel`/`touchstart` early release + `1100ms` timeout), sync sidebar/dock/topbar via one shared event, and translate the indicator pill using cached `offsetTop` (`will-change: transform`, `cubic-bezier(0.22, 1, 0.36, 1)`).
4. Verify deterministically before shipping (zero unprompted Playwright/headless launches):
   - **`node --check`** passes on every JS module, **`0` broken asset URLs**, and strict **`<= 250` lines per file**.
   - **Analytical single-pass GLSL gradients** (`4 exp()` vs `12`), panel lens & foreground mist canvases sleeping at `0fps` when settled, and **`0` offscreen GL frames/sec**.
   - **`29`-rule `ui_review.py --strict`** passes with **`0` findings**.
