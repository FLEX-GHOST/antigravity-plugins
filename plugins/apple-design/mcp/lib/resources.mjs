import {
  loadManifest, loadDocsShard, loadRecipesShard, loadShadersShard, loadAssetsShard, getVirtualFile, getShardStats
} from "./vault.mjs";
import { searchSfSymbols, searchColors } from "./asset-search.mjs";
import { inspectAppleClassData, formatClassInspection } from "./class-inspector.mjs";

export const PROMPTS = [
  {
    name: "implement-liquid-glass",
    description: "Implement verbatim Apple iOS/macOS 27.2.1 Liquid Glass on WebGL2, Metal, SwiftUI, UIKit, or AppKit.",
    arguments: [{ name: "platform", description: "webgl2 | msl | swiftui | uikit | appkit", required: true }]
  },
  {
    name: "inspect-binary-class",
    description: "Inspect full iOS 27.2.1 ObjC @interface ivar offsets, selectors, and Swift5 __swift5_fieldmd struct fields for any Apple framework class.",
    arguments: [{ name: "name", description: "Class or struct name (e.g. CABackdropLayer, MTMaterialLayer, _UILiquidLensView)", required: true }]
  },
  {
    name: "implement-apple-weather",
    description: "Build Apple WeatherUI sky gradients (375 stops), volumetric clouds, celestial moon/stars/sun, rain droplets, and frost.",
    arguments: [{ name: "condition", description: "Condition or 'all'", required: false }]
  },
  {
    name: "audit-apple-ui",
    description: "Run 30-rule forensic Apple iOS/macOS 27.2.1 optical, physics, concentricity, Arabic RTL, and HIG accessibility audit.",
    arguments: [{ name: "target", description: "File or component to audit", required: false }]
  },
  {
    name: "export-design-tokens",
    description: "Export binary-verified Apple 5-OS semantic colors and Liquid Glass constants to W3C DTCG 2025.10, CSS light-dark(), Tailwind v4, or SwiftUI.",
    arguments: [
      { name: "platform", description: "ios | macos | tvos | watchos | carplay", required: true },
      { name: "format", description: "w3c-dtcg | css-vars | tailwind-v4 | swiftui", required: true }
    ]
  },
  {
    name: "compute-optical-params",
    description: "Compute exact iOS 27.2.1 Snell refraction, ConcentricRectangle radii, Fluid momentum/spring, YCC 4x5 matrix, or WCAG contrast.",
    arguments: [{ name: "mode", description: "snell | concentric | momentum | ycc-matrix | contrast", required: true }]
  }
];

export const RESOURCE_TEMPLATES = [
  { uriTemplate: "apple://topic/{topicId}", name: "Apple Subsystem Bible", description: "Read full binary-verified docs for any of 18 /apple/* subsystems.", mimeType: "text/markdown" },
  { uriTemplate: "apple://class/{name}", name: "iOS 27.2.1 ObjC & Swift5 Class-Dump", description: "Read reconstructed ObjC @interface ivars/selectors & Swift5 field layouts.", mimeType: "text/markdown" },
  { uriTemplate: "apple://recipe/{category}/{name}", name: "Apple Binary Recipe JSON", description: "Read exact decoded iOS/macOS recipe, visualstyleset, or DesignLibrary table.", mimeType: "application/json" },
  { uriTemplate: "apple://air/{framework}/{shader}", name: "Metal AIR 2.9 Shader IR", description: "Read parsed AIR 2.9 metadata or verbatim .ll disassembly across 88 bundled modules.", mimeType: "text/plain" },
  { uriTemplate: "apple://asset/{kind}/{query}", name: "Apple System Asset Query", description: "Direct URI lookup for sf-symbol or 5-OS semantic color.", mimeType: "application/json" },
  { uriTemplate: "apple://file/{filePath}", name: "Apple Virtual Repository File", description: "Read any of the 191 virtual files directly by path.", mimeType: "text/plain" }
];

export function listResources() {
  const { data } = loadManifest();
  return [
    { uri: "apple://index", name: "Apple Design iOS/macOS 27.2.1 7-Shard Vault Index", description: "Master verified stats, 7-shard SHA-256 checksums, 18 topics, and capabilities.", mimeType: "application/json" },
    ...data.topics.map((t) => ({ uri: `apple://topic${t.id}`, name: t.title, description: t.summary, mimeType: "text/markdown" }))
  ];
}

