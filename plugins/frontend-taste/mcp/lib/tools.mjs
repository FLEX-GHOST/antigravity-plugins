import {
  loadManifest, loadDocsShard, loadThemesShard, loadRecipesShard, getShardStats
} from "./vault.mjs";
import { packChunksWithinBudget } from "./search.mjs";
import { aliasArgs, RESOLVE_ALIASES, QUERY_DOCS_ALIASES, GLOBAL_ALIASES } from "./tool-args.mjs";
import { searchThemes, searchAssets, searchComponents, getCatalogFacets } from "./asset-search.mjs";
import { discoverFrontend } from "./discover.mjs";
import { computeFrontendMath } from "./math-engine.mjs";
import { exportFrontendTokens } from "./token-exporter.mjs";
import { generateDesignSystem, checkFrontendLicense } from "./design-system.mjs";
import { auditFrontendUi, auditFrontendSvg } from "./auditor.mjs";
import { globFrontendSource, grepFrontendSource, readFrontendSource } from "./code-tools.mjs";
import { buildHubInitialPayload, handleAppTool } from "./hub-api.mjs";
import {
  formatDiscoverResults, formatTopicResults, formatDocChunks, formatRecipeResults, formatThemeResults,
  formatAssetResults, formatComponentResults, formatFacetsReport, formatTokenExport, formatMathReport, formatDesignSystem,
  formatLicenseReport, formatUiAudit, formatSvgAudit, formatEvidenceReport
} from "./formatters.mjs";

export { TOOL_DEFINITIONS } from "./schemas.mjs";
export { PROMPTS, listResources, listResourceTemplates, readResource, completeReference, getPrompt } from "./resources.mjs";

const ok = (text) => ({ content: [{ type: "text", text }] });
const okJson = (obj) => ({ content: [{ type: "text", text: JSON.stringify(obj, null, 2) }], structuredContent: obj });
const okStructured = (rawArgs, obj, mdFn) => {
  const text = String(rawArgs?.format || "markdown").toLowerCase() === "json" ? JSON.stringify(obj, null, 2) : mdFn(obj);
  return { content: [{ type: "text", text }], structuredContent: obj };
};
const fail = (message) => ({ content: [{ type: "text", text: `Error: ${message}` }], isError: true });
const respond = (rawArgs, obj, mdFn) => (String(rawArgs?.format || "markdown").toLowerCase() === "json" ? okJson(obj) : ok(mdFn(obj)));

