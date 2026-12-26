---
name: frontend-taste-mcp
description: Offline Frontend Taste v5.0.0 MCP 2025-11-25 6-shard Brotli-11 vault & 4-Plane Hybrid-RRF retrieval (31 canonical /frontend/* topics, 438 Markdown manuals / 3,301 chunks, 621 virtual files), 47 Light+Dark OKLCH themes + 258 palettes + 113 type pairings, 1,576 bundled inline SVG icons + 1,934 Google Fonts + 1,432 brand logos + 23 framework stacks (1,346 guidelines), 23 production recipes, 25 Exa-verified 2024–2026 license records, 10-mode deterministic frontend math calculator (WCAG+APCA, OKLCH, fluid clamp, type scale, concentric, CSS linear() springs, WebGL2 DPR, Arabic RTL, CWV, spacing), W3C DTCG/Tailwind v4/CSS token exporter, 46-rule offline UI auditor, and 18-rule SVG/favicon auditor (15 tools, 32 resources + 5 URI templates, 10 prompts, completion/complete).
---

# Frontend Taste Offline 6-Shard MCP `2025-11-25` Workflow (`v5.0.0`)

The `frontend-taste` plugin ships a zero-dependency Node.js **MCP `2025-11-25`** server (`mcp/server.mjs`) backed by **6 immutable, content-addressed, lazy-loaded Brotli-11 shards (`2.67 MB` / `2,734.3 KB` total, `81.7%` reduction from `14.58 MB` raw)** and a **4-Plane Hybrid Retrieval Engine (`BM25F + Positional Proximity + Character Trigram / Damerau-Levenshtein + Exact Symbol` fused via `RRF k=60`)**. All 15 tools default to rich **editorial Markdown** (`format: "markdown"`) and support optional machine-readable `structuredContent` via `format: "json"` (`responseFormat: "json"` on `export_frontend_tokens`).

| Shard | Brotli-11 Size | Lazy Load Trigger & Verified Contents |
| :--- | :--- | :--- |
| `manifest.br` | `14.4 KB` (`3 ms` boot) | `31` canonical `/frontend/*` topics, `621`-file virtual directory (`<1 ms` zero-shard `glob`), verified counts, and SHA-256 shard checksums |
| `shard-docs.br` | `1,755.3 KB` | All `438` Markdown manuals & rule files across `23` domain skills, `3,301` semantic chunks + verbatim virtual docs |
| `shard-themes.br` | `48.1 KB` | `47` Light+Dark OKLCH Tailwind v4 themes, `64` editorial palettes, `194` product palettes, `122` curated editor fonts, `39` editorial type systems, `74` UI/UX font pairings |
| `shard-assets.br` | `461.0 KB` | `1,576` bundled inline SVG icons (8 families representing `36,684` upstream icons), `1,512` Phosphor icons, `105` curated icons, `1,934` verified Google Fonts, `1,432` classified SVG brand logos, `89` UI styles, `194` products & reasoning profiles, `25` chart types, `20` GSAP presets, `34` landing patterns, `141` UX guidelines, `32` app-interface & `44` React perf rules, `23` stacks (`1,346` stack guidelines) |
| `shard-recipes.br` | `13.9 KB` | `23` structured production recipes (`LiquidGlassButton`, `Zenith DataGrid`, `Mobile 5-Slot FAB`, `Arabic RTL + Adaptive Favicon`, `GSAP 3.13 + Lenis`, `60fps WebGL2`, `Cmd+K + 3-Col Docs`, `WCAG 2.2 APG Grid`, `Zero-AI-Aura Bento`, `Pointerup Media Scrubber`, `Lucide 24×24`, `Tailwind v4 OKLCH`) + `25` Exa-verified `2024–2026` License Registry entries |
| `shard-sources.br` | `441.6 KB` | `183` indexed offline scripts & rules (`ui_review.py`, `theme_vault.py`, `svg_audit.py`, `icon_lint.py`, `geo_construct.py`, `copy-lint.mjs`, `start.mjs`, `search.py`, `design_system.py`, `rules/AGENTS.md`) |

## Key 15-Tool Workflows

- **Topic & Cross-Referenced Docs**: `resolve_frontend_topic(topic)` → `query_frontend_docs(topicId, query, maxTokens=6000)` (auto-appends matching recipes, OKLCH themes & license notes).
- **Design System & Token Export**: `generate_design_system(query, stack, rtl?)` → `lookup_frontend_theme(kind, query)` → `export_frontend_tokens(theme, format="tailwind-v4"|"w3c-dtcg"|"css-vars"|"css-light-dark"|"json")`.
- **Assets, Recipes & License Honesty**: `get_frontend_recipe(name, category?)`, `lookup_frontend_asset(kind, query, category?, stack?)`, `check_frontend_license(query, status?)`.
- **10-Mode Deterministic Math**: `compute_frontend_math(mode)` — `contrast` (WCAG 2.2 + APCA Lc), `oklch` (bidirectional OKLCH↔Hex + 50–950 shade ramp), `fluid-clamp` (WCAG 1.4.4 zoom-safe CSS `clamp()`), `type-scale`, `concentric`, `spring-linear` (32-stop CSS `linear()` ODE solver), `webgl-budget`, `arabic-rtl`, `cwv-grade`, `spacing-scale`.
- **Offline Auditors & Virtual Source Navigation**: `audit_frontend_ui(code, strict=true)` (`46` rules), `audit_frontend_svg(svg, mode="icon"|"logo"|"favicon", bg?)` (`18` rules), `glob_frontend_source` (`<1 ms`, zero-shard), `grep_frontend_source`, `read_frontend_source`, `get_frontend_evidence`.

## MCP `2025-11-25` Resource Templates & Completions

`frontend://topic/{topicId}`, `frontend://theme/{slug}`, `frontend://recipe/{category}/{name}`, `frontend://asset/{kind}/{query}`, `frontend://file/{filePath}` plus live `completion/complete` and `10` workflow prompts.