export function listResourceTemplates() {
  return RESOURCE_TEMPLATES;
}

export function readResource(uri) {
  const { data } = loadManifest();
  if (uri === "apple://index") {
    return { uri, mimeType: "application/json", text: JSON.stringify({ meta: data.meta, runtimeShards: getShardStats(), topics: data.topics }, null, 2) };
  }
  if (uri.startsWith("apple://topic/")) {
    const raw = uri.slice("apple://topic".length);
    const topicId = raw.startsWith("/apple/") ? raw : `/apple/${raw.replace(/^\/+/, "")}`;
    const matched = loadDocsShard().data.chunks.filter((c) => c.topicId === topicId);
    if (!matched.length) return null;
    return { uri, mimeType: "text/markdown", text: matched.map((c) => c.content).join("\n\n---\n\n") };
  }
  if (uri.startsWith("apple://class/")) {
    const nm = decodeURIComponent(uri.slice("apple://class/".length));
    const res = inspectAppleClassData({ name: nm, limit: 4 });
    if (res.error || (!res.objcClasses.length && !res.swift5Types.length)) return null;
    return { uri, mimeType: "text/markdown", text: formatClassInspection(res) };
  }
  if (uri.startsWith("apple://recipe/")) {
    const [cat, ...rest] = uri.slice("apple://recipe/".length).split("/");
    const name = decodeURIComponent(rest.join("/"));
    const { data: rec } = loadRecipesShard();
    const hit = Object.values(rec.recipes).find((r) => r.category === cat && r.name.toLowerCase() === name.toLowerCase())
      || Object.values(rec.recipes).find((r) => r.name.toLowerCase() === name.toLowerCase());
    if (!hit) return null;
    return { uri, mimeType: "application/json", text: JSON.stringify(hit, null, 2) };
  }
  if (uri.startsWith("apple://air/")) {
    const [fw, ...rest] = uri.slice("apple://air/".length).split("/");
    const shName = decodeURIComponent(rest.join("/")).replace(/\.ll$/, "");
    const { data: sh } = loadShadersShard();
    const fullKey = Object.keys(sh.airFiles || {}).find((k) => k.toLowerCase() === `air-ir/${fw}/${shName}.ll`.toLowerCase());
    if (fullKey) return { uri, mimeType: "text/plain", text: sh.airFiles[fullKey] };
    const idx = (sh.airIndex || []).find((e) => e[1].toLowerCase() === fw.toLowerCase() && e[2].toLowerCase() === shName.toLowerCase());
    if (!idx) return null;
    return { uri, mimeType: "application/json", text: JSON.stringify({ os: idx[0], framework: idx[1], shader: idx[2], stage: idx[3], lines: idx[4], entries: idx[5], bindings: idx[6], consts: idx[7] }, null, 2) };
  }
  if (uri.startsWith("apple://asset/")) {
    const [kind, ...rest] = uri.slice("apple://asset/".length).split("/");
    const q = decodeURIComponent(rest.join("/"));
    const assets = loadAssetsShard().data.assets;
    const res = kind === "sf-symbol" ? searchSfSymbols(assets, q, null, false, 15) : kind === "color" ? searchColors(assets, q, null, 15) : null;
    if (!res) return null;
    return { uri, mimeType: "application/json", text: JSON.stringify({ kind, query: q, results: res }, null, 2) };
  }
  if (uri.startsWith("apple://file/")) {
    const f = getVirtualFile(decodeURIComponent(uri.slice("apple://file/".length)));
    if (!f) return null;
    return { uri, mimeType: "text/plain", text: f.content };
  }
  return null;
}

