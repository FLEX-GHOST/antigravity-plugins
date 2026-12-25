import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { HybridIndex } from "./search.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VAULT_DIR = path.resolve(__dirname, "../vault");

const SHARD_FILES = {
  manifest: "manifest.br",
  apiSchema: "shard-api-schema.br",
  docs: "shard-docs.br",
  recipes: "shard-recipes.br",
  specs: "shard-specs.br",
  sources: "shard-sources.br"
};

const cache = {
  manifest: null,
  apiSchema: null,
  docs: null,
  recipes: null,
  specs: null,
  sources: null
};

const shardLoadMs = {};

function readShardJson(key) {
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

export function loadApiSchemaShard() {
  if (cache.apiSchema) return cache.apiSchema;
  const data = readShardJson("apiSchema");
  const methodList = Object.values(data.methods || {});
  const typeList = Object.values(data.types || {});
  const methodIndex = new HybridIndex(methodList, [
    { key: "name", weight: 6.5 },
    { key: "section", weight: 2.5 },
    { key: "description", weight: 1.5 },
    { key: "paramNames", weight: 3.5 }
  ]);
  const typeIndex = new HybridIndex(typeList, [
    { key: "name", weight: 6.5 },
    { key: "section", weight: 2.5 },
    { key: "description", weight: 1.5 },
    { key: "fieldNames", weight: 3.5 }
  ]);
  cache.apiSchema = { data, methodIndex, typeIndex, loadMs: shardLoadMs.apiSchema };
  return cache.apiSchema;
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

export function loadRecipesShard() {
  if (cache.recipes) return cache.recipes;
  const data = readShardJson("recipes");
  const recipeDocs = Object.values(data.recipes || {}).map((r) => ({
    ...r,
    bodyText: `${r.summary || ""} ${r.code || ""} ${r.notes || ""}`.slice(0, 3200)
  }));
  const recipeIndex = new HybridIndex(recipeDocs, [
    { key: "name", weight: 6.0 },
    { key: "title", weight: 4.5 },
    { key: "category", weight: 3.5 },
    { key: "tags", weight: 4.0 },
    { key: "languages", weight: 2.5 },
    { key: "bodyText", weight: 1.0 }
  ]);
  cache.recipes = { data, recipeIndex, loadMs: shardLoadMs.recipes };
  return cache.recipes;
}

export function loadSpecsShard() {
  if (cache.specs) return cache.specs;
  cache.specs = { data: readShardJson("specs"), loadMs: shardLoadMs.specs };
  return cache.specs;
}

export function loadSourcesShard() {
  if (cache.sources) return cache.sources;
  cache.sources = { data: readShardJson("sources"), loadMs: shardLoadMs.sources };
  return cache.sources;
}

export function getVirtualDirectory() {
  return loadManifest().data.virtualFileDirectory || {};
}

export function getVirtualFile(filePath) {
  const dir = getVirtualDirectory();
  const key = dir[filePath]
    ? filePath
    : Object.keys(dir).find((k) => k.toLowerCase() === filePath.toLowerCase());
  if (!key) return null;
  const { shard } = dir[key];
  if (shard === "docs") return { key, content: loadDocsShard().data.virtualDocs?.[key] || "" };
  if (shard === "sources") return { key, content: loadSourcesShard().data.files?.[key] || "" };
  if (shard === "recipes") {
    const rec = Object.values(loadRecipesShard().data.recipes || {}).find((r) => r.virtualFile === key);
    return rec ? { key, content: rec.code || JSON.stringify(rec, null, 2) } : null;
  }
  return null;
}

export function getShardStats() {
  return {
    loadedShards: Object.entries(cache).filter(([, v]) => Boolean(v)).map(([k]) => k),
    loadMsByShard: { ...shardLoadMs }
  };
}
