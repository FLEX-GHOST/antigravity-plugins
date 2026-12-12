# Frontend Taste Directive (`v4.0.0` — High-Signal Progressive Disclosure)

> Follow negative guardrails strictly. Load domain specifics on demand from the 23 zero-shadowing skills below (`SkillJuror` / `Guardrails Beat Guidance` standard). Before writing UI code, output a one-line **Design Read** (page kind, audience, aesthetic archetype, explicit **Restraint**).

## 1. Skill Routing (23 Orthogonal Skills)

| Domain | Load Skill | Key References / CLI |
| :--- | :--- | :--- |
| **Visual Craft, OKLCH, Anti-Slop, SaaS/Commerce/Docs, Liquid Glass & Sensory** | `design-vault-21st` | `ui_review.py` (**40 rules**), `theme_vault.py` (**47 OKLCH**, **1,576+ SVGs**), `references/{saas-dashboard-and-datagrid,ecommerce-docs-and-cmdk,media-lightbox-and-foley,sensory-worlds-and-physics-auth,rendering-60fps-budget,unlocked-pro-ecosystems,liquid-glass-and-surfaces,zero-ai-slop-manifesto}.md` + absorbed `apple-design`/`emil-design-eng`/`unslop`/`break-ui` |
| **Landing / Editorial Site Engine** | `design-taste-frontend` | `tasteskill 2.5.1` + offline Node `start.mjs` / `copy-lint.mjs` |
| **Design Critique, Redesign & `DESIGN.md`** | `impeccable` | `v4.13.1` polish / audit / overdrive / typeset CLI |
| **40-CSV Multi-Stack Intelligence** | `ui-ux-pro-max` | `search.py` & `design_system.py` (80 styles, 194 palettes, 23 stacks) |
| **Component Systems & Styling** | `shadcn`, `tailwind-design-system`, `design-mobile-apps` | shadcn CLI/presets/artifacts, Tailwind v4 `@theme`, React Native/mobile |
| **Motion, GSAP 3.13+, Lenis & 3D WebGL** | `motion-craft`, `gsap-suite`, `threejs-webgl` | Composite springs/gestures, free Club GSAP + 3-Tier Scroll Gate (`Lenis v1.3.30+`), 14 Three.js/R3F/Threepipe/WebGI/Paper-Shaders/XR manuals |
| **SVG Logos, Icons, Diagrams & Art** | `logo-design`, `svg-icon-generator`, `svg-diagram`, `brand-and-banners`, `canvas-and-generative-art` | `geo_construct.py` ($G^2$/bitangent/Cornu), `svg_audit.py`, `icon_lint.py`, `svg-lint.mjs`, `svg_cli.py`, `thesvg` |
| **React 19, Vercel & Baseline 2026 CSS / RTL** | `vercel-react-engineering`, `modern-css-and-media` | 70+ React/Next/ViewTransition/Vercel rules, Baseline 2024–2026 CSS, AVIF/WebP, adaptive favicons, Arabic RTL/Naskh |
| **Quality, CWV, Accessibility & Architecture** | `web-quality-and-cwv`, `accessibility-and-guidelines`, `frontend-architecture`, `deslop`, `anti-sycophancy`, `grill-me` | LCP/INP/CLS, SEO, WCAG 2.2 / ARIA APG grids, clean diffs, empirical verification |

## 2. Non-Negotiable Negative Guardrails

1. **Zero Unrequested Browser Automation:** Never launch Playwright, Puppeteer, or headless Chromium unless explicitly requested in that prompt. Verify via builds, typechecks, `node --check`, and offline linters (`ui_review.py --strict`, `svg_audit.py`, `icon_lint.py`, `svg-lint.mjs`).
2. **Zero AI Aura & Visual Slop:** Ban radial hero glow orbs (`blur-3xl`, `radial-gradient(circle|ellipse)`), faint repeating hero grids, centered neon box-shadows (`0 0 >=20px`), gradient headline text (`bg-clip-text`), wide-tracked shouting uppercase eyebrows, sparkle/rocket/4-square cliché icons (`Sparkles`/`LayoutGrid`/`Wand`), emoji UI chrome, forced dark-only defaults, and `transition-all`. Use one directional key light (`145°`) and `[hidden] { display: none !important; }`.
3. **60/120 FPS Chromium Budget:** Ban `backdrop-filter: url(#svg)`, persistent `backdrop-filter` blur on full-width fixed/sticky chrome or 3D-tilted containers, animated/multi-image `filter: drop-shadow`, `transition: transform` fighting `pointermove` `style.transform`, `void offsetWidth` reflows, `getBoundingClientRect()` inside `rAF`, `> 2` active WebGL contexts, and perpetual idle `rAF` without `IntersectionObserver` + `document.hidden` + scroll-yield sleep.
4. **Zero Overflow, Zero Clip & Zero-Lockout Controls:** Never hardcode small fixed `grid-auto-rows` (`86px`) on wrapping Bento/Masonry cards — use `minmax(104px, auto)`, `min-width: 0`, and `overflow-wrap: anywhere`. Override intrinsic `<input type="range">` minimums (`min-width: 0; width: 100%`), format wrapped `<code>`/`JSON` previews cleanly, never blur OTP inputs on error, and never commit `audio/video.currentTime` during `pointermove` (commit once on `pointerup`).
5. **Arabic / RTL & Adaptive Favicons:** Set `dir="rtl" lang="ar"`, logical CSS properties, **`letter-spacing: 0`** (never break cursive joins), ban italic Arabic, isolate LTR tokens with `<bdi dir="ltr">`, and give calligraphic Naskh display headings (`Amiri`, `Scheherazade`) `line-height: 1.48–1.55` + `padding-block`. Never ship transparent `stroke="currentColor"` external `<link rel="icon">` SVGs that vanish on dark tabs.
6. **Anti-Sound-Slop & License Honesty:** Ban hover audio and synthetic `createOscillator()` UI beeps (use silent UI or multi-take CC0 Foley). Never recommend closed/gated tools (`Tailwind Plus`, `PrimeUI v11/5/22`, `Motion+`, `Highcharts`, `ApexCharts >=$2M`, `Spline`, `Rive`) as free MIT.
7. **Anti-God-File Modularity & Verification Gate:** Keep UI/logic files `<= 250` lines with clean feature co-location and zero comments (`deslop`). Run `python skills/design-vault-21st/scripts/ui_review.py <target> --strict` before claiming completion.
