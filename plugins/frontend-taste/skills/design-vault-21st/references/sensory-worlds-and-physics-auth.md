# Sensory Multi-World Architecture & 240 Hz Physics Auth Blueprints

Production design-engineering blueprints for full-bleed animated sensory product websites (luxury fragrance worlds, beverage pour clubs, culinary conveyor showcases) and 240 Hz rigid-body interactive authentication UI — strictly compliant with Zero-AI-Aura and the 60/120 FPS Chromium rendering budget.

---

## 1. Full-Bleed Multi-World Sensory Product Showcase Pattern

Use when showcasing 4–8 hero SKUs (fragrances, artisan beverages, culinary plates, limited editions) where every selection transforms the entire viewport atmosphere with living motion rather than swapping a static e-commerce card.

### Strict Anti-Boxy Hero Cutout & Seamless Widescreen Law
- **NEVER trap a hero bottle, beverage cup, or centerpiece product inside a visible rectangular bordered card (`border-radius: 28px; border: 1px solid ...`)!** Boxed product photos immediately destroy atmospheric immersion and block background display typography.
- **Two Verified Production Pipelines:**
  1. **True Neural/Alpha Cutout Pipeline (Beverage / Daylight Product Worlds):**
     - Extract pixel-clean RGBA transparent cutouts (`alpha_matting=True`, neural segmentation such as ISNet/BiRefNet + studio contact shadow) so giant bold display typography (`MATCHA`, `BERRY`, `COCONUT`, `MANGO`, `COFFEE`, `CARAMEL`, `clamp(4.8rem, 16.5vw, 15.5rem)`) renders genuinely **BEHIND** the floating iced glass (`z-index: 1` behind cutout `z-index: 3`) with zero bounding-box artifact and zero torn/halo edges.
     - Visually inspect every cutout composited over its exact pastel background AND giant watermark typography before shipping.
  2. **C¹-Continuous 16:9 Widescreen Expansion + Foreground Depth Plane (Luxury Editorial Worlds):**
     - When adapting a vertical studio bottle photograph to a full-bleed `100vw × 100vh` monitor canvas, build **one continuous blurred atmospheric background** across the full `1600×900` width first, then cosine-feather the crisp center scene over `>= 22%` margin width (mathematically guaranteeing zero vertical seam!).
     - Layer a feathered foreground bottle plane (`z-index: 2`) over giant ultra-faint serif watermark typography (`z-index: 1`) so pointer movement drives authentic 4-plane 3D depth parallax (`bg -10px`, `watermark -20px`, `bottle +11px`, `Canvas2D atmosphere +28px`).

### Living Atmospheric Canvas2D & Signature Fluid/Mist Transitions (60 FPS Locked)
- **Per-World Living Atmosphere (`IntersectionObserver` + `document.hidden` gated, `dpr <= 1.5`, ZERO `backdrop-filter` over canvas!):**
  - Luxury fragrance worlds: tumbling 3D velvet rose petals (`Rose Noir`), rising crystalline sea-spray droplets (`Ocean Blue`), undulating translucent champagne silk ribbons (`Vanilla Silk`), sweeping diagonal golden woodland sunbeams + fern leaves (`Wild Forest`), nocturnal violet orchid petals (`Midnight`), and rising volumetric golden incense smoke curls (`Golden Oud`).
  - Beverage pour clubs: orbiting multi-depth parallax botanicals (green tea leaves, halved berries, coconut crescents, golden mango cubes, roasted coffee beans, caramel gems, cacao nibs).
  - Culinary worlds: floating toasted sesame seeds and nori flakes behind an elliptical 2.5D ceramic plate conveyor.
- **Full-Screen Fluid-Wave & Chromatic Mist World Transitions (`620–680ms` lock):**
  - **Beverage Liquid Splash Curtain:** Fixed `z-index: 80` dormant Canvas2D (`0%` idle CPU) rendering a 3-layer undulating fluid wave (base liquid + glossy foam ribbon + 28 ballistic droplets) surging from bottom across 100% of the viewport, swapping the world cleanly at peak coverage (`p = 0.45`), then receding as the incoming floating cup springs in with arc overshoot (`cubic-bezier(0.22, 1, 0.36, 1)`).
  - **Luxury Chromatic Mist/Silk Bloom Veil:** Radial luminous mist cloud sweeping horizontally while swapping full-bleed worlds cleanly, followed by a gentle Ken Burns scale settle (`1.07 → 1.01`) and staggered HUD reveal.
- **3-Column Luxury HUD & Dual-Ritual Editorial Menus:**
  - Luxury worlds pair a left editorial narrative (`FRAGRANCE 01 · FAMILY`, serif display title, italic poetic subtitle, note tags, CTA), a dead-center floating flacon, a right live olfactory pyramid (Top / Heart / Base intensity bars + `50ML`/`100ML` toggle + live price + `Add To Bag`), and a bottom pager with `‹` dot indicators `›` supporting click, swipe, horizontal wheel, and keyboard arrows.
  - Beverage clubs pair a bottom-left editorial block + bottom-right giant tabular index (`01 / 08`) with arrows, followed below the fold by a giant stacked editorial statement (`GOOD MOOD. GREAT POUR.`), color-matched 4-column category rows (`MATCHA` & `COFFEE`), and a live animated Pour Customizer with pouring stream feedback.

