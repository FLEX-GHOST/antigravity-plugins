# React 19, Tailwind CSS v4, WCAG 2.2, WebGL2 CWV & Arabic RTL Static Engineering Laws (2025–2026)

Distilled from 60 authoritative engineering standards and 2025–2026 benchmarks across MCP 2025-11-25 architecture, Channelized Hybrid RRF retrieval (`Sverklo`, `ICAIIC 2026`), Structured Component Contracts (`LogicStamp`, `tsx-query`), bounded sharded runtime caching (`@zbsearch/sharded`), React 19 / Tailwind v4 / shadcn accessibility audits, Three.js / WebGL2 render-loop budgets, W3C CSS Containment L2, and Arabic RTL Core Web Vitals.

---

## 1. React 19 & Tailwind CSS v4 Component Discipline

1. **Direct `ref` Props Over `forwardRef`:** In React 19 and Tailwind v4 shadcn primitives, accept `ref` directly in component props (`function Button({ ref, className, ...props })`) instead of wrapping every primitive in `React.forwardRef`, and attach `data-slot="..."` attributes to sub-parts for clean CSS targeting without brittle descendant selectors.
2. **Replace Deprecated Legacy Toast Primitives:** Use `sonner` for toast notifications rather than legacy `@/components/ui/toast` / `useToast` wrappers.
3. **Zero Unnecessary State & Proper Effect Cleanup:** Compute derived UI state directly during render, initialize expensive state lazily (`useState(() => ...)`), and return deterministic cleanup functions from every `useEffect` / `useLayoutEffect` subscribing to DOM events, observers, or animation loops.

---

## 2. WCAG 2.2 AA & Keyboard Operability Beyond Static DOM Scans

Static DOM linters catch ~57% of WCAG 2.2 AA criteria; the remaining ~43% involve **keyboard traversal, focus visibility, and overlay operability**:

- **Minimum Pointer Target (`24×24px` AA / `44×44px` Touch):** Never style interactive `<button>` or `<a>` controls with `size-4` / `h-4 w-4` (`16px`) without an expanded hit area.
- **Icon-Only Links & Controls:** Every icon-only `<a>`, `<Link>`, or `<button>` MUST expose an accessible name via `aria-label`, `aria-labelledby`, or `.sr-only` text (`WCAG 4.1.2`).
- **`aria-activedescendant` Focusability:** Any combobox, listbox, or command-palette container using `aria-activedescendant` MUST include `tabIndex={0}` or `tabIndex={-1}` so keyboard focus lands predictably (`WCAG 2.1.1`).
- **Keyboard Parity on Non-Semantic Click Targets:** Never attach `onClick` to `<div>`, `<span>`, or `<li>` without either replacing it with `<button>` or providing `role`, `tabIndex={0}`, and `onKeyDown` (`Enter`/`Space`).
- **Context Menus & Overlays:** Ensure every popover, menu, and dialog has a deterministic keyboard trigger (`Shift+F10` / `Menu` key or dedicated trigger button), visible `focus-visible` ring across both Light and Dark themes, and `Escape` dismissal returning focus to the opener.

---

## 3. Core Web Vitals (LCP, CLS, INP) & W3C CSS Containment L2

- **Never Lazy-Load LCP / Hero Media:** Hero images and above-the-fold banners MUST use `loading="eager"` and `fetchPriority="high"`, never `loading="lazy"`.
- **Zero Cumulative Layout Shift (`CLS <= 0.1`):** Reserve explicit layout geometry on every `<img>`, `<canvas>`, skeleton, and dynamic loader via `width`+`height` attributes or CSS `aspect-ratio`; overlay dynamic loading states rather than inserting unreserved blocks.
- **CSS Containment on Dense Data & Feeds:** Scope style, layout, and paint invalidations on large scrollable tables, virtual lists, and notification feeds with `contain: layout paint style` or `content-visibility: auto; contain-intrinsic-size: auto 72px;`.

---

## 4. Three.js & WebGL2 Render-Loop Performance Law

**Severity Follows the Render Loop:** Code executing inside `useFrame()` or `requestAnimationFrame()` runs 60–120 times per second, so per-frame allocations outweigh static setup costs by orders of magnitude.

1. **Zero Per-Frame Heap Allocations:** Never call `new THREE.Vector3()`, `new THREE.Matrix4()`, `new THREE.Color()`, `new THREE.Quaternion()`, or `new THREE.Raycaster()` inside `useFrame` or `rAF`. Hoist module-level or ref-cached scratch objects and mutate them via `.set(...)`.
2. **Mandatory GPU Resource Disposal:** Call `.dispose()` on every `BufferGeometry`, `Material`, `Texture`, `RenderTarget`, and `WebGLRenderer` in `useEffect` teardown, verifying `renderer.info.memory.geometries` and `.textures` return to baseline after unmount.
3. **DPR Cap & Single Active View:** Cap pixel ratio via `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`, pause loops when `document.hidden` or off-screen (`IntersectionObserver`), and mount only the active viewport's WebGL scene rather than keeping multiple off-screen contexts alive.

---

## 5. Arabic RTL & Bilingual Bidi Production Checklist

- **Root Direction + Language:** `<html lang="ar" dir="rtl">` is mandatory — `lang="ar"` alone NEVER switches layout direction.
- **CSS Logical Properties Everywhere:** Replace physical `margin-left`/`margin-right`/`padding-left`/`padding-right` with `margin-inline-start`/`margin-inline-end` and `padding-inline-start`/`padding-inline-end`.
- **Zero Cursive Ligature Breakage:** Enforce `letter-spacing: 0` and `font-style: normal` on all Arabic text; wrap embedded LTR tokens (URLs, IDs, SKUs, numbers, code) in `<bdi dir="ltr">`.
- **LCP Font & Calligraphic Leading:** Preload critical Arabic WOFF2 subsets (`font-display: swap`), and reserve `line-height: 1.48–1.55` + `padding-block` for calligraphic Naskh display faces (`Amiri`, `Scheherazade New`).

---

## 6. Anti-Dilution Offline MCP & Code-Vault Architecture

- **Corpus Partitioning + Two-Stage Retrieval:** Keep documentation manuals isolated in `shard-docs.br`, lightweight **Structured Component Contracts** (`symbols`, `props`, `hooks`, `deps`, `aria`, `events`) in `shard-comp-index.br`, and full component implementations partitioned into 6 lazy-loaded category-group shards.
- **5-Channel Hybrid RRF + Multi-Signal Attribution:** Fuse `BM25F + Proximity + Trigram/Damerau + Exact-Symbol + Structural Contract` (`k=60`) with readability-aware re-scoring (`TSX`, restored symbols, ARIA traits, clean size sweet-spot) and emit explicit `matchedSignals[]` + MCP `2025-11-25` `resource_link` URIs.
- **Memory-Bounded LRU Shard Cache:** Cap resident heavy code shards to `MAX_RESIDENT_COMP_SHARDS = 2` so long-running sessions stay under a strict RSS budget while preserving sub-10ms cold startup.
