<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Frontend Taste Plugin Logo" />
</p>

# Frontend Taste (`v3.5.0`)

A production-grade frontend, SVG, visual identity, 3D/WebGL, motion, QA, and modular architecture plugin for **Google Antigravity**. Bundles **69 verified, fully isolated skills** synced to official upstream repositories and empirical live UI inspection (zero broken cross-skill links, zero stubs, zero global scope pollution) alongside working Node.js and Python linters, OKLCH theme exporters, renderers, and searchable design databases.

---

## Bundled Executable Tooling (Zero Extra Installs Required)

| Tool | Location | Purpose |
| :--- | :--- | :--- |
| **`theme_vault.py`** | `skills/design-vault-21st/scripts/theme_vault.py` | Query & export **47** verified Light+Dark OKLCH Tailwind v4 themes (`data/themes.json`), 100 presets, 122 fonts, and 11 open-source icon sets |
| **`ui_review.py`** | `skills/design-vault-21st/scripts/ui_review.py` | Offline deterministic **27-rule** UI, Zero-AI-Aura & 60/120fps Chromium reviewer with `--fix`, `--strict`, and `--json` (MIT `@21st-dev/cli` + 6 anti-slop + 5 perf rules) |
| **`svg-lint.mjs`** | `skills/svg-diagram/tools/svg-lint/bin/svg-lint.mjs` | 12-check Node.js SVG diagram linter (overlap, connector routing, text overflow, viewBox clipping, palette, XML escaping) |
| **`icon_lint.py`** | `skills/svg-icon-generator/scripts/icon_lint.py` | Lucide 24×24 safe-zone, stroke uniformity, `currentColor`, accessibility, security (`<script>`), and precision linter |
| **`svg_cli.py`** | `skills/svg-precision-skill/scripts/svg_cli.py` | Spec-driven deterministic SVG builder, validator, and PNG renderer (with automatic headless Chrome/Edge fallback) |
| **`svg_audit.py` / `render_png.py`** | `skills/logo-design/scripts/` | Brand-mark complexity/angle audit, 16px–512px PNG renderer, concept sheets, and 1,400+ SVG logo library search |
| **`search.py` / `design_system.py`** | `skills/ui-ux-pro-max/scripts/` | Offline search across 40 validated CSV datasets (styles, palettes, font pairings, UX guidelines, icons, charts, stacks) |
| **`impeccable` / `impeccable.cmd`** | `skills/impeccable/scripts/` | Context loader, live browser DOM inspector, and design command runner (`v4.13.1`) |
| **`start.mjs` / `gate.mjs` / `consistency.mjs`** | `skills/design-taste-frontend/scripts/` | 10 Node.js scripts for `tasteskill 2.5.1` layout dealing, copy linting, photo fetching, performance & finish gates |

---

## Complete Skill Inventory (69 Isolated Skills)

### Layer A — Visual Taste, Brand Identity & Anti-Slop (10)
| Skill | Upstream Source | Role |
| :--- | :--- | :--- |
| `design-taste-frontend` | `leonxlnx/taste-skill` (`v2.5.1`) | End-to-end anti-slop website engine with 22 references, assets, and 10 Node.js scripts |
| `design-vault-21st` | `21st.dev` + `tweakcn` + `Vitrine` (`v2.5.0`) | **Zero-AI-Aura Manifesto + 60/120fps Chromium Rendering Budget**, **Production Dual-WebGL Liquid Checkout / fBm Optical Glass Folders / 3-Angle 2-Substep 1D Apparel Rail / 3D Bookshelf & Pull-Out Pen Case / Glass Calendar & Clock blueprints**, **47** Light+Dark OKLCH themes (`theme_vault.py`), **27-rule** `ui_review.py`, **9** SHA-256 verified MIT `21st.dev` skills, **1,556+** offline real SVGs across 8 families, Anti-Cliché Icon Playbook, 122 fonts & 78 categories |
| `impeccable` | `pbakaus/impeccable` (`v4.13.1`) | Full `.gemini` design critique, polish, shape, audit, colorize, typeset & overdrive suite |
| `high-end-visual-design` | Curated (`v2` anti-slop fix) | Loadable font pairings, OKLCH surface archetypes, selective double-bezel, GPU-safe motion |
| `frontend-design` | `anthropics/skills` | Distinctive aesthetic direction, typography hierarchy, and anti-template craft |
| `apple-design` | `emilkowalski/skills` | Fluid Cupertino surfaces, optical sizing, depth, spring physics, and restraint |
| `emil-design-eng` | `emilkowalski/skills` | Invisible UI polish details, tactile feedback, and component craft |
| `visual-design-foundations` | `wshobson/agents` | Color theory, typographic scale, spacing tokens, and structural hierarchy |
| `theme-factory` | `anthropics/skills` | 10 complete pre-set theme specifications (`themes/`) and custom theme generation |
| `unslop` | `heydamir/unslop` | Surgical cleanup of vibecoded AI-looking interfaces, glows, and visual clutter |

