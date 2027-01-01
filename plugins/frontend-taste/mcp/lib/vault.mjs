import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { HybridIndex } from "./search.mjs";
import { getBilingualTagsForText } from "./nlp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VAULT_DIR = path.resolve(__dirname, "../vault");
const DEFAULT_HUB_HTML = path.resolve(__dirname, "../app/hub.html");
const DEFAULT_STUDIO_HTML = path.resolve(__dirname, "../app/studio.html");
const LOGO_SVG_DIR = path.resolve(__dirname, "../../skills/logo-design/assets/library/svg");

export const COMPONENT_GROUP_SHARDS = [
  "comp-layout",
  "comp-forms",
  "comp-feedback",
  "comp-data",
  "comp-commerce",
  "comp-effects"
];

const MAX_RESIDENT_COMP_SHARDS = 2;

const SHARD_FILES = {
  manifest: "manifest.br",
  docs: "shard-docs.br",
  themes: "shard-themes.br",
  assets: "shard-assets.br",
  recipes: "shard-recipes.br",
  sources: "shard-sources.br",
  templates: "shard-templates.br",
  "comp-index": "shard-comp-index.br",
  "comp-layout": "shard-comp-layout.br",
  "comp-forms": "shard-comp-forms.br",
  "comp-feedback": "shard-comp-feedback.br",
  "comp-data": "shard-comp-data.br",
  "comp-commerce": "shard-comp-commerce.br",
  "comp-effects": "shard-comp-effects.br"
};

let cache = Object.fromEntries(Object.keys(SHARD_FILES).map((k) => [k, null]));
const shardMtimeMs = {};
const compShardLru = [];
const shardLoadMs = {};
let compShardEvictions = 0;

function isShardFresh(key) {
  if (!cache[key]) return false;
  try {
    const fp = path.join(VAULT_DIR, SHARD_FILES[key]);
    const mt = fs.statSync(fp).mtimeMs;
    if (shardMtimeMs[key] && shardMtimeMs[key] === mt) return true;
  } catch {}
  cache[key] = null;
  return false;
}

function readShardJson(key) {
  if (!SHARD_FILES[key]) throw new Error(`Unknown vault shard: ${key}`);
  const t0 = Date.now();
  const fp = path.join(VAULT_DIR, SHARD_FILES[key]);
  shardMtimeMs[key] = fs.statSync(fp).mtimeMs;
  const raw = zlib.brotliDecompressSync(fs.readFileSync(fp)).toString("utf8");
  const parsed = JSON.parse(raw);
  shardLoadMs[key] = Date.now() - t0;
  return parsed;
}

export function derivePrimarySymbol(c) {
  if (c.primarySymbol) return c.primarySymbol;
  const syms = Array.isArray(c.symbols) ? c.symbols : [];
  if (!syms.length) return c.name || c.slug || "";
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const nameKey = norm(c.rawName || c.name);
  const slugKey = norm(c.slug);
  const catKey = norm(c.category);
  const exact = syms.find((s) => {
    const k = norm(s);
    return k && (k === nameKey || k === slugKey || k === `${catKey}`);
  });
  if (exact) return exact;
  const partial = syms.find((s) => {
    const k = norm(s);
    return k.length >= 3 && (nameKey.includes(k) || slugKey.includes(k) || k.includes(nameKey));
  });
  return partial || syms[syms.length - 1];
}

export function resetVaultCache() {
  cache = Object.fromEntries(Object.keys(SHARD_FILES).map((k) => [k, null]));
  for (const k of Object.keys(shardMtimeMs)) delete shardMtimeMs[k];
  compShardLru.length = 0;
  compShardEvictions = 0;
  for (const k of Object.keys(shardLoadMs)) delete shardLoadMs[k];
}

export function loadManifest() {
  if (isShardFresh("manifest")) return cache.manifest;
  const data = readShardJson("manifest");
  const topicDocs = (data.topics || []).map((t) => ({
    ...t,
    keywords: t.keywords || getBilingualTagsForText(`${t.title} ${t.summary} ${(t.aliases || []).join(" ")} ${(t.tags || []).join(" ")}`)
  }));
  const topicIndex = new HybridIndex(topicDocs, [
    { key: "id", weight: 4.5 },
    { key: "title", weight: 4.2 },
    { key: "aliases", weight: 4.8 },
    { key: "tags", weight: 3.2 },
    { key: "keywords", weight: 2.8 },
    { key: "summary", weight: 1.6 }
  ]);
  cache.manifest = { data, topicIndex, loadMs: shardLoadMs.manifest };
  return cache.manifest;
}

