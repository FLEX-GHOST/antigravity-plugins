# Enterprise SaaS Dashboards, Data Grids & Monochrome Precision

Distilled from Linear (2026 UI refresh), Stripe Dashboard, Vercel / Rauno Freiberg interaction studies, TanStack Table v8 + TanStack Virtual v3 engineering guides, W3C APG `role="grid"`, and real local Zenith / ATLAS dashboard blueprints.

## 1. Visual Hierarchy & Monochrome OKLCH Discipline

Enterprise dashboards fail when every card shouts with neon borders, saturated backgrounds, or arbitrary visual weight. Apply the **Headline -> Chart -> Table** rhythm and reserve chromatic color strictly for status and primary actions:

- **One Color, One Job:** Neutral architectural grounds + 1px structural borders carry 90% of the canvas; green/amber/red appear strictly inside semantic status badges, live delta arrows, or destructive confirmations.
- **Verified Monochrome OKLCH Token Pair (Zenith / Linear Pattern):**
  ```css
  :root {
    --background: oklch(1 0 0);
    --foreground: oklch(0.145 0 0);
    --card: oklch(1 0 0);
    --muted: oklch(0.97 0 0);
    --muted-foreground: oklch(0.556 0 0);
    --border: oklch(0.922 0 0);
    --primary: oklch(0.205 0 0);
    --primary-foreground: oklch(0.985 0 0);
    --success: oklch(0.62 0.17 145);
    --warning: oklch(0.75 0.175 75);
    --destructive: oklch(0.577 0.245 27.325);
  }
  .dark {
    --background: oklch(0.145 0 0);
    --foreground: oklch(0.985 0 0);
    --card: oklch(0.19 0 0);
    --muted: oklch(0.245 0 0);
    --muted-foreground: oklch(0.708 0 0);
    --border: oklch(0.28 0 0);
    --primary: oklch(0.922 0 0);
    --primary-foreground: oklch(0.205 0 0);
  }
  ```
- **Quiet Chrome & Depth Discipline:**
  - Sidebar width: `240px` expanded / `56px` collapsed with keyboard toggle (`[` or button) and active state carried by crisp neutral pill fill + 1px ring rather than glowing borders.
  - KPI Stat Cards: 4-column responsive grid (`repeat(auto-fit, minmax(210px, 1fr))`), compact 3-line structure (`Label + Domain Icon`, `tabular-nums Hero Figure`, `Delta Badge + comparison window`).
  - **Tabular Figures Everywhere:** Enforce `font-variant-numeric: tabular-nums;` on KPIs, currency cells, percentages, timestamps, and pagination counts so live updates never cause horizontal jitter.

## 2. Production Data Grid Architecture (TanStack Table + APG Grid)

- **Single Scroll Viewport & Virtualization (`8ms` Scroll Budget):**
  - For large tables (`>= 500` rows or wide column counts), render a **single scroll container** with sticky `<thead>` (`position: sticky; top: 0; z-index: 2;`), virtualized row offsets (`translateY(...)` or spacer rows), and cached column widths (`table-layout: fixed`).
  - Never trigger synchronous layout reads (`getBoundingClientRect` / `offsetHeight`) inside scroll handlers or `rAF`.
- **Mandatory Interactive Controls:**
  - **Status Filter Tabs with Live Counts:** (`All`, `Completed`, `Processing`, `Pending`, `Cancelled`) rendered as `role="tablist"` with tabular count badges.
  - **Instant Search + Column Sorting (`aria-sort`):** Sortable headers MUST use real `<button>` inside `<th aria-sort="none|ascending|descending">` and clear indicator glyphs.
  - **Column Visibility Popover:** Toggle non-primary columns cleanly while persisting state and never hiding the primary identifier column.
  - **Real CSV Export:** Generate RFC-4180 escaped CSV (`Blob` + `URL.createObjectURL` + `revokeObjectURL`) from the currently filtered & sorted dataset — never stub alerts.
  - **Inline Micro-Sparklines:** Lightweight SVG polylines (`width="64" height="20"`) with semantic upward/downward stroke tint (`aria-hidden="true"` + numeric `sr-only` or adjacent trend figure).
- **Keyboard Navigation & W3C APG `role="grid"`:**
  - Track active focus by stable `(rowId, colKey)` (roving `tabindex="0"`), supporting `ArrowUp`, `ArrowDown`, `Home`, `End`, `Enter` (inspect/expand row), and `Escape`.
- **Live Updates Without Layout Flash (Stripe + Linear Standard):**
  - Newly created or updated rows insert cleanly and show a **1.5-second pale-fade accent highlight** (`@keyframes row-highlight` fading from `color-mix(in oklch, var(--success) 16%, transparent)` to `transparent`), guarded by `@media (prefers-reduced-motion: reduce)`.
  - For streaming log/activity feeds when scrolled away from top, pause auto-scroll and float a subtle `"N new events · Jump to latest"` pill.

## 3. Worst-Case Multi-Script & Containment Verification

Test every production grid and KPI layout against realistic worst-case data before shipping:
- **Long multi-script names:** Arabic (`عبد الرحمن محمد الخالدي — شركة النور للتجارة والمستلزمات الهندسية`), CJK (`東京精密株式会社・エンタープライズ契約`), and unbreakable emails (`procurement.operations.emea@sub.enterprise-example.co.uk`) inside `min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` cells (with `title` tooltip or row drawer for full inspection).
- **Zero/Empty & Huge Numbers:** Render clean empty states with one-click filter reset (`"No matching orders — Reset filters"`) and format `$1,284,920.50` without wrapping or colliding with neighboring columns.
- **Row Inspection:** Clicking any order/task row opens a native `<dialog>` or right-hand drawer displaying full line items, audit timeline, and live status mutation — restoring focus to the triggering row button on close.
