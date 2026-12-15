<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Apple Design Plugin Logo" />
</p>

# Apple Design & iOS/macOS 27 Liquid Glass (`v5.0.0`)

An offline, zero-dependency Antigravity **MCP `2025-11-25`** plugin providing the complete binary-extracted **Apple `iOS 27.2.1` (`24B156` `Calistoga`)**, **`macOS 27.2.1` (`26B131`)**, **`tvOS`**, **`watchOS`**, **`CarPlay`**, and **`visionOS`** design, shader, ObjC runtime, and Swift5 ABI engineering intelligence suite.

Zero external API keys, zero `npm install`, **`2 ms` cold boot**, zero local host paths, and **zero guesswork** — backed by an **`875 KB` 7-shard lazy-loaded Brotli-11 vault (`91.0%` compression from `9.74 MB` raw)** distilled directly from Apple's shipped `12` ARM64e frameworks (`353,377` functions, `81,896` Mach-O exports, **`1,287` ObjC class dumps / `23,177` methods / `3,781` ivars with byte offsets**, **`1,749` resolved Swift5 `__swift5_fieldmd` struct layouts**), `17` `.metallib` containers (**`1,537` IEEE-754 decoded AIR 2.9 shaders + `88` verbatim `.ll` modules across `13` frameworks**), **`36` ARM64e `.asm` disassemblies**, **`34` `BoundingPathData` iPhone hardware bezel contours**, `32` 5-OS `.car` color catalogs (`531` unique RGBA8 colors), `17` `.visualstyleset` plists, `162` `.materialrecipe` files, and `117` REA evidence records (`0` open unknowns).

---

## 7-Shard 4-Plane Hybrid-RRF MCP `2025-11-25` Architecture (`15` Tools · `19` Resources + `6` URI Templates · `6` Prompts)

All **15 tools** default to **rich, scannable editorial Markdown** (cards, aligned tables, bevel sweeps, ObjC `@interface` headers, Swift5 structs, and ready-to-paste GLSL/MSL/CSS/SwiftUI snippets) and support optional `format: "json"` (`responseFormat: "json"` on `export_apple_tokens`) returning MCP `2025-11-25` `structuredContent`.

| MCP Tool | Category | Coverage |
| :--- | :--- | :--- |
| `resolve_apple_topic` | Discovery | Ranks `18` canonical `/apple/*` bibles via 4-Plane Hybrid RRF (`manifest.br`-only `< 1 ms`) |
| `query_apple_docs` | Documentation | Rich `6,000`-token default (up to `16,000`) chunks across `18` bibles + automatic cross-referenced recipes/classes/shaders |
| `inspect_apple_class` | Binary Class-Dump | Full reconstructed `iOS 27.2.1` ObjC `@interface` headers (`1,287` classes / `23,177` methods / `3,781` ivars with hex byte offsets) & `1,749` resolved Swift5 `__swift5_fieldmd` layouts |
| `grep_apple_source` | Source Nav | Shard-aware ripgrep across `191` Apple virtual source files (`88` AIR `.ll`, `36` ARM64e `.asm`, `18` bibles, CARs, symbols, WebKit) |
| `glob_apple_source` | Source Nav | Zero-shard-load (`< 1 ms`) discovery across all `191` virtual files |
| `read_apple_source` | Source Nav | Single-shard line-numbered reader (up to `250` lines) from any virtual file |
| `find_apple_symbol` | Binary Atlas | Unified lookup across `1,749` Swift5 layouts, `1,287` ObjC classes, `1,002` Swift5 schemas, `1,537` decoded AIR 2.9 shaders, `123` ARM64e `.asm` addresses (`0x18...`) & `805` CA atoms |
| `diff_apple_versions` | Version Diff | Compare `Solarium (26.6.2)` → `Calistoga (iOS/macOS 27.2.1)` + `CAFilter` & `macOS` CoreMaterial parity |
| `get_apple_recipe` | Exact Data | `415` binary recipes (`iOS`+`macOS`+`162` system `.materialrecipe`, `17` `.visualstyleset`, `6` `DesignLibrary` binary tables), `1,002` Swift5 schemas & `12`-dylib Mach-O proofs |
| `get_apple_shader` | 1:1 & AIR 2.9 | `14` verified 1:1 kits + `88` verbatim `.ll` modules (`QuartzCore`, `CoreMaterial3D`, `WeatherUI`, `CoreImage`, `RenderBox`, `CompositorServicesSwiftUI`, `MediaCoreUI`) + `1,537` IEEE-754 decoded AIR index |
| `lookup_apple_asset` | 5-OS Assets | `10,398` SF Symbols · `531` unique 5-OS RGBA8 colors (`32` catalogs with ready CSS/SwiftUI snippets) · `264` fonts (`28` `fvar`) · `277` `.ahap` · `375` WeatherUI stops · `15` SVGs · `805` CA atoms |
| `compute_apple_math` | Deterministic Math | Exact `iOS 27.2.1` Snell (with Regular vs Clear table, bevel sweep & GLSL uniforms), `ConcentricRectangle`, Fluid momentum/spring, BT.709 YCC `4×5` matrix & WCAG 2.2 contrast |
| `export_apple_tokens` | Token Codegen | Generates **W3C DTCG `2025.10`**, CSS `light-dark()`, Tailwind v4 `@theme`, or SwiftUI tokens directly from decoded 5-OS `.car` binaries |
| `audit_apple_glass` | Verification | **`30` forensic rules (`AD01`–`AD30`)** with exact Apple code remediations for Snell, 120fps WebGL, SwiftUI/UIKit/AppKit `NSGlassEffectView`/WidgetKit, SF Arabic RTL & HIG |
| `get_apple_evidence` | Provenance | `117` REA records (`0` unknowns), `12`-dylib Mach-O + REA `LC_FUNCTION_STARTS` SHA-256 proofs, `7`-shard manifest & live telemetry |

---

## CLI Usage & Verification

```bash
# Run built-in 47-check MCP self-test across all 15 tools & 7 lazy shards
node mcp/server.mjs --self-test

# Inspect real iOS 27.2.1 ObjC ivar offsets & selectors or Swift5 field layouts
node mcp/server.mjs --cli inspect_apple_class '{"name":"CASDFKeyFillHighlightEffect","kind":"objc"}'
node mcp/server.mjs --cli inspect_apple_class '{"name":"SiriWaveUniforms","kind":"swift5"}'

# Compute exact Snell bevel sweep + GLSL uniforms or export W3C DTCG / CSS tokens
node mcp/server.mjs --cli compute_apple_math '{"mode":"snell","width":320,"height":56,"clearMode":0}'
node mcp/server.mjs --cli export_apple_tokens '{"format":"w3c-dtcg","platform":"ios","filter":"systemBlue"}'

# Audit any project directory against all 30 Apple iOS/macOS 27.2.1 & HIG rules
python3 scripts/apple_audit.py /path/to/project/src --strict
```
