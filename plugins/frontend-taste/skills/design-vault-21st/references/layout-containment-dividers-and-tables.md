# Zero-Overflow Containment, Dividers, Structured Data Tables, Silent Auto-Sync & 120 FPS Drawers

Evidence-backed production engineering constitution for bulletproof layout containment across every viewport (`320px` to `4K`), structured enterprise data grids, complete harvested divider & separator primitives, silent background live synchronization, 120 FPS side drawers, and always-latest stack hygiene.

---

## 1. Zero-Text-Overflow & All-Viewport Containment (`320px–4K`)

Text clipping or breaking out of cards, badges, radio tiles, and mobile containers stems from five root defects: bare `1fr` CSS Grid tracks, flex children keeping default `min-width: auto`, unwrapping `white-space: nowrap` pills forced into rigid single-row layouts, fixed `height`/`width` locks on text containers, and applying `overflow-wrap: anywhere` carelessly on ordinary prose.

### Best-in-Class Containment Stack (Verified Decision Matrix)

Choose the lightest layer that solves the exact constraint — **never use DOM-measuring resize loops (`getBoundingClientRect()` / `offsetHeight` polling)** which cause forced synchronous reflow and CLS:

| Problem                                                                                                                  | Best-in-Class Solution                                                                                                                                    | Runtime Cost                                          | Key Engineering Rules & Caveats                                                                                                                                                                                                                                        |
| :----------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Responsive cards, forms, badges, KPI grids (`320px–4K`)**                                                              | **Native Baseline CSS Containment** (`@container`, `minmax(0, 1fr)`, `min-inline-size: 0`, `clamp(..., cqi, ...)`)                                        | **0 B JS · 0 reflow**                                 | Preferred default for 95% of UI. Follows Chrome `modern-web-guidance` form-factor rules below.                                                                                                                                                                         |
| **Zero-reflow multiline measurement, virtualization, shrink-wrap bubbles, canvas/SVG text, multilingual RTL/Arabic/CJK** | **`@chenglou/pretext`** (MIT, zero-dep TS/JS engine: `prepare()` once via `canvas.measureText()` + `Intl.Segmenter`, `layout()` on resize in `~0.0002ms`) | **Zero DOM reflow**                                   | Always set `<html lang="...">` and pass named fonts (never `system-ui` on macOS). Keep `overflow-wrap: break-word` on painted DOM nodes. For mixed Arabic/English bidi, let the DOM render each paragraph element with its natural `dir` or `unicode-bidi: plaintext`. |
| **Exact single-line / multi-line fit-to-box headings or dynamic numbers**                                                | **`@darkroomengineering/fitbox`** (built on Pretext: `fluidFit()` emits zero-JS static `clamp()`, or `useFit` / `<FitText>` for dynamic container fit)    | **0 B runtime (`fluidFit`)** or `~1.5 KB` gz reactive | Single-line fit uses exact closed form `fontSize = W / w1`; multi-line uses reflow-free binary search over Pretext `measureLineStats`. SSR-safe via canvas polyfill.                                                                                                   |
| **Preventing awkward single-word orphans in headings**                                                                   | **Native CSS `text-wrap: balance`** (or `react-wrap-balancer` `1 KB` gz when wider browser parity is required)                                            | **0 B JS** (native)                                   | Apply ONLY to short headings (`h1, h2, h3`) and tooltips — **never** apply `text-wrap: balance` or `pretty` to `*`.                                                                                                                                                    |
| **Experimental CSS `text-fit` / `text-grow` / `text-shrink`**                                                            | **Do NOT treat as production Baseline yet**                                                                                                               | Experimental                                          | Limited browser availability; verify live MDN Baseline support before relying on it in production.                                                                                                                                                                     |

### Mandatory CSS Containment Rules (Chrome `modern-web-guidance` Compliant)

