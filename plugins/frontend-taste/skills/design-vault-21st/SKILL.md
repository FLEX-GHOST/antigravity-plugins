---
name: design-vault-21st
description: Design vault with 677 Light+Dark OKLCH Tailwind v4 themes across 24 categories, 50-rule ui_review.py, Zero-AI-Aura & 60/120fps WebGL/blur/drawer budgets, Single-Owner Anti-Duplication Chrome & Apple iOS 26/27 Icon-Only Back Button, Zero-Overflow @container Containment, Structured Table Alignment & 8-Variant Divider Vault, Silent Auto-Sync, ATLAS Liquid Glass, Zenith/Corbel/Draggable Dashboards, Checkout/Receipts/Slide-to-Confirm, Upload Queues, WCAG Forms/Alerts, Steppers, Flux Loaders, Live Notification Feeds, 35-Screen/47-Pattern Matrix, 1,576 inline SVGs (36,684 catalog), and 122 fonts.
version: 4.0.0
license: MIT
---
# Design Vault Intelligence, Production Archetypes & Component Blueprints (`v4.0.0`)

Verified design tokens, **677 complete Light+Dark OKLCH/Tailwind v4 themes & company brand systems across all 24 style/mood categories**, **ATLAS Liquid Glass + Zenith & Corbel Dashboards + Draggable Multi-Span Widget Grids + Pure-SVG Analytics Bento + Commerce/Checkout/Receipts/Slide-to-Confirm + Bounded Upload Queues + WCAG Forms/Password Strength/Alerts + Error-Aware Steppers/Flux Loaders/Live Notification Feeds + Complete 35-Screen / 47-UI-Pattern Engineering Matrix**, **39 structured production recipes**, an **Exa-verified Zero-AI-Aura Manifesto**, a **60/120 FPS Chromium Rendering & WebGL Budget**, and **2 offline zero-dependency Python CLIs** (`theme_vault.py` & **42-rule** `ui_review.py`). See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for full MIT / Apache-2.0 attribution.

## 1. Progressive-Disclosure Reference Map

Load only the reference matching your active task:

