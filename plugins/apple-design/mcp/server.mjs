#!/usr/bin/env node
import readline from "node:readline";
import { loadManifest, getShardStats } from "./lib/vault.mjs";
import {
  TOOL_DEFINITIONS, executeTool, listResources, listResourceTemplates,
  readResource, completeReference, PROMPTS, getPrompt
} from "./lib/tools.mjs";

const SERVER_INFO = { name: "apple-design", version: "5.0.0" };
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
          "Apple Design & iOS/macOS 27.2.1 offline 7-shard MCP server (v5.0.0, MCP 2025-11-25, 15 read-only tools with rich editorial Markdown default + optional JSON structuredContent, 19 resources + 6 URI templates, 6 prompts, completion/complete, 4-Plane Hybrid RRF search across 18 canonical bibles, 1,287 ObjC class dumps, 1,749 Swift5 field layouts, 415 binary recipes, 88 verbatim AIR 2.9 shaders, 191 virtual files, and 30-rule forensic auditor)."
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
    ["get_apple_evidence", { query: "QuartzCore" }]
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