export function completeReference(ref = {}, argument = {}) {
  const argName = String(argument.name || "");
  const prefix = String(argument.value || "").toLowerCase();
  const pick = (arr) => {
    const vals = arr.filter((v) => v.toLowerCase().startsWith(prefix)).slice(0, 20);
    return { completion: { values: vals, total: vals.length, hasMore: false } };
  };
  if (argName === "platform") return pick(ref.name === "export-design-tokens" ? ["ios", "macos", "tvos", "watchos", "carplay"] : ["webgl2", "msl", "swiftui", "uikit", "appkit", "visionos"]);
  if (argName === "format") return pick(["w3c-dtcg", "css-vars", "tailwind-v4", "swiftui"]);
  if (argName === "mode") return pick(["snell", "concentric", "momentum", "ycc-matrix", "contrast"]);
  if (argName === "condition") return pick(["clear", "cloudy", "rain", "snow", "storm", "fog", "all"]);
  if (argName === "kind") return pick(["sf-symbol", "color", "font", "haptic", "weather-gradient", "weather-svg", "ca-atom"]);
  if (argName === "category") return pick(["designlibrary", "designlibrary-binary", "corematerial", "macos-corematerial", "system-materialrecipe", "visualstyleset", "snell", "uniforms", "darkspecular", "casdf", "flex", "scrollpocket", "swift5-types", "macho-proofs"]);
  if (argName === "topicId") return pick(loadManifest().data.topics.map((t) => t.id.replace(/^\/apple\//, "")));
  if (argName === "framework") return pick(["QuartzCore", "CoreMaterial", "CoreMaterial3D", "CoreImageStitchable", "WeatherUI", "RenderBox", "IconRendering", "DesignLibrary", "CompositorServicesSwiftUI", "MediaCoreUI"]);
  if (argName === "name") return pick(["CABackdropLayer", "CASDFKeyFillHighlightEffect", "MTMaterialLayer", "UIGlassEffect", "_UILiquidLensView", "_UIFlexInteraction", "ConcentricRectangle", "SiriWaveUniforms"]);
  return { completion: { values: [], total: 0, hasMore: false } };
}

export function getPrompt(name, args = {}) {
  if (name === "implement-liquid-glass") {
    const p = args.platform || "webgl2";
    return { description: `Implement verbatim Apple iOS/macOS 27.2.1 Liquid Glass on ${p}`, messages: [{ role: "user", content: { type: "text", text: `Call resolve_apple_topic, compute_apple_math(mode="snell"), get_apple_recipe(name="RegularBase"), and get_apple_shader(query="liquid glass", platform="${p}"). Implement exact 27.2.1 constants, then verify with audit_apple_glass(strict=true).` } }] };
  }
  if (name === "inspect-binary-class") {
    const nm = args.name || "CABackdropLayer";
    return { description: `Inspect iOS 27.2.1 binary class dump for ${nm}`, messages: [{ role: "user", content: { type: "text", text: `Call inspect_apple_class(name="${nm}") and cross-reference any selectors or fields with find_apple_symbol and grep_apple_source.` } }] };
  }
  if (name === "implement-apple-weather") {
    const c = args.condition || "clear";
    return { description: `Implement Apple WeatherUI VFX for ${c}`, messages: [{ role: "user", content: { type: "text", text: `Call lookup_apple_asset(kind="weather-gradient", query="${c}"), get_apple_shader(query="weather sky clouds droplets", platform="webgl2"), and query_apple_docs(topicId="/apple/weather-vfx", query="WeatherV136 clouds droplets frost").` } }] };
  }
  if (name === "audit-apple-ui") {
    return { description: "30-rule forensic Apple UI & Liquid Glass audit", messages: [{ role: "user", content: { type: "text", text: `Inspect ${args.target || "the target UI"} and call audit_apple_glass(code=..., strict=true) to verify all 30 rules (AD01–AD30).` } }] };
  }
  if (name === "export-design-tokens") {
    return { description: "Export binary-verified Apple design tokens", messages: [{ role: "user", content: { type: "text", text: `Call export_apple_tokens(platform="${args.platform || "ios"}", format="${args.format || "css-vars"}") and integrate the verified Apple 27.2.1 colors and optical constants.` } }] };
  }
  if (name === "compute-optical-params") {
    return { description: "Compute deterministic Apple optical/physics parameters", messages: [{ role: "user", content: { type: "text", text: `Call compute_apple_math(mode="${args.mode || "snell"}") with the exact target dimensions/parameters instead of manual approximations.` } }] };
  }
  return null;
}
