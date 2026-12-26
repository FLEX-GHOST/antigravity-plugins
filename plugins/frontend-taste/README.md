<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Frontend Taste Plugin Logo" />
</p>

# Frontend Taste (`v7.0.0`)

A zero-dependency offline **MCP `2025-11-25`** frontend engineering, visual craft, 8,396-component Structured Contract Vault, dashboard, commerce/checkout, form/a11y, SVG, 3D/WebGL, motion, Arabic RTL, WCAG 2.2, and architecture suite for **Google Antigravity** — architected on a **13-shard content-addressed lazy-loaded Brotli vault + 5-Channel Hybrid RRF (`BM25F + Proximity + Trigram/Damerau-Levenshtein + Exact-Symbol + Structural Contract k=60`) + Multi-Signal Attribution + 2-Slot Memory-Bounded LRU Cache**.

---

## Offline 13-Shard Partitioned Brotli MCP `2025-11-25` Server (`mcp/server.mjs`)

- **Zero External Dependencies**: Pure Node.js ESM (`node:fs`, `node:zlib`, `node:readline`), **`4 ms` cold boot** (`manifest.br` only = `15 KB`), `< 1 ms` zero-shard docs/scripts `glob_frontend_source`, and **`~81%` Brotli compression** (`~26.5 MB` across 13 shards).
- **Anti-Dilution Two-Stage Structured Component Vault (`shard-comp-index.br` + 6 LRU-Bounded Group Shards)**: **`8,396` full AST-verified (`0` broken), esbuild-identifier-restored (`95,600` restored symbols across `7,736` components) / verbatim TSX React + WebGL/Shader component implementations (`8,594` files)** spanning **`794` granular UI & Effect categories** (including all `25` featured components). Stage 1 indexes rich Structured Component Contracts (`symbols` 93.6%, `props` 71.0%, `hooks`, `deps`, `aria`, `events`) with `Sverklo` multi-signal attribution, `ICAIIC` readability re-scoring, and MCP `2025-11-25` `resource_link` URIs; Stage 2 loads ONLY the matching group shard under a **2-slot LRU RAM budget**.
- **Full MCP `2025-11-25` Surface**: `16` read-only tools, `32` resources + `6` URI templates (`frontend://topic/{topicId}`, `frontend://theme/{slug}`, `frontend://recipe/{category}/{name}`, `frontend://asset/{kind}/{query}`, `frontend://component/{id}`, `frontend://file/{filePath}`), `10` prompts, `resource_link` items, and live `completion/complete`.

| Tool | Purpose |
| :--- | :--- |
| `resolve_frontend_topic` | Typo-tolerant 4-Plane Hybrid RRF resolver across `31` canonical `/frontend/*` topics |
| `query_frontend_docs` | Token-budgeted (`6,000`–`16,000`) retrieval across `447` Markdown manuals (`3,360+` chunks) with cross-referenced recipes, recovered components, themes & licenses |
| `lookup_frontend_component` | **Two-Stage Structured Contract Retrieval** across **`8,396` identifier-restored/TSX components (`8,594` files)** spanning **`794` categories** (filterable by `group`, `category`, `dep`, `hook`, `prop`, `hasA11y`, `maxBytes`, `tier`) with 5-Channel RRF, multi-signal attribution & `resource_link` URIs |
| `get_frontend_recipe` | Fetch **`39` structured production recipes** across `13` categories |
| `lookup_frontend_theme` | Search & filter **`677` Light+Dark OKLCH/shadcn Tailwind v4 themes & company brand systems across all `24` mood/style categories**, `64` editorial palettes, `194` product palettes (`935` color systems), `39` editorial type systems & `74` font pairings |
| `lookup_frontend_asset` | Search `1,576` bundled inline SVG icons (`36,684` upstream), `1,512` Phosphor icons, `105` curated icons, `1,934` Google Fonts, `1,432` classified brand logos, `89` styles, `25` charts, `20` GSAP presets, `34` landing patterns, `141` UX guidelines, `44` React perf rules & `1,346` stack guidelines (`23` stacks) |
| `export_frontend_tokens` | Deterministic exporter to `tailwind-v4` (`@theme inline`), `w3c-dtcg` (`2025.10`), `css-vars`, `css-light-dark`, or `json` |
| `compute_frontend_math` | `10`-mode deterministic math: `contrast` (WCAG 2.2 + APCA Lc), `oklch` (↔Hex + 50–950 ramp), `fluid-clamp` (WCAG 1.4.4 zoom check), `type-scale`, `concentric`, `spring-linear` (32-stop CSS `linear()`), `webgl-budget`, `arabic-rtl`, `cwv-grade`, `spacing-scale` |
| `generate_design_system` | Multi-domain design system synthesizer producing a one-line Design Read, OKLCH theme, style, palette, typography, landing pattern, chart & stack guidelines |
| `check_frontend_license` | Verify `25` Exa-verified `2024–2026` Unlocked MIT/Free vs Commercial License Trap libraries |
| `audit_frontend_ui` | Offline **`60`-rule** UI, React 19, Tailwind v4, Zero-AI-Aura, 60/120fps Chromium, Three.js render-loop, LCP/CLS, WCAG 2.2, Arabic RTL, media scrub, dialog & license auditor |
| `audit_frontend_svg` | Offline `18`-rule SVG icon (`24×24` safe zone), brand logo & adaptive dark-tab favicon auditor |
| `glob_frontend_source` | `< 1 ms` zero-shard virtual file glob across docs/scripts (`9,224` total virtual files incl. `8,594` component TSX/JS/CSS files via `shard-comp-index.br`) |
| `grep_frontend_source` | Shard-aware ripgrep search (`-i`, `-F`, `-w`, `-C`/`-A`/`-B`, `content`/`files_with_matches`/`count`) across docs, scripts & `components/` |
| `read_frontend_source` | Line-numbered reader (up to `250` lines/call) for any of the `9,224` virtual files (loads ONLY the single matching LRU-bounded group shard for `components/...`) |
| `get_frontend_evidence` | Verified empirical counts, 13-shard SHA-256 checksums, raw vs Brotli sizes, LRU evictions & runtime lazy-load timings |

