---
name: frontend-taste-mcp
description: Offline Frontend Taste v6.0.0 MCP 2025-11-25 13-shard partitioned Brotli vault & Two-Stage Anti-Dilution 4-Plane Hybrid-RRF retrieval (4 ms boot, 31 canonical /frontend/* topics, 446 Markdown manuals / 3,352 chunks, 183 scripts/rules, AND 8,396 full REA-recovered V8-AST-verified vendor-stripped SimHash-deduplicated React/JS+CSS+WebGL/Shader component implementations across 794 UI/Effect categories partitioned into shard-comp-index.br + 6 lazy-loaded group shards = 9,223 virtual files), 677 Light+Dark OKLCH/shadcn themes across 24 categories + 258 palettes (935 color systems) + 113 type pairings, 1,576 bundled inline SVG icons + 1,934 Google Fonts + 1,432 brand logos + 23 framework stacks (1,346 guidelines), 39 curated production recipes, 25 verified license records, 10-mode deterministic math calculator, token exporter, 46-rule UI auditor, and 18-rule SVG/favicon auditor (16 tools, 32 resources + 6 URI templates, 10 prompts, completion/complete).
---

# Frontend Taste Offline 13-Shard Partitioned MCP `2025-11-25` Workflow (`v6.0.0`)

The `frontend-taste` plugin ships a zero-dependency Node.js **MCP `2025-11-25`** server (`mcp/server.mjs`) backed by **13 immutable, content-addressed, lazy-loaded Brotli shards (`26.4 MB` total, `81.1%` reduction from `139.3 MB` raw)** using **Corpus Partitioning + Two-Stage Hierarchical Retrieval + 64-bit Token SimHash Deduplication** to eliminate retrieval dilution at 8,000+ component scale:

| Shard | Brotli Size | Lazy Load Trigger & Verified Contents |
| :--- | :--- | :--- |
| `manifest.br` | `15.0 KB` (`~4 ms` boot) | `31` canonical `/frontend/*` topics, docs/scripts virtual directory (`<1 ms` zero-shard `glob`), verified stats, and SHA-256 checksums for all `13` shards |
| `shard-docs.br` | `1,856.4 KB` | All `446` Markdown manuals & rule files across `23` domain skills (`3,352` chunks), strictly isolated from raw component code for zero BM25F/RRF dilution |
| `shard-comp-index.br` | `433.7 KB` (`~55 ms` once) | **Stage-1 metadata index + `components/` virtual directory for all `8,396` recovered components (`8,594` files) across `794` granular UI/Effect categories**, loaded ONLY when querying components (`ZERO` heavy code shards loaded) |
| `shard-comp-{layout,forms,feedback,data,commerce,effects}.br` | `1.3–7.1 MB` each (`23.1 MB` combined) | **Stage-2 partitioned code shards** (`733` layout, `2,532` forms, `1,181` feedback, `893` data, `515` commerce, `2,542` WebGL/Shader/Motion effects; `0` broken ASTs, `0` external links, `25/25` featured pinned). ONLY the 1 matching group shard loads on `includeCode: true` or `read_frontend_source("components/...")` |
| `shard-themes.br` | `153.4 KB` | **`677` Light+Dark OKLCH/shadcn Tailwind v4 themes & company brand systems across all `24` mood/style categories**, `64` editorial palettes, `194` product palettes (`935` color systems), `122` curated fonts, `113` type systems |
| `shard-assets.br` | `461.0 KB` | `1,576` bundled inline SVG icons (`36,684` upstream), `1,512` Phosphor icons, `105` curated icons, `1,934` Google Fonts, `1,432` brand logos, `89` styles, `194` products, `25` charts, `20` GSAP presets, `34` landing patterns, `141` UX guidelines, `44` React perf rules, `23` stacks (`1,346` guidelines) |
| `shard-recipes.br` | `22.0 KB` | **`39` curated production recipes** across `13` categories + `25` verified `2024–2026` license registry entries |
| `shard-sources.br` | `442.1 KB` | `183` indexed offline scripts & rules (`ui_review.py`, `theme_vault.py`, `svg_audit.py`, `icon_lint.py`, `geo_construct.py`, `copy-lint.mjs`, `start.mjs`, `search.py`, `design_system.py`, `rules/AGENTS.md`) |

## Key 16-Tool Workflows

- **Two-Stage Partitioned Component Code Retrieval**: `lookup_frontend_component(query, category?, group?, tier?)` (Stage 1: ranks all `8,396` components via `shard-comp-index.br` with ZERO heavy code shards loaded) → `lookup_frontend_component(..., includeCode=true, limit=2)` or `read_frontend_source(file_path="components/...")` (Stage 2: loads ONLY the single matching `shard-comp-<group>.br` shard and returns verbatim JS + CSS implementation).
- **Topic & Cross-Referenced Docs**: `resolve_frontend_topic(topic)` → `query_frontend_docs(topicId, query, maxTokens=6000)` (auto-appends matching recipes, recovered components, OKLCH themes & license notes).
- **Design System & Token Export**: `generate_design_system(query, stack, rtl?)` → `lookup_frontend_theme(kind, query, category?)` → `export_frontend_tokens(theme, format="tailwind-v4"|"w3c-dtcg"|"css-vars"|"css-light-dark"|"json")`.
- **Assets, Recipes & License Honesty**: `get_frontend_recipe(name, category?)`, `lookup_frontend_asset(kind, query, category?, stack?)`, `check_frontend_license(query, status?)`.
- **10-Mode Deterministic Math & Dual Auditors**: `compute_frontend_math(mode)`, `audit_frontend_ui(code, strict=true)` (`46` rules), `audit_frontend_svg(svg, mode, bg?)` (`18` rules), `glob_frontend_source`, `grep_frontend_source`, `read_frontend_source`, `get_frontend_evidence`.

## MCP `2025-11-25` Resource Templates & Completions

`frontend://topic/{topicId}`, `frontend://theme/{slug}`, `frontend://recipe/{category}/{name}`, `frontend://asset/{kind}/{query}`, `frontend://component/{id}`, `frontend://file/{filePath}` plus live `completion/complete` and `10` workflow prompts.
