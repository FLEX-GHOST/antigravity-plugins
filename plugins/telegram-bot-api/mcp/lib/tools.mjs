import {
  loadManifest, loadApiSchemaShard, loadDocsShard, loadRecipesShard, loadSpecsShard, getShardStats
} from "./vault.mjs";
import { packChunksWithinBudget } from "./search.mjs";
import { validateTelegramPayload } from "./validator.mjs";
import { auditTelegramCode } from "./auditor.mjs";
import {
  globTelegramSource, grepTelegramSource, readTelegramSource, findTelegramSymbol, diffTelegramVersions
} from "./code-tools.mjs";
import {
  formatTopicResults, formatDocChunks, formatMethodInspection, formatTypeInspection,
  formatWebAppInspection, formatSymbolResults, formatVersionDiff, formatRecipes, formatSpecs,
  formatValidation, formatAudit, formatEvidence
} from "./formatters.mjs";

export { TOOL_DEFINITIONS } from "./schemas.mjs";
export { PROMPTS, listResources, listResourceTemplates, readResource, completeReference, getPrompt } from "./resources.mjs";

const ok = (text) => ({ content: [{ type: "text", text }] });
const okJson = (obj) => ({ content: [{ type: "text", text: JSON.stringify(obj, null, 2) }], structuredContent: obj });
const fail = (message) => ({ content: [{ type: "text", text: `Error: ${message}` }], isError: true });
const respond = (rawArgs, obj, mdFn) => (String(rawArgs?.format || "markdown").toLowerCase() === "json" ? okJson(obj) : ok(mdFn(obj)));