```bash
node mcp/server.mjs --self-test
node mcp/server.mjs --cli --list
```

---

## Bundled CLI Tooling (Preserved 100% Alongside MCP)

| Tool | Location | Purpose |
| :--- | :--- | :--- |
| **`ui_review.py`** | `skills/design-vault-21st/scripts/ui_review.py` | Offline deterministic **42-rule** UI, Zero-AI-Aura, 60/120fps Chromium, RTL Arabic, Media Scrub, Foley, Dialog/Layout & A11y reviewer (`--fix`, `--strict`, `--json`) |
| **`theme_vault.py`** | `skills/design-vault-21st/scripts/theme_vault.py` | Query & export **677** Light+Dark OKLCH/shadcn Tailwind v4 themes & company brand systems across 24 categories, 100 presets, 122 fonts & 1,576 offline SVGs |
| **`svg_audit.py` / `geo_construct.py`** | `skills/logo-design/scripts/` | Deterministic $G^2$ squircle / bitangent / Cornu constructor, brand-mark audit & 1,432-logo benchmark |
| **`icon_lint.py`** | `skills/svg-icon-generator/scripts/icon_lint.py` | Lucide 24×24 safe-zone, stroke uniformity, `currentColor`, a11y, XSS & precision linter |
| **`svg-lint.mjs`** | `skills/svg-diagram/tools/svg-lint/bin/svg-lint.mjs` | 12-check Node.js SVG diagram linter |
| **`search.py` / `design_system.py`** | `skills/ui-ux-pro-max/scripts/` | Offline search across validated UI/UX Pro Max CSV datasets |
| **`start.mjs` / `copy-lint.mjs`** | `skills/design-taste-frontend/scripts/` | Offline Node.js scripts for `tasteskill 2.5.1` layout dealing & copy linting |

---

## Orthogonal Skill Architecture (`24` Zero-Shadowing Skills)

- **MCP Hub (1):** `frontend-taste-mcp`
- **Visual Taste, Dashboards, Design Systems & Anti-Slop (7):** `design-vault-21st`, `design-taste-frontend`, `impeccable`, `ui-ux-pro-max`, `shadcn`, `tailwind-design-system`, `design-mobile-apps`
- **Motion, GSAP, 3D WebGL & Modern CSS / Media / RTL (4):** `motion-craft`, `gsap-suite`, `threejs-webgl`, `modern-css-and-media`
- **SVG, Brand Identity & Generative Visuals (5):** `logo-design`, `svg-icon-generator`, `svg-diagram`, `brand-and-banners`, `canvas-and-generative-art`
- **React 19, Quality, Accessibility & Engineering Governance (7):** `vercel-react-engineering`, `web-quality-and-cwv`, `accessibility-and-guidelines`, `frontend-architecture`, `deslop`, `anti-sycophancy`, `grill-me`

## Live Reference Showcase (`showcase/`)

```bash
python3 -m http.server 4173 --bind 127.0.0.1 --directory plugins/frontend-taste/showcase
```

Includes **KOVA Studio Hub**, **ATLAS v3 Bilingual Liquid Glass Dashboard**, **Weatherly visionOS Glass**, **Zenith Enterprise SaaS Dashboard**, **StoreOps eCommerce**, and multi-world sensory showcases (`AURA Parfum`, `Pour Club`, `Sushi Verse`).

## Scope Isolation

All **24 skills** reside exclusively under `plugins/frontend-taste/skills/` (never duplicated into `~/.gemini/config/skills/`), guaranteeing clean uninstall/toggle lifecycles and zero cross-plugin collisions.
