---
name: high-end-visual-design
description: Teaches the AI to design like a high-end agency. Defines verified loadable fonts, spacing, shadows, OKLCH surfaces, card structures, and GPU-safe animations that make a website feel expensive while rejecting AI-slop defaults and one-size-fits-all gimmicks.
---

# Principal UI/UX Architect & Motion Choreographer

## 1. Core Directive
- **Objective:** Engineer agency-tier digital experiences with tactile depth, clear spatial rhythm, crisp micro-interactions, and purposeful motion grounded in verified tokens (`design-vault-21st`).
- **The Variance Mandate:** Never reuse the exact same layout, radius, or palette twice in a row. Match archetype, corner radius, shadow physics, and font pairing to the **product domain** instead of forcing one gimmick across every site.

## 2. Strict Anti-Patterns
Avoid the following generic AI defaults:
- **Unstyled default fonts:** Defaulting blindly to unstyled `Roboto`, `Arial`, `Open Sans`, or `Helvetica` — and never assuming paid commercial fonts (like `PP Editorial New`) are installed when they aren't. Use **real, loadable open fonts** (`General Sans`, `Geist`, `Plus Jakarta Sans`, `DM Sans`, `Outfit`, `Manrope`, `Space Grotesk`, `Playfair Display`, `Lora`, `Libre Baskerville`, `Source Serif 4`, `Averia Serif Libre`, `Geist Mono`, `JetBrains Mono`, `IBM Plex Mono`; for Arabic RTL: `IBM Plex Sans Arabic`, `Cairo`, `Tajawal`, `Readex Pro`, `Amiri`).
- **Mismatched icon stroke weights:** Mixing two icon families on one screen. Choose **one** open-source family aligned to type weight (`Phosphor` thin/light/duotone, `Heroicons` `1.5px`, `Lucide` with `strokeWidth={1.5}` or `2`, `Tabler`, `Hugeicons`, `Remix` fill-based, or `line-md` animated draw).
- **Zero AI Aura (Wave-1 & Wave-2 Slop Bans):** Strictly ban **radial hero glow halos** (`radial-gradient(circle|ellipse ...)` clouds floating behind dark heroes), **faint repeating dark hero grids** (`repeating-linear-gradient(90deg|0deg)` / `grid.svg`), **blurred ambient orbs** (`blur-3xl`), **centered neon colored box-shadows** (`0 0 >=20px rgba(...)`), **gradient text headlines** (`bg-clip-text`), **forced dark-mode-only defaults**, AND **Wave-2 clichés** (mindless reflex cream + terracotta on every light page, a single token italic serif word inside a sans H1, or wide-tracked shouting uppercase eyebrow badges above every section). Follow **one physical key light (`145°` upper-left)** with layered downward contact + ambient shadows on light and tonal lightness elevation steps (`+3–5% L`) + crisp `1px` translucent shadow rings on dark (`design-vault-21st/references/zero-ai-slop-manifesto.md`).
- **Monotonous layouts:** Identical 3-column symmetrical Bootstrap grids repeated section after section with cramped padding.
- **Cartoon placeholder graphics for real physical products:** Never draw flat 1-path polygon SVG cartoons when a page showcases apparel, hardware, ceramics, or retail products — use real studio photography with clean transparent alpha cutouts (border flood-fill matting, never global key) or multi-layer physically lit shaders/canvas (`design-vault-21st/references/webgl-and-fluid-physics.md`).
- **Two-box folders & flat glass:** Never stack two raw boxes to imitate a macOS/glass folder (use one continuous Bézier folder `clip-path` with visible color bleed through `backdrop-filter: blur(22px)`). Never ship a showcase without visually inspecting rendered section screenshots at desktop (`1440px`) and mobile (`390px`).
- **Broken or sluggish motion:** Never use `transition-all`. Never use `linear` or sluggish `700–800ms` transitions for button hovers. Never animate `filter: blur()` across every scrolling block.