1. **Named Container Queries (`container: <name> / inline-size`)**: Let every card, radio tile, and widget adapt to its **own container width**, not brittle viewport assumptions. Never query `height`/`block-size` on an `inline-size` container, and remember `@container` styles descendants, never the container itself.
2. **Grid Track Safety (`minmax(0, 1fr)`)**: Always use `minmax(0, 1fr)` instead of bare `1fr` in multi-column grids so long tokens never blow out track widths.
3. **Selective `min-inline-size: 0` (Protect Controls)**: Allow text wrappers inside flex/grid rows to shrink (`min-inline-size: 0`), while preserving intrinsic minimum widths on interactive controls (`button`, `input`, `select`, `a`) and letting crowded toolbars wrap (`flex-wrap: wrap`).
4. **Prose vs Unbroken-Token Wrapping**:
   - Use **`overflow-wrap: break-word`** for ordinary prose, titles, and Arabic/English descriptions (breaks ONLY if a single word cannot fit on its own line — never chops ordinary words mid-word).
   - Reserve **`overflow-wrap: anywhere`** strictly for elements holding long unbroken strings (`a`, `code`, tokens, URLs, IDs, hashes) inside narrow flex/table cells.
5. **Growth & Non-Clipping Invariants**:
   - Use **`min-block-size`** instead of fixed `height` on any box containing text or pills so 200% zoom and multi-line Arabic never clip.
   - **Never** clip interactive controls with `overflow: hidden` on parents, **never** truncate primary headings with `text-overflow: ellipsis`, and **never** mask horizontal overflow with `overflow-x: hidden` on `html` or `body` (fix the overflowing element instead).
   - For genuine 2D data containers (wide data tables), place horizontal scrolling inside a dedicated wrapper with `tabindex="0"`, `role="region"`, and `aria-label="..."` for keyboard accessibility.

### Resilient `@container` Radio / Plan Card Pattern (Zero Clipped Pills on Mobile)

Never pack a radio title, description, and expiry/price badge into one rigid horizontal row on mobile. Use a 2-row flex layout (`plan-item-header` for radio + title + badge; `plan-item-footer` for full-width description) with `@container` wrapping below `290px`:

```css
.plan-selector-item {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
  min-block-size: 68px;
  padding: 13px 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  text-align: start;
}

.plan-item-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.plan-item-title {
  min-width: 0;
  overflow-wrap: break-word;
  letter-spacing: 0;
}

.plan-item-badge {
  flex-shrink: 0;
  white-space: nowrap;
  max-width: 100%;
  letter-spacing: 0;
}

.plan-item-desc {
  min-width: 0;
  overflow-wrap: break-word;
  line-height: 1.45;
}

@container (max-width: 290px) {
  .plan-item-header {
    flex-wrap: wrap;
    row-gap: 6px;
  }
  .plan-item-badge {
    white-space: normal;
    overflow-wrap: break-word;
  }
}
```

### Single-Owner Mobile Bottom Clearance & Anti-Dead-Space Invariant

- **Single Layout Owner (Never Double-Stack Clearance):** Reserve bottom-bar clearance in **ONE** canonical layout owner (`.content-body` or outer shell wrapper) driven by a shared `:root` custom property (`--mobile-bottom-nav-height: 58px`). Never stack `pb-24` / `pb-28` / `pb-36` on child views on top of shell padding — double ownership creates 130–240px trailing black/white voids.
- **Pair `viewport-fit=cover` with `env(safe-area-inset-bottom, 0px)`:** Without `viewport-fit=cover` in `<meta name="viewport">`, `env(safe-area-inset-bottom)` silently evaluates to `0px` on iOS/Android edge-to-edge. On fixed bottom bars using `box-sizing: border-box`, **add** the inset to `height: calc(var(--mobile-bottom-nav-height) + env(safe-area-inset-bottom, 0px))` alongside `padding-bottom: env(safe-area-inset-bottom, 0px)` so collapsing mobile browser toolbars never squeeze bar icons upward.
- **Auto-Collapse Clearance When Bottom Nav Is Unmounted (`:has(> .mobile-bottom-nav)` + `.is-subview`):** Whenever a sub-view, editor, or creation form unmounts the mobile bottom navigation, clearance MUST collapse automatically to tight footer breathing room (`16px + env(safe-area-inset-bottom, 0px)`). Anchor `:has()` strictly to the direct layout shell using `>` (`.app-shell:not(:has(> .mobile-bottom-nav)) .content-body`) — never expensive whole-document `body:has(...)` — and pair with an explicit `.content-body.is-subview` fallback class:

```css
:root {
  --mobile-bottom-nav-height: 58px;
}

@media (max-width: 768px) {
  .content-body {
    padding: 16px 14px calc(var(--mobile-bottom-nav-height, 58px) + env(safe-area-inset-bottom, 0px) + 16px);
  }
  .content-body.is-subview,
  .app-shell:not(:has(> .mobile-bottom-nav)) .content-body {
    padding: 14px 14px calc(16px + env(safe-area-inset-bottom, 0px));
  }
}
```

- **Ban `!important` Sledgehammers in Late Responsive Stylesheets:** Never write `.content-body { padding: 16px 14px 130px !important; }` inside `responsive.css` imported after `layout.css`. Under W3C CSS Cascading & Inheritance Level 5 (§6.1), an `!important` declaration beats EVERY normal declaration regardless of selector specificity or `@media` block, silently crushing `.content-body.is-subview` and leaving an unremovable dead void.
- **Viewport Units Choice (`svh` vs `dvh` vs `100vh`):** Avoid `height: 100vh` on mobile shells (taller than visible area with expanded toolbars). Prefer `min-height: 100dvh` (or `min-height: 100svh` for scroll-stable heroes) so content taller than the viewport expands naturally while short screens fill the viewport without gaps.

---

## 2. Structured Enterprise Data Tables & Exact Alignment Parity

Grounded in `@tanstack/react-table` and indexed vault implementations (`data-table/cell-border-table`, `data-table/data-grid-table-card-container-table`, `table/reshaped-table-borders`, `table/reshaped-table-align`, `table/sean-vertical-table`, `data-table/primitive-data-table`, `data-table/arihantcodes-data-table`).

### Exact `<th>` ↔ `<td>` Alignment Matrix (LTR & RTL)

| Column Type                                              | `<th>` Alignment     | `<td>` Alignment     | Typography & Bidi                                      |
| :------------------------------------------------------- | :------------------- | :------------------- | :----------------------------------------------------- |
| Text, categories, entity names, localized 12h timestamps | `text-align: start`  | `text-align: start`  | UI sans; wrap digits ONLY in `<bdi dir="ltr">`         |
| Quantitative numbers (currency, latency, totals)         | `text-align: end`    | `text-align: end`    | `font-variant-numeric: tabular-nums`, monospace/lining |
| Compact status pills & single icon action columns        | `text-align: center` | `text-align: center` | Fixed logical width (`68px–104px`)                     |

- **Critical RTL Skew Trap:** Never place `dir="ltr"` directly on a `<td>` inside an RTL table whose `<th>` uses `text-align: start`. Flipping `dir` on `<td>` flips `start` to the left edge while `<th>` stays on the right edge, visibly skewing the entire column. Keep `<td>` in the table's natural direction and isolate ONLY digits/code tokens inside `<bdi dir="ltr">...</bdi>`.

### Sticky-Safe Hairline Column & Row Dividers (`cellBorder` Architecture)

Always use `border-collapse: separate; border-spacing: 0;` with logical `border-inline-end` (`border-e`) so sticky `<thead>` borders remain crisp while scrolling and automatically mirror in RTL without duplicating edges:

```css
.data-grid-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  text-align: start;
}

.data-grid-table thead th {
  position: sticky;
  top: 0;
  z-index: 4;
  padding: 12px 16px;
  background: var(--bg-glass-elevated);
  border-bottom: 1px solid var(--border-glass);
  border-inline-end: 1px solid var(--border-glass);
  text-align: start;
  vertical-align: middle;
  white-space: nowrap;
}

.data-grid-table tbody td {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
  border-inline-end: 1px solid var(--border-subtle);
  text-align: start;
  vertical-align: middle;
}

.data-grid-table thead th:last-child,
.data-grid-table tbody td:last-child,
.data-grid-table tbody tr.is-drawer td {
  border-inline-end: none;
}
```

- **Key-Value Vertical Metadata Tables** (`table/sean-vertical-table`): Use `[&>:not(:last-child)]:border-e` with subtle muted header column (`bg-muted/50 font-medium`) and crisp `border border-border rounded-lg overflow-hidden`.
- **Responsive Mobile Transformation**: Complex tables either switch to stacked semantic mobile cards (`< 768px`) OR sit inside a keyboard-accessible horizontal scroll region (`role="region" tabindex="0" aria-label="..."`).

