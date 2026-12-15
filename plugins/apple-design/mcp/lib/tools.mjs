import {
  loadManifest, loadDocsShard, loadRecipesShard, loadShadersShard, loadAssetsShard, getShardStats
} from "./vault.mjs";
import { searchSfSymbols, searchColors, searchFonts, searchHaptics, searchWeatherGradients } from "./asset-search.mjs";
import { packChunksWithinBudget, tokenize } from "./search.mjs";
import { auditAppleCode } from "./auditor.mjs";
import { computeAppleMath } from "./math-engine.mjs";
import { exportAppleTokens } from "./token-exporter.mjs";
import { inspectAppleClassData, formatClassInspection } from "./class-inspector.mjs";
import {
  formatTopicResults, formatDocChunks, formatSymbolResults, formatRecipeResults,
  formatAirCatalog, formatMathReport, formatTokenExport, formatAuditReport, formatEvidenceReport
} from "./formatters.mjs";
import {
  formatSfSymbols, formatColors, formatFonts, formatHaptics,
  formatWeatherGradients, formatWeatherSvgs, formatCaAtoms
} from "./asset-formatters.mjs";
import { aliasArgs, RESOLVE_ALIASES, QUERY_DOCS_ALIASES, GLOBAL_ALIASES } from "./tool-args.mjs";
import { grepAppleSource, globAppleSource, readAppleSource, findAppleSymbol, diffAppleVersions } from "./code-tools.mjs";

export { TOOL_DEFINITIONS } from "./schemas.mjs";
export { PROMPTS, listResources, listResourceTemplates, readResource, completeReference, getPrompt } from "./resources.mjs";

const ok = (text) => ({ content: [{ type: "text", text }] });
const okJson = (obj) => ({ content: [{ type: "text", text: JSON.stringify(obj, null, 2) }], structuredContent: obj });
const fail = (message) => ({ content: [{ type: "text", text: `Error: ${message}` }], isError: true });
const respond = (rawArgs, obj, mdFn) => (String(rawArgs?.format || "markdown").toLowerCase() === "json" ? okJson(obj) : ok(mdFn(obj)));

