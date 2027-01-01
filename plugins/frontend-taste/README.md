<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Frontend Taste Plugin Logo" />
</p>

# Frontend Taste (`v9.6.0`)

A zero-runtime-dependency offline **MCP `2025-11-25`** frontend engineering suite, **14-shard Zero-Loss design vault (`8,468` AST-verified components incl. `59` verbatim TSX, `415` offline local fonts across `68` families incl. `359` `29LT` Arabic+Latin `.woff2`, `4,434` inline SVGs incl. `2,886` animated + `2,285` Motion TSX animated icons + `1,432` logo SVGs + `928` DT + `1,512` Phosphor + `105` Curated + `413` curated photos + `338` media assets, `0` disk orphans across `4,835` files)**, **official Tailwind CSS v4.3.3 26-family OKLab palette engine**, **token-budgeted cross-domain discovery (`discover_frontend`)**, **full live disk-backed `unslop` skill (`skills/unslop/`, CC BY 4.0 © Damir Sokolovsky `@heydamir`)**, **100% offline Enterprise `Taste Hub` Workbench MCP App (`ui://frontend-taste/hub.html`, `163` live zero-error offline sandboxes, zero external font CDNs)**, W3C DTCG `2025.10` + `shadcn` registry exporter, SVG, 3D/WebGL, motion, Arabic RTL, WCAG 2.2, and architecture toolkit for **Google Antigravity**.

---

## Highlights in `v9.6.0`

- **Single-Owner Chrome & Zero Double Search:** Removed duplicate Dashboard header `Search ⌘K` (replaced with `7D | 30D | 90D` timeframe pill; sidebar `Jump to… ⌘K` is the sole canonical search trigger) and visually separated global `⌘K` Command Palette in the app rail from scoped filter inputs (funnel icon + `Filter …`).
- **`163/163` Zero-Error Live Offline Sandboxes (`mcp/lib/preview-builder.mjs`):**
  - **All `7` Showcase Sites Fixed:** Proper per-module isolated ES module bundler + `MutationObserver` dynamic `<img>` data-URI interceptor fixing `Aura Parfum` (inlined bottle/hero WebPs + 11 ES modules), `Flyon StoreOps` (4 inlined scripts + product/card PNGs), `ATLAS Liquid Glass` (10 inlined scripts + coastal dusk WebP), `Pour Club` & `Sushi Verse` (ES modules + product WebPs), `Zenith SaaS` (root `index.html` instead of `404/index.html`, Next.js hydration scripts stripped, full Tailwind SSR intact), and `Weatherly Glass` (offline React+Recharts IIFE bundle + local `casablanca_dusk.webp` + deterministic offline Open-Meteo forecast shim).
  - **All `25` WebGL2 FX Shaders Fixed (incl. `duotone-grade`):** Mounted via `fxRuntime.mount(stage, efMod, { palette, seed })` inside `requestAnimationFrame` so all default shader uniforms and OKLab palettes resolve properly, with live `Night | Sand | Cobalt | Paper | Seed` toolbar.
  - **Newly Activated Live Sandboxes:** `27` live `diagram.js` Diagrams (with inlined SVG icons), `5` live WebGL2 procedural 3D Print Objects (`print-cup`, `print-globe`, `print-lamp`, `print-wheel`, `print-cards`), live `Stackline Motion Kit`, and `0` broken local images across all `18` Moments, `11` Scenes, `11` Heroes, `19` UI Fragments, `20` FX Comps, and `3` Unslop Examples.
- **`415` Offline Local Fonts (`359` `29LT` Arabic+Latin `.woff2` across `37` Families) + Fontshare-Grade Specimen Manager:**
  - Imported all `359` unique `29LT` `.woff2` files + bilingual `catalog.json` metadata (`category`, `categoryAr`, `classification`, `glyphCount`, `isVariable`), grouped cleanly into `68` collapsible family cards with live font-size slider (`16–56px`), live bilingual Arabic/English specimen bar (`letter-spacing: 0; font-style: normal` on Arabic), script filters (`All | Arabic · 29LT | Latin & Mono | Variable`), one-click offline `FontFace` loading, `@font-face` CSS export, plus full tabs for `Impeccable (3,076)` and `Google Catalog (1,934)`.
- **Expanded Vault Coverage (`0` Hidden Datasets, `0` Disk Orphans):**
  - Extracted & indexed `43` official `shadcn/ui` Radix TSX primitives from `shadcn-components.tar.gz` (`59` verbatim TSX total, `8,468` total components across `795` categories).
  - Surfaced `413` vetted `Curated Photos` (`16` trades), `1,512` `Phosphor` icons, `105` `Curated UI` icons, `3` interactive `Motion/Art/Shadcn Kits`, and Arabic/29LT font discovery in `discover_frontend` and `⌘K` Command Palette.

## Previous Milestones (`v9.5.0`)

