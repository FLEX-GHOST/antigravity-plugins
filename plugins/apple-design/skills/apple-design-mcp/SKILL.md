---
name: apple-design-mcp
description: Offline Apple Design & iOS/macOS 27.2.1 MCP 2025-11-25 7-shard 4-Plane Hybrid-RRF retrieval, ObjC/Swift5 binary class-dump inspector (inspect_apple_class), deterministic binary-math calculator (compute_apple_math), W3C DTCG/CSS/Tailwind/SwiftUI token exporter (export_apple_tokens), and 191-file virtual source-navigation workflow (15 tools, 19 resources + 6 URI templates, 6 prompts, completion/complete). Use whenever inspecting exact Apple Liquid Glass equations, ObjC ivar offsets/selectors, Swift5 field layouts, Snell refraction, DesignLibrary/CoreMaterial/VisualStyleSet recipes, CoreMaterial3D PBR clearcoat, BoundingPathData hardware bezels, WeatherUI sky LUTs, Metal AIR 2.9 IR, ARM64e disassemblies, SF Symbols, 5-OS semantic colors, fonts, CoreHaptics .ahap patterns, or running the 30-rule forensic auditor.
---

# Apple Design Offline 7-Shard MCP `2025-11-25` Workflow (`v5.0.0`)

The `apple-design` plugin ships a zero-dependency Node.js **MCP `2025-11-25`** server (`mcp/server.mjs`) backed by **7 immutable, content-addressed, lazy-loaded Brotli-11 shards (`875 KB` total, `91.0%` reduction from `9.74 MB` raw)** and a **4-Plane Hybrid Retrieval Engine (`BM25F + Positional Proximity + Character Trigram / Damerau-Levenshtein + Exact Symbol/Hex` fused via `RRF k=60`)**. All 15 tools default to rich, human-readable **editorial Markdown** (`format: "markdown"`) and support optional machine-readable `structuredContent` via `format: "json"` (`responseFormat: "json"` on `export_apple_tokens`).

| Shard | Brotli-11 Size | Lazy Load Trigger & Verified Contents |
| :--- | :--- | :--- |
| `manifest.br` | `15.1 KB` (`2 ms` boot) | `18` `/apple/*` topics, `191`-file virtual directory (`<1 ms` `glob`), `117` REA records (`0` unknowns), `12`-dylib Mach-O + REA `LC_FUNCTION_STARTS` proofs |
| `shard-docs.br` | `69.8 KB` | `18` canonical Apple bibles (`00`–`17` incl. ObjC class-dump, Swift5 ABI layouts, BoundingPath/TextEffects, CoreMaterial3D PBR), `115` chunks |
| `shard-classes.br` | `287.9 KB` | `1,287` reconstructed `iOS 27.2.1` ObjC classes (`23,177` methods with IMPs + `3,781` ivars with byte offsets) + `1,749` resolved Swift5 `__swift5_fieldmd` struct layouts |
| `shard-recipes.br` | `86.1 KB` | `415` structured binary recipes (`iOS`+`macOS`+`162` system `.materialrecipe`, `17` `.visualstyleset`, `6` `DesignLibrary` binary tables), `1,002` Swift5 schemas, `12`-dylib Mach-O proofs |
| `shard-shaders-air.br` | `189.9 KB` | `14` verified 1:1 kits, ALL `1,537` IEEE-754 decoded Metal AIR 2.9 shaders, and `88` full verbatim `.ll` modules across `13` frameworks (`QuartzCore`, `CoreMaterial3D`, `WeatherUI`, `CoreImage`, `RenderBox`, `CompositorServicesSwiftUI`, `MediaCoreUI`, `DesignLibrary`, `IconRendering`) |
| `shard-assets.br` | `118.0 KB` | `10,398` SF Symbols, `531` unique RGBA8 semantic colors across `32` catalogs on ALL 5 Apple OSes (`iOS`, `macOS`, `tvOS`, `watchOS`, `CarPlay`), `264` fonts (`28` `fvar`), `277` `.ahap`, `375` WeatherUI stops, `15` SVGs, `805` CA atoms |
| `shard-sources.br` | `108.5 KB` | `36` ARM64e `.asm` disassembly files (real instruction excerpts), `7` symbol/Mach-O/offset dumps, `5` WebKit bridges, `8` decoded CAR catalogs (`BoundingPathData`, `TextEffects`, `SpringBoard`, `MediaCoreUI`, `WeatherUI`) |

## Key 15-Tool Workflows

- **Topic & Deep Docs**: `resolve_apple_topic(topic)` → `query_apple_docs(topicId, query, maxTokens=6000)` (auto-appends cross-referenced recipes, classes & shaders).
- **Binary Class-Dump & Swift5 ABI**: `inspect_apple_class(name, framework?, kind?, methodFilter?)` → complete `@interface` header, ivar byte-offset memory table, selector IMPs & Swift5 struct fields.
- **Virtual Binary Navigation (`191` files)**: `glob_apple_source` (`<1 ms`), `grep_apple_source`, `read_apple_source` (`air-ir/`, `asm/`, `symbols/`, `catalogs/`, `shaders/`, `webkit/`, `docs/`), `find_apple_symbol`, `diff_apple_versions`.
- **Exact Recipes, Shaders & 5-OS Assets**: `get_apple_recipe`, `get_apple_shader` (`air-ir` for 88 `.ll` / `air-catalog` for 1,537 IEEE-754 decoded shaders), `lookup_apple_asset` (5-OS color spread + ready-to-paste CSS/SwiftUI snippets).
- **Deterministic Math, Token Export & 30-Rule Audit**: `compute_apple_math` (includes Regular vs Clear comparison, bevel sweep & GLSL codegen), `export_apple_tokens` (`w3c-dtcg`/`css-vars`/`tailwind-v4`/`swiftui`), `audit_apple_glass` (`AD01`–`AD30` with exact fixes), `get_apple_evidence`.

## MCP `2025-11-25` Resource Templates & Completions

`apple://topic/{topicId}`, `apple://class/{name}`, `apple://recipe/{category}/{name}`, `apple://air/{framework}/{shader}`, `apple://asset/{kind}/{query}`, `apple://file/{filePath}` plus live `completion/complete`.
