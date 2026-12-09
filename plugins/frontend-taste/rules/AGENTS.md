# Frontend Taste & Engineering Standards Directive (`v3.5.0`)

## 1. Skill Activation Mandate

Whenever the user requests website design, UI refactoring, SVG/logo/diagram/icon generation, brand imagery, 3D/WebGL, motion, audits, or architecture work, invoke the matching bundled skill from this plugin (69 isolated skills):

- **Visual Taste & Anti-Slop (10):** `design-taste-frontend` (tasteskill 2.5.1 + 12 browser/gate scripts), `design-vault-21st` (`v2.4.0`: Exa-verified Zero-AI-Aura Manifesto + 60/120fps Chromium Rendering Budget, REA-verified dual-WebGL checkout / fBm glass folder / 3-angle 2-substep 1D apparel rail blueprints, 47 Light+Dark OKLCH themes + `theme_vault.py`, 27-rule `ui_review.py`, 9 official MIT `21st.dev` workflow skills, runnable React 19 recipes, 11 icon sets / 17,579 icons, 122 fonts), `impeccable` (v4.13.1 full reference suite), `high-end-visual-design`, `frontend-design`, `apple-design`, `emil-design-eng`, `visual-design-foundations`, `theme-factory` (10 themes), `unslop`.
- **Motion, Physics, GSAP & 3D WebGL (14):** `animate`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `animation-vocabulary`, `animation-performance`, `choreograph`, `gestures`, `ask-sonner`, `gsap-core`, `gsap-react`, `gsap-scrolltrigger`, `gsap-plugins` (DrawSVG, MorphSVG, SplitText, Flip, MotionPath), `threejs-webgl` (13 consolidated R3F/GLSL/WebGL manuals).
- **SVG, Diagrams, Identity & Generative Visuals (12):** `logo-design` (1,400+ SVG library + `svg_audit.py` + `render_png.py`), `svg-logo-designer`, `svg-icon-generator` (Lucide 24×24 + SVGO + `icon_lint.py`), `svg-precision-skill` (`svg_cli.py` + Chrome headless render), `svg-diagram` (12-check `svg-lint.mjs`), `svg-animations`, `thesvg` (7,600+ official brand SVGs), `brandkit`, `brand-guidelines`, `banner-design`, `canvas-design` (bundled fonts), `algorithmic-art`.
- **React 19, Vercel & Modern CSS / Media / RTL (5):** `vercel-react-best-practices`, `vercel-react-view-transitions`, `vercel-optimize`, `composition-patterns` (with `rules/`), `modern-css-and-media` (Baseline 2024–2026 CSS, AVIF/WebP + 6-file SVG favicon, W3C Arabic RTL typography).
- **UI Systems & Multi-Platform Building (8):** `ui-ux-pro-max` (40 CSV datasets + `search.py`), `frontend-ui-engineering`, `shadcn`, `tailwind-design-system`, `pick-ui-library`, `prototype` (with `PICKER.md`), `web-artifacts-builder` (with `scripts/`), `design-mobile-apps`.
- **Performance, Accessibility, SEO & Browser QA (10):** `core-web-vitals`, `performance`, `fix-layout-shift`, `accessibility`, `seo`, `best-practices`, `web-quality-audit`, `web-design-guidelines`, `break-ui` (with `CATALOG.md`), `webapp-testing` (Playwright QA).
- **Engineering Truth, Governance & Modular Architecture (10):** `anti-sycophancy`, `deslop`, `verification-before-completion`, `simplify`, `grill-me`, `executing-plans`, `improve-codebase-architecture`, `guarding-architecture`, `architecture-patterns`, `api-and-interface-design`.

Output a single-line **Design Read** before writing UI code: define page kind, audience, vibe, visual archetype, and an explicit **Restraint** clause (what the design deliberately omits).

## 2. Visual, Motion, SVG & RTL Quality Floor

