---
name: svg-icon-generator
description: >-
  Production SVG UI icon design, geometry construction, accessibility, RTL
  mirroring, and SVGO optimization grounded in official Lucide (24x24, 2px
  stroke) and SVGO preset-default specs. Use when designing custom inline UI
  icons, building icon sets, auditing SVG stroke/grid alignment, configuring
  SVGO pipelines, or creating accessible SVG icon components and sprites.
version: 2.0.0
license: MIT
---

# SVG UI Icon Generator & Optimization System

Design crisp, pixel-aligned, accessible UI icons that sit harmoniously beside Lucide, Tabler, Heroicons, and Phosphor — verified with an automated zero-dependency SVG icon linter.

## 1. Official 24x24 Geometric Icon Spec (Lucide Standard)

Verified against `lucide.dev/guide/design/icon-design-guide`:

| Rule | Exact Value / Requirement | Failure Mode When Violated |
| :--- | :--- | :--- |
| **Canvas (`viewBox`)** | `0 0 24 24` (strictly square) | Inconsistent scaling and baseline drift across sibling icons |
| **Safe Zone Padding** | Minimum **`1px`** on all 4 edges (active live area `2..22` including half-stroke) | Clipped outer strokes at `16px–24px` rasterization |
| **Stroke Width** | Uniform **`2px` centered stroke** (`stroke-width="2"`) | Uneven optical weight; never use inside/outside strokes |
| **Caps & Joins** | `stroke-linecap="round"` and `stroke-linejoin="round"` | Harsh miter spikes on acute angles |
| **Color Inheritance** | `stroke="currentColor"` and `fill="none"` (or `fill="currentColor"` for solid sets) | Breaks dark/light themes and CSS color utility tokens |
| **Corner Radii (90 deg)** | **`2px`** for shapes `>= 8px` wide/tall; **`1px`** for shapes `< 8px` | Looks stiff/boxy without rounding or blobby if over-rounded |
| **Diagonal 90 deg Corners** | **`2.41px`** (`1 + sqrt(2)`) to stay aligned to the integer grid | Half-pixel blur on rotated rectangles/chevrons |
| **Multi-Line Junctions** | Keep sharp where **`> 2` lines meet** | Rounded 3-way junctions form muddy bulbs at `16px` |
| **Minimum Element Gap** | **`>= 2px`** visual separation between distinct paths and inside shapes *(2px circle fit test)* | Gaps close up and turn solid black at `16px` |
| **Optical Weight Test** | Compare blurred against reference `circle` (`r=10` max) and `square` (`18x18` max, `rx=2`) | Dense icons read darker; thin icons read faded |
| **Optical Centering** | Center symmetric shapes geometrically; nudge asymmetric shapes (`play` triangle `+1px` right) | Triangular/directional icons look visually off-center |
| **Curve Economy** | Prefer `<circle>`, `<rect>`, `<line>`, `A` arcs, and minimal quadratic/aligned cubic Beziers | Lumpy curves, redundant anchors, bloated payloads |
| **Pixel-Grid Alignment** | Snap orthogonal paths, arc centers, and diagonals to integer coordinates (max `1–2` decimals) | Fuzzy edges on `1x` displays |
| **Base-Shape Reuse** | Keep base glyph geometry identical across variants (`bell`, `bell-off`, `bell-ring`) | Jarring visual jumps when toggling state icons |

### Cross-Library Reference Grids (Verified via `21st.dev/community/icons` — 17,579 icons / 2,111 animated)

| Library | Default `viewBox` | License | Geometry / Default Stroke | Style & Animated Support |
| :--- | :--- | :--- | :--- | :--- |
| **Phosphor** (`9,072`) | `0 0 256 256` | `MIT` | Fill paths (`Thin 0.75px`, `Light 1.125px`, `Regular 1.5px`, `Bold 2.25px`) | Multi-weight outline, `fill`, `duotone` |
| **Tabler** (`6,184`) | `0 0 24 24` | `MIT` | Stroke `2px` (`1–2.5` via `--icon-stroke`) | Clean dashboard outline & filled |
| **Hugeicons** (`5,065`) | `0 0 24 24` | `MIT` | Stroke `2px` (`1–2.5`) | Rounded modern SaaS (`206` animated) |
| **Remix Icon** (`3,188`) | `0 0 24 24` | `Apache-2.0` | **Fill-based** `currentColor` (no stroke slider) | Crisp `16–20px` optical balance (`line`/`fill`) |
| **Lucide** (`1,768`) | `0 0 24 24` | `ISC` | Stroke `2px` round/round (use `1.5` for refined headings) | Canonical `shadcn/ui` (`1,046` animated via AnimateIcons + Lucide Animated) |
| **Heroicons** (`1,288`) | `0 0 24 24` / `20` / `16` | `MIT` | Stroke `1.5px` / mini solid / micro solid | Multi-size optical cuts (`316` animated) |
| **Material Line (`line-md`)** (`1,218`) | `0 0 24 24` | `MIT` | Stroke `2px` (`stroke-dasharray` / `stroke-dashoffset`) | Pure SVG draw-in animated transitions |

