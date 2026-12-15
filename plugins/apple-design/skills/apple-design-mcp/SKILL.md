---
name: apple-design-mcp
description: Offline Apple Design & iOS/macOS 27.2.1 Complete-OS MCP 2025-11-25 7-shard 4-Plane Hybrid-RRF retrieval (39 bibles, 110 binaries / 2,186,037 verified functions), ObjC/Swift5 binary class-dump inspector (5,986 ObjC classes / 40,680 ivars with hex byte offsets, 4,426 Swift5 layouts), 14-mode deterministic binary-math calculator (Snell, ProMotion VRR Velocity, macOS Dock Genie, Fluid-Curve, Scroll-Paging, Rubber-Band, Dynamic Island, 45 System Springs, Wallet Foil, PiP Stash, Concentric, Momentum, YCC, Contrast), W3C DTCG/CSS/Tailwind/SwiftUI token exporter, and 382-file virtual source-navigation workflow (15 tools, 40 resources + 6 URI templates, 10 prompts, completion/complete).
---

# Apple Design Offline 7-Shard MCP `2025-11-25` Workflow (`v9.1.0`)

The `apple-design` plugin ships a zero-dependency Node.js **MCP `2025-11-25`** server (`mcp/server.mjs`) backed by **7 immutable, content-addressed, lazy-loaded Brotli-11 shards (`1.97 MB` / `2,017.0 KB` total, `89.9%` reduction from `19.53 MB` raw)** and a **4-Plane Hybrid Retrieval Engine (`BM25F + Positional Proximity + Character Trigram / Damerau-Levenshtein + Exact Symbol/Hex` fused via `RRF k=60`)**. All 15 tools default to rich, human-readable **editorial Markdown** (`format: "markdown"`) and support optional machine-readable `structuredContent` via `format: "json"` (`responseFormat: "json"` on `export_apple_tokens`).

| Shard | Brotli-11 Size | Lazy Load Trigger & Verified Contents |
| :--- | :--- | :--- |
| `manifest.br` | `30.1 KB` (`3 ms` boot) | `39` `/apple/*` topics, `382`-file virtual directory (`<1 ms` `glob`), `221` REA records (`0` unknowns), `110`-binary (`2,186,037` functions) `LC_FUNCTION_STARTS` SHA-256 proofs |
| `shard-docs.br` | `135.5 KB` | `39` canonical Apple bibles (Core Glass, ProMotion VRR & Fluidity, WebKit/Safari 120 Hz, SwiftUI/UIKit Curves & Fluid Sliders, QuartzCore Reasons & SpringBoardHome Launch Atlas, Weather.app Parasol UI/Charts/Gauges/Compass, macOS Dock Genie & SkyLight, UIKeyboard Paddle, SwiftUI Charts 3D & RealityKit 3DGS/ARKit, watchOS NanoTimeKit/ClockKitUI/NTKUltraBezel, Dynamic Island, Photos Studio, Now Playing, Notes/PencilKit, Weather VFX, UIKit Sheets/Menus, Wallet Foil, Apple Intelligence/Siri, Lift Subject/Rings/State of Mind 3D, PiP/Maps 3D/Posters/Clock), `227` semantic chunks |
| `shard-classes.br` | `1,112.3 KB` | `5,986` reconstructed `iOS/macOS 27.2.1` ObjC classes (`106,173` methods + `40,680` ivars with exact hex byte offsets) + `4,426` resolved Swift5 `__swift5_fieldmd` struct/class/enum layouts across `110` binaries |
| `shard-recipes.br` | `113.0 KB` | `527` structured binary recipes across ALL Core Glass, Fluidity/VRR, WebKit 120 Hz, UIKit/SwiftUI Curves & Fluid Sliders, QuartzCore/SpringBoardHome Launch Atlas, Weather.app Parasol UI/Pressure Gauge/Wind Compass/Beaufort Spectrum & WeatherCore Thermal/UV, macOS Dock/SkyLight, UIKeyboard, SwiftUI Charts, RealityKit 3DGS/ARKit, watchOS Faces, Stock App, UIKit Presentation, Wallet/Pay, Apple Intelligence, Stickers/Rings/State-of-Mind, and PiP/Maps/Clock subsystems + `1,002` Swift5 schemas & `110` Mach-O proofs |
| `shard-shaders-air.br` | `350.1 KB` | `19` verified 1:1 kits, ALL `4,100` IEEE-754 decoded Metal AIR 2.9 shaders (`79` `.metallib` containers), and `194` full verbatim `.ll` modules (incl. `QuartzCore`, `CoreMaterial3D`, `SkyLight`, `Charts`, `CoreRE`, `CoreRE3DGSFoundation`, `ARKitUI`, `ClockKitUI`, `NanoTimeKit`, `NTKWarlock`, `NTKSolars`, `WeatherUI`, `WeatherMaps`, `VFX`, `PencilKit`, `PassKit`, `SiriUICore`, `MentalHealthUI`, `VectorKit`) |
| `shard-assets.br` | `122.0 KB` | `10,398` SF Symbols, `838` RGBA8 semantic colors across `44` catalogs (5 Apple OSes + stock apps), `264` fonts (`28` `fvar`), `277` `.ahap`, `375` WeatherUI stops, `15` SVGs, `805` CA atoms |
| `shard-sources.br` | `153.8 KB` | `96` ARM64e `.asm` disassembly files (`182` indexed functions), `7` symbol/Mach-O/offset dumps, `5` WebKit bridges, `8` decoded CAR catalogs (`BoundingPathData`, `TextEffects`, `SpringBoard`, `MediaCoreUI`, `WeatherUI`) |

