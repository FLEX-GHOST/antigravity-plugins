# Corbel Sales Analytics Dashboard Architecture (`@codeandchill`, MIT · REA Verified)

Reverse-engineered design-system and component architecture from [`corbel-sales-dashboard`](https://21st.dev/@codeandchill/components/corbel-sales-dashboard) (MIT License) for building tactile, multi-palette SaaS & e-commerce analytics dashboards with zero AI slop.

---

## 1. Multi-Palette Semantic Token Engine (`4` Palettes × Light/Dark)

Corbel decouples layout geometry from color mood via scoped `--cb-*` custom properties driven by `data-palette="ocean | mono | pastel | sage"` and `data-theme="light | dark"`.

### Core Architectural Patterns
1. **3-Tier Frosted Glass + Crisp Rim Hierarchy:**
   - `--cb-glass` (panel base), `--cb-glass-2` (interactive controls/inputs), `--cb-glass-3` (hover/elevated controls), `--cb-rim` (inner `1px` specular inset ring `inset 0 0 0 1px var(--cb-rim)`), and `--cb-float` (solid popover/dropdown cards).
2. **Directional Top-Edge Inset Shadow (Single-Key-Light Elevation):**
   ```css
   --cb-shadow: 0 1px 0 rgba(255, 255, 255, 0.7) inset, 0 24px 48px -30px rgba(28, 60, 82, 0.3);
   --cb-shadow-lift: 0 1px 2px rgba(20, 32, 42, 0.05), 0 14px 30px -16px rgba(28, 60, 82, 0.3);
   --cb-shadow-pop: 0 24px 60px -18px rgba(20, 40, 56, 0.34), 0 2px 6px rgba(20, 40, 56, 0.08);
   ```
3. **Single Saturation Multiplier (`--cb-sat`) for Dynamic Avatars & Thumbnails:**
   - Set `--cb-sat: 1` on chromatic palettes (`ocean`, `pastel`, `sage`) and `--cb-sat: 0` on `mono`.
   - Every avatar/thumbnail computes `background: hsl(var(--h) calc(62% * var(--cb-sat)) 88%); color: hsl(var(--h) calc(45% * var(--cb-sat)) 24%);` — switching to monochrome automatically desaturates all user avatars and thumbnails with zero extra selectors.
4. **Local Token Re-Pointing for Colored Accent Tiles (`.cb-tile` / `.cb-ocean`):**
   - Instead of writing color overrides on nested headings, charts, or badges inside a highlighted KPI tile, re-point `--cb-text`, `--cb-muted`, `--cb-well`, `--cb-line`, `--cb-up`, `--cb-down`, and `--cb-c1..c4` directly on the tile class. Every child component stays palette-agnostic and contrast-safe.
5. **5-Step Heatmap & Diagonal Forecast Hatch Tokens:**
   - Sequential intensity ramp `--cb-heat-0` through `--cb-heat-4` for 7×24 visit heatmaps.
   - Forecast bars distinguish projected data from actuals via diagonal hatch (`repeating-linear-gradient(-45deg, var(--cb-hatch) 0 2px, transparent 2px 7px)`) + dashed outline (`.cb-hatch-fc`).

### Verified 4-Palette Light/Dark Anchors
| Palette | Light BG / Text / Primary | Dark BG / Text / Primary | Heatmap High (`--cb-heat-4`) |
| :--- | :--- | :--- | :--- |
| **`pastel` (default)** | `#e6ecef` / `#14202a` / `#2a6f9a` | `#0c1216` / `#e8eef1` / `#79b6e3` | `#2a6f9a` (L) · `#8ec3ea` (D) |
| **`mono`** | `#efefed` / `#121212` / `#121212` (`--cb-sat: 0`) | `#0b0b0b` / `#ededeb` / `#ededeb` | `#121212` (L) · `#ededeb` (D) |
| **`ocean`** | `#e4ebf0` / `#14202a` / `#173f5f` | `#0a1118` / `#e8eef1` / `#79b6e3` | `#2a6f9a` (L) · `#8ec3ea` (D) |
| **`sage`** | `#e9ebe4` / `#14202a` / `#2f6b4f` | `#0c120f` / `#e8eef1` / `#8fd1ad` | `#2f6b4f` (L) · `#8fd1ad` (D) |

---

## 2. Signature Analytics Components & Micro-Interactions

1. **`Odometer` Rolling Tabular Digits:**
   - Render each numeric character inside `inline-block h-[1.3em] w-[0.6em] overflow-hidden text-center` with a vertical `0..9` strip animating `translateY(-digit * 1.3em)` over `0.9s` ease-out and `font-variant-numeric: tabular-nums`. Keep an accessible `sr-only` static number alongside `aria-hidden="true"` animated reels.
2. **Semicircular Sales Goal `Gauge`:**
   - Rounded SVG arc (`strokeWidth: 16`, `strokeLinecap: "round"`) animated via `pathLength`, paired with a dual-circle live indicator knob (`r=10` surface fill + `3px` primary stroke + `r=4` solid primary dot), centered `34px` `-0.035em` tracked score, and inline `.cb-delta` pill badge.
3. **Dual-Channel `RevenueChart` (Online vs In-Store + Forecast):**
   - Segmented scope switcher (`All` / `Online` / `In-store`), hatched forecast bars for future months, high-contrast inverted floating tooltip (`.cb-tip` using `--cb-pill` / `--cb-on-pill`) displaying animated revenue, orders count, and YoY delta (`is-up` / `is-down`), plus an `aria-live="polite"` `sr-only` readout for keyboard/screen-reader parity.
4. **7×24 Visit `Heatmap` with Single Gliding Tooltip:**
   - Staggered column entrance (`delay: 0.1 + col * 0.06`), 5 discrete `--cb-heat-0..4` levels, and ONE single floating tooltip element whose `x`/`y` coordinates glide across hovered cells (`0.35s cubic-bezier(0.22, 1, 0.36, 1)`) instead of mounting/unmounting tooltips per cell.
5. **KPI Tile Micro-Visualizations (`KpiTile`):**
   - Pair headline metrics with compact inline micro-charts: `MiniBars`, `Spark` (sparkline), `MiniRing` (radial share), and `Equaliser` (live channel balance).
6. **Responsive Navigation Dock (`Desktop Rail → Mobile Bottom Dock + MoreSheet`):**
   - Desktop (`>=1024px`): vertical pill dock with `44×44px` circular `.cb-dock-btn` items, right-edge active dot indicator (`5px`), and side hover/focus tooltip (`.cb-tipr`).
   - Mobile (`<1024px`): bottom navigation bar moving active dots under icons, hiding hover tooltips, and routing secondary views into an accessible slide-up `MoreSheet` (`aria-current="page"`, `44px` row height) and `OrderSheet` detail drawer.
7. **Live Settings + `MutationObserver` Dark-Mode Sync (`usePageDark`):**
   - Live `PalettePicker` renders a `2×2` 4-swatch preview square (`32×32px`, `rounded-[10px]`) per palette with an animated check badge. Synchronize with host page `.dark` class mutations cleanly via `MutationObserver({ attributes: true, attributeFilter: ["class"] })`.

---

## 3. 60/120fps Chromium Hardening Notes

- Enforce `@media (prefers-reduced-motion: reduce)` to freeze ambient drift and ping rings (`animation: none`).
- Never stack `backdrop-filter: blur(...)` over continuously moving blurred background meshes on full-width fixed headers; use translucent high-opacity satin fills (`--cb-glass-2` / `--cb-glass-3`) + crisp `1px` `--cb-rim` inset borders to stay locked at `60/120fps`.
- Disable view-transition cross-fade flicker on theme switches with `::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }`.