export function executeTool(name, rawArgs = {}) {
  const { data: manifest, topicIndex } = loadManifest();

  if (name === "resolve_telegram_topic") {
    const q = `${rawArgs.topic || ""} ${rawArgs.query || ""}`.trim();
    const ranked = topicIndex.search(q, { limit: 6 });
    const rows = (ranked.length ? ranked : manifest.topics.map((doc) => ({ doc, score: 1 }))).slice(0, 6);
    return ok(formatTopicResults(manifest, rows));
  }

  if (name === "query_telegram_docs") {
    const query = String(rawArgs.query || "").trim();
    if (!query) return fail("Parameter 'query' is required.");
    const topicId = rawArgs.topicId ? String(rawArgs.topicId).trim() : null;
    if (topicId && !manifest.topics.some((t) => t.id === topicId)) {
      return fail(`Unknown topicId '${topicId}'. Call resolve_telegram_topic to discover valid /telegram/* IDs.`);
    }
    const { chunkIndex } = loadDocsShard();
    const ranked = chunkIndex.search(query, {
      filter: topicId ? (doc) => doc.topicId === topicId : null,
      targetLanguage: rawArgs.language || "all",
      limit: 22
    });
    if (!ranked.length) return ok(`No documentation matched "${query}"${topicId ? ` in ${topicId}` : ""}. Try \`resolve_telegram_topic\` or \`grep_telegram_source\`.`);
    const { selected, usedTokens, budget } = packChunksWithinBudget(ranked, rawArgs.maxTokens || 6000);
    if (String(rawArgs.format || "").toLowerCase() === "json") {
      return okJson({
        botApiVersion: manifest.meta.botApiVersion, topicId: topicId || "all", query, usedTokens, budget,
        results: selected.map(({ doc, score }) => ({ id: doc.id, topicId: doc.topicId, breadcrumb: doc.breadcrumb, score: +score.toFixed(2), tokens: doc.tokens, content: doc.content }))
      });
    }
    const { methodIndex, typeIndex } = loadApiSchemaShard();
    const crossRefs = {
      methods: methodIndex.search(query, { limit: 4 }).map((m) => `\`${m.doc.name}\``),
      types: typeIndex.search(query, { limit: 4 }).map((t) => `\`${t.doc.name}\``),
      recipes: loadRecipesShard().recipeIndex.search(query, { limit: 3 }).map((r) => `\`${r.doc.category}:${r.doc.name}\``)
    };
    return ok(formatDocChunks(manifest, selected, usedTokens, budget, crossRefs));
  }

  if (name === "inspect_telegram_method") {
    const q = String(rawArgs.name || "").trim();
    if (!q) return fail("Parameter 'name' is required.");
    const limit = Math.min(10, Math.max(1, Number(rawArgs.limit) || 3));
    const { data: api, methodIndex } = loadApiSchemaShard();
    const exact = api.methods?.[q] || Object.values(api.methods || {}).find((m) => m.name.toLowerCase() === q.toLowerCase());
    const results = exact ? [exact] : methodIndex.search(q, { limit }).map((r) => r.doc);
    if (!results.length) return fail(`No Bot API method matched '${q}'.`);
    return respond(rawArgs, { botApiVersion: manifest.meta.botApiVersion, query: q, results }, formatMethodInspection);
  }

  if (name === "inspect_telegram_type") {
    const q = String(rawArgs.name || "").trim();
    if (!q) return fail("Parameter 'name' is required.");
    const limit = Math.min(10, Math.max(1, Number(rawArgs.limit) || 3));
    const { data: api, typeIndex } = loadApiSchemaShard();
    const exact = api.types?.[q] || Object.values(api.types || {}).find((t) => t.name.toLowerCase() === q.toLowerCase());
    const results = exact ? [exact] : typeIndex.search(q, { limit }).map((r) => r.doc);
    if (!results.length) return fail(`No Bot API type matched '${q}'.`);
    return respond(rawArgs, { botApiVersion: manifest.meta.botApiVersion, query: q, results }, formatTypeInspection);
  }

  if (name === "inspect_telegram_webapp") {
    const q = String(rawArgs.query || "").trim();
    if (!q) return fail("Parameter 'query' is required.");
    const limit = Math.min(10, Math.max(1, Number(rawArgs.limit) || 3));
    const { data: api } = loadApiSchemaShard();
    const ql = q.toLowerCase();
    const all = Object.values(api.webappObjects || {});
    const exact = all.filter((o) => o.name.toLowerCase() === ql);
    const hits = exact.length
      ? exact
      : all.filter((o) => `${o.name} ${o.description} ${(o.rows || []).map((r) => r.name).join(" ")}`.toLowerCase().includes(ql))
          .sort((a, b) => Number(b.name.toLowerCase().includes(ql)) - Number(a.name.toLowerCase().includes(ql)));
    if (!hits.length) return fail(`No Mini App WebApp SDK object/member matched '${q}'.`);
    return respond(rawArgs, { query: q, results: hits.slice(0, limit) }, formatWebAppInspection);
  }

  if (name === "find_telegram_symbol") {
    const r = findTelegramSymbol(rawArgs);
    return r.error ? fail(r.error) : respond(rawArgs, r, formatSymbolResults);
  }

  if (name === "diff_telegram_versions") {
    return respond(rawArgs, diffTelegramVersions(rawArgs), formatVersionDiff);
  }

  if (name === "get_telegram_recipe") {
    const q = String(rawArgs.name || "").trim();
    if (!q) return fail("Parameter 'name' is required.");
    const cat = rawArgs.category && rawArgs.category !== "all" ? rawArgs.category : null;
    const lang = rawArgs.language && rawArgs.language !== "all" ? rawArgs.language : null;
    const limit = Math.min(10, Math.max(1, Number(rawArgs.limit) || 3));
    const { recipeIndex } = loadRecipesShard();
    const ranked = recipeIndex.search(q, {
      filter: (doc) => (!cat || doc.category === cat) && (!lang || (doc.languages || []).includes(lang)),
      limit
    });
    if (!ranked.length) return ok(`No recipe matched "${q}"${cat ? ` in category '${cat}'` : ""}.`);
    return respond(rawArgs, { query: q, results: ranked.map((r) => r.doc) }, formatRecipes);
  }

  if (name === "lookup_telegram_spec") {
    const kind = String(rawArgs.kind || "").toLowerCase();
    const q = String(rawArgs.query || "").trim().toLowerCase();
    const limit = Math.min(60, Math.max(1, Number(rawArgs.limit) || 30));
    const { data: sp } = loadSpecsShard();
    const tables = {
      "group-moderation-and-errors": sp.groupModerationAndErrors,
      "reclamation-and-alerts": sp.reclamationAndAlerts,
      "subscription-isolation": sp.subscriptionIsolation,
      "meta-factory-specs": sp.metaFactorySpecs,
      "rich-block": sp.richBlocks,
      "rich-text": sp.richTexts,
      "rich-html-tag": sp.richHtmlTags,
      "heading-scale": sp.headingScale,
      "button-type": sp.buttonTypes,
      "update-type": sp.updateTypes,
      "serverless-sdk": sp.serverlessSdk,
      "media-limits": sp.mediaLimits,
      "auth-flows": sp.authFlows,
      "deep-links": sp.deepLinks,
      "system-ids-stickers": sp.systemIdsStickers,
      limit: sp.limits,
      "error-code": sp.errorCodes,
      "mtproto-map": sp.mtprotoMap
    };
    const arr = tables[kind];
    if (!arr) return fail(`Unsupported spec kind '${kind}'.`);
    const rows = q ? arr.filter((r) => JSON.stringify(r).toLowerCase().includes(q)) : arr;
    return respond(rawArgs, { kind, query: q, total: arr.length, results: rows.slice(0, limit) }, formatSpecs);
  }

  if (name === "validate_telegram_payload") {
    const r = validateTelegramPayload(rawArgs);
    return r.error ? fail(r.error) : respond(rawArgs, r, formatValidation);
  }

  if (name === "glob_telegram_source") { const r = globTelegramSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }
  if (name === "grep_telegram_source") { const r = grepTelegramSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }
  if (name === "read_telegram_source") { const r = readTelegramSource(rawArgs); return r.isError ? fail(r.text) : ok(r.text); }

  if (name === "audit_telegram_code") {
    return respond(rawArgs, auditTelegramCode(rawArgs.code, rawArgs.language || "all", Boolean(rawArgs.strict)), formatAudit);
  }

  if (name === "get_telegram_evidence") {
    return respond(rawArgs, { meta: manifest.meta, runtimeShards: getShardStats() }, formatEvidence);
  }

  return fail(`Unknown tool '${name}'.`);
}