### Layer B — Motion, Physics, GSAP & 3D WebGL (14)
| Skill | Upstream Source | Role |
| :--- | :--- | :--- |
| `animate` | `emilkowalski/skills` | Decision-first animation engineering (purpose, tool, curve, interruption, exit) |
| `review-animations` | `emilkowalski/skills` | High-bar motion code critique grounded in velocity & spring physics |
| `improve-animations` | `emilkowalski/skills` | Codebase-wide motion audit and prioritized implementation roadmaps |
| `find-animation-opportunities` | `emilkowalski/skills` | Identifying dead UI moments worthy of motion while rejecting noisy fluff |
| `animation-vocabulary` | `emilkowalski/skills` | Reverse-lookup glossary turning vague motion descriptions into exact engineering terms |
| `animation-performance` | `emilkowalski/skills` | 60/120fps composite-only GPU frame budgeting and main-thread jank elimination |
| `choreograph` | `emilkowalski/skills` | Orchestrating staggers, hero entrances, view swaps, and multi-element timelines |
| `gestures` | `emilkowalski/skills` | Drag, swipe, press, pointer capture, rubber-banding, and momentum physics |
| `ask-sonner` | `emilkowalski/skills` | Accessible Sonner toast notifications, promise flows, stacking, and dark-mode styling |
| `gsap-core` | `greensock/gsap-skills` | Core GSAP API (`to`/`from`/`fromTo`, easing, stagger, `matchMedia`, reduced motion) |
| `gsap-react` | `greensock/gsap-skills` | Official `useGSAP` hook, scoping refs, and automatic unmount cleanup |
| `gsap-scrolltrigger` | `greensock/gsap-skills` | ScrollTrigger pinning, scrub timelines, batch reveals, and snap choreography |
| `gsap-plugins` | `greensock/gsap-skills` | DrawSVG, MorphSVG, SplitText, Flip, MotionPath, Observer, and Draggable |
| `threejs-webgl` | `CloudAI-X/threejs-skills` | Consolidated hub wrapping all 13 Three.js / R3F / GLSL / PBR / post-processing manuals |

### Layer C — SVG, Diagrams, Identity & Generative Visuals (12)
| Skill | Upstream Source | Role |
| :--- | :--- | :--- |
| `logo-design` | `kaankiziltug/logo-design-skill` | Brand-mark identity workflow, 1,400+ SVG reference library, audit & presentation scripts |
| `svg-logo-designer` | `rknall/claude-skills` | Multi-variant scalable vector logo exploration and layout concepts |
| `svg-icon-generator` | Exa-verified (`Lucide` + `SVGO`) | Official 24×24 / 2px-stroke icon spec, WCAG/RTL rules, SVGO config, and `icon_lint.py` |
| `svg-precision-skill` | `dkyazzentwatwa/chatgpt-skills` | Deterministic JSON-to-SVG builder (`svg_cli.py`), validator & Chrome PNG renderer |
| `svg-diagram` | `bybit-exchange/svg-diagram` | Hand-placed architecture/flowchart/sequence SVG diagrams + 12-check `svg-lint.mjs` |
| `svg-animations` | `supermemoryai/skills` | SMIL & CSS path drawing, shape morphing, motion paths, gradients, and masks |
| `thesvg` | `glincker/thesvg` | 7,600+ official brand SVG logos and cloud architecture icons (AWS, Azure, GCP) |
| `brandkit` | `leonxlnx/taste-skill` | Brand-guidelines boards, logo systems, identity decks, and art-directed mockups |
| `brand-guidelines` | `anthropics/skills` | Corporate brand colors, typography standards, and identity consistency |
| `banner-design` | `nextlevelbuilder/ui-ux-pro-max-skill` | Multi-format creative banner design (hero, social, ads, OpenGraph, print) |
| `canvas-design` | `anthropics/skills` | Static poster/visual art generation with 80+ bundled typography files (`canvas-fonts/`) |
| `algorithmic-art` | `anthropics/skills` | Seeded generative p5.js / HTML5 canvas visual art and interactive flow fields |

### Layer D — React 19, Vercel & Modern CSS / Media / RTL (5)
| Skill | Upstream Source | Role |
| :--- | :--- | :--- |
| `vercel-react-best-practices` | `vercel-labs/agent-skills` | 70+ rules covering React 19 / Next.js waterfalls, bundle size, and rendering |
| `vercel-react-view-transitions` | `vercel-labs/agent-skills` | Native `<ViewTransition>`, `addTransitionType`, and shared-element morphing |
| `vercel-optimize` | `vercel-labs/agent-skills` | Metric-backed Vercel caching, runtime, bandwidth, and Fluid compute optimization |
| `composition-patterns` | `vercel-labs/agent-skills` | Compound components, lifted state, React 19 patterns, and full `rules/` library |
| `modern-css-and-media` | Exa-verified (`web.dev` / MDN / W3C) | Baseline 2024–2026 CSS matrix, AVIF/WebP + 6-file SVG favicons, Arabic RTL bidi guide |

