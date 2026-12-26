# Draggable Widget Grids, Analytics Bento & App Workspace Blueprints

Production engineering blueprints for drag-and-reorder multi-span dashboard grids, zero-dependency pure-SVG analytics bento suites, expandable glass sidebars, accessible data tables, and collapsible activity timelines.

---

## 1. Drag-and-Reorder Multi-Span Widget Grid Architecture

Rearranging mixed-size dashboard widgets (`1×1`, `2×1`, `1×2`, `2×2`) fails with naive CSS grids because dragging a `2×1` card past a `1×1` card creates ugly checkerboard holes and edge-hover oscillation. Solve all four failure modes deterministically:

### 1.1 Four-Span Grammar & Exact Bin-Packing Solver
Define four canonical widget spans (`sm: 1×1`, `wide: 2×1`, `tall: 1×2`, `lg: 2×2`) clamped to current column count (`w = Math.min(span.col, cols)`):

1. **Exact Backtracking Tile Solver (`tile(items, cols)`, `20,000`-step search budget):**
   - Computes minimum dense rows `rows = Math.ceil(totalArea / cols)`.
   - Finds the first empty boolean grid cell `(row, col)`, deduplicates unplaced items by `${w}x${h}` shape per depth level (pruning identical branches), and backtracks until all widgets tile seamlessly with zero gaps.
2. **Gap-Filling Row Packer Fallback (`pack(items, cols)`):**
   - If a combination cannot tile densely within the `20,000`-node budget, packs row bands greedily and stretches adjacent `h === 1` (horizontally) or `w === 1` (vertically) neighbors into any leftover 1-cell voids.
3. **Canonical Order Normalization (`canonical(items, cols)`):**
   - After packing, sorts item order by `(row, col)` and verifies re-packing yields the identical coordinates; keeps DOM order synchronized with visual reading order for keyboard & screen-reader users.

### 1.2 Multi-Tile Swap Candidates & 18% Inset Hysteresis Deadzone
```ts
const HYSTERESIS_INSET = 0.18;

// Distance from pointer (px, py) to slot box shrunk inward by `inset` fraction
function slotDistance(rect: DOMRect, px: number, py: number, inset: number): number {
  const dxInset = (rect.right - rect.left) * inset;
  const dyInset = (rect.bottom - rect.top) * inset;
  const dx = Math.max(rect.left + dxInset - px, 0, px - (rect.right - dxInset));
  const dy = Math.max(rect.top + dyInset - py, 0, py - (rect.bottom - dyInset));
  return Math.hypot(dx, dy);
}

// Allow a 2x1 wide widget to swap cleanly with two adjacent 1x1 widgets occupying its target footprint
function multiTileSwapCandidates(placed, draggedId, cols) {
  const dragged = placed.find((p) => p.id === draggedId);
  const maxRow = Math.max(...placed.map((p) => p.row + p.h));
  const out = [];
  for (let r = 0; r + dragged.h <= maxRow; r++) {
    for (let c = 0; c + dragged.w <= cols; c++) {
      const target = { col: c, row: r, w: dragged.w, h: dragged.h };
      if (overlaps(target, dragged)) continue;
      const covered = placed.filter((p) => overlaps(p, target));
      if (covered.length >= 2 && covered.every((p) => contains(target, p))) {
        out.push({ target, covered });
      }
    }
  }
  return out;
}
```
- **Why `HYSTERESIS_INSET = 0.18`:** Returning `null` whenever pointer distance to the current slot is `0` and shrinking candidate hitboxes inward by `18%` completely eliminates boundary ping-pong flickering when dragging across tile seams.
- **Throttle Hit-Testing to `40ms` via `requestAnimationFrame`:** Never recompute layout permutations on raw `pointermove` bursts; schedule one `rAF` check gated by `performance.now() - lastCommit >= 40`, then run a final synchronous check on `onDragEnd`.

### 1.3 Dual Spring Choreography, Touch Long-Press & Keyboard Parity
- **Motion Physics:**
  - Reflow spring: `{ type: "spring", visualDuration: 0.38, bounce: 0.16 }`
  - Lift/drag spring: `{ type: "spring", visualDuration: 0.26, bounce: 0.32 }`, lifted `scale: 1.06`, resting shadow `0px 1px 2px rgba(0,0,0,0.12)` → lifted shadow `0px 28px 60px -16px rgba(0,0,0,0.45), 0px 10px 24px -8px rgba(0,0,0,0.3)`.
  - Staggered entrance delay by diagonal coordinate: `(col / cols + row / rows) * 0.26`.
  - Keep `touch-pan-y touch-pinch-zoom select-none [-webkit-touch-callout:none]` so normal page scrolling works seamlessly on mobile.
- **Mobile Touch Long-Press Gate (`350ms` hold / `8px` slop):**
  - On `pointerType === "touch"`, enter `"holding"` (`scale: 0.97`). Cancel if finger moves `> 8px` before `350ms`.
  - At `350ms`, transition to `"lifted"`, fire subtle haptic `navigator.vibrate?.(10)`, start drag controls, and attach a `{ passive: false }` `touchmove` `preventDefault()` listener ONLY while lifted.
  - Show device-aware instructions: `[@media(pointer:coarse)]:hidden` ("Drag and rearrange widgets") vs `hidden [@media(pointer:coarse)]:inline` ("Press and hold a widget, then drag").