| Task | File | Contents |
| :--- | :--- | :--- |
| **Single-Owner Chrome, Anti-Duplication & Apple iOS 26/27 Back Button** | [`references/single-owner-chrome-and-anti-duplication.md`](references/single-owner-chrome-and-anti-duplication.md) | Shell vs page-body ownership matrix, zero doubled Back/Refresh/Retry/Close/CTA controls, pre-flight parent-shell audit, Apple HIG iOS 26/27 icon-only circular `chevron.backward` platter (`44px` hit target, RTL mirroring, zero visible `"Back"`/`"رجوع"` text) |
| **Zero-Overflow Containment, Dividers, Tables, Auto-Sync & 120 FPS Drawers** | [`references/layout-containment-dividers-and-tables.md`](references/layout-containment-dividers-and-tables.md) | `@container` zero-clip cards & pills (`320px–4K`), `minmax(0, 1fr)` / `min-width: 0` / `overflow-wrap: anywhere`, anti-dead-space, 1:1 table alignment parity & hairline column dividers, 8-variant zero-dep `Divider` vault, visibility-aware silent auto-refresh, 120fps composite drawers & always-latest-stack verification law |
| **Draggable Widget Grids & Pure-SVG Analytics Bento** | [`references/draggable-grid-and-analytics-bento.md`](references/draggable-grid-and-analytics-bento.md) | 4-span backtracking bin-packer (`sm/wide/tall/lg`), multi-tile swap, `18%` inset hysteresis, `350ms` touch hold + `Alt+Arrow` keyboard reorder, zero-lib Catmull-Rom spline + nice ticks + edge-clamped tooltip, expandable sidebar, data table & timeline |
| **Commerce, 3D Credit Cards, Checkout, Slide-to-Confirm & Receipts** | [`references/commerce-checkout-receipts-and-confirmations.md`](references/commerce-checkout-receipts-and-confirmations.md) | 3D CVV flip + 16-slot odometer + middle masking, glass payment tabs, integer-cent `CheckoutSummary` (`+` pending disclaimer), roving-tabindex delivery radio, velocity/click-nudge Slide-to-Confirm, perforated barcode ticket & drag-to-tear thermal receipt printer |
| **File Uploads, Multi-File Dropzones, Transfer Queues & File Trees** | [`references/file-uploads-and-transfer-queues.md`](references/file-uploads-and-transfer-queues.md) | `:has(input:focus)` `sr-only` dropzone, drag-depth safety, blob URL cleanup, 5-state concurrency-capped `UploadQueue` (`queued/uploading/paused/done/error`) with byte-weighted progressbar & `aria-live`, recursive RTL-safe `FileTree` |
| **Forms, Password Strength, WCAG Radio Errors & `:has()` Alerts** | [`references/forms-validation-alerts-and-a11y.md`](references/forms-validation-alerts-and-a11y.md) | Anti-guessable password meter (`role="meter"`, `700ms` debounced `aria-live`), zero-CLS `InputWithFeedback`, zero-JS CSS `:has()` 2-col `Alert` (6 variants), `combineAriaDescribedBy` `radiogroup` error wiring, split auth, onboarding & stacked variable toasts |
| **Steppers, Error Steps, 3D Flux Loaders, Live Notifications & Social** | [`references/steppers-loaders-notifications-and-feeds.md`](references/steppers-loaders-notifications-and-feeds.md) | `1000px`-perspective `ProgressiveFluxLoader` + OKLAB gradient, RTL hyperbolic rubber-band error `Steps` + `<nav><ol>` vertical `Stepper`, smart hover+focus pause `LiveNotificationFeed` (8 card archetypes), `SocialCard`, AI flywheel, calendar, 3D wheel date picker, empty state & liquid modal |
| **Complete 35-Screen & 47-UI-Pattern Engineering Matrix** | [`references/app-screens-and-ui-patterns-matrix.md`](references/app-screens-and-ui-patterns-matrix.md) | Master architectural lookup covering all 35 app screen archetypes and 47 core UI pattern families with layout invariants, WCAG 2.2 contracts, and anti-slop rules |
| **Corbel Multi-Palette Sales Dashboard** | [`references/corbel-sales-dashboard-architecture.md`](references/corbel-sales-dashboard-architecture.md) | 4-palette (`pastel/mono/ocean/sage`) `--cb-*` tokens, `--cb-sat` monochrome auto-desaturation, local accent-tile token re-pointing, rolling Odometer, Gauge, RevenueChart & 7×24 Heatmap |
| **Enterprise SaaS Dashboards & Data Grids** | [`references/saas-dashboard-and-datagrid.md`](references/saas-dashboard-and-datagrid.md) | Monochrome OKLCH tokens (Linear/Stripe/Zenith), Headline->Chart->Table rhythm, TanStack Table/Virtual 8ms scroll budget, APG `role="grid"` roving tabindex, CSV export, sparklines, 1.5s pale-fade row highlights, multi-script worst-case truncation |
| **E-Commerce, `⌘K` Command Palette & 3-Col Docs** | [`references/ecommerce-docs-and-cmdk.md`](references/ecommerce-docs-and-cmdk.md) | Constellation `cmdk` ARIA combobox + focus restore, filterable catalog + removable chips + accessible sold-out swatches + optimistic bag drawer, Mintlify v2 / Fumadocs 3-column sticky `scrollend` ToC + tabbed copyable code blocks |
| **Media Scrubbing, Proximity Lightbox & Foley** | [`references/media-lightbox-and-foley.md`](references/media-lightbox-and-foley.md) | Commit-on-release `pointerup` scrubbing (zero chipmunk speed-up), centroid-checked Play/Pause morph, unified single-speaker 4-stage `dir="ltr"` elastic volume bar (`Math.pow(v, 1.45)`), WWDC25 proximity Liquid Glass Lightbox HUD, anti-sound-slop CC0 Foley |
| **Zero-AI-Aura Manifesto (Exa-verified)** | [`references/zero-ai-slop-manifesto.md`](references/zero-ai-slop-manifesto.md) | Wave-1 & Wave-2 AI tell eradication (no radial hero glow, no faint dark grid, no neon shadows, no gradient text, no shouting eyebrows, no reflex cream+terracotta), Echo UI single-key-light physics, Jakub Krehel shadow-ring edges, `[hidden]` CSS guard |
| **60/120 FPS Rendering & WebGL Budget (Exa-verified)** | [`references/rendering-60fps-budget.md`](references/rendering-60fps-budget.md) | 12 Chromium/Blink jank killers: bans `backdrop-filter: url(#svg)` (`#404285923`), `backdrop-filter` + `clip-path: path(...)` inside 3D containers (`#40241108`), `width`/CSS-var mutations in `rAF`, unpromoted moving children (`RasterTask` storms), live static `<canvas>` layers, `box-shadow` transitions, `void offsetWidth`, and idle `translate3d` bloat |
| **Sensory Multi-World Sites & 240 Hz Physics Auth** | [`references/sensory-worlds-and-physics-auth.md`](references/sensory-worlds-and-physics-auth.md) | Full-bleed editorial sensory world architecture (haute parfumerie pen-tool crystal cutouts, physical cap uncap + collar-seated macro metallic atomizers, foreground `z:10` volumetric curl-noise mist + zero 3D Z-clipping + real CC0 spray/cap foley, uncropped atelier gallery niches, beverage pour wave, culinary 2.5D conveyor, showroom fashion rack with real `XS–XL` sizing) and 240 Hz Falling Password + Orbital Spinner OTP physics |
| **47 Light+Dark OKLCH themes & Tailwind v4** | [`references/themes-oklch.md`](references/themes-oklch.md) | 17 live `21st.dev` OKLCH themes + 30 `tweakcn` Apache-2.0 presets (`ΔL/ΔC = 0.0000`), `@theme inline` bridge, portability rule, 100 editor preset index |
| **WebGL shaders, fluid physics & physical realism** | [`references/webgl-and-fluid-physics.md`](references/webgl-and-fluid-physics.md) | Production blueprints: coupled 2-substep 1D apparel rail collision + FLIP 360° spin modal, continuous `340×272` Bézier glass folders + progressive fBm optical canvas + SVG specular rims, dual-shader WebGL Liquid Checkout, SDF Metaball Navbar & Sobel-Bevel Prism Hero shaders, MIT `FlutedGlass` |
| **Unlocked Pro-to-Free Ecosystems (2024–2026)** | [`references/unlocked-pro-ecosystems.md`](references/unlocked-pro-ecosystems.md) | Exa-verified formerly paid/gated suites now MIT/free: `GSAP 3.13` (all Club plugins), `Cult UI` (58 Pro MIT: Dynamic Island, mockups), `Packery v3` (MIT), `Tremor Blocks` (~300 MIT dashboard blocks), `Nuxt UI v4` (merged Pro), `Tiptap v3` (10 MIT extensions), `Bryntum 8` MIT, `Reshaped`, `Ignite UI`, `Gravity UI`, `Oxbow UI`, `Hampton UI` + commercial license trap checks |
| **Runnable React 19 + CSS recipes** | [`references/component-recipes.md`](references/component-recipes.md) | Copy-ready code: `LiquidGlassButton` + Toggle, Adaptive Material Workbench, Squash-Stretch `evenodd` Tab Bar, Expandable Sidebar, Weather/Music/Calendar suite, `GlassFolderCard`, `useRailPhysics`, `FanDeckCard`, fixed-DOM `CardWallet`, `AuthPanel` |
| **Liquid Glass, ATLAS Dashboard & Surfaces** | [`references/liquid-glass-and-surfaces.md`](references/liquid-glass-and-surfaces.md) | `.g3-root` dark inset sheen, isolated `z-index: 0` lens math, `--gw`/`--gn` Clear/Frosted/Solid material & `color-mix()` tint palettes, **10 Glass UI Archetypes**, **ATLAS Workspace Liquid Glass Dashboard** blueprint (photorealistic interior + dual-bevel crystal stage + pine-teal KPI anchor + `ResizeObserver` pill docks + `prefers-reduced-transparency`), WCAG `4.5:1` contrast guard |
| **Books, Pens, Page-Flip & Stationery** | [`references/editorial-books-and-stationery.md`](references/editorial-books-and-stationery.md) | Production 3D pull-out bookshelves (`layoutShelf` + varied spine heights), interactive 3D acrylic pen rack & cap-pop tester (Iraqi & global stationery SKUs), Householder half-plane paper curl + WebAudio page-turn foley, tangent calligraphy fountain pen, inline SVG marks & torn desk calendar pads |
| **Interaction specs & 5 Auth archetypes** | [`references/tactile-interactions-and-auth.md`](references/tactile-interactions-and-auth.md) | Full behavioral blueprints for folders, 1D product rail + 4 e-commerce hover cards, 5 Auth/OTP systems, floating dock, text shimmer, templates |
| **Icons (17,579), fonts (122) & 78 categories** | [`references/icons-fonts-and-catalog.md`](references/icons-fonts-and-catalog.md) | 11 open-source icon sets + SVG signatures + `--icon-stroke` + hover-draw (`pathLength="1"`), 38 icon categories, 51 Sans / 41 Serif / 30 Mono fonts, 78 categories |
| **Official MIT `21st.dev` workflow skills (9)** | `references/official-skills/` | SHA-256 verified [`21st-ui-reference.md`](references/official-skills/21st-ui-reference.md), [`21st-ui-build.md`](references/official-skills/21st-ui-build.md), [`21st-ui-explore.md`](references/official-skills/21st-ui-explore.md), [`21st-ui-review.md`](references/official-skills/21st-ui-review.md), [`21st-design-sync.md`](references/official-skills/21st-design-sync.md), [`21st-cli-use.md`](references/official-skills/21st-cli-use.md), [`21st-ai.md`](references/official-skills/21st-ai.md), [`21st-registry.md`](references/official-skills/21st-registry.md), [`21st-video.md`](references/official-skills/21st-video.md) |

