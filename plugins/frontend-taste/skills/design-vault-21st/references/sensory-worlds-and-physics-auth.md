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
  2. **True Separated Cutout + Bottle-Free Backdrop Pipeline (Luxury Haute Parfumerie Worlds):**
     - **STRICTLY BAN rendering giant watermarks (`z-index: 1`) OR thick Canvas2D ribbon stripes (`z-index: 2`) ON TOP OF an opaque studio bottle image (`z-index: 0`)!** Watermark letters stamped across a perfume bottle's crystal glass and opaque stripes cutting across the label immediately ruin luxury polish.
     - Always split each world into TWO pixel-clean layers: (a) a **bottle-free seamless atmospheric backdrop** (`*-bg.webp`, subject inpainted & heavily Gaussian-blurred so zero ghost silhouette remains), and (b) a **neural RGBA foreground cutout** (`*-bottle.webp`, `ISNet` + `alpha_matting=True`, stray shadow specks stripped via connected-components filtering).
     - Lock strict 5-plane z-order: `z-index: 0` dual-buffered `bgPrev`/`bgCurr` backdrops → `z-index: 1` behind-bottle giant watermark (`cqi` container-proportioned) → `z-index: 2` calm atmospheric Canvas2D (soft Gaussian sunbeams, sparse outer-wing particles with **live cursor repulsion** within `145px`, ZERO opaque strokes over glass!) → `z-index: 3` dual-buffered `bottlePrev`/`bottleCurr` RGBA cutouts → `z-index: 5` frameless minimal 3-column editorial HUD.

### Meaningful Dispersive World Transitions, Calm Restraint & Bilingual Arabic RTL Craft
- **Ban Meaningless Flat Paint Blobs on World Switch:** Never slap an opaque full-screen color blob over the screen to hide an abrupt `img.src` swap. Instead, choreograph a **physical 4-part simultaneous transition (`540–780ms`, pure compositor `transform` + `opacity` ONLY — zero `filter: blur` pop!):**
  1. **Radial Botanical Repulsion (`disperse()`):** At `t = 0`, burst `28` outgoing world botanicals/embers/droplets radially outward from the bottle center (`angle = 0..2π`, directional drift bias, air-drag `0.945`) plus a feather-soft translucent mist bloom (`peak alpha <= 0.28`, strictly behind the glass!).
  2. **Simultaneous Dual-Flacon Cross-Glide:** `bottlePrev` glides & scales out (`±135px`, `scale(0.84)`, `rotate(±6deg)`, `opacity: 1 → 0`) while `bottleCurr` simultaneously glides in from the opposite wing (`∓135px → 0`, `scale(0.88 → 1)`, `opacity: 0 → 1`) with preloaded neighbor textures for `0ms` decode latency.
  3. **Dual-Buffer Backdrop Cross-Dissolve:** `bgCurr` cross-fades cleanly over `bgPrev` while the behind-bottle watermark drifts gently into place.
  4. **Ordered Staggered Editorial Reveal:** Start-column typography elements cascade in (`45ms` steps) and olfactory `2px` hairline bars unfold cleanly (`scaleX(0 → pct)`, `transform-origin: right center` in RTL).
- **Frameless Restraint ("Zero Clutter" Rule):** Keep luxury hero HUDs genuinely uncluttered — NO bordered glass boxes around desktop left/right columns, NO rows of bordered oval tag pills (use clean inline dot-separated notes), NO duplicate CTA buttons, and replace crowded multi-label bottom nav bars with an airy minimal dot pager (`‹  • • • • • • • •  ›` with active pill elongation and RTL-mirrored chevron SVGs). Place detailed telemetry (`Sillage` / `Longevity`) cleanly in the below-the-fold olfactory pyramid section.
- **Bilingual Arabic-First Luxury Perfumery Typography (`dir="rtl"` ↔ `dir="ltr"`):** Pair `Amiri` (calligraphic serif, **`line-height: 1.48–1.55` + `padding-block: 0.08em 0.14em`** — NEVER copy Latin `line-height: 1.04` or `أ` will stab into eyebrows above and `خ`/`ج`/`ع` descenders will collide with subtitles below!) + `IBM Plex Sans Arabic` (`line-height: 1.68–1.8`, strict `html[lang="ar"] * { letter-spacing: 0; }`, **zero `font-style: italic` on Arabic**) with `Cormorant Garamond` + `Outfit` for English (`html[lang="en"]` keeps tight `1.06` heading line-height & italic poetic subtitles), using CSS logical properties (`inset-inline`, `text-align: end`, `transform-origin` flip, `<bdi dir="ltr">` for numeric ratios like `04 / 08`) and authentic regional formats (`تولة ١٢ مل` / `٥٠ مل` / `١٠٠ مل`).
- **Beverage Liquid Splash Curtain (`620–680ms` lock):** For daylight café / beverage clubs, keep the dormant `z-index: 80` Canvas2D 3-layer undulating fluid wave + glossy foam ribbon + 28 ballistic droplets surging across the viewport and receding as the incoming floating cutout cup springs in (`cubic-bezier(0.22, 1, 0.36, 1)`).

