# Editorial Books, Pens & Stationery Blueprints (`21st.dev Production Patterns`)

Deep architectural blueprints synthesized from 17 production book, shelf, page-flip, pen, ink, annotation, and stationery systems (`@starc007/beui-bookshelf`, `@ncdai/chanhdai-bookshelf`, `@kokonutd/kokonut-page-flip`, `@dhxwhy/flipbook-scroll-gallery`, `@aloksivastava1025/3-d-book-carousel-reading-mode`, `@shugar/book`, `@kedhareswer/signature-pen-footer`, `@kedhareswer/journal-spread-carousel`, `@iamtoribryan/annotated-text`, `@emiralbayrak038/tear-off-calendar`, `@ncdai/apple-hello-effect`, `@wrapcoders/product-hover-showcase`).

---

## 1. Interactive 3D Bookshelf & Pull-Out Book Geometry

### A. Slot Displacement & Pull-Out Camera (`@starc007/beui-bookshelf`)
- Compute slot X-coordinates in pure math via `layoutShelf(books, activeIndex, coverWidth, gap=3, openGap=16)`:
  - Inactive books occupy `book.thickness` (typically `38px–54px`) + `gap`.
  - Active book expands to `coverWidth = Math.round(height * 0.68)` + `openGap` on both sides, pushing neighbors outward along X without layout thrashing.
- Keyboard + ARIA invariants:
  - Support `ArrowLeft` / `ArrowRight` navigation across books and `Escape` to return the active book to its spine slot.
  - Pair visual pull-out with `aria-expanded` on book buttons. **NEVER trigger audio on book-spine hover (`pointerenter`) and NEVER synthesize fake `createOscillator` bloops or raw `Math.random()` white-noise page-flip static!** Keep hovering 100% silent, and for intentional pull/shelve/page-turn commits use real onset-trimmed multi-take CC0 microphone foley (`AudioBuffer`, `>= 55ms` anti-stack cooldown, `±3–5%` playbackRate variance, quiet gain, explicit mute toggle).

### B. Spine-to-Cover 3D Hinge & Hardcover Box (`@ncdai/chanhdai-bookshelf`, `@shugar/book`, `@aloksivastava1025`)
- **Two-face shelf hinge:** Place `<div class="book-spine">` (`inset: 0`, `writing-mode: vertical-rl` serif title, darken overlay when open) and `<div class="book-cover">` (`left: 100%; transform-origin: left center; transform: rotateY(90deg); inert` when closed). Clicking/activating pivots the parent `rotateY(-90deg)` + `translateY(-10px)` smoothly (`cubic-bezier(0.22, 1, 0.36, 1)`).
- **Hardcover book bind & page edges:**
  - Proportions `aspect-ratio: 49 / 60` inside `perspective: 900px` with `transform-style: preserve-3d`.
  - Add an `8.2%` spine crease overlay (`mix-blend-overlay`) along the left edge so covers read as bound cloth/board rather than flat cards.
  - Render exposed fore-edge/top page thickness using non-axis subtle gradients (avoid `repeating-linear-gradient(90deg|0deg|to right|to bottom)` which triggers Chromium grid-slop audits; use multi-stop `linear-gradient(92deg, ...)` or fine border stacks).

---

## 2. Analytical Page-Flip Curl & Double-Page Spreads

### A. Half-Plane Sutherland-Hodgman Paper Curl (`@kokonutd/kokonut-page-flip`)
Instead of unstable CSS 3D z-fighting when turning book corners, compute exact crisp paper flaps mathematically per pointer frame:
1. Clamp dragged point $P$ within $2 \times \text{pageWidth}$ of corner $C$ so the spine binding never detaches.
2. Compute unit fold normal $\hat{n} = \text{normalize}(P - C)$ and bisector point $M = \frac{1}{2}(C + P)$.
3. Clip the page rectangle against half-plane $(X - M)\cdot \hat{n} \ge 0$ (`front` visible sheet) and $(X - M)\cdot \hat{n} \le 0$ (`flap` underside) via 4-edge Sutherland-Hodgman clipping -> emit CSS `polygon(...)` on `clip-path`.
4. Reflect the underside flap across the fold crease with a single GPU `transform: matrix(...)` Householder reflection:
   $$m_a = 1 - 2n_x^2, \quad m_b = -2n_x n_y, \quad m_d = 1 - 2n_y^2, \quad t_x = 2(M\cdot\hat{n})n_x, \quad t_y = 2(M\cdot\hat{n})n_y$$
