# Editorial Books, Pens & Stationery Blueprints (`REA-Verified 21st.dev Patterns`)

Deep architectural blueprints extracted via `rea_rea` from 17 production book, shelf, page-flip, pen, ink, annotation, and stationery bundles (`@starc007/beui-bookshelf`, `@ncdai/chanhdai-bookshelf`, `@kokonutd/kokonut-page-flip`, `@dhxwhy/flipbook-scroll-gallery`, `@aloksivastava1025/3-d-book-carousel-reading-mode`, `@shugar/book`, `@kedhareswer/signature-pen-footer`, `@kedhareswer/journal-spread-carousel`, `@iamtoribryan/annotated-text`, `@emiralbayrak038/tear-off-calendar`, `@ncdai/apple-hello-effect`, `@wrapcoders/product-hover-showcase`).

---

## 1. Interactive 3D Bookshelf & Pull-Out Book Geometry

### A. Slot Displacement & Pull-Out Camera (`@starc007/beui-bookshelf`)
- Compute slot X-coordinates in pure math via `layoutShelf(books, activeIndex, coverWidth, gap=3, openGap=16)`:
  - Inactive books occupy `book.thickness` (typically `38px–54px`) + `gap`.
  - Active book expands to `coverWidth = Math.round(height * 0.68)` + `openGap` on both sides, pushing neighbors outward along X without layout thrashing.
- Keyboard + ARIA invariants:
  - Support `ArrowLeft` / `ArrowRight` navigation across books and `Escape` to return the active book to its spine slot.
  - Pair visual pull-out with `aria-expanded` on book buttons and optional user-gated WebAudio strike synthesis (wood + paper thud only after user gesture).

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

## 4. Stationery Products & Tear-Off Paper Pads (`@emiralbayrak038`, `@wrapcoders`)
- **Stacked Under-Sheets & Perforated Tear Stub:** Layer `3–4` offset backing sheets (`translate(i * 1.9px, i * 3px) rotate(±0.18deg)`), jagged top perforated stub (`clip-path: polygon(...)`), and interactive `Tear page` / `Restore` spring exit plus clickable colored sticky-note pins.
- **Physical Product Showcase Cards (Books, Fountain Pens, Notebooks, Highlighters):**
  - Present clean paper/stone studio contrast (`oklch(0.975 0.008 85)` warm cotton rag OR deep espresso leather `oklch(0.18 0.015 55)` — WCAG `>= 4.5:1`), variant swatches (nib size `EF / F / M`, ink color, cover cloth), multi-angle hover tilt + subtle floor contact shadow (strictly no neon halos or generic 3-icon feature cards).
  - Strictly ban `#hex` and `rgba()` in `.css` tokens — write every paper, cloth, leather, brass nib, and ink color in `oklch(...)` or `color-mix(in oklch, ...)`.