## 2. Bundled Offline CLI Tools (Zero Dependencies)

### A. Theme, Font & Icon Vault (`scripts/theme_vault.py`)
```bash
python scripts/theme_vault.py --list
python scripts/theme_vault.py --search "warm editorial"
python scripts/theme_vault.py --export claude-amber --format v4
python scripts/theme_vault.py --export mocha-mousse --format raw
python scripts/theme_vault.py --export swiss-red --format json
python scripts/theme_vault.py --icons --animated
python scripts/theme_vault.py --icons --style fill
python scripts/theme_vault.py --fonts --group serif
python scripts/theme_vault.py --presets
```

### B. Deterministic Local UI Reviewer (`scripts/ui_review.py` — 40 Rules)
Offline Python port of MIT `@21st-dev/cli` `21st review` (+ `21st-portability-oklch-var`, 6 Zero-AI-Aura checks, 5 Chromium 60/120fps performance gates, and **11 empirical production bug gates**):
```bash
python scripts/ui_review.py src/
python scripts/ui_review.py src/ --fix
python scripts/ui_review.py src/ --strict --json
```
Catches all 16 accessibility/motion/responsive/portability defects, 6 AI-slop aura defects, 5 Chromium 60/120fps performance killers, AND 11 empirical regression gates (`rtl-arabic-letter-spacing`, `rtl-arabic-tight-leading`, `perf-forced-reflow-void-offset`, `media-scrub-pointermove-currenttime`, `audio-slop-hover-or-oscillator`, `perf-fixed-backdrop-blur`, `perf-3d-backdrop-filter`, `css-unqualified-hidden-otp-input`, `ui-cliche-icon-name`, `ui-unspaced-json-preview`, `a11y-missing-reduced-motion`). Suppress an intentional exception only with a reason: `21st-review-disable-next-line <rule-id> -- <reason>`.