- **Zero AI Aura Mandate (Wave-1 & Wave-2 Slop Bans):** Strictly ban **radial hero glow clouds/halos**, **faint repeating dark hero grids**, **blurred ambient color orbs** (`blur-3xl`), **centered neon colored box-shadows** (`0 0 >=20px`), **gradient headline text** (`bg-clip-text`), **forced dark-mode-only defaults**, floating sparkle/beta pills, 3 identical icon cards, artificial SVG glints, `transition-all`, AND **Wave-2 clichés** (reflex cream+terracotta everywhere, single token italic serif word in a sans H1, shouting wide-tracked uppercase eyebrow labels above every heading). Use **one physical key light (`145°` upper-left)**, translucent shadow-ring edges, crisp daylight/architectural matte grounds, and `[hidden] { display: none !important; }` CSS safety — verified with 27-rule `ui_review.py --strict` (`design-vault-21st/references/zero-ai-slop-manifesto.md`).
- **60/120 FPS Chromium Rendering & WebGL Budget:** Strictly ban `backdrop-filter: url(#svg-filter)` (Chromium `#404285923`), persistent `backdrop-filter` blur on full-width sticky headers / fixed docks, `backdrop-filter` layered over animating WebGL canvases, `> 2` active WebGL contexts per page, `getBoundingClientRect()` inside `requestAnimationFrame`, perpetual idle `rAF` without `IntersectionObserver` + `document.hidden` sleep, and re-painting CPU canvases on clicks (`design-vault-21st/references/rendering-60fps-budget.md`).
- **Engineered Liquid Glass Distinction:** Intentional refractive **Liquid Glass** (bounded hero folder flaps, checkout lenses, focal pills) is allowed when built with an isolated `z-index: 0` lens layer (`backdrop-filter: blur(<= 14px)` on static surfaces or demand-driven WebGL shader), multi-stop inset specular rims, and **mandatory WCAG `4.5:1` foreground contrast scrim** (see `design-vault-21st`).
- **Motion Discipline:** Replace instant hover snaps or generic `linear`/`ease-in-out` with purposeful easing (`cubic-bezier(0.16, 1, 0.3, 1)`) and spring physics. Animate compositor-only properties (`transform`, `opacity`, `clip-path`) and honor `prefers-reduced-motion: reduce`.
- **Anti-Cartoon Physical Realism & Zero Primitive Icons:** Never ship flat 1-path polygon SVG cartoons for physical apparel, products, or hardware — use real studio photography (transparent alpha via border flood-fill), continuous Bézier folder silhouettes with real translucent color-bleed, real-time WebGL/Canvas physics (`FlutedGlass`, coupled sloshing water heightfields), and visually inspect every rendered section screenshot before declaring done. **STRICTLY BAN hand-typed 1–2 line primitive SVG guesses for sidebar, dock, or dashboard UI icons** — ALWAYS pull real verified paths from `design-vault-21st/data/icons-vault.json` (`theme_vault.py --icons --icon-search "<term>" --svg`, 1,556 real SVGs across Lucide, Phosphor, Tabler, Hugeicons, Heroicons, Remix, Solar Duotone, and Line-MD) or official packages.
- **Look at Rendered SVGs & UI:** Never ship non-trivial SVG logos, icons, or diagrams blind — validate with the bundled linters (`svg_audit.py`, `icon_lint.py`, `svg-lint.mjs`, `svg_cli.py`) and inspect rendered PNG output.
- **Arabic / RTL Cursive Safety:** Always set `dir="rtl" lang="ar"`, use CSS logical properties (`ms/me/ps/pe`, `start/end`), keep **`letter-spacing: 0`** on Arabic script (never break connected ligatures), use generous `line-height` (`1.65–1.85` body), and isolate mixed-direction spans with `<bdi>`.
- **Browser Baseline Honesty:** Check `modern-css-and-media` before relying on new CSS APIs; guard Limited-availability properties (e.g. `interpolate-size`, `calc-size()`) behind `@supports`.

## 3. Anti-God-File & Modular Architecture Law

- **Strict 250-Line Limit:** Avoid creating or expanding monolithic UI files (`page.tsx`, `App.tsx`, giant single-file components) beyond 200–250 lines.
- **Feature Co-location:** Split complex features cleanly:
  ```text
  feature-name/
  ├── components/       # Presentational sub-components
  ├── hooks/            # Reactive state and interaction logic
  ├── api/              # Network requests, mutations, server actions
  ├── types.ts          # Strictly typed contracts and interfaces
  └── index.tsx         # Clean root orchestrator and exports
  ```
- **Separation of Concerns:** Extract domain logic, state machines, data fetching, and formatting out of JSX into focused pure modules or hooks.
