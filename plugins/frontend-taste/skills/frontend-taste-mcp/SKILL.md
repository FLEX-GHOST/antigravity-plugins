---
name: frontend-taste-mcp
description: Offline Frontend Taste v5.5.0 MCP 2025-11-25 7-shard Brotli-11 vault & Two-Stage Anti-Dilution 4-Plane Hybrid-RRF retrieval (31 canonical /frontend/* topics, 446 Markdown manuals / 3,352 chunks, 183 scripts/rules, and 848 full REA-recovered AST-verified SimHash-deduplicated React/JS+CSS component source files spanning all 80 UI categories = 1,698 virtual files), 677 Light+Dark OKLCH/shadcn themes across 24 categories + 258 palettes (935 color systems) + 113 type pairings, 1,576 bundled inline SVG icons + 1,934 Google Fonts + 1,432 brand logos + 23 framework stacks (1,346 guidelines), 39 curated production recipes, 25 verified license records, 10-mode deterministic math calculator, token exporter, 46-rule UI auditor, and 18-rule SVG/favicon auditor (16 tools, 32 resources + 6 URI templates, 10 prompts, completion/complete).
---

# Frontend Taste Offline 7-Shard MCP `2025-11-25` Workflow (`v5.5.0`)

The `frontend-taste` plugin ships a zero-dependency Node.js **MCP `2025-11-25`** server (`mcp/server.mjs`) backed by **7 immutable, content-addressed, lazy-loaded Brotli shards (`~5.85 MB` total, `81%` reduction from `30.8 MB` raw)** using **Corpus Partitioning + Two-Stage Hierarchical Retrieval + 64-bit Token SimHash Deduplication** to eliminate retrieval dilution:

| Shard | Brotli Size | Lazy Load Trigger & Verified Contents |
| :--- | :--- | :--- |
| `manifest.br` | `57.2 KB` (`~8–13 ms` boot) | `31` canonical `/frontend/*` topics, **Stage-1 metadata index for all `848` full recovered components across `80` UI categories**, `1,698`-file virtual directory (`<1 ms` zero-shard `glob`), verified counts, and SHA-256 shard checksums |
| `shard-docs.br` | `1,856.4 KB` | All `446` Markdown manuals & rule files across `23` domain skills (`3,352` chunks), strictly partitioned from raw component code for zero BM25F/RRF dilution |
| `shard-components.br` | `2,994.6 KB` | **Stage-2 full REA-recovered, AST-verified, image-only-filtered, SimHash-deduplicated (`Hamming <= 5`) & SimHash-ordered source vault: `848` real UI components (`1,069` JS + CSS files, `14.35 MB` raw) covering all `80` UI categories + all `25` featured interactive components**, loaded ONLY when `includeCode: true` or `read_frontend_source("components/...")` is called |
| `shard-themes.br` | `153.4 KB` | **`677` Light+Dark OKLCH/shadcn Tailwind v4 themes & company brand systems across all `24` mood/style categories**, `64` editorial palettes, `194` product palettes (`935` color systems), `122` curated fonts, `113` type systems |
| `shard-assets.br` | `461.0 KB` | `1,576` bundled inline SVG icons (`36,684` upstream), `1,512` Phosphor icons, `105` curated icons, `1,934` Google Fonts, `1,432` brand logos, `89` styles, `194` products, `25` charts, `20` GSAP presets, `34` landing patterns, `141` UX guidelines, `44` React perf rules, `23` stacks (`1,346` guidelines) |
| `shard-recipes.br` | `22.0 KB` | **`39` curated production recipes** across `13` categories + `25` verified `2024–2026` license registry entries |
| `shard-sources.br` | `442.0 KB` | `183` indexed offline scripts & rules (`ui_review.py`, `theme_vault.py`, `svg_audit.py`, `icon_lint.py`, `geo_construct.py`, `copy-lint.mjs`, `start.mjs`, `search.py`, `design_system.py`, `rules/AGENTS.md`) |

## Key 16-Tool Workflows

- **Two-Stage Full Component Code Retrieval**: `lookup_frontend_component(query, category?, tier?)` (Stage 1: `<5 ms` zero-shard metadata ranking across all `848` components / `80` categories) → `lookup_frontend_component(..., includeCode=true, limit=2)` or `read_frontend_source(file_path="components/...")` (Stage 2: verbatim JS + CSS implementation).
- **Topic & Cross-Referenced Docs**: `resolve_frontend_topic(topic)` → `query_frontend_docs(topicId, query, maxTokens=6000)` (auto-appends matching recipes, recovered components, OKLCH themes & license notes).
- **Design System & Token Export**: `generate_design_system(query, stack, rtl?)` → `lookup_frontend_theme(kind, query, category?)` → `export_frontend_tokens(theme, format="tailwind-v4"|"w3c-dtcg"|"css-vars"|"css-light-dark"|"json")`.
- **Assets, Recipes & License Honesty**: `get_frontend_recipe(name, category?)`, `lookup_frontend_asset(kind, query, category?, stack?)`, `check_frontend_license(query, status?)`.
- **10-Mode Deterministic Math & Dual Auditors**: `compute_frontend_math(mode)`, `audit_frontend_ui(code, strict=true)` (`46` rules), `audit_frontend_svg(svg, mode, bg?)` (`18` rules), `glob_frontend_source`, `grep_frontend_source`, `read_frontend_source`, `get_frontend_evidence`.

## MCP `2025-11-25` Resource Templates & Completions

`frontend://topic/{topicId}`, `frontend://theme/{slug}`, `frontend://recipe/{category}/{name}`, `frontend://asset/{kind}/{query}`, `frontend://component/{id}`, `frontend://file/{filePath}` plus live `completion/complete` and `10` workflow prompts.