## 3. Creative Variance Engine (Pick 1 Vibe + 1 Layout)

### A. Verified Vibe & Surface Archetypes (Pick 1)
Cross-reference full Light + Dark OKLCH tokens via `design-vault-21st` (`scripts/theme_vault.py --export <slug>`):
1. **Precision Dark / Cobalt Tech (`21st-platform`, `vercel`, `supabase`):** Deep OKLCH neutral zinc (`0.141 0.004 285.824`) or pure `#000`, crisp translucent hairlines (`oklch(97.5% 0.002 286 / 0.075)`), dark inset top-edge card sheen (`0 0.25px 0.25px 0 #ffffff1f inset`), single sharp accent (electric cobalt, emerald, or pure white monochrome).
2. **Engineered Liquid Glass (Focal Controls, Sidebars, Docks & Widgets):** Dedicated `z-index: 0` isolated lens layer (`backdrop-filter: blur(<= 14px) saturate(150%)`, `--g-blur`/`--g-opacity`/`--g-edge`/`color-mix()` adaptive tinting — **never** `backdrop-filter: url(#svg-filter)` per Chromium `#404285923`), multi-stop inset specular rims + optional cyan-amber chromatic fringe (`mask-composite: exclude`), `evenodd` magnifier lens tab bars, zero text ghosting, and **mandatory WCAG 4.5:1 foreground contrast scrim**. Reserve blur for bounded panels, folders, expandable rails, docks, or widget cards — never attach persistent blur to full-width scrolling headers or every table row.
3. **Warm Editorial / Paper & Tangible Books/Stationery (`zen-linen`, `claude-amber`, `vintage-paper`, `sage-garden`):** Alabaster (`#faf9f5`), linen (`#E9E4D8`), or warm charcoal (`#262624`) paired with high-contrast serif display accents (`Playfair Display` italic, `Libre Baskerville`, `Lora`), terracotta/sage/cobalt-ink accents, pull-out 3D book spines (`editorial-books-and-stationery.md`), paper crease lighting, and real-nib signature ink choreography.
4. **Clinical / Soft Structuralism (Consumer / Health / Portfolio):** Pure `#ffffff` / `#fafafa` canvases, art-directed photography, hairline `#e5e7eb` dividers, sharp dark rectangular or clean `0.5rem` CTAs, subtle radial dot studio desks (`22px × 22px`, `0.13` opacity).
5. **Swiss Grid / Neo-Brutalist (`swiss-red`, `neo-brutalism`):** Razor-sharp `0px` radii, bold structural `1px–2px` borders, hard offset shadows (`3px 3px 0` or `4px 4px 0`), high-contrast typographic hierarchy.

### B. Layout Archetypes (Pick 1)
1. **Asymmetrical Bento:** Varied CSS Grid spans (`col-span-8 row-span-2` paired with stacked `col-span-4` tiles), collapsing to `grid-cols-1 gap-6` below `768px`.
2. **Tactile Physical Stage:** Interactive hero centerpiece (e.g., 3D frosted glass folder cards peeking documents on hover, 1D physics product rail, stacked Wallet cards, or interactive preview frame) surrounded by calm whitespace.
3. **Editorial Split:** Strong display typography + CTA on one side, framed visual/shader (`@paper-design/shaders-react`)/scrollable showcase on the other; stacks vertically below `768px`.
4. **Z-Axis Cascade:** Selectively layered physical cards (`-2deg` to `3deg` depth offsets) that reset all rotation and negative overlap below `768px`.

**Viewport Safety:** Always use `min-h-[100dvh]` (or `100svh`) instead of `h-screen` to prevent iOS Safari viewport jumps.

## 4. Optional Signature Craft Techniques (Apply Selectively)

Match these to your chosen archetype — do **not** apply every technique on every site:

- **Double-Bezel (Nested Hardware Enclosure):** Ideal for `Precision Dark` / `Soft Structuralism` hero mockups & showcase frames. Outer shell (`p-1.5`, `border border-white/10`, `rounded-[20px]`) wrapping an inner core with **mathematically concentric radius** (`inner = outer - padding`, e.g. `rounded-[14px]`) and subtle top inset sheen. Skip for `Swiss Grid` / `Neo-Brutalist` (`0px`).
- **Button-in-Button Trailing Icon:** Great for rounded-pill agency heroes (`Agency Hero` archetype) — place trailing arrow inside a circular inner well (`size-8 rounded-full`). For clinical luxury, Swiss editorial, or monochrome dev tools, use crisp rectangular / `10px` radius buttons instead.
- **Spatial Rhythm & Eyebrows:** Give major sections generous vertical breathing room (`py-20` to `py-32`). Use eyebrow labels **sparingly** (sentence case or subtle muted mono, NOT a `10px uppercase tracking-[0.2em]` pill stamped over every heading). For Arabic script (`dir="rtl"`), **always** keep `letter-spacing: 0`.
- **Dark Card Specular Sheen (replaces flat borders):**
  ```css
  box-shadow:
    0 12px 24px 0 #ffffff08 inset,
    0 0.5px 0.5px 0 #ffffff0f inset,
    0 0.25px 0.25px 0 #ffffff1f inset,
    0 48px 72px -12px #0000003d;
  ```

## 5. Motion Choreography & Timing Discipline

- **Explicit properties only:** `transition: background-color 180ms, color 180ms, box-shadow 180ms, transform 180ms cubic-bezier(0.16, 1, 0.3, 1);` — never `transition-all`.
- **Crisp press feedback:** `:active { transform: scale(0.97); }` (`120ms`).
- **Duration tiers:** micro-hovers/toggles `120–220ms`; popovers/drawers `220–320ms`; section/hero entrances `350–520ms` (`cubic-bezier(0.16, 1, 0.3, 1)` or spring physics via `motion`).
- **Clean scroll reveals:** Animate compositor-only `transform` (`translateY(16px..24px) -> 0`) and `opacity` (`0 -> 1`) via `IntersectionObserver` / `whileInView` (`viewport={{ once: true }}`). Never attach `window.addEventListener('scroll')` layout reads or per-card `blur-md` transitions.
- **Reduced motion:** Always wrap animations with `@media (prefers-reduced-motion: reduce)` or Motion's `useReducedMotion()` so states resolve cleanly without motion sickness.

## 6. Performance & Accessibility Guardrails
- **GPU-Safe Animation:** Animate `transform`, `opacity`, and `clip-path` only; avoid animating `top`, `left`, `width`, `height`.
- **Blur & Canvas Budget:** Limit `backdrop-filter` to bounded focal elements (sticky nav, dialogs, focal glass widgets) — never giant scrolling wrappers. Cap active WebGL canvases at `<= 1` per viewport.
- **Grain Overlays:** Single fixed `pointer-events-none` element (`opacity: 0.03`), never inside scrolling lists.
- **Contrast & Focus:** Minimum `4.5:1` body text contrast (`>= 3:1` large display/UI), including over refractive glass; visible `:focus-visible` ring (`2px solid oklch(var(--ring))`, `2px` offset).

## 7. Pre-Output Checklist
- [ ] Domain-matched Vibe + Layout archetype selected (not generic dark purple orbs)
- [ ] Loadable open fonts verified (and `letter-spacing: 0` on all Arabic/RTL text)
- [ ] Single coherent icon family with consistent stroke width across the UI
- [ ] Corner radius, borders, and CTA shape match the chosen archetype (no forced Double-Bezel on `0px` Swiss/Brutalist layouts)
- [ ] Zero `transition-all`, zero scroll-wide `blur-md`, explicit durations (`<= 220ms` micro, `<= 520ms` entrance)
- [ ] `prefers-reduced-motion: reduce` honored and mobile collapses cleanly below `768px`
- [ ] Every glass/tinted surface passes WCAG `4.5:1` contrast with visible `:focus-visible` states
