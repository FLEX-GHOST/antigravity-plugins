# E-Commerce Storefronts, Command Palettes (`⌘K`) & Documentation Shells

Distilled from Constellation `cmdk`, HextaUI & Youj Storefront systems, Mintlify v2, Fumadocs, and verified local commerce clones.

## 1. Command Palette (`⌘K` / `Ctrl+K`) Accessibility & UX Standard

A production Command Palette is a real navigation & action surface, never a decorative search box:
- **Global Shortcut & Focus Restoration:**
  - Listen for `(e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k"` (prevent default browser search), store `document.activeElement` before opening `<dialog>.showModal()`, focus the search `<input>`, and restore focus to the original trigger on `close` / `Escape`.
  - Allow quick jump shortcuts (e.g., `G` then `O` for Orders, or direct view switching & theme toggling from inside `⌘K`).
- **ARIA Combobox Semantics:**
  - Input carries `role="combobox"`, `aria-expanded="true"`, `aria-controls="cmd-listbox"`, `aria-activedescendant="<active-option-id>"`.
  - Grouped results (`Navigation`, `Actions`, `Quick Filters`, `Records`) render inside `role="listbox"` with `role="option"` and `aria-selected="true|false"`.
  - Support `ArrowDown`, `ArrowUp` (wrap cleanly across visible filtered options), `Enter` (execute + close), and `Escape` (dismiss).
  - Show a crisp empty state (`"No commands matching '<query>'"`) and a compact footer hint bar (`↑↓ Navigate · ↵ Select · Esc Close`).

## 2. E-Commerce Product Grid, Variant Swatches & Optimistic Bag Drawer

- **Clean Filter Architecture:**
  - Combine category tabs (`All`, `Hardware`, `Desk`, `Lighting`, `Audio`), sort selector (`Featured`, `Price: Low -> High`, `Price: High -> Low`, `Rating`), and **removable active filter chips** (`"Hardware ×"`, `"In Stock ×"`, `"Clear all"`) so users always know why results are narrowed.
  - Persist filter state cleanly in URL hash/query params when appropriate so reload/share preserves selection.
- **Product Card Discipline:**
  - Reserve consistent aspect ratio (`aspect-ratio: 4 / 3` or `1 / 1`) with `object-fit: cover` (for framed editorial photos) or generous breathing padding inside tonal studio niches (for transparent product cutouts — never crop bottle/product edges!).
  - Render **accessible variant swatches** (`role="radiogroup"`). **Never remove sold-out variants from keyboard focus** (`disabled` skips tab focus and hides availability info) — instead mark them with `aria-disabled="true"` + diagonal strike indicator, letting users click/focus to toggle a `"Notify me when back in stock"` confirmation state.
  - Keep currency alignment crisp (`tabular-nums`), show subtle compare-at pricing only when discounted, and avoid fake urgency countdown timers.
- **Optimistic Bag / Cart Drawer:**
  - Adding an item immediately updates badge count, animates into a slide-over drawer (`<aside>` or `<dialog>`), shows inline quantity steppers (`- / qty / +`), free-shipping progress threshold, real subtotal + tax calculation, and a one-click `Undo` toast if an item is removed.

## 3. Three-Column Documentation Layout (Mintlify v2 & Fumadocs Standard)

- **Layout Geometry:**
  - Desktop (`>= 1100px`): Left navigation sidebar (`220–248px`), centered prose reading column (`max-width: 68ch` for optimal line length `60–75` chars), right sticky `"On this page"` ToC (`200–220px`).
  - Tablet/Mobile (`< 1100px`): Collapse right ToC into a compact top `"On this page"` `<details>` or popover dropdown so zero horizontal overflow occurs.
- **Deterministic Zero-Glitch ToC Scroll-Spy:**
  - Observe heading anchors (`section[id]` / `h2[id]`) with `IntersectionObserver` (`threshold: 0`, sticky-header `rootMargin`), track active intersections in a `Set`, and lock updates during click-initiated smooth scroll via `scrollend` + `AbortController` + `1100ms` fallback.
- **Tabbed Copyable Code Blocks & Callouts:**
  - Group multi-language snippets (`cURL`, `TypeScript`, `Python`, `Go`) behind `role="tablist"` tabs with one shared `Copy` button that swaps cleanly to `Copied` (`aria-live="polite"`) for `1800ms` without shifting layout width.
  - Enforce `white-space: pre-wrap; overflow-wrap: anywhere;` or cleanly contained horizontal scroll (`overflow-x: auto; max-width: 100%; min-width: 0;`) inside `<pre>` so code blocks never expand past the card boundary.
  - Provide structured semantic callouts (`Note`, `Warning`, `Tip`) using crisp 1px borders + domain icons from `icons-vault.json` (never emojis or neon glow boxes).
