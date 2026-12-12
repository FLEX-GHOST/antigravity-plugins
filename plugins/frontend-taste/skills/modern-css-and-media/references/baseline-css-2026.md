# Modern CSS & Web Platform Baseline Matrix (2024–2026)

Status verified against `web.dev/baseline/2024`, `web.dev/baseline/2025`, `web.dev/baseline/2026`, `web.dev/blog/web-platform-01-2026`, `web.dev/blog/web-platform-10-2026`, and MDN (checked December 2026).

## 1. Verified Browser Baseline Table

| Feature | Exact Baseline Tier | Primary Use Case |
| :--- | :--- | :--- |
| **`oklch()`** | **Baseline Widely available** (MDN) | Perceptually uniform color tokens & Tailwind v4 palettes (`oklch(59.69% 0.156 49.77)`) |
| **Relative color syntax** | **Baseline 2024** | Derive hover/border/alpha tints in pure CSS (`oklch(from var(--brand) calc(l + 0.08) c h / 0.9)`) |
| **`@starting-style`** | **Baseline 2024** | Entry transitions for elements animating from `display: none` (`<dialog>`, `[popover]`) |
| **`light-dark()` (colors + image values)** | **Baseline 2024** (colors) / **2026 expansion** | Two-scheme semantic color tokens paired with `color-scheme: light dark`; check `@supports` before using `<image>` arguments |
| **`text-wrap: balance`** | **Baseline 2024** | Balanced multi-line hero headings & card titles without orphan words |
| **Popover API (`popover`)** | **Baseline 2025** | Top-layer menus/tooltips with native light-dismiss and Escape handling |
| **Invoker commands (`command` / `commandfor`)** | **Baseline 2025** | Declarative HTML button triggers for `<dialog>` and `[popover]` without JS glue |
| **`::details-content`** | **Baseline 2025** | Style and animate native `<details>` accordion bodies cleanly |
| **`content-visibility`** | **Baseline 2025** | Skip off-screen layout/paint on long landing/doc pages (`content-visibility: auto; contain-intrinsic-size: auto 600px;`) |
| **`View transitions` & `view-transition-class`** | **Baseline 2025** | Smooth DOM state & shared-element transitions |
| **`scrollbar-color`** | **Baseline 2025** | Standardized subtle scrollbars without non-standard vendor selectors |
| **`dialog.requestClose()` & `scrollend`** | **Baseline 2025** | Cancelable modal close events and exact scroll-settle hooks |
| **`text-box-trim` & `text-box-edge`** | **Progressive Enhancement (2025–2026)** | Trim half-leading above cap-height & below baseline (`text-box: trim-both cap alphabetic;`) for optically centered buttons, pills & badges |
| **CSS Anchor Positioning + `@position-try`** | **Baseline 2026 (Newly available, Jan 2026 — Firefox 147+)** | Native tooltip/dropdown/popover positioning (`anchor-name`, `position-anchor`, `anchor()`, `position-try-fallbacks`) without floating-UI boilerplate |
| **Scroll-driven animations** | **Baseline 2026 (Newly available, Oct 2026 — Firefox 159+)** | Off-main-thread progress/reveal animations via `animation-timeline: scroll()` and `view()` |
| **`@scope`** | **Baseline 2026 (Newly available)** | Native donut-scoped CSS (`@scope (.card) to (.card-slot) { ... }`) |
| **Container style queries** | **Baseline 2026 (Newly available)** | Component variants driven by CSS custom properties (`@container style(--tone: accent)`) |
| **`field-sizing`** | **Baseline 2026 (Newly available)** | Auto-growing `<textarea>` and `<input>` via `field-sizing: content` |
| **`contrast-color()`** | **Baseline 2026 (Newly available)** | Automatic black/white high-contrast foreground derived from any background token |
| **`shape()`** | **Baseline 2026 (Newly available)** | Responsive `clip-path: shape(...)` with mixed `%`, `px`, and `calc()` units |
| **`:open` pseudo-class** | **Baseline 2026 (Newly available)** | Uniform open-state styling across `<dialog>`, `<details>`, `<select>`, and popovers |
| **Active view transition** | **Baseline 2026 (Newly available)** | Directional/typed state transitions during active view transitions |
| **Navigation API** | **Baseline 2026 (Newly available)** | Standardized SPA client navigation lifecycle |
| **`rcap`, `rch`, `rex`, `ric` units** | **Baseline 2026 (Newly available)** | Root font-metric sizing aligned to cap height, zero width, x-height, and CJK glyph width |
| **`@container scroll-state()`** | **Watch-list / Chromium-first (NOT cross-browser Baseline)** | Detect sticky (`stuck: top`), snapped, or scrollable container states purely in CSS — always gate behind `@supports` or keep JS `IntersectionObserver` fallback |
| **`interpolate-size` / `calc-size()`** | **Limited availability (NOT Baseline — MDN)** | Progressive enhancement **only**; wrap in `@supports (interpolate-size: allow-keywords)` |

