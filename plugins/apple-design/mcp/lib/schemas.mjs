const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const FMT = { type: "string", enum: ["markdown", "json"], description: "Output format: 'markdown' (default, rich editorial cards/tables/code) or 'json' (machine-readable structuredContent)." };

export const TOOL_DEFINITIONS = [
  {
    name: "resolve_apple_topic",
    title: "Resolve Apple Subsystem Topic ID",
    description: "Step 1: Resolve any Apple design, Liquid Glass, Snell refraction, ObjC class-dump, Swift5 ABI layout, hardware bezel, CoreMaterial3D, QuartzCore, DesignLibrary, UIKit, SwiftUI, AppKit, visionOS, WeatherUI, SF Symbols, Fonts, or CoreHaptics request across 18 canonical `/apple/*` bibles using 4-Plane Hybrid RRF.",
    inputSchema: {
      type: "object",
      properties: { topic: { type: "string" }, query: { type: "string" } },
      required: ["topic"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "query_apple_docs",
    title: "Query Apple iOS/macOS 27.2.1 Binary-Verified Documentation",
    description: "Step 2: Fetch rich token-budgeted (default 6000, max 16000), 4-Plane Hybrid RRF sections with automatic cross-referenced binary recipes, ObjC/Swift5 classes & AIR shaders across 18 canonical Apple bibles.",
    inputSchema: {
      type: "object",
      properties: {
        topicId: { type: "string" }, query: { type: "string" },
        language: { type: "string", enum: ["all", "webgl2", "msl", "swiftui", "uikit", "visionos", "typescript", "css", "math"] },
        version: { type: "string" },
        maxTokens: { type: "integer", minimum: 400, maximum: 16000 },
        format: FMT
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "inspect_apple_class",
    title: "Inspect iOS 27.2.1 ObjC @interface Class-Dump & Swift5 __swift5_fieldmd ABI Layouts",
    description: "Directly inspect reconstructed Objective-C headers (1,287 classes, 23,177 methods with IMP addresses, 3,781 ivars with exact byte offsets) AND resolved Swift5 __swift5_fieldmd struct/class/enum layouts (1,749 types) from shipped iOS 27.2.1 dylibs.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Class/struct/enum name or prefix (e.g. 'CABackdropLayer', 'CASDFKeyFillHighlightEffect', 'MTMaterialLayer', 'UIGlassEffect', '_UILiquidLensView', '_UIFlexInteraction', 'SiriWaveUniforms', 'ConcentricRectangle')." },
        framework: { type: "string", description: "Optional framework filter (QuartzCore, CoreMaterial, UIKitCore, SwiftUICore, DesignLibrary, RenderBox, CoreImage, WeatherUI, IconRendering, CoreUI)." },
        kind: { type: "string", enum: ["all", "objc", "swift5"] },
        methodFilter: { type: "string", description: "Optional substring filter on ObjC selector names." },
        limit: { type: "integer", minimum: 1, maximum: 12 },
        format: FMT
      },
      required: ["name"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "grep_apple_source",
    title: "Grep 191 Apple Virtual Files (88 AIR 2.9 Shaders, 36 ARM64e ASMs, Docs, CARs)",
    description: "Shard-aware ripgrep search across 191 Apple virtual source files (18 bibles, 14 1:1 kits, 88 verbatim AIR 2.9 .ll shaders, 36 ARM64e .asm disassemblies, 7 symbol/offset dumps, 5 WebKit bridges, 8 CAR/visualstyleset catalogs, 15 Weather SVGs).",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string" }, path: { type: "string" }, glob: { type: "string" },
        type: { type: "string", enum: ["glsl", "msl", "ts", "swift", "ll", "air", "json", "txt", "asm", "mm", "md", "svg"] },
        output_mode: { type: "string", enum: ["content", "files_with_matches", "count"] },
        "-i": { type: "boolean" }, "-F": { type: "boolean" }, "-w": { type: "boolean" },
        "-A": { type: "integer", minimum: 0, maximum: 10 }, "-B": { type: "integer", minimum: 0, maximum: 10 }, "-C": { type: "integer", minimum: 0, maximum: 10 },
        head_limit: { type: "integer", minimum: 1, maximum: 200 }, offset: { type: "integer", minimum: 0, maximum: 10000 }
      },
      required: ["pattern"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "glob_apple_source",
    title: "List 191 Apple Virtual Repository Files (Zero-Shard-Load)",
    description: "Discover virtual file paths across docs/, shaders/, air-ir/, asm/, symbols/, webkit/, catalogs/, and weather-svg/ directly from manifest.br in <1 ms.",
    inputSchema: {
      type: "object",
      properties: { pattern: { type: "string" }, path: { type: "string" }, type: { type: "string" }, head_limit: { type: "integer", minimum: 1, maximum: 200 }, offset: { type: "integer", minimum: 0, maximum: 10000 } },
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "read_apple_source",
    title: "Read Line-Numbered Apple Source, AIR 2.9 IR, or ARM64e Disassembly",
    description: "Read exact line-numbered slices (up to 250 lines per call) from any of the 191 virtual files.",
    inputSchema: {
      type: "object",
      properties: { file_path: { type: "string" }, offset: { type: "integer", minimum: 1 }, limit: { type: "integer", minimum: 1, maximum: 250 } },
      required: ["file_path"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "find_apple_symbol",
    title: "Find Swift5 Layout, ObjC Class, AIR 2.9 Shader, ARM64e ASM Address, or CA Atom",
    description: "Locate exact binary definitions across 1,749 Swift5 field layouts, 1,287 ObjC classes, 1,002 Swift5 schemas, 1,537 decoded AIR 2.9 shaders, 123 ARM64e ASM functions (0x18...), 805 CA atoms & symbol dumps.",
    inputSchema: {
      type: "object",
      properties: {
        symbol: { type: "string" },
        kind: { type: "string", enum: ["all", "swift5", "objc", "air-shader", "asm", "ca-atom", "framework-symbol", "function"] },
        limit: { type: "integer", minimum: 1, maximum: 60 },
        format: FMT
      },
      required: ["symbol"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "diff_apple_versions",
    title: "Compare Solarium (26.6.2) vs Calistoga (iOS/macOS 27.2.1)",
    description: "Inspect verified binary differences between macOS 26.6.2 (Solarium) and iOS/macOS 27.2.1 (Calistoga), including CAFilter keys and macOS 27.2.1 CoreMaterial recipes.",
    inputSchema: { type: "object", properties: { topic: { type: "string" } }, additionalProperties: false },
    annotations: RO
  },
  {
    name: "get_apple_recipe",
    title: "Get Verbatim Apple Optical / Material / VisualStyleSet / Binary Table",
    description: "Zero-guesswork lookup across 415 structured binary recipes (iOS+macOS+162 system .materialrecipe, 17 .visualstyleset, 6 DesignLibrary binary offset/preset/xref/CPU-encoder tables), 1,002 Swift5 schemas, and 12-dylib Mach-O proofs.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        category: { type: "string", enum: ["all", "designlibrary", "designlibrary-nested", "designlibrary-binary", "corematerial", "macos-corematerial", "system-materialrecipe", "visualstyleset", "snell", "uniforms", "darkspecular", "casdf", "flex", "flex-master", "scrollpocket", "uikit-controls", "swiftui-container", "cafilter", "subsystems", "catalogs", "swift5-types", "macho-proofs"] },
        limit: { type: "integer", minimum: 1, maximum: 10 },
        format: FMT
      },
      required: ["name"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "get_apple_shader",
    title: "Get 1:1 Apple WebGL2 / MSL 4.1 / Swift / TypeScript Kit & 88 Verbatim AIR 2.9 Shaders",
    description: "Retrieve 14 verified 1:1 kits, query all 1,537 parsed Metal AIR 2.9 shaders with decoded IEEE-754 decimal constants (platform='air-catalog'), or slice 88 bundled verbatim AIR 2.9 .ll modules across 13 Apple frameworks (platform='air-ir').",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        platform: { type: "string", enum: ["all", "webgl2", "msl", "typescript", "swift", "air-ir", "air-catalog"] },
        lineStart: { type: "integer", minimum: 1 }, lineCount: { type: "integer", minimum: 10, maximum: 250 },
        format: FMT
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "lookup_apple_asset",
    title: "Lookup SF Symbols, 5-OS Semantic Colors, Fonts, AHAP Haptics, Weather & CA Atoms",
    description: "Offline search across 10,398 SF Symbols, 531 unique RGBA8 semantic colors across 32 catalogs on ALL 5 Apple OSes (iOS/macOS/tvOS/watchOS/CarPlay), 264 fonts & 28 fvar axes, 277 .ahap haptics, 375 WeatherUI sky stops, 15 Weather SVGs & 805 CA atoms.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["sf-symbol", "color", "font", "haptic", "weather-gradient", "weather-svg", "ca-atom"] },
        query: { type: "string" }, category: { type: "string" },
        includePrivate: { type: "boolean" }, limit: { type: "integer", minimum: 1, maximum: 60 },
        format: FMT
      },
      required: ["kind", "query"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "compute_apple_math",
    title: "Deterministic Apple Optics, Concentricity, Momentum/Spring, YCC & Contrast Calculator",
    description: "Zero-guesswork binary-math engine returning complete parameter tables, Regular vs Clear comparisons, bevel cross-section sweeps, and ready-to-paste GLSL/Swift/CSS code.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["snell", "concentric", "momentum", "ycc-matrix", "contrast"] },
        width: { type: "number" }, height: { type: "number" }, clearMode: { type: "number" }, edgeDistPx: { type: "number" }, specularAmount: { type: "number" },
        outerRadius: { type: "number" }, padding: { type: "number" }, paddings: { type: "array", items: { type: "number" } }, controlHeight: { type: "number" },
        velocity: { type: "number" }, decelerationRate: { type: "string" }, overshoot: { type: "number" }, dimension: { type: "number" },
        response: { type: "number" }, dampingFraction: { type: "number" },
        saturation: { type: "number" }, contrast: { type: "number" }, brightness: { type: "number" },
        foreground: { type: "string" }, background: { type: "string" }, catalog: { type: "string" },
        format: FMT
      },
      required: ["mode"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "export_apple_tokens",
    title: "Export Binary-Verified Apple 5-OS Colors & Glass Constants to W3C DTCG / CSS / Tailwind / SwiftUI",
    description: "Generate zero-guesswork production design tokens directly from decoded Apple 27.2.1 .car catalogs across all 5 OS platforms (ios, macos, tvos, watchos, carplay).",
    inputSchema: {
      type: "object",
      properties: {
        format: { type: "string", enum: ["w3c-dtcg", "css-vars", "tailwind-v4", "swiftui"] },
        platform: { type: "string", enum: ["ios", "macos", "tvos", "watchos", "carplay"] },
        filter: { type: "string" },
        responseFormat: FMT
      },
      required: ["format"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "audit_apple_glass",
    title: "Audit Code Against 30 Deterministic iOS/macOS 27.2.1 Optical, Physics & HIG Rules",
    description: "Run 30 forensic rules (AD01–AD30) with exact Apple code remediations across GLSL, MSL, TypeScript, CSS, HTML, or Swift.",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string" }, language: { type: "string", enum: ["all", "glsl", "msl", "ts", "tsx", "js", "css", "swift", "html"] },
        strict: { type: "boolean" }, format: FMT
      },
      required: ["code"],
      additionalProperties: false
    },
    annotations: RO
  },
  {
    name: "get_apple_evidence",
    title: "Inspect iOS/macOS 27.2.1 REA Forensic Evidence Ledger, Mach-O Proofs & 7-Shard Telemetry",
    description: "Inspect full binary extraction coverage, 12-dylib Mach-O scan totals, REA LC_FUNCTION_STARTS SHA-256 proofs, 7-shard Brotli-11 checksums, and 117 REA records (0 unknowns).",
    inputSchema: { type: "object", properties: { query: { type: "string" }, format: FMT }, additionalProperties: false },
    annotations: RO
  }
];