> **Never mix two stroke families on one screen.** Unify dynamic stroke weight with `class="[&_*]:[stroke-width:var(--icon-stroke,1.75)]"`, preserve constant thickness at large sizes (`> 32px`) with `vector-effect="non-scaling-stroke"`, and drive lightweight hover-draw reveals via normalized `pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"`. For the full 11-set matrix and 38 semantic categories, see `design-vault-21st/references/icons-fonts-and-catalog.md`.

## 2. Canonical Inline SVG Template

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect width="18" height="18" x="3" y="3" rx="2"/>
  <path d="m9 12 2 2 4-4"/>
</svg>
```

## 3. Accessibility Rules (WCAG 2.2)

- **Decorative icons** (paired with visible button/link text): add `aria-hidden="true"` and `focusable="false"`. Never duplicate label text inside `<title>`.
- **Standalone meaningful icons** (icon-only button): put `aria-label="..."` on the `<button>` and keep `aria-hidden="true"` on the `<svg>`.
- **Standalone semantic graphic** (not inside a labeled button/link): add `role="img"` and `<title id="...">Descriptive name</title>` with `aria-labelledby="..."`.
- **Touch targets:** Icon can render at `16–20px`, while the enclosing interactive button must maintain an accessible target area (`>= 24x24` WCAG 2.2 AA minimum, `40–44px` recommended for touch).

## 4. RTL / Arabic Mirroring Rules

Flip with CSS `[dir="rtl"] .icon-directional { transform: scaleX(-1); }` (or Tailwind `rtl:scale-x-(-1)` / `rtl:rotate-180`):

- **Mirror in RTL:** Directional arrows (`arrow-left/right`, `chevron-left/right`), reply/forward, undo/redo, sidebar toggle, list bullets/indent, external-link, logout/exit doors, text-alignment icons, progress bars advancing along reading direction.
- **Do NOT mirror in RTL:** Checkmarks (`check`), clocks/history circular motion, media playback (`play`/`pause`/`rewind`/`fast-forward`), brand logos, search magnifying glass *(optional — usually unchanged)*, plus/minus/close, camera/phone/battery/lock, charts with numeric axes.

## 5. SVGO Optimization Standard (`svgo.dev/docs/preset-default`)

SVGO's `preset-default` runs 33 cleanup/minification plugins in sequence (`removeDoctype`, `removeXMLProcInst`, `removeComments`, `removeMetadata`, `removeEditorsNSData`, `cleanupAttrs`, `mergeStyles`, `inlineStyles`, `minifyStyles`, `cleanupIds`, `removeUselessDefs`, `cleanupNumericValues`, `convertColors`, `removeUnknownsAndDefaults`, `removeNonInheritableGroupAttrs`, `removeUselessStrokeAndFill`, `cleanupEnableBackground`, `removeHiddenElems`, `removeEmptyText`, `convertShapeToPath`, `convertEllipseToCircle`, `moveElemsAttrsToGroup`, `moveGroupAttrsToElems`, `collapseGroups`, `convertPathData`, `convertTransform`, `removeEmptyAttrs`, `removeEmptyContainers`, `removeUnusedNS`, `mergePaths`, `sortAttrs`, `sortDefsChildren`, `removeDesc`).

```bash
npx svgo --precision=1 --multipass icon.svg -o icon.min.svg
```

Safe `svgo.config.mjs` when preserving animated/referenced IDs or accessible `<title>` elements:

```js
export default {
  multipass: true,
  floatPrecision: 1,
  plugins: [
    {
      name: 'preset-default',
      params: {
        overrides: {
          cleanupIds: false,
          removeHiddenElems: false,
        },
      },
    },
  ],
};
```

- **Sprite Sheets (`<symbol>` + `<use href="#id">`):** Ideal for repeated static UI icons to cut DOM node count; avoid when per-path CSS animation or complex gradient `url(#id)` scoping is required (use inline SVG or unique IDs with `cleanupIds: false`).

## 6. Automated Validation

Before handing off any custom UI icon, run the bundled zero-dependency linter:

```bash
python scripts/icon_lint.py path/to/icon.svg
```

Checks enforced:
1. Valid XML with explicit square `viewBox` (warns if not `0 0 24 24` for standard UI sets).
2. Zero live `<text>`, embedded `<image>` rasters, `<script>`, or inline event handlers (`on*`).
3. Uniform stroke width, `round` caps/joins (for stroke icons), and `currentColor` inheritance.
4. No excessive floating-point precision (`> 2` decimal places).
5. Accessibility attribute hygiene (`aria-hidden="true"` or `role="img"` + `<title>`).
6. Approximate safe-zone boundary check on basic primitives (`rect`, `circle`, `line`, `ellipse`).

For full brand marks and 16px optical shelf testing, escalate to `logo-design`. For multi-box architecture/sequence diagrams, use `svg-diagram`.

## Absorbed Brand & Cloud SVG Catalog (`thesvg`)
- For real company, framework, or cloud architecture brand marks (7,600+ SVGs: AWS, Azure, GCP, SaaS brands), read [`references/absorbed/thesvg/GUIDE.md`](references/absorbed/thesvg/GUIDE.md).
