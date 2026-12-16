#!/usr/bin/env node
import readline from "node:readline";
import { loadManifest, getShardStats } from "./lib/vault.mjs";
import {
  TOOL_DEFINITIONS, executeTool, listResources, listResourceTemplates,
  readResource, completeReference, PROMPTS, getPrompt
} from "./lib/tools.mjs";

const SERVER_INFO = { name: "apple-design", version: "9.6.0" };
const SUPPORTED_PROTOCOLS = new Set(["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]);

const writeMessage = (obj) => process.stdout.write(`${JSON.stringify(obj)}\n`);
const sendResult = (id, result) => writeMessage({ jsonrpc: "2.0", id, result });
const sendError = (id, code, message, data) => {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  writeMessage({ jsonrpc: "2.0", id, error: err });
};

function handleRequest(msg) {
  const { id, method, params = {} } = msg;
  if (method === "notifications/initialized" || method === "notifications/cancelled") return;
  try {
    if (method === "initialize") {
      const protocolVersion = SUPPORTED_PROTOCOLS.has(params.protocolVersion) ? params.protocolVersion : "2025-11-25";
      return sendResult(id, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
          completions: {}
        },
        serverInfo: SERVER_INFO,
        instructions:
          "Apple Design & iOS/macOS 27.2.1 offline 7-shard MCP server (v9.6.0, MCP 2025-11-25, 15 read-only tools with rich editorial Markdown default + optional JSON structuredContent, 42 resources + 6 URI templates, 10 prompts, completion/complete, 4-Plane Hybrid RRF search across 41 canonical bibles, 110 binaries / 2,186,037 verified functions, 5,986 ObjC class dumps / 106,173 methods / 40,680 ivars with hex byte offsets, 4,426 Swift5 field layouts, 543 binary recipes incl. WeatherMapAnnotationManager ZoomLevelCategory (<4/4..16/>=16) & VectorKit GridLogic/LabelManager, WeatherMapBackground (#535559/#F4FAFF/#1260A0 @ 0x228be68f8), MapKit CGBlendMode->VKBlendMode LUT (0x1a7a932d0) & VectorKit Textured::texture_blend_fbf/Blending::blend shader, BackgroundEffectViewStyle 5-tag table (tag 0 ultraThinMaterial ScaleView r=16pt vs tag 4 UIGlassEffect ScrubberView r=40pt full capsule), Weather.app leading 44pt xmark button & trailing overlayMenu->currentLocation order, WeatherMaps OverlayRenderSettings v1/v2 blend modes (hardLight 0.75, overlay 0.88, plusLighter 0.90, labels aboveOverlay), MKMapView(Weather) emphasis 101/102 & basemap flags, ButtonGroupView 0.5*minDim capsule, WeatherMapsMetalLib 11/11 AIR shaders, ColorMaps, WindParticleSimulator, TrailEffectRenderer, HashOverlayRenderer, 11 smart zoom levels, VectorKit SDFGlyphHalo/Globe/TileBaseSurface, Weather.app Parasol UI + WeatherMaps & MapKit Liquid Glass annotations/scrubber/scales, 4,100 AIR 2.9 shaders + 197 verbatim .ll modules + 19 1:1 kits across 79 .metallib containers, 96 ARM64e .asm files / 182 functions, 387 virtual files, 14 deterministic math modes, and 30-rule forensic auditor)."
      });
    }
    if (method === "ping") return sendResult(id, {});
    if (method === "tools/list") return sendResult(id, { tools: TOOL_DEFINITIONS });
    if (method === "tools/call") return sendResult(id, executeTool(params.name, params.arguments || {}));
    if (method === "resources/list") return sendResult(id, { resources: listResources() });
    if (method === "resources/templates/list") return sendResult(id, { resourceTemplates: listResourceTemplates() });
    if (method === "resources/read") {
      const res = readResource(params.uri);
      return res ? sendResult(id, { contents: [res] }) : sendError(id, -32602, `Resource not found: ${params.uri}`);
    }
    if (method === "completion/complete") return sendResult(id, completeReference(params.ref, params.argument));
    if (method === "prompts/list") return sendResult(id, { prompts: PROMPTS });
    if (method === "prompts/get") {
      const p = getPrompt(params.name, params.arguments || {});
      return p ? sendResult(id, p) : sendError(id, -32602, `Prompt not found: ${params.name}`);
    }
    if (id !== undefined) return sendError(id, -32601, `Method not found: ${method}`);
  } catch (err) {
    process.stderr.write(`[apple-design-mcp] handler error: ${err?.stack || err}\n`);
    if (id !== undefined) return sendError(id, -32603, err?.message || "Internal server error");
  }
}

