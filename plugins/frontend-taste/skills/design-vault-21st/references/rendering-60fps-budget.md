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
| **7** | Per-frame heap allocations (`new Float32Array(...)`) or tearing down CPU `<canvas>` art (`innerHTML = ""`) on clicks | GC micro-stutters + `30–60ms` main-thread freezes on interaction | Hoist typed uniform buffers (`new Float32Array`) once at init. Paint procedural fBm/canvas textures **once** and toggle DOM state via `dataset` attributes (`< 0.5ms` click latency). |
| **8** | Live `filter: blur(...)` + `mask-image` animated on every item, blanket `* { will-change }`, or global `html { scroll-behavior: smooth }` | Re-rasterizes masked blur textures every frame; explodes VRAM layers (`> 50` layers); adds mushy mouse-wheel lag on Windows | Use pre-baked soft shadow gradients (`transform: translate3d + scaleX` only), scope `will-change` narrowly to active elements only when measured, wrap off-screen sections in `content-visibility: auto; contain-intrinsic-size: auto 720px;`, and invoke `scrollIntoView({ behavior: "smooth" })` only on explicit anchor clicks. |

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

## 3. Off-Screen Section Skipping & Frame Verification

1. Apply `content-visibility: auto; contain-intrinsic-size: auto 720px;` on below-the-fold page sections so off-screen layout & paint work is completely skipped during initial load and scroll.
2. Wrap `ResizeObserver` callbacks that mutate element geometry in `requestAnimationFrame(...)` to guarantee **zero** Chromium `ResizeObserver loop completed with undelivered notifications` warnings.
3. Verify empirically in Chromium before shipping:
   - **`0` console errors** and **`0` ResizeObserver warnings** across desktop (`1440×900`) and mobile (`390×844`).
   - **Active `rAF` frame time `<= 8ms`** (120Hz budget) during pointer sweep and **`0` idle frames/sec** when scrolled away or stationary.
   - **`27`-rule `ui_review.py --strict`** passes with **`0` findings**.