- **Zero-Clipping Container-Proportional Background Watermarks (`cqi` Law):** Never hardcode static `rem` font-sizes (`3.1rem`) or oversized `vw` sizes (`16.5vw`) on `white-space: nowrap` background watermarks inside cards or hero containers — wide extended display fonts (`Syne` `~0.95em/glyph`, `Plus Jakarta Sans` `~0.79em/glyph`, `Cormorant` `~0.68em/glyph`) will clip letters off the container edges! Always set `container-type: inline-size;` on the watermark parent, add `padding-inline: 3cqi;`, and size with `font-size: clamp(min, (94 / (maxChars * (glyphAdvance + letterSpacing)))cqi, max)` so the longest word in the dataset fits 100% inside every card and every viewport (`390px`–`1440px+`) without clipping a single letter.

### Interactive Showroom Fashion Rack & In-Place World Morph (`THEORY` Pattern)
- **Continuous Full-Width Steel Rod & Rod-Normalized Garment Cutouts:**
  - Every hanging garment uses neural RGBA cutouts (`ISNet` + `alpha_matting=True`) for BOTH **Front** and **Back** views, normalized to identical dimensions (`645×1000`) and identical top hook anchor (`TARGET_TOP = 18px`) centered on the hook X-axis so every hanger rests on the exact same steel wire and spins cleanly without wobble.
- **Drag Inertia + Pendulum Sway + Zero-Bleed 3D Hover Front-to-Back Spin:**
  - Dragging horizontally (or scrolling/arrow keys) drives a damped-spring rail (`k = 95, damp = 15.5`, rubber-band overscroll `0.34`, auto-sleep at `0fps`) whose horizontal acceleration excites pendulum hook sway (`swing = clamp(-ax * 0.0028, -11°, +11°)` around `transform-origin: 50% 2%`).
  - Hovering any hanging piece smoothly executes a 3D `rotateY(0deg → 180deg)` front-to-back spin. **STRICTLY BAN `filter: drop-shadow(...)` or `backdrop-filter` on `backface-visibility: hidden` faces inside `transform-style: preserve-3d`!** In Chromium/Blink, CSS `filter` on a 3D face flattens its stacking context and causes the front garment's sleeves, collar, and hanger to bleed through behind the `rotateY(180deg)` back photo ("double sleeves" artifact). Always keep both `.front` (`rotateY(0deg) translateZ(1px)`) and `.back` (`rotateY(180deg) translateZ(1px)`) completely filter-free.
  - **Zero-Vanish 1:1 3D Drag-Spin Law (NEVER Desync CSS `transition` vs Face Visibility & NEVER Collapse to a 1px `90°` Razor Line!):**
    - Leaving CSS `transition: transform 640ms` enabled during interactive `pointermove` drag while toggling face visibility from `Math.cos(deg) < 0` causes both faces to disappear simultaneously whenever the target angle crosses `90°` ahead of the lagging CSS transition! Always disable CSS transition (`data-spin="js" { transition: none; }`) in detail drag mode and drive the exact visual angle synchronously via a damped `rAF` spin spring (`stiffness = 190, damping = 24`, auto-sleeping at `0fps`).
    - Never let a flat 2D card collapse to `cos(90°) = 0px` (a vanishing 1-pixel vertical line): cross-blend a real pixel-aligned `sideImg` profile (`|sin θ|` facing left/right) across the `70°–110°` edge band (`faceOp = clamp((|cos| - 0.14) / 0.30)`, `sideOp = clamp(1 - (|cos| - 0.08) / 0.36)`), or clamp 2-angle garments to a minimum cloth-thickness projection (`|cos| >= 0.24`, `76°`).
- **Zero-Modal In-Place Showroom Morph & Real Functional `XS–XL` Sizing:**
  - Clicking a garment NEVER cuts to a boxed modal — instead, a dormant `z-index: 90` 8-column vertical architectural curtain wipe (`540ms`) sweeps across the viewport while the **entire showroom room morphs in-place around the same steel rod**: sibling garments disperse smoothly off left/right edges (`±85vw`), the selected piece glides to left-center (`x ≈ 27%`, `scale(1.1–1.2)`), the wall transforms into that garment's bespoke color and giant watermark (`RIVIERA`, `THORNFIELD`, `VERDE`), and a right-side editorial panel glides in with Front/Back drag-spin and `‹ Prev / Next ›` direct rod navigation.
  - **Ban Cosmetic/Fake Size Pills (`XS–XL`):** Clicking `XS / S / M / L / XL` MUST drive real physical & data feedback: (1) live physical garment scaling on the hanger (`XS: 0.90×0.92` → `XL: 1.11×1.08` anchored at `50% 4%`); (2) real per-garment tailoring measurements (`Chest`, `Length`, `Shoulder`, `Sleeve`) with live `cm / in` unit conversion and height/weight fit guidance; (3) real per-size inventory counts decremented/restored live by `− / +` bag line-item steppers (disabling Add when size stock reaches `0`).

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