## Key 15-Tool Workflows

- **Topic & Deep Docs**: `resolve_apple_topic(topic)` → `query_apple_docs(topicId, query, maxTokens=6000)` (auto-appends cross-referenced recipes, classes & shaders across all `39` canonical bibles).
- **Binary Class-Dump & Swift5 ABI**: `inspect_apple_class(name, framework?, kind?, methodFilter?)` → complete `@interface` header, hex ivar byte-offset memory table, selector IMPs & Swift5 struct fields (`DockGlassMaterialLayerController`, `UIKBRenderer`, `ARCoachingOverlayView`, `CLKUIAnalogHandConfiguration`, `NTKFoghornFaceBezelView`, `ARUIMetricColors`, `VKCImageSubjectGlowLayer`, `PGStashView`, `SUICOrbView`, `MRUWaveformSettings`, `SBSystemApertureSettings`, `NSGlassEffectView`, `CABackdropLayer`).
- **Virtual Binary Navigation (`382` files)**: `glob_apple_source` (`<1 ms`), `grep_apple_source`, `read_apple_source` (`air-ir/`, `asm/`, `symbols/`, `catalogs/`, `shaders/`, `webkit/`, `docs/`), `find_apple_symbol`, `diff_apple_versions`.
- **Exact Recipes, Shaders & Assets**: `get_apple_recipe`, `get_apple_shader` (`air-ir` for `194` `.ll` / `air-catalog` for `4,100` IEEE-754 decoded shaders / `webgl2`/`msl`/`typescript`/`swift` for `19` 1:1 kits), `lookup_apple_asset`.
- **14-Mode Deterministic Math, Token Export & 30-Rule Audit**: `compute_apple_math` (`snell`, `vrr-velocity`, `dock-genie`, `fluid-curve`, `scroll-paging`, `rubber-band`, `dynamic-island`, `spring-presets` (`45` springs), `holographic-foil`, `pip-stash`, `concentric`, `momentum`, `ycc-matrix`, `contrast`), `export_apple_tokens`, `audit_apple_glass` (`AD01`–`AD30`), `get_apple_evidence`.

## MCP `2025-11-25` Resource Templates & Completions

`apple://topic/{topicId}`, `apple://class/{name}`, `apple://recipe/{category}/{name}`, `apple://air/{framework}/{shader}`, `apple://asset/{kind}/{query}`, `apple://file/{filePath}` plus live `completion/complete`.
