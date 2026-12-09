# 60/120 FPS Chromium Rendering & WebGL Performance Budget (Exa-Verified)

Empirical compositor, GPU readback, WebGL context, and `requestAnimationFrame` performance laws distilled from 2025–2026 Blink/Skia engineering benchmarks (`willchan.me/blog/css-for-systems-that-are-slow-to-paint`, Chromium Issue `#404285923`, `void.parthkapoor.me/docs/motion/webgl-canvas`, `dev.to/karanyadav97`, `css.dev/learn/performance`, `css-scroll-driven.com`).

---

## 1. The Eight Jank Killers & Mandatory Replacements

| # | Jank Pattern (Banned) | Root Cause in Chromium / Blink | Mandatory 60/120 FPS Engineering Fix |
| :--- | :--- | :--- | :--- |
| **1** | `backdrop-filter: url(#svg-filter)` with `<feDisplacementMap>` | **Chromium Issue `#404285923` (2025):** Chrome 134+ sends full-size rasterized SVG filter bitmaps cross-process on every commit frame, stalling main-thread Commits and dropping FPS | **Never** pass `url(#...)` into `backdrop-filter`. Achieve liquid refraction via a bounded WebGL shader or pure compositor multi-stop inset specular rims (`0ms` commit cost). |
| **2** | `backdrop-filter: blur(...)` on full-width `position: sticky` headers AND `position: fixed` bottom docks | Chromium expands the backdrop capture by `~3× radius` on each side (`(W + 6R) × (H + 6R) × DPR²`). A single `1440×64` `blur(24px)` bar reads **~79M device pixels/sec** on scroll; stacking header + dock doubles it | Use crisp high-opacity opaque/translucent surfaces (`94–96%`) + translucent shadow-ring hairlines on persistent scrolling chrome. Keep `backdrop-filter: blur(<= 14px)` strictly on small, static, bounded focal stages (`gf-front`, open modal scrim) — **never** on hidden menus or scrolling tiles. |
| **3** | `backdrop-filter` layered directly over an animating `<canvas>` / WebGL surface | Forces GPU read-modify-write synchronization bubbles every frame | Paint glass chrome above WebGL with multi-stop translucent fills + specular inset borders (`0` backdrop reads over canvas). |
| **4** | Mounting `> 2` simultaneous WebGL contexts (e.g. inside `.map()` or hidden tabs/wallet stacks) | Browsers cap total WebGL contexts (`8–16`) and contend over GPU command queues during scroll | **Hard cap: `<= 2` active WebGL contexts per page.** Mount WebGL lazily when scrolled within `200px` (`IntersectionObserver`), move one live `<canvas>` to the active item, and paint inactive stacked/rear cards with lightweight CSS gradients or 1-shot offscreen WebGL-to-2D `<canvas>` snapshots (`WEBGL_lose_context`). |
| **5** | Perpetual `60fps` WebGL `rAF` loops without idle sleep or visibility gates | Burning `60` shader passes/sec off-screen or while stationary competes directly with wheel/touch scrolling | **True Demand-Driven Sleep:** Pause immediately (`cancelAnimationFrame`, never early-return skip) when `!isIntersecting`, `document.hidden`, or physics/springs have settled (`velocity < eps` & `ripples.length === 0`). Cap ambient motion at `30fps` and `dpr <= 1.25–1.5`. |
| **6** | `getBoundingClientRect()` or `getComputedStyle()` inside `requestAnimationFrame` | Triggers synchronous Forced Layout (`Layout Thrashing`) `60–120×/sec` | Measure element rects **only** inside `ResizeObserver` (wrapped in `requestAnimationFrame`), mode changes, or focus events — read cached coordinates inside `rAF`. |
| **7** | Per-frame heap allocations (`new Float32Array(...)`), unpooled multi-card GL snapshot compiles, or re-painting CPU `<canvas>` art on clicks | GC micro-stutters + multiple synchronous GPU shader compilations on load | Hoist typed uniform buffers once, pool **one** shared offscreen WebGL context across snapshot renders (`releaseSnapshotGl()`), compute fBm contrast with an `O(N)` 256-bin histogram in a time-sliced `6ms` queue, and cache canvases via `dataset` toggles. |
| **8** | Live `filter: blur(...)` on every card shadow, repeating CSS `radial-gradient` dot matrices, `content-visibility: auto` on WebGL/SVG sections, `contain: paint` on overflow-popping cards/docks, or global `html { scroll-behavior: smooth }` | Re-rasterizes blurs/dot shaders mid-scroll; `content-visibility: auto` stalls scroll frames when waking WebGL/backdrop sections; `contain: paint` clips fanned folder papers & dock hover zoom | Replace repeating dot gradients with a single `22×22` inline SVG tile, remove `transform-style: preserve-3d` on flat 2D card layers, use `contain: layout style` (never `contain: paint` on overflowing stages), defer `content-visibility: auto` solely to long static DOM feeds, and invoke `scrollIntoView({ behavior: "smooth" })` only on explicit anchor clicks. |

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
4. Verify empirically in Chromium before shipping:
   - **`0` console errors**, **`0` `ResizeObserver` warnings**, and **`0` 404 favicon/asset requests** across desktop (`1440×900`) and mobile (`390×844`).
   - **Active `rAF` frame time `<= 8ms`** (120Hz budget), analytical single-pass GLSL gradients (`4 exp()` vs `12`), panel lens sleeping at `0fps` when settled, and **`0` offscreen GL frames/sec**.
   - **`27`-rule `ui_review.py --strict`** passes with **`0` findings**.