5. Modulate crease gutter shadow opacity smoothly from curl progress `Math.min(1, dist / (2 * pageWidth))`.

### B. Double-Page Journal Spreads (`@kedhareswer/journal-spread-carousel`, `@dhxwhy/flipbook-scroll-gallery`)
- Render left & right facing pages inside a subtle center spine crease shadow (`linear-gradient(90deg, transparent, oklch(...) 50%, transparent)`).
- Layer tactile ephemera at explicit micro-rotations (`-7deg` to `+7deg`): masking-taped Polaroid frames (`caption` handwriting label), ink note scraps (`rotate(-2deg)`), and warm archival paper ground (`oklch(0.97 0.012 85)`).

---

## 3. Fountain Pens, Live Ink Calligraphy & Organic Annotations

### A. Tangent-Tracking Pen & Wet Ink (`@kedhareswer/signature-pen-footer`)
- Render cursive strokes twice inside `<svg>`:
  1. **Wet-ink bleed underlay:** thicker path (`stroke-width: 18`, `opacity: 0.2`) using internal SVG `<filter><feGaussianBlur stdDeviation="2.2"/></filter>` (note: internal SVG `filter=` is GPU-safe; NEVER use CSS `backdrop-filter: url(#...)`).
  2. **Crisp fountain nib stroke:** thinner path (`stroke-width: 9`, `pathLength="1000"`, `stroke-dasharray: 1000 1000`, animated `stroke-dashoffset: 1000 -> 0`).
- Sample `path.getPointAtLength(s)` and `getPointAtLength(s + 1.5)` to derive instantaneous nib position $(x, y)$ and tangent angle $\theta = \text{atan2}(\Delta y, \Delta x)$ (`<= 45` lines, **zero** DOM geometry reads during active loop).
- Transform the multi-layer vector fountain pen (metallic barrel gradient + specular highlight strip + tapered grip cone + slit nib) onto $(x, y, \theta)$, while offsetting a soft detached shadow group proportionally to pen `lift`:
  - `shadowTranslate = (x + lift * 90 * 0.62, y + lift * 90 * 0.95)`, opacity `max(0.25, 1 - lift * 0.16)`.
- Always include an explicit **"Sign again"** replay button and ink selector (Obsidian / Cobalt / Sepia) + `prefers-reduced-motion` instant completed state.

### B. Inline SVG Highlighter, Circle & Underline Strokes (`@iamtoribryan/annotated-text`)
- Wrap target inline phrases in `position: relative; display: inline-block` with `<svg aria-hidden="true" class="at-svg" width=... height=...>`:
  - `highlight`: thick translucent quadratic sweep behind text (`z-index: -1`, `stroke-linecap: butt`).
  - `underline` / `double` / `wavy` / `circle` / `strike`: organic quad-Bezier strokes (`pathLength="1"`, animated `stroke-dashoffset: 1 -> 0` on intersection or hover/toggle) — never sterile straight HTML `border-bottom` or `<u>` borders when illustrating handwritten notes or book excerpts.

---

## 4. Stationery Products, Interactive 3D Pen Cases & Tear-Off Paper Pads

### A. Interactive 3D Acrylic Pen Case & Pull-Out Pen Rack (Bookshelf Kinematics for Pens)
Apply the same physical pull-out kinematics used in 3D bookshelves to stationery & pen storefronts (e.g., Iraqi & international stationery markets: **Deli Delight G118 0.5mm Gel**, **Xiangda No.508 Dual-Tip Watercolor**, **Uni-ball Eye UB-157 / Signo UM-151**, **Staedtler Triplus Fineliner 334**, **Pilot G-2**, **Stabilo Boss**, **Sakura Pigma Micron**, **Faber-Castell Grip 2011**, **Goldex / FUTAER**):
- **Frosted Acrylic Display Tray:** Stand `8–12` pens upright side-by-side inside a clear beveled acrylic case (`backdrop-filter: blur(8px)`, crisp top rim highlight, subtle inner shadow floor).
- **3D Pull-Out & Cap-Pop Inspection:** Hover lifts a pen (`translate3d(0, -18px, 16px)`); clicking or pressing `ArrowLeft`/`ArrowRight` slides the pen upward & forward, unsheathes its cap smoothly (`translateY(-28px) rotate(-14deg)`) to expose its true tip geometry (`0.38mm` micro-needle, `0.5mm` gel cone, `brush` felt tip, or `4mm` chisel highlighter), plays a subtle WebAudio plastic cap click, and reveals real brand/tip/pack metadata.
- **Live Paper Swatch Test Pad:** Pair the 3D case with an interactive HTML5 `<canvas>` paper swatch strip locked to the selected pen's true stroke width, opacity (`0.42` for highlighters, `0.95` for archival pigment), and ink color so shoppers can actually test-draw with every pen before adding to cart.