export function executeTool(name, rawArgs = {}) {
  const { data: manifest, topicIndex } = loadManifest();

  if (name === "resolve_apple_topic") {
    const args = aliasArgs(rawArgs, RESOLVE_ALIASES);
    const q = `${args.topic || ""} ${args.query || ""}`.trim();
    const ranked = topicIndex.search(q, { limit: 6 });
    const rows = (ranked.length ? ranked : manifest.topics.map((doc) => ({ doc, score: 1 }))).slice(0, 6);
    return ok(formatTopicResults(manifest, rows));
  }

  if (name === "query_apple_docs") {
    const args = aliasArgs(rawArgs, QUERY_DOCS_ALIASES);
    const query = String(args.query || "").trim();
    if (!query) return fail("Parameter 'query' is required.");
    const topicId = args.topicId ? String(args.topicId).trim() : null;
    if (topicId && !manifest.topics.some((t) => t.id === topicId)) {
      return fail(`Unknown topicId '${topicId}'. Valid IDs: ${manifest.topics.map((t) => t.id).join(", ")}`);
    }
    const { chunkIndex } = loadDocsShard();
    const ver = args.version ? String(args.version).toLowerCase() : null;
    const ranked = chunkIndex.search(query, {
      filter: (doc) => (!topicId || doc.topicId === topicId) && (!ver || !doc.version || doc.version.toLowerCase().includes(ver)),
      targetPlatform: args.language || "all",
      limit: 22
    });
    if (!ranked.length) return ok(`No documentation chunks matched "${query}"${topicId ? ` in ${topicId}` : ""}. Try \`resolve_apple_topic\` or \`grep_apple_source\`.`);
    const { selected, usedTokens, budget } = packChunksWithinBudget(ranked, args.maxTokens || 6000);
    if (String(args.format || "").toLowerCase() === "json") {
      return okJson({
        iosBuild: manifest.meta.iosBuild, topicId: topicId || "all", query, usedTokens, budget,
        results: selected.map(({ doc, score }) => ({ id: doc.id, topicId: doc.topicId, breadcrumb: doc.breadcrumb, source: doc.source, version: doc.version, score: +score.toFixed(2), tokens: doc.tokens, content: doc.content }))
      });
    }
    const crossRefs = {
      recipes: loadRecipesShard().recipeIndex.search(query, { limit: 4 }).map((r) => `\`${r.doc.category}:${r.doc.name}\``),
      shaders: loadShadersShard().shaderIndex.search(query, { limit: 3 }).map((s) => `\`${s.doc.id}\` [${s.doc.platform}]`),
      classes: [...new Set(selected.flatMap((s) => s.doc.symbols || []))].slice(0, 6).map((s) => `\`${s}\``)
    };
    return ok(formatDocChunks(manifest, selected, usedTokens, budget, crossRefs));
  }

  if (name === "grep_apple_source") { const r = grepAppleSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }
  if (name === "glob_apple_source") { const r = globAppleSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }
  if (name === "read_apple_source") { const r = readAppleSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }
  if (name === "diff_apple_versions") { const r = diffAppleVersions(aliasArgs(rawArgs, GLOBAL_ALIASES)); return r.isError ? fail(r.text) : ok(r.text); }

  if (name === "inspect_apple_class") {
    const res = inspectAppleClassData(aliasArgs(rawArgs, { name: ["class", "symbol", "query"] }));
    return res.error ? fail(res.error) : respond(rawArgs, res, formatClassInspection);
  }

  if (name === "find_apple_symbol") {
    const r = findAppleSymbol(aliasArgs(rawArgs, GLOBAL_ALIASES));
    return r.isError ? fail(r.text) : respond(rawArgs, JSON.parse(r.text), formatSymbolResults);
  }

  if (name === "get_apple_recipe") {
    const args = aliasArgs(rawArgs, { name: ["recipe", "query", "symbol"] });
    const q = String(args.name || "").trim();
    if (!q) return fail("Parameter 'name' is required.");
    const cat = args.category && args.category !== "all" ? args.category : null;
    const limit = Math.min(10, Math.max(1, Number(args.limit) || 3));
    const { data: rec, recipeIndex } = loadRecipesShard();

    if (cat === "swift5-types") {
      const ql = q.toLowerCase(), hits = [];
      for (const [fw, map] of [["DesignLibrary", rec.swiftTypes.designLibrary], ["SwiftUICore", rec.swiftTypes.swiftUICore]]) {
        for (const [tName, schema] of Object.entries(map || {})) if (tName.toLowerCase().includes(ql)) hits.push({ framework: fw, type: tName, schema });
      }
      hits.sort((a, b) => (a.type.toLowerCase() === ql ? -1 : b.type.toLowerCase() === ql ? 1 : a.type.length - b.type.length));
      return respond(args, { query: q, totalMatches: hits.length, results: hits.slice(0, limit) }, formatRecipeResults);
    }
    if (cat === "macho-proofs") {
      const ql = q.toLowerCase(), hits = [];
      for (const [fw, proof] of Object.entries(rec.machoProofs || {})) {
        const sw = (proof.matched_swift5_types || []).filter((t) => `${fw} ${t.name} ${t.vmaddr}`.toLowerCase().includes(ql)).slice(0, 25);
        const oc = (proof.matched_objc_classes || []).filter((c) => `${fw} ${c}`.toLowerCase().includes(ql)).slice(0, 25);
        if (sw.length || oc.length) hits.push({ framework: fw, os: proof.os, swift5Matches: sw, objcMatches: oc });
      }
      return respond(args, { query: q, frameworksMatched: hits.length, results: hits.slice(0, limit) }, formatRecipeResults);
    }
    const ranked = recipeIndex.search(q, { filter: cat ? (doc) => doc.category === cat : null, limit });
    if (!ranked.length) return ok(`No recipe matched "${q}"${cat ? ` in category '${cat}'` : ""}.`);
    return respond(args, {
      iosBuild: manifest.meta.iosBuild, macosBuild: manifest.meta.macosBuild, query: q,
      results: ranked.map(({ doc, score }) => ({ id: doc.id, category: doc.category, name: doc.name, sourceFile: doc.sourceFile, score: +score.toFixed(2), data: doc.data }))
    }, formatRecipeResults);
  }

  if (name === "get_apple_shader") {
    const args = aliasArgs(rawArgs, GLOBAL_ALIASES);
    const q = String(args.query || "").trim();
    if (!q) return fail("Parameter 'query' is required.");
    const plat = args.platform || "all";
    const { data: sh, shaderIndex } = loadShadersShard();

    if (plat === "air-catalog") {
      const toks = tokenize(q), ql = q.toLowerCase();
      const matches = (sh.airIndex || [])
        .filter(([osVer, fw, fn, stage, , entries, bindings]) => {
          const hay = `${osVer} ${fw} ${fn} ${stage} ${(entries || []).join(" ")} ${(bindings || []).join(" ")}`.toLowerCase();
          return hay.includes(ql) || (toks.length > 0 && toks.every((t) => hay.includes(t)));
        })
        .slice(0, 40)
        .map(([osVer, framework, shader, stage, lines, entries, bindings, consts]) => ({ os: osVer, framework, shader, stage, lines, entries, bindings, consts }));
      return respond(args, { totalCatalog: (sh.airIndex || []).length, matches }, (p) => formatAirCatalog(q, p.totalCatalog, p.matches));
    }
    if (plat === "air-ir") {
      const ql = q.toLowerCase(), keys = Object.keys(sh.airFiles || {});
      const matchKey = keys.find((k) => k.toLowerCase() === ql || k.toLowerCase() === `air-ir/${ql}` || k.toLowerCase().endsWith(`/${ql}.ll`))
        || keys.find((k) => k.toLowerCase().includes(ql))
        || keys.find((k) => tokenize(ql).every((t) => k.toLowerCase().includes(t)));
      if (!matchKey) return ok(`No bundled AIR 2.9 module matched "${q}". Available (${keys.length}):\n- ${keys.slice(0, 40).join("\n- ")}`);
      const lines = sh.airFiles[matchKey].split("\n");
      const start = Math.max(1, Number(args.lineStart) || 1);
      const count = Math.min(250, Math.max(10, Number(args.lineCount) || 140));
      const slice = lines.slice(start - 1, start - 1 + count).map((l, idx) => `${start + idx}: ${l}`).join("\n");
      return ok(`### Metal AIR 2.9 IR — \`${matchKey}\` (lines ${start}–${Math.min(lines.length, start + count - 1)} of ${lines.length})\n\n\`\`\`llvm\n${slice}\n\`\`\``);
    }
    const ranked = shaderIndex.search(q, { filter: plat !== "all" ? (doc) => doc.platform === plat : null, limit: 2 });
    if (!ranked.length) return ok(`No shader matched "${q}". Available:\n${sh.shaders.map((s) => `- \`${s.id}\` [${s.platform}] — ${s.title}`).join("\n")}`);
    return ok(ranked.map(({ doc, score }) => {
      const lang = doc.platform === "msl" ? "metal" : doc.platform === "webgl2" ? "ts" : doc.platform;
      return `### ${doc.title}\n- ID: \`${doc.id}\` · File: \`${doc.file}\` · Platform: \`${doc.platform}\` · Score: ${score.toFixed(2)}\n- Source: ${doc.source}\n\n\`\`\`${lang}\n${doc.code}\n\`\`\``;
    }).join("\n\n----------------------------------------\n\n"));
  }

  if (name === "lookup_apple_asset") {
    const args = aliasArgs(rawArgs, GLOBAL_ALIASES);
    const { kind, query = "", category, includePrivate = false, limit = 15 } = args;
    const assets = loadAssetsShard().data.assets;
    if (kind === "sf-symbol") return respond(args, { totalCatalog: assets.sfSymbols.length, categoriesCount: assets.sfCategories.length, results: searchSfSymbols(assets, query, category, includePrivate, limit) }, (p) => formatSfSymbols(query, p.totalCatalog, p.results));
    if (kind === "color") return respond(args, { catalogs: Object.keys(assets.colors).length, results: searchColors(assets, query, category, limit) }, (p) => formatColors(query, p.catalogs, p.results));
    if (kind === "font") return respond(args, searchFonts(assets, query, category, limit), (p) => formatFonts(query, p));
    if (kind === "haptic") return respond(args, { totalAhap: assets.haptics.length, results: searchHaptics(assets, query, category, limit) }, (p) => formatHaptics(query, p.totalAhap, p.results));
    if (kind === "weather-gradient") return respond(args, searchWeatherGradients(assets, query), (p) => formatWeatherGradients(query, p));
    if (kind === "weather-svg") {
      const ql = String(query || "").toLowerCase();
      const svgs = Object.entries(assets.weatherSvgs || {}).filter(([k]) => !ql || k.toLowerCase().includes(ql)).slice(0, Math.min(15, Number(limit) || 5)).map(([k, svg]) => ({ name: k, svg }));
      return respond(args, { totalWeatherSvgs: Object.keys(assets.weatherSvgs || {}).length, results: svgs }, (p) => formatWeatherSvgs(query, p.totalWeatherSvgs, p.results));
    }
    if (kind === "ca-atom") {
      const ql = String(query || "").toLowerCase();
      const hits = Object.entries(assets.caAtoms || {}).filter(([id, val]) => `${id} ${val}`.toLowerCase().includes(ql)).slice(0, Math.min(60, Number(limit) || 25)).map(([id, atom]) => ({ id: Number(id), atom }));
      return respond(args, { totalAtoms: Object.keys(assets.caAtoms || {}).length, results: hits }, (p) => formatCaAtoms(query, p.totalAtoms, p.results));
    }
    return fail(`Unsupported asset kind '${kind}'.`);
  }

  if (name === "compute_apple_math") { const r = computeAppleMath(rawArgs); return r.error ? fail(r.error) : respond(rawArgs, r, formatMathReport); }
  if (name === "export_apple_tokens") { const r = exportAppleTokens(rawArgs); return r.error ? fail(r.error) : respond({ format: rawArgs.responseFormat || "markdown" }, r, formatTokenExport); }
  if (name === "audit_apple_glass") return respond(rawArgs, auditAppleCode(rawArgs.code, rawArgs.language || "all", Boolean(rawArgs.strict)), formatAuditReport);

  if (name === "get_apple_evidence") {
    const q = String(rawArgs.query || "").trim().toLowerCase();
    const ev = manifest.evidence || {};
    return respond(rawArgs, {
      meta: manifest.meta,
      runtimeShards: getShardStats(),
      machoDylibSummary: q ? Object.fromEntries(Object.entries(ev.machoDylibSummary || {}).filter(([k, v]) => `${k} ${JSON.stringify(v)}`.toLowerCase().includes(q))) : ev.machoDylibSummary,
      reaFunctionStartsVerified: ev.reaFunctionStartsVerified || {},
      metallibAnatomy: q ? Object.fromEntries(Object.entries(ev.metallibAnatomy || {}).filter(([k, v]) => `${k} ${JSON.stringify(v)}`.toLowerCase().includes(q))) : Object.keys(ev.metallibAnatomy || {}),
      agxSlicesCount: Array.isArray(ev.agxSlices) ? ev.agxSlices.length : Object.keys(ev.agxSlices || {}).length,
      reaEvidenceIndex: q ? Object.fromEntries(Object.entries(ev.reaEvidenceIndex || {}).filter(([k, v]) => `${k} ${JSON.stringify(v)}`.toLowerCase().includes(q))) : ev.reaEvidenceIndex
    }, formatEvidenceReport);
  }

  return fail(`Unknown tool '${name}'.`);
}