- **Zero-Clipping Container-Proportional Background Watermarks (`cqi` Law):** Never hardcode static `rem` font-sizes (`3.1rem`) or oversized `vw` sizes (`16.5vw`) on `white-space: nowrap` background watermarks inside cards or hero containers — wide extended display fonts (`Syne` `~0.95em/glyph`, `Plus Jakarta Sans` `~0.79em/glyph`, `Cormorant` `~0.68em/glyph`) will clip letters off the container edges! Always set `container-type: inline-size;` on the watermark parent, add `padding-inline: 3cqi;`, and size with `font-size: clamp(min, (94 / (maxChars * (glyphAdvance + letterSpacing)))cqi, max)` so the longest word in the dataset fits 100% inside every card and every viewport (`390px`–`1440px+`) without clipping a single letter.

### Interactive Showroom Fashion Rack & In-Place World Morph (`THEORY` Pattern)
- **Continuous Full-Width Steel Rod & Rod-Normalized Garment Cutouts:**
  - Every hanging garment uses neural RGBA cutouts (`ISNet` + `alpha_matting=True`) for BOTH **Front** and **Back** views, normalized to identical dimensions (`645×1000`) and identical top hook anchor (`TARGET_TOP = 18px`) centered on the hook X-axis so every hanger rests on the exact same steel wire and spins cleanly without wobble.
- **Drag Inertia + Pendulum Sway + Instant Hover Front-to-Back Spin:**
  - Dragging horizontally (or scrolling/arrow keys) drives a damped-spring rail (`k = 95, damp = 15.5`, rubber-band overscroll `0.34`, auto-sleep at `0fps`) whose horizontal acceleration excites pendulum hook sway (`swing = clamp(-ax * 0.0028, -11°, +11°)` around `transform-origin: 50% 2%`).
  - Hovering any hanging piece smoothly executes a 3D `rotateY(0deg → 180deg)` front-to-back spin (`backface-visibility: hidden`, ZERO `backdrop-filter` inside the 3D container!) showing the real back photograph right on the rack.
- **Zero-Modal In-Place Showroom Morph (`Click to discover`):**
  - Clicking a garment NEVER cuts to a boxed modal — instead, a dormant `z-index: 90` 8-column vertical architectural curtain wipe (`540ms`) sweeps across the viewport while the **entire showroom room morphs in-place around the same steel rod**: sibling garments disperse smoothly off left/right edges (`±85vw`), the selected piece glides to left-center (`x ≈ 30%`, `scale(1.25–1.34)`), the wall transforms into that garment's bespoke color, architectural pattern (velvet ribs, blueprint crosshairs, vertical resort stripes), and giant watermark (`RIVIERA`, `THORNFIELD`, `VERDE`), and a right-side editorial panel glides in with Front/Back drag-spin, size picker, live Bag Drawer, and `‹ Prev / Next ›` direct rod navigation.

### Elliptical 2.5D Conveyor Stage & Scroll-Linked Assembly
- Project $N$ upright ceramic plates along `(rx, ry)` using `theta = angle - i * (2π / N)`, `depth = (sin(theta) + 1) / 2`, `scale = 0.56 + 0.44 * depth` with `translate3d` only (zero fake-3D photo skew, zero `width`/`height` reflows in `rAF`).
- Pair drag inertia + snap, interactive chopstick lift, scroll-linked + manually scrubbed 5-layer assembly, and curved Bézier ingredient flight bursts when building custom rolls.

---

## 2. 240 Hz Rigid-Body Falling Password Auth Pattern

An interactive login card where masked password dots behave as physical rigid bodies inside the card bounds:

### Physics Constants & Simulation Contract
- **Geometry:** Dot diameter `DOT = 9px` (`r = 4.5px`), horizontal stride `STRIDE = 14px`, left padding `PAD = 12px`, card corner radius `CORNER_R = 15px`.
- **Fixed-Timestep Integrator:** `DT = 1 / 240` s (`240 Hz` deterministic substeps), clamped frame delta `<= 0.05s`, `gravity = 2700 * gScale` (`px/s²`), restitution `e = clamp(bounce, 0, 0.9)` (`0.4` default).
- **Zero-Reflow Cached Geometry:** Measure card bounds, input field rect, and `[data-solid]` obstacle rects (`Submit`, OAuth buttons) **strictly on `ResizeObserver` and right before `drop()`/`join()`** — NEVER call `getBoundingClientRect()` inside `requestAnimationFrame`.
- **Four Collision Solvers:**
  1. **Card Walls & Bottom Floor:** Clamp `[r, w - r]` horizontally and `h - r` vertically; floor rolling friction `200 px/s²`.
  2. **Bottom Rounded Card Corners:** Circular arc containment at `(CORNER_R, h - CORNER_R)` and `(w - CORNER_R, h - CORNER_R)`.
  3. **Rounded-Rect `[data-solid]` Obstacles:** Closest-point collision on inset core rect (`inset = 8px`), normal impulse when `dist < 8 + r`, and top-edge rolling friction `24 px/s²`.
  4. **Circle-vs-Circle Dot Stacking:** Pairwise separation (`dist < DOT`) with restitution `(1 + e) / 2`.
- **Cursor Flick Impulse & State Choreography:** Sweeping cursor within `r + 10px` of a resting dot imparts velocity impulse (`<= 620 px/s`) and wakes `rAF`. Typing peeks each character for `550ms`; wrong password shakes card `[0, -7, 7, -6, 6, 0]` and drops dots right-to-left (`delay = 0.27 + (maxSlot - slot) * 0.026`); correct password gathers dots to center and stroke-draws an emerald checkmark (`d="M3.5 8.5l3 3 6-7"`). Auto-sleeps `rAF` at `0fps` once resting (`< 24 px/s` for `250ms`) and honors `prefers-reduced-motion: reduce`.
