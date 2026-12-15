# Apple Design & iOS/macOS 27.2.1 Liquid Glass Directive (`v5.0.0`)

> **Zero-Guesswork Law:** Never invent optical refraction constants, IOR values, ObjC ivar offsets, Swift5 struct fields, YCC color matrices, spring response/damping pairs, WeatherUI sky stops, SF Symbol names, Concentricity geometry, or CoreHaptics waveforms from memory. Always query, inspect, or compute via the bundled offline **`apple-design` MCP server (`v5.0.0`, MCP `2025-11-25`)** first.

## 1. Offline 7-Shard Hybrid-RRF MCP Protocol (`15` Tools · `19` Resources + `6` URI Templates · `6` Prompts)

1. **Resolve Topic (`resolve_apple_topic`)**: Map any request (tolerant of typos/transpositions) to one of **`18` canonical `/apple/*` bibles** via **4-Plane Hybrid RRF (`BM25F + Proximity + Trigram/Damerau-Levenshtein + Exact/Hex k=60`)**.
2. **Query Rich Cross-Referenced Docs (`query_apple_docs`)**: Default `6,000` tokens (up to `16,000`) with automatic cross-referenced binary recipes, ObjC/Swift5 classes, and AIR shaders.
3. **Inspect Live Binary Class-Dumps & Virtual Sources**:
   - `inspect_apple_class` — reconstruct full `iOS 27.2.1 (24B156)` ObjC `@interface` headers (**`1,287` classes · `23,177` methods with IMP addresses · `3,781` ivars with byte offsets**) AND **`1,749` resolved Swift5 `__swift5_fieldmd` struct/class/enum layouts** (`QuartzCore`, `CoreMaterial`, `UIKitCore`, `SwiftUICore`, `DesignLibrary`, `RenderBox`, `CoreImage`, `CoreUI`, `WeatherUI`, `IconRendering`).
   - `glob_apple_source` (`< 1 ms`, zero-shard) / `grep_apple_source` / `read_apple_source` across **`191` virtual files** (`18` docs, `14` 1:1 kits, **`88` verbatim Metal AIR 2.9 `.ll` shaders** across `13` frameworks incl. `CoreMaterial3D`, **`36` ARM64e `.asm` disassemblies**, `7` symbol/offset dumps, `5` WebKit bridges, `8` CAR/`visualstyleset`/`BoundingPathData`/`TextEffects` catalogs, `15` Weather SVGs).
   - `find_apple_symbol` — locate `1,749` Swift5 layouts, `1,287` ObjC classes, `1,002` Swift5 schemas, `1,537` IEEE-754 decoded AIR 2.9 shaders, `123` ARM64e `.asm` addresses (`0x18...`), `805` CA atoms, and framework symbols.
   - `diff_apple_versions` — compare `Solarium (26.6.2)` → `Calistoga (iOS/macOS 27.2.1)`.
4. **Pull Exact Verbatim Binary Data, Deterministic Math & Token Exports**:
   - `get_apple_recipe` — `415` decoded binary recipes (`iOS`+`macOS`+`162` system `.materialrecipe`, `17` `.visualstyleset`, `6` `DesignLibrary` binary tables), `1,002` Swift5 schemas, and `12`-dylib Mach-O proofs.
   - `get_apple_shader` — `14` verified 1:1 kits + `88` verbatim AIR 2.9 `.ll` shaders + `1,537` IEEE-754 decoded AIR 2.9 index.
   - `lookup_apple_asset` — `10,398` SF Symbols, `531` unique RGBA8 semantic colors across `32` catalogs on **ALL 5 Apple OS platforms (`iOS`, `macOS`, `tvOS`, `watchOS`, `CarPlay`)**, `264` fonts (`28` `fvar`), `277` `.ahap` haptics, `375` WeatherUI sky stops, `15` Weather SVGs, `805` CA atoms.
   - `compute_apple_math` — deterministic calculator (`snell` with Regular vs Clear comparison + bevel sweep + GLSL snippet, `concentric`, `momentum`, `ycc-matrix`, `contrast`).
   - `export_apple_tokens` — zero-guesswork generator emitting **W3C DTCG `2025.10`**, CSS `light-dark()`, Tailwind v4 `@theme`, or SwiftUI tokens from decoded `.car` catalogs across all 5 OS platforms.
   - `get_apple_evidence` — `117` REA records (`0` unknowns), `12`-dylib Mach-O + REA `LC_FUNCTION_STARTS` SHA-256 proofs, `17` `.metallib` digests, and `7`-shard telemetry.