---

## 3. Complete Harvested Divider & Separator Vault

All **48+ real divider and separator components** are indexed directly in the MCP component vault (`lookup_frontend_component(query="divider separator")` or `read_frontend_source`). Use them instead of ad-hoc `<hr>` hacks:

### Indexed Production Divider Families in Vault

| Vault ID                                                  | Pattern / Capability                                                                                                                                                                                                                        |
| :-------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `divider/wensity-separator-divider`                       | Unified horizontal & vertical separator with `default`, `gradient` (symmetric fade), `dashed`, and `labelPosition` (`start` / `center` / `end`)                                                                                             |
| `divider/gooseui-dashed-line`                             | Precision CSS `linear-gradient` dashed line (`dash`, `gap`, `thickness`, edge `fade` mask, optional reduced-motion-safe directional flow, horizontal & vertical)                                                                            |
| `divider/f0rextasy-separator`                             | Lightweight `role="separator"` supporting `orientation` (`horizontal`/`vertical`) and `dashed` toggle                                                                                                                                       |
| `divider/murad-sinatra-divider`                           | Semantic `<hr aria-orientation>` + centered `"or"` break with `spacing` presets (`sm`/`md`/`lg`)                                                                                                                                            |
| `divider/darshan-divider`                                 | Proportional label/badge divider (`10%/90%`, `50%/50%`, `90%/10%`) for BOTH horizontal and vertical axes + `slotProps`                                                                                                                      |
| `divider/fullwidth-divider`                               | Full-bleed edge hairline (`contained={false}` viewport-span or `contained={true}` card-edge, `position="top" \| "bottom"`)                                                                                                                  |
| `divider/pulse-divider`                                   | Subtle muted or accent-tinted gradient/glowing divider with label support                                                                                                                                                                   |
| `divider/elastic-line`                                    | Cursor-interactive elastic SVG divider (`useElasticLineEvents`)                                                                                                                                                                             |
| `divider/kanchanasw-divider`                              | Hand-drawn editorial SVG divider                                                                                                                                                                                                            |
| `ui-component/conversation-divider`                       | Timeline/chat sticky date & unread divider (`IntersectionObserver` stuck pill + RTL-aware repeating-linear-gradient dashed resume line)                                                                                                     |
| `separator/shadcnspace-separator-01` .. `08`              | Full 8-pattern verbatim TSX suite: Default Horizontal (`01`), Vertical Stat Separator (`02`), Horizontal Label Placement (`03`), Vertical Label Placement (`04`), Dashed (`05`), Gradient Faded (`06`), With Badge (`07`), With Icon (`08`) |
| `separator/heroui-separator-variants`                     | Multi-tier surface hierarchy (`default`, `secondary`, `tertiary`)                                                                                                                                                                           |
| `divider/c-separator-1`, `c-separator-3`, `c-separator-6` | Section, Grouped Vertical (`h-8`), and Order Summary `dl/dt/dd` receipt separators                                                                                                                                                          |
| `divider/reshaped-divider`                                | Horizontal/vertical neutral divider with blank mode & divided-view integration                                                                                                                                                              |

### Canonical Unified `Separator` Primitive (Zero-Dep, RTL-Safe, Derived from Harvested Patterns)