### B. Realistic WebAudio Page-Turn & Pen Foley
- **Cotton Page-Turn Rustle:** Generate a `190ms` white-noise buffer routed through a sweeping `BiquadFilterNode` (`bandpass`, `1450 Hz -> 520 Hz`, `Q=1.6`) + low settling thump (`110 Hz -> 55 Hz` triangle) gated behind user interaction with an explicit `Sound: On / Off` toggle.
- **Arabic Literary Editions (`dir="rtl"`):** When presenting Arabic books (e.g., *الجريمة والعقاب — فيودور دوستويفسكي*), enforce `dir="rtl" lang="ar"`, `letter-spacing: 0`, generous `line-height: 1.85`, literary Arabic serif (`Amiri` / `IBM Plex Sans Arabic`), and natural right-to-left page progression.

### C. Tear-Off Paper Desk Calendar & Studio Storefront Cards (`@emiralbayrak038`, `@wrapcoders`)
- **Two-Column Tear-Off Pad:** Left vibrant color pillar (`84px–136px` giant day numeral, weekday, interactive `"Pinned notes"` list) + right full `6×7` monthly paper grid, `4` stacked rotated under-sheets (`translate(i * 1.9px, i * 3px) rotate(±0.18deg)`), `3` serrated `clip-path: polygon(...)` tear stubs, sticky-note color pins, and animated falling page tear.
- **Physical Product Showcase Cards:** Always pair high-resolution studio product photography (`aspect-ratio: 16/9`, upper-left `145°` key light, grounded shadow — zero flat SVG cartoons!) with live variant chips (`EF / F / M`, `Dot / Grid / Blank`, `12 Colors`). Write every paper, cloth, leather, brass, and ink token in `oklch(...)` / `color-mix(in oklch, ...)` (zero `#hex`/`rgba()` in CSS).
- **Zero Native Scrollbars on 3D Shelves & Pen Cases:** Never expose raw OS horizontal scrollbars (`overflow-x: auto`) above a wooden bookshelf plank or acrylic pen lip. Instead use `overflow: hidden` + soft edge alpha masks (`mask-image: linear-gradient(90deg, transparent, #000 20px, #000 calc(100% - 20px), transparent)`), auto-center the active volume via `translate3d(...)` (`440ms cubic-bezier(0.16, 1, 0.3, 1)`), and support pointer drag-to-pan with rubber-band overscroll (`* 0.28`), horizontal trackpad wheel pan, and `<` / `>` / keyboard arrow stepping.
- **Zero-Flash Persistent 3D Double-Sided Book Leaves (LTR & Arabic RTL):** Never implement page turns by replacing `innerHTML` at the end of a curl animation (causes a visible flash/flicker). Mount persistent 3D leaves (`transform-style: preserve-3d; backface-visibility: hidden`) with both front and back (`rotateY(180deg)`) faces in the DOM, driven by a 2-substep damped spring (`k = 210, d = 22`) with hover corner-peek (`±7.5%`), 1:1 pointer drag (`acos`), dynamic cast/fold shadows (`sin(p * PI)`), and WebAudio cotton-paper rustle foley. For **Arabic RTL** editions (e.g. *فيودور دوستويفسكي — الجريمة والعقاب* in `Amiri` + `IBM Plex Sans Arabic`, `letter-spacing: 0`), hinge leaves on the center spine (`left: 0; width: 50%; transform-origin: 100% 50%`) so turning forward swings the left page from `0deg` to `+180deg` onto the right side naturally.