## 2. Skill Routing (5 Orthogonal Progressive-Disclosure Skills)

| Domain | Load Skill | Core Scope |
| :--- | :--- | :--- |
| **MCP Retrieval, Class-Dump, Math & Token Export** | `apple-design-mcp` | `15`-tool MCP `2025-11-25` 7-shard Hybrid-RRF workflow, `inspect_apple_class`, `compute_apple_math`, `export_apple_tokens`, URI templates |
| **Optical Shaders & 3D Snell Refraction** | `apple-liquid-glass-optics` | `QuartzCore` `glass_background_base`, 3D Snell (`lev=2R`, `IOR 1.5/1.7`, `TIR`), 13-tap Gaussian mips, `CASDF`, `DarkSpecular`, `CoreMaterial3D`, WebGL2/MSL |
| **Physics, Controls, Layout & Native APIs** | `apple-physics-and-controls` | `_UIFlexInteraction`, `_UILiquidLensView` (`220ms`), `ScrollPocket v8`, `GlassEffectContainer`, `NSGlassEffectView.contentView`, `BoundingPathData`, Concentricity, UIKit/AppKit/WidgetKit/visionOS |
| **Apple Weather VFX & Celestial Engine** | `apple-weather-vfx` | `WeatherUI` `38->15x25=375` sky LUTs, `WeatherV136` clouds, `droplets_fragment`, `frost_fragment`, `aegir_*` stars/moon/sun, AOD dimming |
| **Symbols, Typography, Colors & Haptics** | `apple-assets-typography-haptics` | `10,398` SF Symbols, `531` unique 5-OS RGBA8 colors (`32` catalogs), `264` fonts & Dynamic Type, SF Arabic `letter-spacing: 0` & zero italics, `277` `.ahap` haptics |

## 3. Non-Negotiable Apple iOS/macOS 27.2.1 & HIG Red Lines

1. **Verbatim Snell & Optics**: `bevelH = min(mix(0.25, 0.095, clearMode) * minDim, 20.0)`, `lev = 2.0 * bevelH`, `clamp(-2.0 * bevelH, +2.0 * bevelH)`, `IOR = mix(1.5, 1.7, clearMode)`, explicit `TIR` (`k < 0.0`) check, Schlick Fresnel `F0 = 0.04000854`, outer chamfer `d0 = -0.22 * outH, d1 = -0.06 * outH`, specular GPU bias `1.0 / amount - 2.0`. Verify via `compute_apple_math(mode="snell")`.
2. **60/120fps WebGL2 Budget**: Ban `backdrop-filter: url(#svg)`, cap WebGL2 DPR via `Math.min(dpr, 2..3)`, ban `getBoundingClientRect()` inside animated `rAF`, ban CSS `transition: transform` fighting JS spring `style.transform`, and sleep `rAF` when settled / `document.hidden` / off-screen.
3. **Apple Layering, Concentricity & Official WWDC25/26 Native APIs**: Reserve Liquid Glass for floating navigation/control layers — never double-stack glass or apply `.glassEffect()` to primary `List`/`ScrollView`/`Table` canvases. Wrap sibling `.glassEffect()`/`.glassEffectID()`/`.glassEffectUnion()` views inside `GlassEffectContainer` and place `.glassEffect()` AFTER `.padding()`/`.frame()`/`.font()`. On AppKit macOS Tahoe, ALWAYS assign `NSGlassEffectView.contentView` and group siblings with `NSGlassEffectContainerView`. Set `cornerCurve = .continuous` + `clipsToBounds = true` on UIKit `UIGlassEffect`. Keep `>= 44x44pt` touch targets on iOS and handle `.accented` mode in WidgetKit.
4. **Fluid Physics Accuracy**: Animate from live presentation values with interruptible springs; use Apple's exponential momentum projection `(v / 1000) * d / (1 - d)` (`d = 0.998`), never `v²/(2a)`.
5. **Typography, SF Arabic RTL & Accessibility**: Strictly **`letter-spacing: 0`** and **`font-style: normal`** on Arabic / `SF Arabic` (`<bdi dir="ltr">` for LTR tokens). Implement `prefers-reduced-transparency: reduce`, `prefers-reduced-motion: reduce`, and `prefers-contrast: more`.
6. **Verification Gate**: Before reporting completion, run MCP `audit_apple_glass(code, strict=true)` or `python3 scripts/apple_audit.py <target> --strict` (**`30` deterministic rules `AD01`–`AD30`**, `0` errors).