## 2. Production Recipes

### Native Top-Layer Popover + Anchor Positioning + Entry Transition
```css
.menu-trigger {
  anchor-name: --user-menu;
}

.menu-panel {
  position-anchor: --user-menu;
  inset: auto;
  top: calc(anchor(bottom) + 8px);
  inset-inline-end: anchor(end);
  opacity: 1;
  transform: translateY(0) scale(1);
  transition:
    opacity 180ms cubic-bezier(0.16, 1, 0.3, 1),
    transform 180ms cubic-bezier(0.16, 1, 0.3, 1),
    overlay 180ms allow-discrete,
    display 180ms allow-discrete;
}

@starting-style {
  .menu-panel:popover-open {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
  }
}

.menu-panel:not(:popover-open) {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
```

### Popover & Native `<dialog>` Centering Reset Guardrail
- **Bell / Menu Popovers (`[popover]` or anchored dropdown):** Always reset UA popover centering (`[popover] { inset: auto; margin: 0; }`) before applying `position-area: block-end span-inline-end; position-try-fallbacks: flip-block, flip-inline;` — or anchor directly inside `.trigger-wrap { position: relative; }` via `position: absolute; top: calc(100% + 10px); inset-inline-end: 0;` so notifications stay directly under the bell in both LTR and RTL.
- **Centered `<dialog>` Modals under CSS Resets:** Global `* { margin: 0; }` or Tailwind Preflight overrides the UA `dialog { margin: auto; }` rule, pinning open modals to `(0, 0)` top-left. Always declare explicit centering:
  ```css
  dialog.app-modal {
    margin: auto;
    inset: 0;
  }
  ```

### Scroll-Driven Reading Progress Bar (Compositor-Only, Reduced-Motion Safe)
```css
@media (prefers-reduced-motion: no-preference) {
  .reading-progress {
    transform-origin: inline-start center;
    transform: scaleX(0);
    animation: grow-progress linear both;
    animation-timeline: scroll(root block);
  }

  @keyframes grow-progress {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
  }
}
```

### Progressive Intrinsic-Height `<details>` Accordion
```css
@supports (interpolate-size: allow-keywords) {
  details {
    interpolate-size: allow-keywords;
  }

  details::details-content {
    block-size: 0;
    overflow: clip;
    transition:
      block-size 240ms cubic-bezier(0.16, 1, 0.3, 1),
      content-visibility 240ms allow-discrete;
  }

  details:open::details-content {
    block-size: auto;
  }
}
```

### Perceptual OKLCH Token Palette with `light-dark()` & Relative Colors
```css
:root {
  color-scheme: light dark;
  --surface: light-dark(oklch(98.5% 0.004 250), oklch(15% 0.012 255));
  --ink: light-dark(oklch(19% 0.015 255), oklch(95% 0.005 250));
  --accent: oklch(62% 0.19 240);
  --accent-hover: oklch(from var(--accent) calc(l - 0.06) c h);
  --accent-tint: oklch(from var(--accent) l c h / 0.12);
}
```