export function loadDocsShard() {
  if (cache.docs) return cache.docs;
  const data = readShardJson("docs");
  const chunkIndex = new HybridIndex(data.chunks, [
    { key: "heading", weight: 4.4 },
    { key: "breadcrumb", weight: 2.8 },
    { key: "symbols", weight: 5.0 },
    { key: "keywords", weight: 3.0 },
    { key: "content", weight: 1.0 }
  ]);
  cache.docs = { data, chunkIndex, loadMs: shardLoadMs.docs };
  return cache.docs;
}

export function loadThemesShard() {
  if (cache.themes) return cache.themes;
  const data = readShardJson("themes");
  const themeDocs = (data.themes || []).map((t) => ({
    ...t,
    id: t.slug,
    familyText: [...(t.paletteFamilies || []), t.primaryFamily || "", t.surfaceFamily || "", t.destructiveFamily || ""].filter(Boolean).join(" "),
    keywords: t.keywords || getBilingualTagsForText(`${t.name} ${(t.styleCategories || t.categories || []).join(" ")} ${(t.paletteFamilies || []).join(" ")} ${t.surfaceFamily || ""} ${t.vibe || ""} ${(t.best_for || []).join(" ")} ${(t.tags || []).join(" ")}`)
  }));
  const themeIndex = new HybridIndex(themeDocs, [
    { key: "name", weight: 5.5 },
    { key: "slug", weight: 5.2 },
    { key: "styleCategories", weight: 3.8 },
    { key: "categories", weight: 2.2 },
    { key: "familyText", weight: 3.8 },
    { key: "tags", weight: 3.0 },
    { key: "keywords", weight: 2.6 },
    { key: "best_for", weight: 3.2 },
    { key: "vibe", weight: 2.2 }
  ]);
  cache.themes = { data, themeIndex, loadMs: shardLoadMs.themes, subIndexes: {} };
  return cache.themes;
}

export function loadAssetsShard() {
  if (isShardFresh("assets")) return cache.assets;
  cache.assets = { data: readShardJson("assets"), loadMs: shardLoadMs.assets, subIndexes: {} };
  return cache.assets;
}

export function loadTemplatesShard() {
  if (isShardFresh("templates")) return cache.templates;
  cache.templates = { data: readShardJson("templates"), loadMs: shardLoadMs.templates, subIndexes: {} };
  return cache.templates;
}

export function loadRecipesShard() {
  if (cache.recipes) return cache.recipes;
  const data = readShardJson("recipes");
  const recipeDocs = Object.values(data.recipes || {}).map((r) => ({
    ...r,
    bodyText: `${r.summary || ""} ${(r.code || "").slice(0, 2200)}`
  }));
  const recipeIndex = new HybridIndex(recipeDocs, [
    { key: "name", weight: 5.5 },
    { key: "category", weight: 3.5 },
    { key: "tags", weight: 4.0 },
    { key: "summary", weight: 2.5 },
    { key: "bodyText", weight: 1.0 }
  ]);
  cache.recipes = { data, recipeIndex, loadMs: shardLoadMs.recipes };
  return cache.recipes;
}

export function loadSourcesShard() {
  if (cache.sources) return cache.sources;
  cache.sources = { data: readShardJson("sources"), loadMs: shardLoadMs.sources };
  return cache.sources;
}

export function loadComponentIndexShard() {
  if (cache["comp-index"]) return cache["comp-index"];
  const data = readShardJson("comp-index");
  const catalog = data.catalog || [];
  const docs = catalog.map((c) => {
    const primarySymbol = derivePrimarySymbol(c);
    const secondarySymbols = (c.symbols || []).filter((s) => s !== primarySymbol);
    return {
      ...c,
      primarySymbol,
      symbolText: secondarySymbols.join(" "),
      propText: (c.props || []).join(" "),
      hookDepText: `${(c.hooks || []).join(" ")} ${(c.deps || []).join(" ")}`,
      tagText: (c.tags || []).join(" "),
      aliasText: (c.aliases || []).join(" "),
      traitText: `${(c.aria || []).join(" ")} ${(c.events || []).join(" ")}`
    };
  });
  const componentIndex = new HybridIndex(docs, [
    { key: "name", weight: 6.2 },
    { key: "rawName", weight: 6.4 },
    { key: "slug", weight: 5.8 },
    { key: "primarySymbol", weight: 6.0 },
    { key: "category", weight: 5.6 },
    { key: "id", weight: 4.8 },
    { key: "aliasText", weight: 4.2 },
    { key: "tagText", weight: 4.0 },
    { key: "keywords", weight: 3.0 },
    { key: "propText", weight: 3.4 },
    { key: "hookDepText", weight: 2.8 },
    { key: "group", weight: 2.6 },
    { key: "symbolText", weight: 1.4 },
    { key: "traitText", weight: 1.6 }
  ]);
  cache["comp-index"] = { data, componentIndex, loadMs: shardLoadMs["comp-index"] };
  return cache["comp-index"];
}

