import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { HybridIndex } from "./search.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VAULT_DIR = path.resolve(__dirname, "../vault");

export const COMPONENT_GROUP_SHARDS = [
  "comp-layout",
  "comp-forms",
  "comp-feedback",
  "comp-data",
  "comp-commerce",
  "comp-effects"
];

// Memory-bounded LRU budget for heavy component code shards (@zbsearch/sharded pattern: keeps RSS lean!)
const MAX_RESIDENT_COMP_SHARDS = 2;

const SHARD_FILES = {
  manifest: "manifest.br",
  docs: "shard-docs.br",
  themes: "shard-themes.br",
  assets: "shard-assets.br",
  recipes: "shard-recipes.br",
  sources: "shard-sources.br",
  "comp-index": "shard-comp-index.br",
  "comp-layout": "shard-comp-layout.br",
  "comp-forms": "shard-comp-forms.br",
  "comp-feedback": "shard-comp-feedback.br",
  "comp-data": "shard-comp-data.br",
  "comp-commerce": "shard-comp-commerce.br",
  "comp-effects": "shard-comp-effects.br"
};

const cache = Object.fromEntries(Object.keys(SHARD_FILES).map((k) => [k, null]));
const compShardLru = [];
const shardLoadMs = {};
let compShardEvictions = 0;

function readShardJson(key) {
  if (!SHARD_FILES[key]) throw new Error(`Unknown vault shard: ${key}`);
  const t0 = Date.now();
  const fp = path.join(VAULT_DIR, SHARD_FILES[key]);
  const raw = zlib.brotliDecompressSync(fs.readFileSync(fp)).toString("utf8");
  const parsed = JSON.parse(raw);
  shardLoadMs[key] = Date.now() - t0;
  return parsed;
}

export function loadManifest() {
  if (cache.manifest) return cache.manifest;
  const data = readShardJson("manifest");
  const topicIndex = new HybridIndex(data.topics, [
    { key: "id", weight: 4.5 },
    { key: "title", weight: 4.0 },
    { key: "aliases", weight: 4.5 },
    { key: "tags", weight: 3.0 },
    { key: "summary", weight: 1.5 }
  ]);
  cache.manifest = { data, topicIndex, loadMs: shardLoadMs.manifest };
  return cache.manifest;
}

export function loadDocsShard() {
  if (cache.docs) return cache.docs;
  const data = readShardJson("docs");
  const chunkIndex = new HybridIndex(data.chunks, [
    { key: "heading", weight: 4.0 },
    { key: "breadcrumb", weight: 2.5 },
    { key: "symbols", weight: 5.0 },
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
    searchText: `${t.name} ${t.slug} ${(t.categories || []).join(" ")} ${t.vibe || ""} ${(t.best_for || []).join(" ")} ${(t.tags || []).join(" ")}`
  }));
  const themeIndex = new HybridIndex(themeDocs, [
    { key: "name", weight: 5.0 },
    { key: "slug", weight: 5.0 },
    { key: "categories", weight: 4.0 },
    { key: "tags", weight: 3.5 },
    { key: "best_for", weight: 3.0 },
    { key: "vibe", weight: 2.0 }
  ]);
  cache.themes = { data, themeIndex, loadMs: shardLoadMs.themes };
  return cache.themes;
}

export function loadAssetsShard() {
  if (cache.assets) return cache.assets;
  cache.assets = { data: readShardJson("assets"), loadMs: shardLoadMs.assets };
  return cache.assets;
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

// Stage-1 lightweight Structured Component Contract index (shard-comp-index.br: ZERO heavy code shards loaded!)
export function loadComponentIndexShard() {
  if (cache["comp-index"]) return cache["comp-index"];
  const data = readShardJson("comp-index");
  const catalog = data.catalog || [];
  const docs = catalog.map((c) => ({
    ...c,
    symbolText: (c.symbols || []).join(" "),
    propText: (c.props || []).join(" "),
    hookDepText: `${(c.hooks || []).join(" ")} ${(c.deps || []).join(" ")}`,
    tagText: (c.tags || []).join(" "),
    traitText: `${(c.aria || []).join(" ")} ${(c.events || []).join(" ")}`
  }));
  const componentIndex = new HybridIndex(docs, [
    { key: "name", weight: 6.0 },
    { key: "slug", weight: 5.5 },
    { key: "id", weight: 5.0 },
    { key: "symbolText", weight: 5.2 },
    { key: "category", weight: 4.8 },
    { key: "tagText", weight: 4.2 },
    { key: "propText", weight: 3.6 },
    { key: "hookDepText", weight: 3.0 },
    { key: "group", weight: 2.8 },
    { key: "traitText", weight: 1.8 }
  ]);
  cache["comp-index"] = { data, componentIndex, loadMs: shardLoadMs["comp-index"] };
  return cache["comp-index"];
}

// Stage-2 lazy-loaded partitioned component code shard with 2-slot LRU eviction!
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

export function getVirtualDirectory({ includeComponents = true } = {}) {
  const base = loadManifest().data.virtualFileDirectory || {};
  if (!includeComponents) return base;
  const compDir = loadComponentIndexShard().data.virtualFileDirectory || {};
  return { ...base, ...compDir };
}

export function getVirtualFile(filePath) {
  const baseDir = loadManifest().data.virtualFileDirectory || {};
  const baseKey = baseDir[filePath] ? filePath : Object.keys(baseDir).find((k) => k.toLowerCase() === filePath.toLowerCase());
  if (baseKey) {
    const { shard } = baseDir[baseKey];
    if (shard === "docs") return { key: baseKey, content: loadDocsShard().data.virtualDocs[baseKey] || "" };
    if (shard === "sources") return { key: baseKey, content: loadSourcesShard().data.files[baseKey] || "" };
    return null;
  }

  const compDir = loadComponentIndexShard().data.virtualFileDirectory || {};
  const compKey = compDir[filePath] ? filePath : Object.keys(compDir).find((k) => k.toLowerCase() === filePath.toLowerCase());
  if (!compKey) return null;
  const { shard } = compDir[compKey];
  if (COMPONENT_GROUP_SHARDS.includes(shard)) {
    return { key: compKey, content: loadComponentGroupShard(shard).data.files[compKey] || "" };
  }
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