- **Post-Drag Click Suppression (`300ms`):** Capture clicks in `onClickCapture` for `300ms` after `pointerup` so releasing a dragged card never triggers nested links.
- **Full Keyboard Reordering (`Alt + ArrowKeys`):**
  - Each widget uses `role="listitem"`, `tabIndex={0}`, `aria-posinset`, `aria-setsize`, and `aria-describedby` pointing to an `sr-only` keyboard instruction.
  - Pressing `Alt + ArrowLeft/Right/Up/Down` moves to the next canonical permutation and restores focus to `[data-widget-id="..."]` inside `useLayoutEffect`.
- **Container-Query Telemetry Widgets:** Inside widgets, use CSS container queries (`@[360px]:grid`, `@[440px]:grid-cols-[...]`, `@[520px]:table-row`) so dense trace lists and tool-call tables progressively reveal columns when placed in `wide` or `lg` slots without viewport media queries.

---

## 2. Zero-Dependency Pure-SVG Analytics Bento Suite

Avoid shipping 150 KB+ charting packages for core SaaS bento dashboards. Compose crisp, responsive, theme-aware charts using pure React + `ResizeObserver` + SVG:

### 2.1 Smooth Catmull-Rom Spline + Stroke Reveal + Nice Axis Ticks
```ts
// Catmull-Rom to Cubic Bezier SVG path (tension = 0.18)
export function smoothSvgPath(pts: [number, number][]): string {
  const n = pts.length;
  if (n < 2) return "";
  const at = (i: number) => pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const t = 0.18;
    d += `C${p1[0] + (p2[0] - p0[0]) * t},${p1[1] + (p2[1] - p0[1]) * t} ` +
         `${p2[0] - (p3[0] - p1[0]) * t},${p2[1] - (p3[1] - p1[1]) * t} ${p2[0]},${p2[1]}`;
  }
  return d;
}

// Human-readable nice Y-axis tick interval from [1, 2, 2.5, 5, 10] * 10^k
export function niceStep(span: number, targetTicks = 4): number {
  const raw = (span || 1) / targetTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw;
}
```
- **Zero-JS Line Draw Animation:** Set `pathLength={1}`, `strokeDasharray={1}`, and transition `strokeDashoffset: ready || reduced ? 0 : 1` over `1.4s cubic-bezier(.3,.8,.2,1) .2s`.
- **Gradient Area Fade Mask:** Pair a vertical fill gradient (`opacity 0.18 -> 0`) with a horizontal SVG `<mask>` (`0.2 -> 1.0`) so older historical data softly recedes while the latest data point stands out sharply.
- **Single Imperative Edge-Clamped Floating Tooltip:** Mount ONE `<div role="tooltip" className="pointer-events-none fixed z-50">` controlled by a ref API (`show(x, y, payload)` / `hide()`). Clamp in `useLayoutEffect` so `left + width <= innerWidth - 8` and `top >= 8` (flipping left/below automatically near viewport edges).
- **Cubic Ease-Out `CountUp`:** Animate headline KPI numbers with `ease(t) = 1 - Math.pow(1 - t, 3)` over `1100ms` directly mutating `el.textContent` (zero React re-renders per frame!), snapping immediately when `prefers-reduced-motion: reduce`.
- **Sliding `Segmented` Control:** `role="tablist"` + `role="tab"` + `aria-selected`, measuring active tab `offsetLeft`/`offsetWidth` in `useLayoutEffect` and translating a single background pill with `duration-300 cubic-bezier(.2,.9,.25,1)`.
- **Four-Panel 12-Column Bento Composition (`max-w-[1240px]`):**
  - Top Row: Revenue Smooth Spline Card (`col-span-12 lg:col-span-6`) + Opposing Dual-Wave Sessions Card (`desktop` curving upward from midline, `mobile` curving downward, `col-span-12 lg:col-span-6`).
  - Bottom Row: Category Proportion Treemap + City Breakdown Table (`col-span-12 lg:col-span-7`) + 12-Month Seasonality Radar Chart with Year Switcher (`col-span-12 lg:col-span-5`).

---

## 3. Expandable Workspace Sidebar, Data Table & Collapsible Activity Timeline

### 3.1 Expandable Glass Workspace Sidebar
- Support `defaultExpanded` toggle transitioning smoothly between compact icon rail (`56–64px`) and labeled workspace navigation (`240px`) using FLIP (`Flip.getState` → DOM state swap → `Flip.from`) or composite-only CSS transforms.
- Maintain `aria-expanded`, `aria-controls`, `aria-current="page"`, grouped section headers, and bottom account identity anchor.
- Keep backdrop-filter values bounded (`<= 16px` blur) with crisp `1px` specular edge lines (`--edge-light`) and never stack fixed blurred sidebars over animated WebGL meshes.

### 3.2 Accessible Data Table Contract
- Provide full ARIA grid/table semantics (`isRowHeader` on primary entity column, `aria-sort` on sortable headers, `aria-rowcount` / `aria-colcount` when virtualized, `tabular-nums` on every numeric/currency column, and `min-w-[600px]` inside an `overflow-x-auto` wrapper on desktop OR automatic card-stack transformation `< 640px`).
- Never suppress `:focus-visible` outlines on interactive rows or sort buttons; clear focus rings cleanly on pointer interaction while keeping crisp 2px keyboard rings.

### 3.3 Collapsible Incident / Activity Timeline
- Vertical rail anchored with a continuous 1px connector behind `size-3.5` circular status nodes (`border bg-background` with centered `size-1.5` inner dot: `bg-success` for latest healthy state, `bg-muted-foreground` for historical entries).
- Pair each timeline entry with a compact status badge, muted timestamp, and concise description, wrapped inside an accessible `<Collapsible>` (`aria-expanded`, `aria-controls`) with a clear footer cadence indicator (e.g. `"Next update in 12 minutes."`).