- **Enterprise `Taste Hub` Workbench Complete Redesign (Linear / Vercel Geist / Stripe / SableUI architecture):**
  - Replaced stacked horizontal bars and 7-dropdown walls with a full-viewport (`100vh`) **tri-pane app shell** with independent scrolling panes: a **4-group collapsible sidebar rail** (`Foundations`, `Catalog`, `Playground`, `Intelligence` — 16 organized workspaces, `[` shortcut, mobile drawer), ONE crisp `44px` breadcrumb header bar, anchored **Filters popovers** + removable active filter chips, and a **global `⌘K` Command Palette** (`↑↓↵Esc`, live cross-vault async search across sections, themes, components, and icons).
  - **4-Tab Executive Theme Inspector (`Preview` | purpose-grouped `Tokens` | `Contrast` | `Export`)** giving full breathing room to the upgraded SaaS Dashboard (`sidebar-07` rail + Fritsch-Carlson monotone Area/Bar/Donut chart w/ `--popover` crosshair tooltip).
- **REA-Verified Complete Component Extraction (`8,425` total, `16` verbatim TSX, `0` parse failures):**
  - Audited via **REA `analyze_javascript_application`** (`ev_317f5013...` & `ev_c1bd77b1...`, `5/5` complete syntax & AST check): exact `scroll-area/reui-scroll-area` (matching `21st.dev/@sean0205/components/scroll-area` 1:1 with `radix-ui`, `@/lib/utils`, `viewportRef`, `viewportClassName`), `scroll-animation/arc-gallery` (`24 KB` WebGL2), `scroll-animation/container-scroll-animation` + `scroll-animation/container-scroll-animation-demo` (`HeroScrollDemo`), and `scroll-animation/cursor-reel-reacthive` (`9.6 KB`).
- **`5,171` Animated Icons & Logos (184× expansion from `28` `line-md`):**
  - **Inline Animated SVGs (`2,886` inside `icons-vault.json`, total `4,434` inline SVGs):** `line-md` (`28 → 1,233`, MIT SMIL), `pixilui` (`1,490`, MIT scoped CSS-animated SVGs), `pixilui-logo` (`163` animated brand marks).
  - **Animated React Motion TSX (`2,285` with clean JSX-extracted `<svg>` previews):** `animateicons-lucide` (`999`, MIT), `animateicons-huge` (`501`, MIT), `lucide-animated` (`469`, MIT), `heroicons-animated` (`316`, MIT).
- **Upgraded `Taste Hub` Charts & Full SaaS Sidebar Anatomy (short tab title `Taste Hub`):**
  - Smooth Fritsch-Carlson monotone cubic Bezier **Area / Grouped Bar / Donut** chart switcher with vertical gradient fills, horizontal dashed gridlines, named legend (zero floating dots), and live hover crosshair + `--popover` / `--popover-foreground` tooltip.
  - Full **`sidebar-07` / SaaS Sidebar** preview honoring `--sidebar-primary-foreground`, `--sidebar-accent-foreground`, and `--sidebar-ring` (previously missing!), with workspace switcher, collapsible icon-rail toggle, sidebar search `⌘K`, unread count badge, collapsible Analytics sub-menu tree, Projects group, `--sidebar-ring` focus sample, Storage meter, and User Profile footer.
  - Zero KPI or activity text truncation (`MRR`, `Accounts`, `Conversion`), luminance-aware avatar ink, and animated icon **Replay** button + 2-line icon labels.

- **100% Offline Frontend Taste Hub (`mcp/app/hub.html`, `365 KB`):** Removed all external font CDN links (`fonts.googleapis.com` / `fonts.gstatic.com`) and `_meta.ui.csp.resourceDomains`. Local fonts (`54` `.ttf` + `2` `.woff2` inside the plugin) load offline as `data:font/...` URIs via `app_get_local_font`, and `338` media assets preview offline via `app_get_media_preview` under strict default CSP (`default-src 'none'`).
- **Zero-Orphan Disk-to-Vault Reconciliation (`scripts/reconcile-disk.mjs`):** Hard-failing gate auditing all `4,424` files on disk (`docs: 449`, `sources: 158`, `templates: 1,772`, `fonts: 56`, `media: 338`, `logos: 1,432`, `structuredData: 55`, `vendorBundles: 11`, `derivedGalleries: 2`, `infra: 151`, **`orphanCount: 0`**).
- **Upgraded 6-Tab Visual Hub & Live Offline Sandboxes (`123` previews, `118` sandboxed, `0` JS syntax errors):**
  - **Themes & Palettes:** Full SaaS `Dashboard` / `Cards` / `Forms` specimen with workspace rail, storage meter, KPI sparklines, dual-bar/line chart, activity feed, hairline transactions table, honest luminance mismatch flags (`dark-bg-in-light`, `light-bg-in-dark`, `sidebar-bg-mismatch`, `card-bg-mismatch`), WCAG/APCA table outside preview, `100` matched Preset mini-cards, `56` Local Fonts offline tab, Editorial/Product palette mockups, and clean Pairings cards.
  - **Components (`8,420`):** Extracted color swatch strip, contracts, facets, MMR toggle & lazy source viewer.
  - **Icons & Logos (`3,936` real SVGs):** Dark/Light/Checker grid, `20/28/40px` size toggle, and fixed `brand-logo` `-icon.svg` loading (`235` icon variants).
  - **FX & Showcases (`1,786` files):** 14 sub-tabs incl. `19` live `UI Fragments`, `25` live `FX Effects`, `20` `FX Components` (IIFE-bundled `fx.js` + `shared.js` + auto-registered shaders), `16` `Backgrounds`, `37` `Diagrams` (inline SVG for both 10 gallery + 27 JSON layouts), `18` `Moments`, `11` `Scenes`, `11` `Heroes`, `3` `Unslop Examples`, `7` `Showcase Sites` (inlined CSS), `49` `Showcase JS`, `24` `Showcase CSS`, `17` `3D Objects`, `338` `Local Media`, and Desktop/Mobile (`390px`) frame toggle.
  - **Systems & Docs:** SVG chart specimens, styled UI style swatches, landing page wireframes, live animated motion cards, docs, recipes, UX, stacks & licenses.
  - **Design Lab:** Contrast (`WCAG 2.2 + APCA + ΔE_OK`), OKLCH `50–950` ramp, Spring `linear()`, and Fluid `clamp()`.