```tsx
import React from "react";

type SeparatorVariant = "solid" | "subtle" | "dashed" | "gradient" | "inset";
type SeparatorAlign = "start" | "center" | "end";

interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
  variant?: SeparatorVariant;
  label?: React.ReactNode;
  align?: SeparatorAlign;
  decorative?: boolean;
}

export const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(
  (
    {
      orientation = "horizontal",
      variant = "solid",
      label,
      align = "center",
      decorative = true,
      className = "",
      ...props
    },
    ref,
  ) => {
    const isH = orientation === "horizontal";
    const a11y = decorative
      ? { "aria-hidden": true as const }
      : { role: "separator" as const, "aria-orientation": orientation };

    const lineClass = (side: "single" | "before" | "after") => {
      const base = isH ? "h-px w-full" : "w-px h-full self-stretch";
      if (variant === "dashed") {
        return isH
          ? "h-0 w-full border-t border-dashed border-border"
          : "w-0 h-full self-stretch border-inline-start border-dashed border-border";
      }
      if (variant === "gradient") {
        if (side === "single") {
          return isH
            ? "h-px w-full bg-linear-to-r from-transparent via-border to-transparent"
            : "w-px h-full self-stretch bg-linear-to-b from-transparent via-border to-transparent";
        }
        if (isH) {
          return side === "before"
            ? "h-px flex-1 bg-linear-to-r from-transparent via-border to-border rtl:bg-linear-to-l"
            : "h-px flex-1 bg-linear-to-r from-border via-border to-transparent rtl:bg-linear-to-l";
        }
        return side === "before"
          ? "w-px flex-1 bg-linear-to-b from-transparent via-border to-border"
          : "w-px flex-1 bg-linear-to-b from-border via-border to-transparent";
      }
      return `${base} ${variant === "subtle" ? "bg-border/50" : "bg-border"}`;
    };

    if (!label) {
      return (
        <div
          ref={ref}
          {...a11y}
          className={`shrink-0 ${variant === "inset" && isH ? "px-4" : ""} ${isH ? "w-full" : "self-stretch"} ${className}`.trim()}
          {...props}
        >
          <div className={lineClass("single")} />
        </div>
      );
    }

    const beforeFlex =
      align === "start" ? (isH ? "w-8 shrink-0" : "h-8 shrink-0") : "flex-1";
    const afterFlex =
      align === "end" ? (isH ? "w-8 shrink-0" : "h-8 shrink-0") : "flex-1";

    return (
      <div
        ref={ref}
        {...a11y}
        className={`flex items-center gap-3 ${isH ? "w-full" : "flex-col h-full"} ${variant === "inset" && isH ? "px-4" : ""} ${className}`.trim()}
        {...props}
      >
        <span
          className={`${lineClass("before")} ${beforeFlex}`}
          aria-hidden="true"
        />
        <span className="shrink-0 text-xs font-medium text-muted-foreground tracking-normal">
          {label}
        </span>
        <span
          className={`${lineClass("after")} ${afterFlex}`}
          aria-hidden="true"
        />
      </div>
    );
  },
);
Separator.displayName = "Separator";
```

---

## 4. Silent Background Real-Time Sync & Zero Duplicate Refresh Buttons

Grounded in TanStack Query, SWR, and React `useSyncExternalStore` Page Visibility architecture:

1. **Zero Duplicate Manual Refresh Buttons**: Never place local "Refresh" / "تحديث" / "تحديث السجل" buttons inside tables, audit logs, or sub-panels when a global topbar refresh control already exists — live data views must sync silently in the background.
2. **Visibility-Gated `setTimeout` Chaining (Not Blind `setInterval`)**:
   - Pause polling immediately whenever `document.visibilityState === 'hidden'` (`refetchIntervalInBackground: false` in TanStack Query / `refreshWhenHidden: false` in SWR) and abort any in-flight poll on hide/unmount.
   - Revalidate silently **once** on `visibilitychange` (tab returns to visible) and `window` `online` reconnect events.
   - Schedule the next tick **after** the current request finishes (with optional `0–2s` jitter and `2×` error backoff) so slow servers never pile up overlapping requests.
3. **Zero-Flicker Silent Updates**:
   - Separate **initial load** (`data.length === 0` → show skeleton) from **background revalidation** (`silent = true` → never flash skeletons, never spin global topbar icons, never reset scroll position, never tear down expanded rows).
   - In TanStack Query, rely on structural sharing so unchanged payloads trigger **zero re-renders** — avoid reading `isFetching` inside heavy table bodies.
   - Guard every fetch with `AbortController` + a monotonic sequence counter so stale out-of-order responses are discarded.

---

## 5. 120 FPS Composite-Only Side Drawers & Sheets

Verified against Chrome `modern-web-guidance` Navigation Drawer, `mui/base-ui` PR #4980 (`-79%` paint benchmark), and Chromium GPU compositing profiling:

