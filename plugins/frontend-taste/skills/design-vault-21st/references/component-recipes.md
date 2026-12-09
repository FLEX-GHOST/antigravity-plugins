# Production React 19 + CSS Component Engineering Recipes

Self-contained implementation patterns distilled from production runtime architectures (`glass-folder-cards`, `product-rail-gallery`, `liquid-glass-checkout`) and MIT open-source components (`ham7a311/Vitrine` + `21st.dev`). Adapt semantic tokens to your project Tailwind v4 utilities (`bg-primary`, `text-foreground`, `border-border`). Note: **Never** use `backdrop-filter: url(#svg-filter)` (Chromium `#404285923`) or `getBoundingClientRect()` inside `rAF`; follow [`rendering-60fps-budget.md`](rendering-60fps-budget.md).

---

## Recipe 1 — Bounded `LiquidGlassButton` (Compositor Specular Rim + Zero SVG Backdrop Filter)

Zero React re-renders on pointer move (caches rect on `pointerenter`, updates `--mx`/`--my` via ref), isolated `z-index: 0` backdrop lens, `mask-composite: exclude` travelling specular rim, and WCAG `4.5:1` scrim.

```tsx
"use client";

import { useRef, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from "react";

type LiquidGlassButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  tone?: "dark-scrim" | "milk-light";
};

export function LiquidGlassButton({
  children,
  tone = "dark-scrim",
  className = "",
  style,
  onPointerEnter,
  onPointerMove,
  onPointerDown,
  ...rest
}: LiquidGlassButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const rectRef = useRef<DOMRect | null>(null);

  const handleEnter = (e: PointerEvent<HTMLButtonElement>) => {
    rectRef.current = btnRef.current?.getBoundingClientRect() ?? null;
    onPointerEnter?.(e);
  };

  const handleMove = (e: PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    const rect = rectRef.current ?? el?.getBoundingClientRect();
    if (el && rect) {
      el.style.setProperty("--mx", `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
    }
    onPointerMove?.(e);
  };

  const handleDown = (e: PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (el) {
      el.classList.remove("lg-btn--squish");
      void el.offsetWidth;
      el.classList.add("lg-btn--squish");
    }
    onPointerDown?.(e);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      data-tone={tone}
      className={`lg-btn ${className}`}
      style={style}
      onPointerEnter={handleEnter}
      onPointerMove={handleMove}
      onPointerLeave={() => { rectRef.current = null; }}
      onPointerDown={handleDown}
      onAnimationEnd={() => btnRef.current?.classList.remove("lg-btn--squish")}
      {...rest}
    >
      <span className="lg-btn__lens" aria-hidden="true" />
      <span className="lg-btn__rim" aria-hidden="true" />
      <span className="lg-btn__label">{children}</span>
    </button>
  );
}
```

```css
.lg-btn {
  --mx: 30%;
  --my: 0%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: inline-grid;
  place-items: center;
  height: 3rem;
  padding: 0 1.5rem;
  border: 0;
  border-radius: 9999px;
  color: #ffffff;
  font-weight: 600;
  font-size: 0.9375rem;
  letter-spacing: -0.01em;
  cursor: pointer;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.55),
    inset 0 -1px 1px rgb(255 255 255 / 0.18),
    inset 0 0 0 1px rgb(255 255 255 / 0.18),
    0 12px 30px -12px rgb(0 0 0 / 0.45);
}
.lg-btn[data-tone="milk-light"] { color: #111113; }
.lg-btn__lens {
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background: rgb(14 18 28 / 0.62);
  -webkit-backdrop-filter: blur(12px) saturate(1.45) brightness(1.04);
  backdrop-filter: blur(12px) saturate(1.45) brightness(1.04);
  pointer-events: none;
}
.lg-btn[data-tone="milk-light"] .lg-btn__lens { background: rgb(255 255 255 / 0.8); }
.lg-btn__rim {
  position: absolute;
  inset: 0;
  z-index: 0;
  padding: 1.25px;
  border-radius: inherit;
  background: radial-gradient(60% 120% at var(--mx) var(--my), rgb(255 255 255 / 0.95), rgb(255 255 255 / 0.15) 45%, transparent 70%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: 0.6;
  pointer-events: none;
  transition: opacity 240ms ease;
}
.lg-btn:hover .lg-btn__rim { opacity: 1; }
.lg-btn__label { position: relative; z-index: 1; display: inline-flex; align-items: center; gap: 0.5rem; }
.lg-btn:focus-visible { outline: 2px solid var(--color-ring); outline-offset: 3px; }
.lg-btn--squish { animation: lg-squish 560ms cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes lg-squish {
  0% { transform: scale(1, 1); }
  22% { transform: scale(1.05, 0.91); }
  48% { transform: scale(0.97, 1.04); }
  72% { transform: scale(1.015, 0.99); }
  100% { transform: scale(1, 1); }
}
@media (prefers-reduced-transparency: reduce) {
  .lg-btn__lens { background: rgb(14 18 28 / 0.94); }
  .lg-btn[data-tone="milk-light"] .lg-btn__lens { background: rgb(255 255 255 / 0.95); }
}
```

---

## Recipe 2 — Continuous Bézier `GlassFolderCard` (`340×272` Silhouette + Specular SVG Rims + Cached fBm Art)

Use exact continuous Bézier geometry (`clipPath: path(...)`) paired with matching vertical-gradient stroked SVG rims and cached fBm silk/marble `<canvas>` art (NEVER stack separate rectangular tabs or repaint canvases on click).

```tsx
const BACK_PATH = "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z";
const FRONT_PATH = "M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 176A22 22 0 0 1 318 198L22 198A22 22 0 0 1 0 176Z";
```

Key architectural rules:
- Bind `pointermove` on outer `.gf-root` (cache `getBoundingClientRect()` on `pointerenter`), writing `--gf-px`, `--gf-py`.
- Paint fBm artwork **once** per seed (`paintFbmCanvas`) onto back shell & art sheets; toggle folder state strictly via `dataset.open` + CSS `--gf-hinge: -24deg`, `--gf-lift: -90px`, `--gf-spread: 36px`, `--gf-fan: 4.8deg`.
- Clip `.gf-files` with `clip-path: inset(-360px -360px 10px -360px)` so resting sheets never poke out below the pocket.
- Re-trigger `gf-bump` (`scale: 1.018 0.975`), `gf-turn` (`-90deg -> 0`), and `gf-roll` (blur slide on `.gf-meta`) when adding items without rebuilding the folder subtree.

---

## Recipe 3 — Coupled 2-Substep 1D `useRailPhysics` (Collision Push + Pendulums + Zero Occulsion)

See [`webgl-and-fluid-physics.md` §2](webgl-and-fluid-physics.md#2-coupled-2-substep-1d-apparel-rail-physics-engine) for the exact constants. Critical implementation invariants:
- Size each hanger button dynamically to `footprint(h, turn, sideWidth)` (`0.25–0.94 * h * ASPECT`) so neighbors never overlap interactive hitboxes (`0` `ELEMENT_OCCLUDED` hover failures).
- Center `.rail-swing { left: 50%; margin-left: -w / 2; width: w; pointer-events: none; }` visually inside the button.
- Run `2` substeps per frame (`dt = Math.min(0.034, elapsed) / 2`) integrating `x/vx`, `turn/vturn`, `swing/vswing`, and price-tag `tag/vtag` (`-12deg` rest angle), followed by `2` adjacent overlap collision passes that transfer momentum (`(vx[i] + vx[i+1]) / 2`).
- Pause `requestAnimationFrame` automatically when offscreen (`IntersectionObserver`), tab hidden (`document.hidden`), or velocities settle.

---

## Recipe 4 — Dual-WebGL `LiquidCheckout` (Single Live Card GL + Wallet Shader Snapshots)

Never downgrade Wallet Stack cards to plain CSS gradients and never exceed `2` live WebGL contexts on the page:
- **Snapshot Pool (`WaterCardSnapshot`):** At mount, use one short-lived offscreen WebGL canvas to render the exact `CARD_FS` shader frame (`Sky`, `Milk/Glass`, `Deep`) onto each card's 2D `<canvas class="wc-snap">`, then immediately release the helper context (`loseContext()`).
- **Single Live Interactive WebGL Canvas (`<= 2` Total GL Contexts):** Attach the ONE live `WaterCard` WebGL `<canvas>` inside the active card (or the active `form` card). When clicking any card in `Wallet Stack`, move/sync the live WebGL canvas + `splash(1.0)` onto the newly promoted card while keeping the 2 rear cards displaying their exact WebGL-shaded 2D snapshots!
- **Mode Switch Fidelity (`data-mode="form"` vs `data-mode="wallet"`):**
  - `form`: shows single 3D tilt/flip card + 4 inputs (`Card number` with dynamic `.lc-tag`, `Name`, `Expiry`, `CVC`) + `liquid.shake()` on Luhn/expiry error.
  - `wallet`: shows `3` stacked shader cards (`Ja = Math.round(cardH * 0.24)`) + hides the 4 inputs + renders `.lc-rows` (`Card` mini-swatch + last4, `Total`) + full-width liquid Pay pill + `"Tap a card to switch, then pay"`.
- **Panel Metaball Shader (`PANEL_FS`):** Include `uFront` wavy advancing edge, `Bt` stretch/taper boxes (`0.25` lead, `0.55` trail), `3` pinched satellite droplets `[.3,.55,.8]`, internal refracted `caus(...)`, bottom-right `cres` crescent meniscus, and `ch = Math.ceil((h + 28) / 96) * 96` canvas quantization.

---

## Recipe 5 — Arc `FanDeckCard` CSS Formula (MIT `ham7a311/Vitrine`)

Keep DOM anchored to a single hand container (`aspect-ratio: 5 / 7; touch-action: pan-y;`), drive normalized index `--f = 0.5 - i / (n - 1)`, and pivot far below the card stack (`50% 160%`):

```css
.fd__card {
  position: absolute;
  inset: 0;
  border-radius: 18px;
  transform-origin: 50% 160%;
  transform: translateY(calc(var(--i) * 5px)) rotate(var(--r));
  transition: transform 480ms cubic-bezier(0.25, 0.9, 0.3, 1.1), box-shadow 260ms ease;
}
.fd[data-open] .fd__card { transform: rotate(calc(var(--f) * 46deg)) translateY(-10px); }
.fd[data-open] .fd__card[data-over] { transform: rotate(calc(var(--f) * 46deg)) translateY(-48px) scale(1.03); }
.fd__card[data-lift] { transform: translateY(-110px) rotate(-4deg) scale(1.04); transition: transform 230ms cubic-bezier(0.3, 0.6, 0.4, 1); }
```

---

## Recipe 6 — Fixed-DOM Depth `CardWallet` Layout (Alternative CSS Depth Stack)

When building a pure-CSS wallet selector without WebGL water shaders, keep DOM order fixed and drive `--depth = order.indexOf(card)` + `zIndex = cards.length - depth`:

```css
.cwal { container-type: inline-size; font-feature-settings: "tnum", "cv11"; }
.cwal__deck { position: relative; display: grid; padding-top: 42px; }
.cwal__face {
  grid-area: 1 / 1;
  aspect-ratio: 1.586;
  border-radius: 14px;
  transform-origin: 50% 0;
  transform: translateY(calc(var(--depth) * -14px)) scale(calc(1 - var(--depth) * 0.05));
  filter: brightness(calc(1 - var(--depth) * 0.12));
  transition: transform 420ms cubic-bezier(0.2, 0.8, 0.2, 1), filter 420ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
```

---

## Recipe 7 — Accessible Auth Hierarchy & Native `[hidden]` Safety

Anchor auth forms on clean flat surfaces (`#FFFFFF` / `#F4F4F5` light or matte `#101114` dark) with translucent shadow-ring borders (`[hidden] { display: none !important; }`), explicit `<label htmlFor>` above every field, 6-slot OTP auto-advance & paste distribution, solid `bg-primary text-primary-foreground` submit CTA, and outline OAuth buttons.

---

## Recipe 8 — Adaptive Glass Material Engine & Color-Mix Swatches

Extracted from `@troyjlorents-gh/adjustable-glass-dashboard` + `@automate_flows/liquid-glass-expandable-sidebar`. Supports `Clear`, `Frosted`, and `Solid` presets plus live slider overrides without JS per-frame recalculation:

```css
.kg-surface {
  --kg-blur: 14px;
  --kg-opacity: 0.42;
  --kg-sat: 1.5;
  --kg-edge: 0.78;
  --kg-tint: oklch(0.98 0.01 240);
  position: relative;
  background:
    linear-gradient(180deg, color-mix(in srgb, #ffffff calc(var(--kg-edge) * 20%), transparent), transparent 46%),
    color-mix(in srgb, var(--kg-tint) calc(var(--kg-opacity) * 100%), transparent);
  backdrop-filter: blur(var(--kg-blur)) saturate(var(--kg-sat)) brightness(1.04);
  -webkit-backdrop-filter: blur(var(--kg-blur)) saturate(var(--kg-sat)) brightness(1.04);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, #ffffff calc(var(--kg-edge) * 92%), transparent),
    inset 0 -1px 0 color-mix(in srgb, #ffffff calc(var(--kg-edge) * 30%), transparent),
    inset 0 0 0 1px color-mix(in srgb, #ffffff calc(var(--kg-edge) * 28%), transparent),
    0 20px 44px -22px oklch(0.14 0.02 250 / 0.36);
}
@media (prefers-reduced-transparency: reduce) {
  .kg-surface { --kg-opacity: 0.94; --kg-blur: 0px; }
}
```

---

## Recipe 9 — Zero-Lag Squash-Stretch Magnifier Tab Bar (`evenodd` Cutout + Chromatic Rim)

Derived from `@pedro21062014/liquid-glass-tab-bar` (`0` SVG `url(#...)` filters!):
- Keep two stacked identical grid rows inside the pill container:
  1. Base monochrome row punctured dynamically via `clipPath = 'path(evenodd, "M -120 -120 H ... Z M left top H right A ... Z")'`.
  2. Lifted moving pill (`translate3d` only, `opacity` fades in when pressed/dragging) containing a second accent-tinted grid stretched smoothly by `1 + 0.16 * lift` centered on the pill center `U`, plus two `mask-composite: exclude` border rings (white specular bezel + left-cyan/right-amber prism dispersion `rgba(56,189,248,0.55) -> transparent -> rgba(251,146,60,0.45)`).
- Damped spring integrator: `k = dragging ? 540 : 280`, `d = dragging ? 31 : 20.5`, resting velocity deformation `velNorm = min(1, |vx| / 1150)`, `scaleX = 1 + velNorm * 0.28 * lift`, `scaleY = 1 - velNorm * 0.14 * lift`, stopping `rAF` immediately once `|targetX - x| < 0.06`.

---

## Recipe 10 — Expandable Frosted Sidebar & Sliding Highlight Pill

Derived from `@deepraj21/glass-sidebar` & `@automate_flows/liquid-glass-expandable-sidebar`:
- Rail toggles smoothly between collapsed (`64px`, icon-only with `title` tooltips) and expanded (`240px`, labels + badge counts + footer account pill) via `transition: width 360ms cubic-bezier(0.32, 0.72, 0, 1)`.
- Track the `[aria-current="page"]` item offsets ONCE on active change or `ResizeObserver`, and animate a behind-text glass selection capsule with `transform: translate3d(0, Ypx, 0)` using overshoot spring `cubic-bezier(0.34, 1.25, 0.64, 1)` (never animate `top` inside `rAF`).

---

## Recipe 11 — Glass Ecosystem Widgets (Player, Weather Mosaic, Calendar & Drag Toggle)

1. **Glass Music Player (`@deepraj21`):** Compact album art shrinks gently when paused (`scale(0.9)` <-> `1`, `500ms cubic-bezier(0.34, 1.56, 0.64, 1)`), accessible `role="slider"` scrubber track expands `6px -> 10px` on pointer hover with `ArrowLeft/ArrowRight` `5%` step keys, tabular `0:48` / `-2:30` counters, and tactile `active: scale(0.85)` transport controls.
2. **Liquid Weather Mosaic (`@uilayout.contact`):** Combine a 2-column grid (6-hour horizontal forecast header span, large `tabular-nums` current temperature, live time + location pill with high-contrast scrim, and 5-day high/low strip) over a clean editorial gradient/photo plate with `>= 4.5:1` foreground text legibility.
3. **Opaline Glass Calendar (`@deepraj21`):** Render a 7x6 `role="grid"` calendar matrix with Prev/Next month transitions (`opaline-slide-in 320ms cubic-bezier(0.22, 1, 0.36, 1)`), keyboard arrow navigation (`Left/Right/Up/Down/PageUp/PageDown`), crimson indicator on Today, and a compositor-animated glass lens circle tracking the selected day.
4. **Drag-Scrubbed Theme Toggle (`@pedro21062014`):** `88×38px` switch pill supporting both click toggle and horizontal pointer-drag scrub (`setPointerCapture`), lifting the thumb lens (`scale(1.24, 1.3)`), smoothly interpolating track luminance along `[0, 1]`, and cross-fading Sun/Moon glyphs (`rotate(90deg)`).