- **Live Disk-Backed `unslop` Skill (`0` Archived Docs):** Complete `skills/unslop/` bundle (CC BY 4.0 © Damir Sokolovsky `@heydamir`, `https://github.com/heydamir/unslop`) indexed directly from disk (`8` docs + `4` scripts + `3` live HTML examples).
- **Official Tailwind CSS v4.3.3 OKLab Color Matching & `discover_frontend`:** All `26` official Tailwind v4.3.3 families × `11` shades (`286` swatches), role-separated theme metadata, orthogonal `styleCategories`, and single-call EN/AR cross-domain discovery with strict abstention.

---

## Offline 14-Shard Vault (`31.8 MB`)

| Tool | Purpose |
| :--- | :--- |
| `open_frontend_studio` | Launch **Frontend Taste Hub** (`ui://frontend-taste/hub.html`, legacy alias `ui://frontend-taste/studio.html`) |
| `discover_frontend` | Token-budgeted unified EN/AR discovery across all vault domains in one call |
| `resolve_frontend_topic` | EN/AR typo-tolerant resolver across `33` canonical `/frontend/*` topics with cross-domain asset counts |
| `query_frontend_docs` | Token-budgeted search across `450` Markdown manuals (`3,377` chunks) with abstention floor |
| `lookup_frontend_component` | Two-stage search over `8,420` components (`794` categories) with MMR, Tailwind v4 `colorFamily` & `resource_link` |
| `get_frontend_recipe` | Fetch `43` cleaned production recipes across `13` categories |
| `lookup_frontend_theme` | Role-separated Tailwind v4.3.3 search over `677` OKLCH themes, `100` presets, `122` editor fonts, palettes & pairings |
| `lookup_frontend_asset` | HybridIndex search over `27` asset kinds (SVGs, fonts, logos, styles, FX, scenes, diagrams, 3D, showcase sites & CSS) |
| `list_frontend_facets` | Exact dynamic counts across `794` component categories, `26` Tailwind v4 families, styles, harmonies & templates |
| `export_frontend_tokens` | Export to `tailwind-v4`, `w3c-dtcg` (`2025.10`), `w3c-dtcg-resolver`, `shadcn-registry`, `css-vars`, `css-light-dark`, or `json` |
| `compute_frontend_math` | `10` deterministic modes (`contrast`, `oklch`, `fluid-clamp`, `type-scale`, `concentric`, `spring-linear`, `webgl-budget`, `arabic-rtl`, `cwv-grade`, `spacing-scale`) |
| `generate_design_system` | Polarity-aware multi-domain design system synthesizer (EN/AR) |
| `check_frontend_license` | Check `25` verified `2024–2026` MIT/Free vs Commercial License Trap entries |
| `audit_frontend_ui` / `audit_frontend_svg` | Offline `68`-rule UI auditor & `18`-rule SVG/logo/favicon auditor |
| `glob_frontend_source` / `grep_frontend_source` / `read_frontend_source` | Virtual file tools across `11,040` virtual files + `1,432` `logos/*.svg` |
| `get_frontend_evidence` | Verified counts, SHA-256 checksums, Brotli sizes & LRU telemetry |

```bash
node mcp/server.mjs --self-test
node scripts/build-vault.mjs --check
node scripts/reconcile-disk.mjs
node scripts/audit-coverage.mjs
node scripts/eval-benchmark.mjs
node scripts/ingest-theme.mjs path/to/theme.json
node scripts/ingest-component.mjs path/to/Component.tsx --category data-card
node scripts/export-shadcn-registry.mjs --out registry/r
```