### Layer E — UI Systems & Multi-Platform Building (8)
| Skill | Upstream Source | Role |
| :--- | :--- | :--- |
| `ui-ux-pro-max` | `nextlevelbuilder/ui-ux-pro-max-skill` | 40 CSV design intelligence datasets + `search.py` and `design_system.py` |
| `frontend-ui-engineering` | `addyosmani/agent-skills` | Production responsive architecture, state handling, accessibility, and craft |
| `shadcn` | `shadcn-ui/ui` | Official shadcn/ui components, registries, theme presets, and composition |
| `tailwind-design-system` | `wshobson/agents` | Tailwind CSS v4 tokens, `@theme`, component libraries, and semantic styling |
| `pick-ui-library` | `emilkowalski/skills` | Curated UI primitive recommendations (Base UI, Sonner, NumberFlow, charts) |
| `prototype` | `emilkowalski/skills` | Multi-variant UI prototyping behind an interactive visual picker (`PICKER.md`) |
| `web-artifacts-builder` | `anthropics/skills` | Multi-component React + Tailwind + shadcn HTML artifact builder with init/bundle scripts |
| `design-mobile-apps` | `designed-by-ai/skills` | Mobile app screen design and touch-first React Native / HTML patterns |

### Layer F — Performance, Accessibility, SEO & Browser QA (10)
| Skill | Upstream Source | Role |
| :--- | :--- | :--- |
| `core-web-vitals` | `addyosmani/web-quality-skills` | Field & lab optimization for LCP, INP, and CLS |
| `performance` | `addyosmani/web-quality-skills` | End-to-end web loading, runtime profiling, RUM, and asset budgets |
| `fix-layout-shift` | `emilkowalski/skills` | Root-cause diagnosis and elimination of cumulative layout shifts |
| `accessibility` | `addyosmani/web-quality-skills` | WCAG 2.2 compliance, ARIA APG, focus traps, keyboard and screen-reader audits |
| `seo` | `addyosmani/web-quality-skills` | Technical SEO, OpenGraph, JSON-LD structured data, sitemaps, and crawlability |
| `best-practices` | `addyosmani/web-quality-skills` | Security headers, HTTPS, CSP, clean console, modern APIs, and image hygiene |
| `web-quality-audit` | `addyosmani/web-quality-skills` | Unified Lighthouse & web quality auditing gate |
| `web-design-guidelines` | `vercel-labs/agent-skills` | Web Interface Guidelines review for UX, touch targets, and contrast |
| `break-ui` | `emilkowalski/skills` | Adversarial UI stress-testing with worst-case data (`CATALOG.md`) |
| `webapp-testing` | `anthropics/skills` | Playwright automated functional & visual verification of running web apps |

### Layer G — Engineering Truth, Governance & Modular Architecture (10)
| Skill | Upstream Source | Role |
| :--- | :--- | :--- |
| `anti-sycophancy` | Engineering Standard | Verdict-first technical honesty and evidence-backed pushback |
| `deslop` | Engineering Standard (`v2.0.0`) | Surgical diff cleanup purging AI comment noise, redundant guards, and visual tells |
| `verification-before-completion` | `obra/superpowers` | Empirical command output required before any pass/complete claim |
| `simplify` | Engineering Standard | Anti-sprawl simplification and premature-abstraction deletion |
| `grill-me` | `mattpocock/skills` (`grilling`) | Decision-tree design interrogation before implementation |
| `executing-plans` | `obra/superpowers` | Continuous step-by-step plan execution with bundled `code-reviewer.md` |
| `improve-codebase-architecture` | `mattpocock/skills` | Module-deepening discovery and architectural refactoring |
| `guarding-architecture` | `riekelt/skills` | Named, enforced module boundary invariants |
| `architecture-patterns` | `wshobson/agents` | Clean Architecture, Hexagonal, and DDD tactical patterns |
| `api-and-interface-design` | `addyosmani/agent-skills` | Stable REST/GraphQL/module contracts and ergonomic prop APIs |

---

## Live Reference Showcase (`showcase/`)

Inspect every capability end-to-end inside [`showcase/`](showcase/index.html) (**KOVA Studio**: Hero FlutedGlass + 47 OKLCH theme switcher, domain-warped fBm Glass Folders, 10-piece 3-angle Studio Apparel Rail + FLIP 360° inspector, Dual-WebGL Liquid Checkout & Wallet Stack, FanDeck 3D cards, 6-digit OTP Auth, SVG Path-Draw Icons, and Arabic RTL Lab):

```bash
python -m http.server 4173 --bind 127.0.0.1 --directory plugins/frontend-taste/showcase
```

---

## Scope Isolation

All **69 skills** reside exclusively under `plugins/frontend-taste/skills/` (never duplicated into `~/.gemini/config/skills/`), guaranteeing clean uninstall/toggle lifecycles and zero cross-plugin name collisions.