1. **Zero Full-Viewport Animated `backdrop-filter: blur(...)`**: Animating opacity over a full-screen blurred backdrop forces continuous multi-pass GPU backdrop readback of every chart/SVG/WebGL surface underneath (dropping frames below 30 fps on dense dashboards). Use a crisp solid translucent scrim (`rgba(0, 0, 0, 0.46)` dark / `rgba(18, 18, 18, 0.22)` light) animating `opacity` only.
2. **Zero `backdrop-filter` Inside Sliding Children**: Never attach `backdrop-filter: blur(...)` to sticky headers/footers inside a `translate3d` sliding drawer; use solid `var(--bg-canvas)` + scroll-edge gradient fades (`::after`/`::before` animating `opacity` only).
3. **Persistent GPU-Promoted Layer + `inert`**: Keep frequently opened side drawers mounted off-screen (`transform: translate3d(100%, 0, 0)`, `visibility: hidden`, `pointer-events: none`, `inert`, `contain: layout paint style`) and toggle `data-state="open"` → `translate3d(0, 0, 0)`. Eliminates mount/unmount DOM churn and first-click Suspense stalls.
4. **Zero Frame-0 Body Reflow**: Never mutate `document.body.style.paddingRight` synchronously on the exact frame the drawer slide begins — use `scrollbar-gutter: stable` on scroll containers and `overscroll-behavior: contain` on the drawer body.
5. **Apple Critically-Damped Curve**: Slide open with iOS 27 `UIKit Curve 7` (`383ms linear(...)`, zero overshoot) and close faster (`240ms`), respecting `prefers-reduced-motion: reduce`.

---

## 6. Always-Latest-Stack Pre-Execution Law (Security & Freshness)

Before scaffolding any new project, adding packages, or upgrading any frontend/backend stack:

- **NEVER guess or hardcode dependency, framework, or runtime versions from memory.**
- **ALWAYS run a live search or package-registry check first** to verify and install the **latest stable release** of every framework, bundler, UI library, icon pack, and security patch so every build ships patched against known vulnerabilities and aligned with current stable APIs.

---

## 7. W3C CSS Cascade Level 5, Tailwind v4 Layers & Mandatory Compiled-CSS Verification Gate

Grounded in W3C CSS Cascading & Inheritance Level 5 (§6.1), Tailwind v4 native `@layer` mechanics, and Astro/Vite stylesheet bundling order:

1. **Unlayered CSS Outranks `@layer utilities` Regardless of Specificity:** In Tailwind v4 (`@layer properties, theme, base, components, utilities`), any normal author CSS outside `@layer` sits in an implicit top layer and overrides every utility class (`pb-4`, `px-4`, `text-center`). Keep resets in `@layer base` and reusable component shells in `@layer components`, or keep responsive overrides in one clean unlayered owner without `!important`.
2. **`!important` Inverts Cascade Layer Order & Defeats All Normal Rules:** An `!important` rule in an early layer beats `!important` in later layers, and any `!important` rule beats normal declarations regardless of selector weight (`.content-body { padding-bottom: 130px !important }` overrides `.content-body.is-subview` unconditionally). Never use `!important` on layout padding/spacing in `responsive.css`.
3. **Static / Pre-Compiled Tailwind Stylesheet Trap:** When a project ships a pre-compiled static Tailwind CSS snapshot (without `@tailwindcss/vite` or a live Tailwind compiler in `package.json`), newly authored Tailwind utility strings or arbitrary variants (`[&_td:not(:last-child)]:border-e`, `pb-24`, `sm:flex-nowrap`) **will NOT compile into the bundle** and become silent no-ops. Always write explicit semantic CSS classes in the project's real stylesheets whenever no live Tailwind compiler is configured.
4. **Mandatory Compiled-CSS Verification Gate (Zero False Claims):** NEVER claim a CSS, spacing, alignment, or dead-void bug is fixed until you inspect the **actual compiled production CSS bundle** (`dist/**/*.css`) and verify all three invariants:
   - Every rule matching the target selector in exact document order has **no later overriding rule or `!important` bomb** (`responsive.css` imported after `layout.css`).
   - Every utility or semantic class written in TSX/HTML **actually exists in the compiled stylesheet**.
   - Single-owner bottom clearance and `viewport-fit=cover` are present in the deployed production output.