export function executeTool(name, rawArgs = {}) {
  const { data: manifest, topicIndex } = loadManifest();

  if (name === "discover_frontend") {
    const args = aliasArgs(rawArgs, GLOBAL_ALIASES);
    const res = discoverFrontend(args);
    return res.error ? fail(res.error) : respond(args, res, formatDiscoverResults);
  }

  if (name === "resolve_frontend_topic") {
    const args = aliasArgs(rawArgs, RESOLVE_ALIASES);
    const q = `${args.topic || ""} ${args.query || ""}`.trim();
    const ranked = topicIndex.search(q, { limit: 6, minScore: 2.5 });
    if (!ranked.length) return ok(`No canonical topic matched "${q}". Available topics: ${manifest.topics.map((t) => `\`${t.id}\``).join(", ")}`);
    const enriched = ranked.map((r) => {
      const hint = `${r.doc.tags?.slice(0, 3).join(" ") || ""} ${r.doc.aliases?.[0] || ""}`.trim();
      const themes = hint ? loadThemesShard().themeIndex.search(hint, { limit: 20, minScore: 4.5, requireBaseHit: true }).length : 0;
      const components = hint ? searchComponents({ query: hint, limit: 20, diverse: false }).totalMatched || 0 : 0;
      const recipes = hint ? loadRecipesShard().recipeIndex.search(hint, { limit: 10, minScore: 4.0, requireBaseHit: true }).length : 0;
      return { ...r, doc: { ...r.doc, crossDomain: { themes, components, recipes } } };
    });
    return ok(formatTopicResults(manifest, enriched));
  }

  if (name === "query_frontend_docs") {
    const args = aliasArgs(rawArgs, QUERY_DOCS_ALIASES);
    const query = String(args.query || "").trim();
    if (!query) return fail("Parameter 'query' is required.");
    const topicId = args.topicId ? String(args.topicId).trim() : null;
    if (topicId && !manifest.topics.some((t) => t.id === topicId)) {
      return fail(`Unknown topicId '${topicId}'. Valid IDs: ${manifest.topics.map((t) => t.id).join(", ")}`);
    }
    const { chunkIndex } = loadDocsShard();
    const ranked = chunkIndex.search(query, {
      filter: topicId ? (doc) => doc.topicId === topicId : null,
      targetPlatform: args.language || "all",
      limit: 20,
      minScore: 4.5,
      requireBaseHit: true
    });
    const budgetDefault = 3200;
    if (!ranked.length) {
      const empty = {
        version: manifest.meta.version, topicId: topicId || "all", query,
        abstained: true, usedTokens: 0, budget: Math.min(16000, Math.max(400, Number(args.maxTokens) || budgetDefault)),
        results: []
      };
      return String(args.format || "").toLowerCase() === "json"
        ? okJson(empty)
        : ok(`No strong documentation match for "${query}"${topicId ? ` in ${topicId}` : ""}. Try \`discover_frontend\`, \`resolve_frontend_topic\`, or \`grep_frontend_source\`.`);
    }
    const { selected, usedTokens, budget } = packChunksWithinBudget(ranked, args.maxTokens || budgetDefault);
    if (String(args.format || "").toLowerCase() === "json") {
      return okJson({
        version: manifest.meta.version, topicId: topicId || "all", query, abstained: false, usedTokens, budget,
        results: selected.map(({ doc, score }) => ({ id: doc.id, topicId: doc.topicId, breadcrumb: doc.breadcrumb, source: doc.source, score: +score.toFixed(2), tokens: doc.tokens, content: doc.content }))
      });
    }
    const crossRefs = args.includeCrossRefs ? {
      recipes: loadRecipesShard().recipeIndex.search(query, { limit: 3, minScore: 4.0, requireBaseHit: true }).map((r) => `\`${r.doc.id}\``),
      components: searchComponents({ query, limit: 3 }).results.map((c) => `\`${c.id}\``),
      themes: loadThemesShard().themeIndex.search(query, { limit: 3, minScore: 4.5, requireBaseHit: true }).map((t) => `\`${t.doc.slug}\``),
      licenses: checkFrontendLicense({ query }).results.slice(0, 3).map((l) => `\`${l.name}\` [${l.status}]`)
    } : {};
    return ok(formatDocChunks(manifest, selected, usedTokens, budget, crossRefs));
  }

  if (name === "lookup_frontend_component") {
    const args = aliasArgs(rawArgs, GLOBAL_ALIASES);
    const res = searchComponents(args);
    if (String(args?.format || "markdown").toLowerCase() === "json") return okJson(res);
    const content = [{ type: "text", text: formatComponentResults(res) }];
    if (!res.includeCode && res.results?.length) {
      for (const r of res.results.slice(0, 5)) {
        content.push({
          type: "resource_link",
          uri: r.resourceUri,
          name: r.slug,
          title: r.name || r.slug,
          description: `${r.format} · ${r.group} · ${(r.bytes / 1024).toFixed(1)} KB · deps: ${(r.deps || []).join(", ")}`,
          mimeType: "application/json",
          size: r.bytes
        });
      }
    }
    return { content };
  }

  if (name === "get_frontend_recipe") {
    const args = aliasArgs(rawArgs, { name: ["recipe", "query", "topic"] });
    const q = String(args.name || "").trim();
    if (!q) return fail("Parameter 'name' is required.");
    const cat = args.category && args.category !== "all" ? args.category : null;
    const limit = Math.min(10, Math.max(1, Number(args.limit) || 3));
    const { recipeIndex } = loadRecipesShard();
    const ranked = recipeIndex.search(q, { filter: cat ? (doc) => doc.category === cat : null, limit, minScore: 3.5, requireBaseHit: true });
    if (!ranked.length) return ok(`No recipe matched "${q}"${cat ? ` in category '${cat}'` : ""}.`);
    return respond(args, {
      query: q,
      results: ranked.map(({ doc, score }) => ({ id: doc.id, category: doc.category, name: doc.name, sourceFile: doc.sourceFile, summary: doc.summary, score: +score.toFixed(2), code: doc.code }))
    }, formatRecipeResults);
  }

  if (name === "lookup_frontend_theme") {
    const args = aliasArgs(rawArgs, GLOBAL_ALIASES);
    return respond(args, searchThemes(args), formatThemeResults);
  }

  if (name === "lookup_frontend_asset") {
    const args = aliasArgs(rawArgs, GLOBAL_ALIASES);
    const res = searchAssets(args);
    return res.error ? fail(res.error) : respond(args, res, formatAssetResults);
  }

  if (name === "list_frontend_facets") {
    return respond(rawArgs, getCatalogFacets(rawArgs), formatFacetsReport);
  }

  if (name === "export_frontend_tokens") {
    const res = exportFrontendTokens(rawArgs);
    return res.error ? fail(res.error) : okStructured({ format: rawArgs.responseFormat || "markdown" }, res, formatTokenExport);
  }

  if (name === "compute_frontend_math") {
    const res = computeFrontendMath(rawArgs);
    return res.error ? fail(res.error) : okStructured(rawArgs, res, formatMathReport);
  }

  if (name === "generate_design_system") {
    const args = aliasArgs(rawArgs, GLOBAL_ALIASES);
    const res = generateDesignSystem(args);
    return res.error ? fail(res.error) : respond(args, res, formatDesignSystem);
  }

  if (name === "check_frontend_license") {
    const args = aliasArgs(rawArgs, { query: ["library", "name", "q"] });
    return okStructured(args, checkFrontendLicense(args), formatLicenseReport);
  }

  if (name === "audit_frontend_ui") {
    const res = auditFrontendUi(rawArgs.code, rawArgs.filename || "snippet.tsx", Boolean(rawArgs.strict));
    return res.error ? fail(res.error) : okStructured(rawArgs, res, formatUiAudit);
  }

  if (name === "audit_frontend_svg") {
    const res = auditFrontendSvg(rawArgs.svg, rawArgs.mode || "icon", rawArgs.bg || null);
    return res.error ? fail(res.error) : okStructured(rawArgs, res, formatSvgAudit);
  }

  if (name === "glob_frontend_source") { const r = globFrontendSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }
  if (name === "grep_frontend_source") { const r = grepFrontendSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }
  if (name === "read_frontend_source") { const r = readFrontendSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }

  if (name === "get_frontend_evidence") {
    return respond(rawArgs, { meta: manifest.meta, runtimeShards: getShardStats() }, formatEvidenceReport);
  }

  if (name === "open_frontend_studio") {
    const payload = buildHubInitialPayload(rawArgs);
    return {
      content: [{ type: "text", text: `Opened Taste Hub (${payload.overview.themes} themes, ${payload.overview.components.toLocaleString()} components, ${(payload.overview.inlineIcons + (payload.overview.animatedTsxIcons || 0) + payload.overview.dtIcons + payload.overview.logos).toLocaleString()} icons/logos, ${payload.overview.templates} templates${payload.selected ? `, focused: ${payload.selected.slug}` : ""}).` }],
      structuredContent: payload
    };
  }

  if (name.startsWith("app_")) {
    const appRes = handleAppTool(name, rawArgs);
    if (appRes) return appRes.ok ? okJson(appRes.data) : fail(appRes.error);
  }

  return fail(`Unknown tool '${name}'.`);
}