export function loadComponentGroupShard(shardKey) {
  if (!COMPONENT_GROUP_SHARDS.includes(shardKey)) {
    throw new Error(`Unknown component group shard: ${shardKey}`);
  }
  const existingPos = compShardLru.indexOf(shardKey);
  if (cache[shardKey]) {
    if (existingPos !== -1) {
      compShardLru.splice(existingPos, 1);
      compShardLru.push(shardKey);
    }
    return cache[shardKey];
  }
  while (compShardLru.length >= MAX_RESIDENT_COMP_SHARDS) {
    const victim = compShardLru.shift();
    if (victim && cache[victim]) {
      cache[victim] = null;
      compShardEvictions++;
    }
  }
  cache[shardKey] = { data: readShardJson(shardKey), loadMs: shardLoadMs[shardKey] };
  compShardLru.push(shardKey);
  return cache[shardKey];
}

export function getLogoSvgFile(name) {
  const safe = path.basename(String(name || ""));
  if (!safe.endsWith(".svg")) return null;
  const full = path.resolve(LOGO_SVG_DIR, safe);
  if (!full.startsWith(LOGO_SVG_DIR) || !fs.existsSync(full)) return null;
  return { key: `logos/${safe}`, content: fs.readFileSync(full, "utf8") };
}

export function getVirtualDirectory({ includeComponents = true, includeTemplates = false } = {}) {
  let out = { ...(loadManifest().data.virtualFileDirectory || {}) };
  if (includeComponents) {
    out = { ...out, ...(loadComponentIndexShard().data.virtualFileDirectory || {}) };
  }
  if (includeTemplates) {
    out = { ...out, ...(loadTemplatesShard().data.virtualFileDirectory || {}) };
  }
  return out;
}

export function getVirtualFile(filePath) {
  const fp = String(filePath || "").replace(/^\/+/, "");
  if (fp.toLowerCase().startsWith("logos/")) {
    return getLogoSvgFile(fp.slice(6));
  }
  if (fp.toLowerCase().startsWith("templates/")) {
    const tData = loadTemplatesShard().data;
    const tKey = tData.files[fp] ? fp : Object.keys(tData.files).find((k) => k.toLowerCase() === fp.toLowerCase());
    if (tKey) return { key: tKey, content: tData.files[tKey] };
    return null;
  }

  const baseDir = loadManifest().data.virtualFileDirectory || {};
  const baseKey = baseDir[fp] ? fp : Object.keys(baseDir).find((k) => k.toLowerCase() === fp.toLowerCase());
  if (baseKey) {
    const { shard } = baseDir[baseKey];
    if (shard === "docs") return { key: baseKey, content: loadDocsShard().data.virtualDocs[baseKey] || "" };
    if (shard === "sources") return { key: baseKey, content: loadSourcesShard().data.files[baseKey] || "" };
    return null;
  }

  const compDir = loadComponentIndexShard().data.virtualFileDirectory || {};
  const compKey = compDir[fp] ? fp : Object.keys(compDir).find((k) => k.toLowerCase() === fp.toLowerCase());
  if (!compKey) return null;
  const { shard } = compDir[compKey];
  if (COMPONENT_GROUP_SHARDS.includes(shard)) {
    return { key: compKey, content: loadComponentGroupShard(shard).data.files[compKey] || "" };
  }
  return null;
}

export function loadStudioHtml() {
  const envPath = process.env.FRONTEND_TASTE_HUB_HTML || process.env.FRONTEND_TASTE_STUDIO_HTML;
  if (envPath && fs.existsSync(envPath)) return fs.readFileSync(envPath, "utf8");
  if (fs.existsSync(DEFAULT_HUB_HTML)) return fs.readFileSync(DEFAULT_HUB_HTML, "utf8");
  if (fs.existsSync(DEFAULT_STUDIO_HTML)) return fs.readFileSync(DEFAULT_STUDIO_HTML, "utf8");
  return null;
}

export function getShardStats() {
  return {
    loadedShards: Object.entries(cache).filter(([, v]) => Boolean(v)).map(([k]) => k),
    residentCompShards: [...compShardLru],
    compShardLruMax: MAX_RESIDENT_COMP_SHARDS,
    compShardEvictions,
    loadMsByShard: { ...shardLoadMs }
  };
}
