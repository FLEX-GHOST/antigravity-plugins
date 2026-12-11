---
name: svg-logo-designer
description: "Create production-grade SVG logos from design specs using deterministic geometric construction (circle tangents, G2 squircles, Cornu Euler splines, negative-space booleans, and optical weight balancing). Routes vector compilation and auditing through logo-design/scripts/geo_construct.py and svg_audit.py."
---

# SVG Logo Designer (Constructive Vector Engineering)

Design timeless, distinctive, trademark-ready brand marks in pure vector SVG. Never guess loose `<path>` Bézier coordinates in raw XML or slap angular polygon chunks onto rounded squares — construct every mark from an explicit modular grid, shared circle ratios (`1:2`, `1:√2`, `1:φ`), tangent-continuous curves ($G^1$ bitangents / $G^2$ squircles & Cornu spirals), and optical weight compensations compiled through `../logo-design/scripts/geo_construct.py`.

## Hard Quality Floor (Strict Bans)

- **BANNED Slop Patterns:** NEVER emit indigo/purple gradient badges (`#4F46E5 -> #7C3AED`), crude un-filleted polygon slabs (`3–5` straight-line polygons stacked inside a tile), fake white-blob knockouts (`<circle fill="#FFF">` on top of a colored shape instead of real `fill-rule="evenodd"` holes), live `<text>` tags in finished masters, CSS `<filter>` glows/drop-shadows, or un-inspected coordinate guesses.
- **Scale & Monochrome Survivability Law:** Every mark MUST read unmistakably at **`16×16` px** favicon scale in pure solid monochrome black before color or lockup variants are introduced. Gaps between adjacent shapes must be `>= viewBox / 28` so strokes never clog into mud at small pixel sizes.
- **No Unmerged Same-Color Seams:** Merge touching or intersecting silhouettes of the same ink color into a single clean `<path>` (`evenodd` holes or matching winding) or separate them with deliberate uniform negative channels (`>= viewBox / 24`).

## Mandatory Mathematical Workflow

### 1. Define Concept, Grid Unit & Proportion System
State ONE memorable visual gesture in 1–2 sentences, pick a canonical `viewBox="0 0 256 256"` canvas (`8%` safe inset margins, active zone `[20..236]`), choose one base module `u` (e.g., `u = 16` or `8`), and lock radii to a cohesive ratio family (`r, r/φ, r/φ²`, or Fibonacci `3:5:8`). Restrict diagonal cuts to one harmonious family (`30°/60°` OR `45°`) — never mix random off-angle lines (`32°` beside `45°`).

### 2. Construct With `geo_construct.py` Primitives (Zero Coordinate Hallucination)
Compile clean mathematical paths using `skills/logo-design/scripts/geo_construct.py`:
- **`squircle` / `superellipse`:** Replace harsh circular `border-radius` app tiles and angular boxes with continuous-curvature **$G^2$ Figma/Apple squircles** (`smoothness: 0.6` or Lamé exponent `n = 4.6`).
- **`chain` (Bitangent Circle Belt):** Connect construction circles `(cx, cy, r)` with mathematically exact external/internal bitangent segments and `A` circular arcs (`0` lumps, exact $G^1$ joins).
- **`lune` (Vesica Piscis & Crescents):** Derive exact two-arc intersections between circles for botanical leaves, teardrop seals, crescents, flames, and negative apertures.
- **`fillet_poly`:** Convert angular crests, prisms, and geometric letters into $G^2$-weighted squircle corners (`kappa = 0.82`) with optional internal corner chamfer relief.
- **`cornu` (Euler-Spiral Splines):** Convert flowing calligraphy swashes, luxury ribbons, and organic monograms via Fresnel Euler-spiral tangent fitting into minimal cubic Béziers with continuously varying curvature (zero flat spots).
- **`ring_sector` (`round_caps: true`):** Build open seals, ensō rings, and C/G/O monograms as pure filled contours (zero stroke-width fragility).

### 3. Apply the Three Mandatory Optical Compensations
Geometric perfection often looks visually broken. After grid alignment, adjust:
1. **Circular & Pointed Overshoot (`+1.5% to +3%`):** Extend round bowls (`O`, `C`, crests) and pointed apexes (`A`, `V`, triangles) slightly past flat baseline/cap guides so they align optically at eye level.
2. **Horizontal Weight Thinning (`0.90x to 0.94x`):** Thin horizontal crossbars and caps slightly relative to vertical stems so equal weights do not look swollen horizontally.
3. **Acute Crotch / Ink-Trap Relief ("Bone Effect"):** Carve subtle `1%–3%` optical relief notches or chamfered fillets where heavy diagonal strokes converge (`M`, `W`, `K`, interlaced monograms) so small sizes stay crisp instead of knotting into a dark blob.

### 4. Audit, Rasterize & Inspect Visually Before Shipping
Never ship a blindly coded SVG:
```bash
python skills/logo-design/scripts/geo_construct.py spec.json --svg mark.svg --png mark.png --ladder mark-sizes.png --size 512
python skills/logo-design/scripts/svg_audit.py mark.svg
```
- Verify `svg_audit.py` reports **zero** `FAIL` findings and **zero** `crude-polygonal-stack` / `unmerged-same-fill` / `white-knockout` warnings.
- Open `mark.png` and `mark-sizes.png` (`128 -> 64 -> 32 -> 16 px` on light and dark grounds) and inspect silhouette clarity, hole open-ness, and optical centering before exporting adaptive dark/light favicons (`--bg` parity) or inline UI placement.

## Cross-Skill Routing
- **Deep Brand Identity Kits, Library Search (`1,400+` real SVG marks), Mockups & Variant Exports:** Use [`../logo-design/SKILL.md`](../logo-design/SKILL.md) (`search_library.py`, `export_variants.py`, `presentation_board.py`).
- **Diagram & UI Line Icons (24×24 stroke sets):** Use [`../svg-icon-generator/SKILL.md`](../svg-icon-generator/SKILL.md) and [`../svg-diagram/SKILL.md`](../svg-diagram/SKILL.md).