## 3. Mandatory Build Execution Contract

1. **Reference first:** Inspect existing project tokens (`globals.css`, `components.json`, `.21st/design.json`) and load at least one matching reference file above before writing JSX.
2. **Pick domain-true OKLCH theme:** Run `theme_vault.py --search "<domain>"` → export via `--format v4` into `globals.css`. Inside `.tsx/.jsx`, **always use semantic utilities (`bg-primary`, `text-muted-foreground`) or `var(--color-primary)`**, never raw `oklch(var(--primary))`.
3. **Engineer surfaces properly:**
   - Dark elevation: top-edge inset highlights (`0 0.25px 0.25px 0 #ffffff1f inset`) + subtle hairline (`oklch(97.5% 0.002 286 / 0.075)`).
   - Liquid Glass: isolated `z-index: 0` lens layer (`backdrop-filter: blur(<= 14px)` + adaptive `color-mix()` tinting), `mask-composite: exclude` travelling/chromatic specular rim, `evenodd` cutout lens magnification, **mandatory WCAG `4.5:1` scrim**, `prefers-reduced-transparency` fallback (NEVER `backdrop-filter: url(#svg)` — Chromium `#404285923`).
4. **Fix observed community pitfalls automatically:**
   - Never put dark ink over transparent glass against dark/cobalt imagery.
   - Never use placeholder-only or inside-right labels — render explicit `<label htmlFor>` above inputs.
   - Primary submit CTAs MUST be solid high-contrast (`bg-primary text-primary-foreground`), clearly distinct from outline OAuth buttons.
   - Keep DOM order fixed in stacked decks (`--depth` CSS var) so transitions animate smoothly without remounting nodes.
   - Bind 3D hover tilt listeners on outer non-rotating hit-boxes to prevent edge flicker.
   - Always keep `letter-spacing: 0` on Arabic / RTL (`dir="rtl"`) text regardless of theme `--letter-spacing`.
5. **Run deterministic review before completion:** Run `python scripts/ui_review.py <changed-files>` (or `npx -y @21st-dev/cli review <path>`), fix proven errors/warnings, and report findings with file:line attribution.

## 4. Official `@21st-dev/cli` Registry Commands (Optional Live Access)

`init --design-context`, `review`, `logo`, and `theme` work without a paid plan:
```bash
npx -y @21st-dev/cli init --design-context
npx -y @21st-dev/cli search "pricing table" --context auto
npx -y @21st-dev/cli logo "stripe" --json
npx -y @21st-dev/cli theme <id>
npx -y @21st-dev/cli review src/ --fix
npx -y @21st-dev/cli add <author>/<slug>
```

## 5. Cross-Skill Escalation

- Full anti-slop page orchestration & browser gate scripts → `design-taste-frontend` / `impeccable` / `unslop`
- Custom 24×24 SVG icon linting → `svg-icon-generator` (`scripts/icon_lint.py`)
- Spring/gesture interruptibility → `gestures` / `animate` / `emil-design-eng`
- Custom GLSL/WebGL shaders & R3F → `threejs-webgl`
- Baseline 2024–2026 CSS & Arabic RTL → `modern-css-and-media`