function runSelfTest() {
  const { data: manifest, loadMs: bootMs } = loadManifest();
  if (getShardStats().loadedShards.join(",") !== "manifest") {
    console.error("FAIL cold boot loaded extra shards:", getShardStats());
    process.exit(1);
  }
  const globRes = executeTool("glob_apple_source", { pattern: "**/*.ll" });
  if (getShardStats().loadedShards.length !== 1) {
    console.error("FAIL glob_apple_source loaded heavy shard:", getShardStats());
    process.exit(1);
  }

  const checks = [
    ["resolve_apple_topic", { libraryName: "Snlel refrction", question: "bevel ior tir" }],
    ["resolve_apple_topic", { topic: "ObjC class dump CABackdropLayer", query: "ivars" }],
    ["resolve_apple_topic", { topic: "CoreMaterial3D clearcoat PBR", query: "visionOS" }],
    ["query_apple_docs", { id: "/apple/snell-refraction", userQuery: "snell bevel 2.0 tir ior", language: "webgl2" }],
    ["query_apple_docs", { topicId: "/apple/objc-classdump-headers", query: "CASDFKeyFillHighlightEffect MTMaterialLayer" }],
    ["query_apple_docs", { topicId: "/apple/hardware-bezels-texteffects", query: "BoundingPathData TextEffects" }],
    ["inspect_apple_class", { name: "CASDFKeyFillHighlightEffect", kind: "objc" }],
    ["inspect_apple_class", { name: "MTMaterialLayer", kind: "objc", methodFilter: "backdrop" }],
    ["inspect_apple_class", { name: "SiriWaveUniforms", kind: "swift5" }],
    ["inspect_apple_class", { name: "_UILiquidLensView", kind: "objc" }],
    ["grep_apple_source", { pattern: "snellBevelDisp", path: "shaders/", "-C": 2 }],
    ["grep_apple_source", { pattern: "0x18c0dd9c4", path: "asm/" }],
    ["grep_apple_source", { pattern: "cm3d_lighting_computeClearcoatAdjustedSpecularColor", path: "air-ir/", output_mode: "files_with_matches" }],
    ["read_apple_source", { file_path: "asm/DL_0dd9c4_KeyFillAngle.asm", offset: 1, limit: 20 }],
    ["read_apple_source", { file_path: "air-ir/CoreMaterial3D/cm3d_lighting_computeClearcoatAdjustedSpecularColor.ll", offset: 1, limit: 20 }],
    ["find_apple_symbol", { symbol: "ConcentricRectangle", kind: "swift5", limit: 6 }],
    ["find_apple_symbol", { symbol: "MTMaterialLayer", kind: "objc", limit: 6 }],
    ["find_apple_symbol", { symbol: "0x18c0dd9c4", kind: "asm", limit: 5 }],
    ["find_apple_symbol", { symbol: "aegir_luna", kind: "air-shader", limit: 5 }],
    ["diff_apple_versions", { topic: "QuartzCore" }],
    ["get_apple_recipe", { name: "RegularBase", category: "designlibrary", limit: 2 }],
    ["get_apple_recipe", { name: "dockDark", category: "macos-corematerial", limit: 2 }],
    ["get_apple_recipe", { name: "platterStrokeDark", category: "visualstyleset", limit: 2 }],
    ["get_apple_recipe", { name: "BackgroundFilterOffsetMap", category: "designlibrary-binary", limit: 2 }],
    ["get_apple_recipe", { name: "SwiftUICore", category: "macho-proofs", limit: 2 }],
    ["get_apple_shader", { query: "cm3d_lighting_computeClearcoatAdjustedSpecularColor", platform: "air-ir", lineStart: 1, lineCount: 20 }],
    ["get_apple_shader", { query: "aegir_luna", platform: "air-catalog" }],
    ["get_apple_shader", { query: "meshgradient zoom", platform: "swift" }],
    ["lookup_apple_asset", { kind: "sf-symbol", query: "cloud.sun", limit: 5 }],
    ["lookup_apple_asset", { kind: "color", query: "systemBlueColor", limit: 8 }],
    ["lookup_apple_asset", { kind: "color", query: "activityGreenColor", category: "watchOSRepositories", limit: 3 }],
    ["lookup_apple_asset", { kind: "font", query: "Arabic", limit: 5 }],
    ["lookup_apple_asset", { kind: "haptic", query: "Tab", limit: 3 }],
    ["lookup_apple_asset", { kind: "weather-gradient", query: "rain" }],
    ["lookup_apple_asset", { kind: "weather-svg", query: "cloud", limit: 2 }],
    ["lookup_apple_asset", { kind: "ca-atom", query: "glass", limit: 5 }],
    ["compute_apple_math", { mode: "snell", width: 320, height: 56, clearMode: 0, edgeDistPx: 3.5 }],
    ["compute_apple_math", { mode: "concentric", outerRadius: 32, paddings: [8, 6], controlHeight: 44 }],
    ["compute_apple_math", { mode: "momentum", velocity: 1400, response: 0.35, dampingFraction: 0.82, overshoot: 60 }],
    ["compute_apple_math", { mode: "ycc-matrix", saturation: 1.4, contrast: 1.05, brightness: 0.02 }],
    ["compute_apple_math", { mode: "contrast", foreground: "labelColor", background: "#000000" }],
    ["export_apple_tokens", { format: "w3c-dtcg", platform: "ios", filter: "systemBlue" }],
    ["export_apple_tokens", { format: "css-vars", platform: "macos", filter: "label" }],
    ["export_apple_tokens", { format: "swiftui", platform: "watchos", filter: "activity" }],
    ["audit_apple_glass", { code: "float lev = bevelH * 0.55; NSGlassEffectView(); [dir=\"rtl\"] { font-style: italic; letter-spacing: 0.05em; }", strict: true }],
    ["get_apple_evidence", { query: "QuartzCore" }],
    // v6.0.0 Full-OS & Stock-App Binary Intelligence Verification
    ["resolve_apple_topic", { topic: "Dynamic Island Jindo mitosis shake", query: "springs" }],
    ["resolve_apple_topic", { topic: "Photos Lemonade delete animation 0.8 scale", query: "disappearance" }],
    ["resolve_apple_topic", { topic: "Now Playing 6 bar waveform scrubber", query: "MRUWaveformSettings" }],
    ["resolve_apple_topic", { topic: "Weather app 6 card colliders wind streamlines", query: "iColliderA" }],
    ["query_apple_docs", { topicId: "/apple/dynamic-island", query: "mitosis face id error shake keyline" }],
    ["query_apple_docs", { topicId: "/apple/photos-studio", query: "photo deletion disappearance scale 0.8" }],
    ["query_apple_docs", { topicId: "/apple/now-playing", query: "MRUWaveformSettings 6 bars scrubber 12/7" }],
    ["query_apple_docs", { topicId: "/apple/notes-pencilkit", query: "ICNotesEditorSettings sixChannelBlend" }],
    ["query_apple_docs", { topicId: "/apple/weather-app-complete", query: "iColliderA WeatherMaps 0.095" }],
    ["query_apple_docs", { topicId: "/apple/system-fluidity", query: "rubber band 0.55 0.715 zoom transition" }],
    ["query_apple_docs", { topicId: "/apple/system-surfaces-apps", query: "ShutterLiquidFragment NSGlassEffectView roll under" }],
    ["inspect_apple_class", { name: "MRUWaveformSettings", kind: "objc" }],
    ["inspect_apple_class", { name: "SBSystemApertureSettings", kind: "objc" }],
    ["inspect_apple_class", { name: "PXLemonadeSettings", kind: "objc" }],
    ["inspect_apple_class", { name: "NSGlassEffectView", framework: "AppKit", kind: "objc" }],
    ["get_apple_recipe", { name: "MRUWaveformSettings", category: "now-playing", limit: 2 }],
    ["get_apple_recipe", { name: "PUPhotoDeleteDisappearance", category: "photos-studio", limit: 2 }],
    ["get_apple_recipe", { name: "JindoMitosisAndFaceIDShake", category: "dynamic-island", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherV136CardColliders", category: "weather-vfx", limit: 2 }],
    ["get_apple_shader", { query: "ShutterLiquidFragment", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "wind_particle_blend_fragment_shader", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "sixChannelBlend_fragment", platform: "air-catalog" }],
    ["get_apple_shader", { query: "dynamic island photos delete waveform", platform: "typescript" }],
    ["compute_apple_math", { mode: "rubber-band", rubberBandMode: 0, overshoot: 120, dimension: 390 }],
    ["compute_apple_math", { mode: "dynamic-island", preset: "mitosis" }],
    ["compute_apple_math", { mode: "spring-presets", system: "ControlCenterUI" }],
    ["lookup_apple_asset", { kind: "color", query: "system_paper_control_color", limit: 5 }],
    ["get_apple_evidence", { query: "SpringBoard" }],
    // v7.0.0 Wave-2 Complete-OS & Creative Shaders Verification
    ["resolve_apple_topic", { topic: "Apple Wallet PassKit holographic foil", query: "gyroscope caar" }],
    ["resolve_apple_topic", { topic: "Apple Intelligence Siri Edge Light Orb", query: "SiriBlur" }],
    ["resolve_apple_topic", { topic: "Lift Subject Glow Activity Rings State of Mind", query: "MentalHealthUI" }],
    ["resolve_apple_topic", { topic: "Picture in Picture Pegasus Maps 3D Clock", query: "PGStashView" }],
    ["query_apple_docs", { topicId: "/apple/uikit-sheets-menus-controls", query: "_UIContextMenuPlatformMetrics _UISheetPresentationMetrics" }],
    ["query_apple_docs", { topicId: "/apple/wallet-passkit-foil", query: "texturedCard_fragment_cash 1.586 caar" }],
    ["query_apple_docs", { topicId: "/apple/apple-intelligence-siri", query: "EdgeLightFragment SiriBlur 0.22703 compositeSphere" }],
    ["query_apple_docs", { topicId: "/apple/stickers-rings-state-of-mind", query: "VKCImageSubjectGlowLayer ARUIMetricColors disc_fragment_apple" }],
    ["query_apple_docs", { topicId: "/apple/pip-maps-phone-clock-spotlight", query: "PGStashView MTUIAnalogClockView VectorKit" }],
    ["inspect_apple_class", { name: "ARUIMetricColors", kind: "objc" }],
    ["inspect_apple_class", { name: "VKCImageSubjectGlowLayer", kind: "objc" }],
    ["inspect_apple_class", { name: "PGStashView", kind: "objc" }],
    ["inspect_apple_class", { name: "SUICOrbView", kind: "objc" }],
    ["inspect_apple_class", { name: "ActivityThreeRingsView", kind: "swift5" }],
    ["get_apple_recipe", { name: "PassKitHolographicFoilCash", category: "wallet-passkit", limit: 2 }],
    ["get_apple_recipe", { name: "SiriBlur5TapGaussian", category: "apple-intelligence", limit: 2 }],
    ["get_apple_recipe", { name: "LiftSubjectDualPassGlow", category: "stickers-rings-mood", limit: 2 }],
    ["get_apple_recipe", { name: "PegasusPiPStashBlurRamp", category: "pip-maps-clock", limit: 2 }],
    ["get_apple_recipe", { name: "UIContextMenuPlatformMetrics", category: "uikit-sheets-menus", limit: 2 }],
    ["get_apple_shader", { query: "texturedCard_fragment_cash", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "EdgeLightFragment", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "disc_fragment_apple", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "noisyGradient", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "wallet foil siri blur activity rings", platform: "webgl2" }],
    ["compute_apple_math", { mode: "holographic-foil", tiltXDeg: 14, tiltYDeg: -8, metalness: 0.9 }],
    ["compute_apple_math", { mode: "pip-stash", progress: 0.35 }],
    ["compute_apple_math", { mode: "spring-presets", system: "PassKitUI" }],
    ["get_apple_evidence", { query: "PassKitUI" }],
    // v7.1.0 Hardware-to-Glass Fluidity Engine Verification
    ["resolve_apple_topic", { topic: "ProMotion CA_VFD_TABLE UpdateCycle TouchPredictor", query: "why ios is smooth" }],
    ["query_apple_docs", { topicId: "/apple/fluidity-hardware-engine", query: "CA_VFD_TABLE 4560 work_interval_deadline _UIUpdateSequence -0.01005" }],
    ["inspect_apple_class", { name: "BKDirectTouchState", kind: "objc" }],
    ["inspect_apple_class", { name: "BKSDisplayTraits", kind: "objc" }],
    ["get_apple_recipe", { name: "ProMotionVFDVelocityTable", category: "fluidity-hardware", limit: 2 }],
    ["get_apple_recipe", { name: "UIScrollViewMidFrameBounceBack", category: "fluidity-hardware", limit: 2 }],
    ["get_apple_recipe", { name: "HomeBarGestureAccelerationDipAndLatch", category: "fluidity-hardware", limit: 2 }],
    ["get_apple_recipe", { name: "TouchPredictor5AxisIPhonePro", category: "fluidity-hardware", limit: 2 }],
    ["get_apple_shader", { query: "promotion vrr spring ode scroll bounce", platform: "typescript" }],
    ["compute_apple_math", { mode: "vrr-velocity", velocity: 1500, device: "iphone" }],
    ["compute_apple_math", { mode: "vrr-velocity", velocity: 5200, device: "ipad" }],
    ["get_apple_evidence", { query: "BackBoardHIDTouchEventProcessor" }],
    // v8.0.0 Wave-4 macOS Dock, SkyLight, UIKeyboard, SwiftUI Charts, RealityKit 3DGS & watchOS Faces Verification
    ["resolve_apple_topic", { topic: "macOS Dock Genie SkyLight window shadow", query: "WAGenieAnimation" }],
    ["resolve_apple_topic", { topic: "UIKeyboard keycap popup paddle bezier", query: "UIKBRenderer" }],
    ["resolve_apple_topic", { topic: "SwiftUI Charts 3D RealityKit CoreRE 3DGS Gaussian Splatting", query: "Chart3DPose" }],
    ["resolve_apple_topic", { topic: "watchOS NanoTimeKit ClockKitUI OLED APL NTKUltraBezel", query: "compute_apl" }],
    ["query_apple_docs", { topicId: "/apple/macos-dock-skylight", query: "WAGenieAnimation WASpringTimingFunction ModernFloorLayer ShadowHorizontalBlurFragment" }],
    ["query_apple_docs", { topicId: "/apple/uikit-keyboard-geometry", query: "UIKBRenderer -19 -26 wideShadowPaddleInsets blurRadius" }],
    ["query_apple_docs", { topicId: "/apple/charts-and-realitykit-spatial", query: "catmullRom Chart3DPose TransformGaussians ARCoachingOverlayView" }],
    ["query_apple_docs", { topicId: "/apple/watchos-faces-nanotimekit", query: "compute_apl CLKUIAnalogHandConfiguration NTKUltraBezel fluidSimAdvect" }],
    ["inspect_apple_class", { name: "DockGlassMaterialLayerController", kind: "objc" }],
    ["inspect_apple_class", { name: "UIKBRenderer", kind: "objc" }],
    ["inspect_apple_class", { name: "ARCoachingOverlayView", kind: "objc" }],
    ["inspect_apple_class", { name: "CLKUIAnalogHandConfiguration", kind: "objc" }],
    ["inspect_apple_class", { name: "NTKFoghornFaceBezelView", kind: "objc" }],
    ["get_apple_recipe", { name: "WAGenieAnimationSinusoidalFunnel", category: "macos-dock-skylight", limit: 2 }],
    ["get_apple_recipe", { name: "UIKBRendererPaddleBezierGeometry", category: "uikit-keyboard", limit: 2 }],
    ["get_apple_recipe", { name: "SwiftUIChartsInterpolationAndPose", category: "swiftui-charts", limit: 2 }],
    ["get_apple_recipe", { name: "CoreRE3DGSGaussianSplattingPipeline", category: "realitykit-spatial", limit: 2 }],
    ["get_apple_recipe", { name: "ClockKitUITritiumOLEDAPLGovernor", category: "watchos-faces", limit: 2 }],
    ["get_apple_shader", { query: "RippleFragment", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "TransformGaussians", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "compute_apl", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "heightBased", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_shader", { query: "dock genie keyboard paddle chart3d apl", platform: "typescript" }],
    ["compute_apple_math", { mode: "dock-genie", progress: 0.5, windowWidth: 900, tileSize: 50, largeSize: 128, distancePx: 30 }],
    ["get_apple_evidence", { query: "CoreRE" }],
    ["get_apple_evidence", { query: "Dock" }],
    // v9.0.0 Wave-5 Deep Fluidity (WebKit/Safari 120Hz, SwiftUI/UIKit Curves & Sliders, QuartzCore Timing & SpringBoardHome) + Weather v8.1 Verification
    ["resolve_apple_topic", { topic: "WebKit Safari 120Hz WKKeyboardScrollingAnimator ScrollAnimationKinetic", query: "displayLink" }],
    ["resolve_apple_topic", { topic: "UIKit Keyboard Curve 7 SwiftUI bounce UIScrollView paging friction FluidSlider", query: "0.96682" }],
    ["resolve_apple_topic", { topic: "QuartzCore CAMediaTimingFunction CAHighFrameRateReason SpringBoardHome folder launch", query: "0x0011000b" }],
    ["query_apple_docs", { topicId: "/apple/webkit-safari-fluidity", query: "WKDisplayLinkHandler 80 120 0x002c0003 WKKeyboardScrollingAnimator 109 20" }],
    ["query_apple_docs", { topicId: "/apple/swiftui-uikit-fluid-controls", query: "Curve 7 1000 500 0.3833 0.96682 187.5 _UIFluidSliderSettings" }],
    ["query_apple_docs", { topicId: "/apple/quartzcore-springboard-launch-fluidity", query: "CAMediaTimingFunctionBuiltin 0x1846e788c SBHFolderOpenSettings 341.51 36.96" }],
    ["get_apple_recipe", { name: "WKKeyboardScrollingAnimatorSpring", category: "webkit-fluidity", limit: 2 }],
    ["get_apple_recipe", { name: "UIKitAnimationCurves0To7AndKeyboardSpring", category: "uikit-swiftui-curves", limit: 2 }],
    ["get_apple_recipe", { name: "UIFluidSliderAndHardwareVolumeButton", category: "uikit-swiftui-curves", limit: 2 }],
    ["get_apple_recipe", { name: "CAHighFrameRateReasonBinaryRegistry", category: "springboard-launch-fluidity", limit: 2 }],
    ["get_apple_recipe", { name: "SBHAppLaunchAndSuspendZoomSprings", category: "springboard-launch-fluidity", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherCoreTemperatureScale", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherUIUVColorSpectrum", category: "weather-vfx", limit: 2 }],
    ["compute_apple_math", { mode: "fluid-curve", preset: "keyboard-curve-7", progress: 0.5 }],
    ["compute_apple_math", { mode: "fluid-curve", preset: "uikit-curve-4", progress: 0.5 }],
    ["compute_apple_math", { mode: "fluid-curve", duration: 0.45, bounce: 0.15 }],
    ["compute_apple_math", { mode: "scroll-paging", velocity: 1400, overshoot: 60, dtMs: 8.3333, progress: 0.35 }],
    ["compute_apple_math", { mode: "spring-presets", system: "SpringBoardHome" }],
    ["get_apple_evidence", { query: "WebCore" }],
    ["get_apple_evidence", { query: "WebKit" }],
    // v9.1.0 Wave-6 Deep Weather.app Parasol UI, Pressure Gauge, Wind Compass & Beaufort Spectrum Verification
    ["resolve_apple_topic", { topic: "Weather.app Parasol 3-mode forecast PressureComponentGaugeView WindComponentCompassViewStyle", query: "950 1075 43 ticks" }],
    ["query_apple_docs", { topicId: "/apple/weather-app-parasol-ui", query: "Beaufort #22b9d2 108 168 ticks 18.0 pt PressureComponentGaugeView" }],
    ["get_apple_recipe", { name: "WeatherParasolSegmentedForecastSwitcher", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherUIBeaufortWindSpectrum", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherAppPressureComponentGauge", category: "weather-vfx", limit: 2 }],
    ["get_apple_evidence", { query: "WeatherAppSupport" }],
    // v9.2.0 Wave-7 Deep WeatherMaps & MapKit Liquid Glass Annotations, Scrubber, Controls & Scales Verification
    ["resolve_apple_topic", { topic: "WeatherMaps WeatherMapAnnotationPinView MapScrubberOverlayBar MapKit MKCompassView", query: "0x228c85cb8 28pt" }],
    ["query_apple_docs", { topicId: "/apple/weathermaps-and-mapkit-ui", query: "WeatherMapAnnotationPinView 28.0 8.0 12.0 MapScrubberOverlayBar 6.0 12.0 MKCompassView 48.0" }],
    ["get_apple_recipe", { name: "WeatherMapsAnnotationPinAndCalloutGeometry", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherMapsScrubberOverlayAndBarGeometry", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "MapKitLiquidGlassControlsAndMarkers", category: "pip-maps-clock", limit: 2 }],
    // v9.3.0 Wave-8 Deep WeatherMaps GPU Shaders, ColorMaps, Tweening, Wind Streamlines, Hash Coverage & VectorKit Compositing Verification
    ["resolve_apple_topic", { topic: "WeatherMapsMetalLib sample_composed_tweening_overlay wind_particle_blend_fragment_shader 0.095 0.97", query: "temperatureColorMap" }],
    ["query_apple_docs", { topicId: "/apple/weathermaps-gpu-shaders-colormaps-wind", query: "0.02 0.095 0.97 175.0 0.075 #30004DFF #0078BD precipitationForecastNoRainZoomLevel" }],
    ["get_apple_recipe", { name: "WeatherMapsOverlayColorMaps", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherMapsWindParticleSimulatorAndTrailShader", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherMapsHashCoverageAndSmartZoomLevels", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "VectorKitWeatherMapCompositingAndHalos", category: "pip-maps-clock", limit: 2 }],
    ["get_apple_shader", { query: "SDFGlyph_sdfGlyphHalo_fragment", platform: "air-ir", lineStart: 1, lineCount: 25 }],
    ["get_apple_evidence", { query: "VectorKit" }],
    // v9.4.0 Wave-9 Deep WeatherMaps OverlayRenderSettings Blend Modes, MKMapView(Weather) Basemap & ScaleView/ButtonGroupView ARM64e Disassembly
    ["query_apple_docs", { topicId: "/apple/weathermaps-gpu-shaders-colormaps-wind", query: "OverlayRenderSettings hardLight 0.75 overlay 0.88 plusLighter 0.90 aboveOverlay 0x228c0c3f8" }],
    ["query_apple_docs", { topicId: "/apple/weathermaps-and-mapkit-ui", query: "ScaleView 16.0 0x228bcaf38 ButtonGroupView 0x228b3b7fc _MKStandardMapEmphasisStyleWeatherStandard 101 102 #2B2D2F" }],
    ["get_apple_recipe", { name: "WeatherMapsOverlayRenderSettingsBlendModes", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "MapKitWeatherBasemapEmphasisAndFlags", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherMapsScaleViewAndButtonGroupGeometry", category: "weather-vfx", limit: 2 }],
    // v9.5.0 Wave-10 WeatherMapBackground, MapKit CGBlendMode->VKBlendMode LUT, VectorKit texture_blend_fragment, BackgroundEffectViewStyle & Weather.app Map Chrome
    ["query_apple_docs", { topicId: "/apple/weathermaps-and-mapkit-ui", query: "WeatherMapBackground #535559 #1260A0 BackgroundEffectViewStyle 0x228abcd18 ScrubberView 40.0 xmark overlayMenu VariableBlurView" }],
    ["query_apple_docs", { topicId: "/apple/weathermaps-gpu-shaders-colormaps-wind", query: "0x1a7a932d0 VKBlendMode 10 Textured_texture_blend_fragment Blending::blend 0.0031308 #84E0FF" }],
    ["get_apple_recipe", { name: "WeatherMapBackgroundAndVectorKitBlendShader", category: "weather-vfx", limit: 2 }],
    ["get_apple_recipe", { name: "WeatherAppMapChromeAndBackgroundEffectStyles", category: "weather-vfx", limit: 2 }],
    // v9.6.0 Wave-11 WeatherMapAnnotationManager ZoomLevelCategory (<4/4..16/>=16), displayPriority 750/1000 & VectorKit GridLogic/LabelManager
    ["query_apple_docs", { topicId: "/apple/weathermaps-and-mapkit-ui", query: "ZoomLevelCategory 0x228bce74c farOut 4.0 16.0 displayPriority 750 GridLogic::defaultBackgroundColor #515151" }],
    ["get_apple_recipe", { name: "WeatherMapAnnotationZoomCategoriesAndVectorKitGrid", category: "weather-vfx", limit: 2 }]
  ];

  const summary = [{ tool: "glob_apple_source(zero-shard)", ms: 0, chars: (globRes.content?.[0]?.text || "").length }];
  for (const [tool, arg] of checks) {
    const t0 = Date.now();
    const res = executeTool(tool, arg);
    if (res.isError || !(res.content?.[0]?.text || "").length) {
      console.error(`FAIL ${tool}:`, res.content?.[0]?.text);
      process.exit(1);
    }
    summary.push({ tool, ms: Date.now() - t0, chars: res.content[0].text.length });
  }
  console.log(JSON.stringify({
    ok: true, version: SERVER_INFO.version, bootMs, shardTelemetry: getShardStats(),
    iosBuild: manifest.meta.iosBuild, macosBuild: manifest.meta.macosBuild,
    stats: manifest.meta.verifiedStats, checksCount: summary.length
  }, null, 2));
}

function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === "--self-test") return runSelfTest();
  if (argv[0] === "--cli") {
    const tool = argv[1];
    const rawArgs = argv[2] ? JSON.parse(argv[2]) : {};
    if (!tool || tool === "--list") {
      console.log(JSON.stringify(TOOL_DEFINITIONS.map((t) => ({ name: t.name, title: t.title })), null, 2));
      return;
    }
    const res = executeTool(tool, rawArgs);
    console.log(res.content?.[0]?.text || "");
    process.exit(res.isError ? 1 : 0);
  }

  loadManifest();
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try { handleRequest(JSON.parse(trimmed)); } catch (err) { sendError(null, -32700, "Parse error", err?.message); }
  });
}

main();
