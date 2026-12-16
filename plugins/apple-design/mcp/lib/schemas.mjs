const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const FMT = { type: "string", enum: ["markdown", "json"], description: "Output format: 'markdown' (default, rich editorial cards/tables/code) or 'json' (machine-readable structuredContent)." };

export const TOOL_DEFINITIONS = [
  {
    name: "resolve_apple_topic",
    title: "Resolve Apple Subsystem Topic ID",
    description: "Step 1: Resolve any Apple design, Liquid Glass, Snell refraction, 120 Hz ProMotion VRR & UpdateCycle fluidity, WebKit/Safari 120 Hz DisplayRefresh/Kinetic/Keyboard Scroll, SwiftUI Spring/UnitCurve & UIKit Secret Keyboard Curve 7/FluidSlider/Paging/Haptic Sync, QuartzCore CAMediaTimingFunction/CAHighFrameRateReason & SpringBoardHome Launch/Folder/Widget Atlas, Dynamic Island (Jindo), Photos Studio & delete animation, Now Playing 6-bar waveform, Notes/PencilKit 6-channel ink, Weather.app Parasol 3-mode Hourly/10-Day UI, Pressure Gauge, Wind Compass, Beaufort spectrum, VFX colliders, WeatherMaps GPU shaders/colormaps/tweening/wind streamlines/hash coverage, annotations/scrubber/scales & MapKit/VectorKit Liquid Glass controls, Control Center, Lock Screen, Notifications, Messages, Safari, Camera shutter, AppKit Glass, macOS Dock Genie/Suck/Magnification & SkyLight window shadows, UIKeyboard keycap pop-up paddle bezier geometry, SwiftUI Charts 3D/splines, RealityKit/CoreRE/3DGS Gaussian Splatting & ARKitUI, watchOS NanoTimeKit/ClockKitUI OLED APL & NTKUltraBezel, UIKit Sheets/Menus/Alerts/Switch, Apple Wallet holographic foil, Apple Intelligence Edge Light & Siri Orb, Lift Subject, Activity Rings, State of Mind 3D, PiP, Maps 3D, SF Symbols, Fonts, or CoreHaptics request across 41 canonical `/apple/*` bibles using 4-Plane Hybrid RRF.",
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
    description: "Step 2: Fetch rich token-budgeted (default 6000, max 16000), 4-Plane Hybrid RRF sections with automatic cross-referenced binary recipes, ObjC/Swift5 classes & AIR shaders across 41 canonical Apple bibles.",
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
    description: "Directly inspect reconstructed Objective-C headers (5,986 classes, 106,173 methods, 40,680 ivars with exact byte offsets) AND 4,426 resolved Swift5 __swift5_fieldmd struct/class/enum layouts across 110 iOS/macOS 27.2.1 frameworks, HID/Display daemons & stock apps (incl. QuartzCore, CoreMaterial, UIKitCore, SwiftUICore, DesignLibrary, SpringBoard, SpringBoardHome, WebKit, WebCore, Dock, Charts, CoreRE, CoreRE3DGSFoundation, RealityKit, RealityFoundation, ARKitUI, NanoTimeKit, ClockKitUI, NTKUltraBezel, PhotosUICore, MediaControls, Weather, WeatherAppSupport, NotesUI, AppKit, PassKitUI, SiriUICore, VisionKitCore, ActivityRingsUI, HealthUI, Pegasus, VectorKit).",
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
    title: "Grep 387 Apple Virtual Files (197 AIR 2.9 Shaders, 96 ARM64e ASMs, 41 Bibles, CARs)",
    description: "Shard-aware ripgrep search across 387 Apple virtual source files (41 bibles, 19 1:1 kits, 197 verbatim AIR 2.9 .ll shaders, 96 ARM64e .asm disassemblies, 7 symbol/offset dumps, 5 WebKit bridges, 8 CAR/visualstyleset catalogs, 15 Weather SVGs).",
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
    title: "List 387 Apple Virtual Repository Files (Zero-Shard-Load)",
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
    description: "Read exact line-numbered slices (up to 250 lines per call) from any of the 387 virtual files.",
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
    description: "Locate exact binary definitions across 4,426 Swift5 field layouts, 5,986 ObjC classes, 1,002 Swift5 schemas, 4,100 decoded AIR 2.9 shaders, 182 ARM64e ASM functions, 805 CA atoms & symbol dumps.",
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
    description: "Zero-guesswork lookup across 532 structured binary recipes (Liquid Glass, CoreMaterial, VisualStyleSet, ProMotion VRR & Fluidity, WebKit/Safari 120 Hz & Keyboard Scroll, SwiftUI/UIKit Curves & Fluid Sliders, QuartzCore Timing & SpringBoardHome Launch/Folder/Widget Atlas, Dynamic Island, Photos, Now Playing, Notes, Weather.app Parasol UI, WeatherMaps annotations/scrubber/scales, MapKit Liquid Glass controls, Weather VFX + WeatherCore thermal/UV scales, UIKit Sheets/Menus/Keyboard, macOS Dock Genie & SkyLight, SwiftUI Charts, RealityKit 3DGS & ARKit, watchOS NanoTimeKit/ClockKitUI/UltraBezel, Wallet Foil, Apple Intelligence/Siri, Lift Subject/Activity Rings/State of Mind, PiP/Maps/Clock), 1,002 Swift5 schemas, and 110 Mach-O proofs.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        category: { type: "string", enum: ["all", "designlibrary", "designlibrary-nested", "designlibrary-binary", "corematerial", "macos-corematerial", "system-materialrecipe", "visualstyleset", "snell", "uniforms", "darkspecular", "casdf", "flex", "flex-master", "scrollpocket", "uikit-controls", "uikit-sheets-menus", "swiftui-container", "cafilter", "subsystems", "catalogs", "swift5-types", "macho-proofs", "dynamic-island", "system-fluidity", "fluidity-hardware", "webkit-fluidity", "uikit-swiftui-curves", "springboard-launch-fluidity", "photos-studio", "now-playing", "notes-editor", "system-surfaces", "weather-vfx", "wallet-passkit", "apple-intelligence", "stickers-rings-mood", "pip-maps-clock", "macos-dock-skylight", "uikit-keyboard", "swiftui-charts", "realitykit-spatial", "watchos-faces"] },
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
    title: "Get 1:1 Apple WebGL2 / MSL 4.1 / Swift / TypeScript Kit & 194 Verbatim AIR 2.9 Shaders",
    description: "Retrieve 19 verified 1:1 kits, query all 4,100 parsed Metal AIR 2.9 shaders with decoded IEEE-754 decimal constants across 79 .metallib containers (platform='air-catalog'), or slice 194 bundled verbatim AIR 2.9 .ll modules across 40+ Apple frameworks & watchOS bundles (platform='air-ir').",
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
    description: "Offline search across 10,398 SF Symbols, 838 unique RGBA8 semantic colors across 44 catalogs on ALL 5 Apple OSes + stock apps, 264 fonts & 28 fvar axes, 277 .ahap haptics, 375 WeatherUI sky stops, 15 Weather SVGs & 805 CA atoms.",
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
    title: "Deterministic Apple Optics, Fluidity, VRR, Fluid Curves, Scroll Paging, Dock Genie, Wallet Foil, PiP, Dynamic Island, Springs & Contrast Calculator",
    description: "Zero-guesswork 14-mode binary-math engine returning exact iOS/macOS 27.2.1 parameter tables for Snell refraction, ProMotion CA_VFD_TABLE VRR velocity, Apple fluid-curve & CSS linear() 120 Hz spring generator (Keyboard Curve 7, UIKit Curve 4, CAMediaTimingFunction, SwiftUI bounce<->zeta), UIScrollView paging/WebKit keyboard/WebCore kinetic/Nav swipe-back scroll-paging, macOS Dock Genie funnel & magnification, 6-mode UIScrollView rubber-banding, Dynamic Island Jindo springs, 45 system/SpringBoardHome/Apple Pay spring presets, PassKit gyroscope holographic foil, Pegasus PiP stash blur/scale, ConcentricRectangle radii, momentum projection, YCC 4x5 matrices, and WCAG contrast.",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["snell", "concentric", "momentum", "rubber-band", "dynamic-island", "spring-presets", "holographic-foil", "pip-stash", "vrr-velocity", "dock-genie", "fluid-curve", "scroll-paging", "ycc-matrix", "contrast"] },
        width: { type: "number" }, height: { type: "number" }, clearMode: { type: "number" }, edgeDistPx: { type: "number" }, specularAmount: { type: "number" },
        outerRadius: { type: "number" }, padding: { type: "number" }, paddings: { type: "array", items: { type: "number" } }, controlHeight: { type: "number" },
        velocity: { type: "number" }, decelerationRate: { type: "string" }, overshoot: { type: "number" }, dimension: { type: "number" },
        rubberBandMode: { type: "integer", minimum: 0, maximum: 5 }, coefficient: { type: "number" },
        preset: { type: "string" }, system: { type: "string" },
        device: { type: "string", enum: ["iphone", "ipad"] }, exactVelocity: { type: "boolean" },
        tileSize: { type: "number" }, largeSize: { type: "number" }, windowWidth: { type: "number" }, distancePx: { type: "number" }, magnifySpanPx: { type: "number" },
        tiltXDeg: { type: "number" }, tiltYDeg: { type: "number" }, uvX: { type: "number" }, uvY: { type: "number" }, metalness: { type: "number" },
        progress: { type: "number" },
        duration: { type: "number" }, bounce: { type: "number" }, mass: { type: "number" }, stiffness: { type: "number" }, damping: { type: "number" }, initialVelocity: { type: "number" }, allowsOverdamping: { type: "boolean" },
        dtMs: { type: "number" }, pageWidth: { type: "number" },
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
    description: "Inspect full binary extraction coverage across 109 ARM64e binaries (2,171,169 REA LC_FUNCTION_STARTS SHA-256 proofs), 79 .metallib containers (4,100 AIR 2.9 shaders), 7-shard Brotli-11 checksums, and 220 REA records (0 unknowns).",
    inputSchema: { type: "object", properties: { query: { type: "string" }, format: FMT }, additionalProperties: false },
    annotations: RO
  }
];
