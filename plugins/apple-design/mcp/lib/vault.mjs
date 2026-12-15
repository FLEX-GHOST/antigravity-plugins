import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { HybridIndex } from "./search.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VAULT_DIR = path.resolve(__dirname, "../vault");

const SHARD_FILES = {
  manifest: "manifest.br",
  docs: "shard-docs.br",
  recipes: "shard-recipes.br",
  shaders: "shard-shaders-air.br",
  assets: "shard-assets.br",
  sources: "shard-sources.br",
  classes: "shard-classes.br"
};

const cache = {
  manifest: null,
  docs: null,
  recipes: null,
  shaders: null,
  assets: null,
  sources: null,
  classes: null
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
  const recipeDocs = Object.values(data.recipes).map((r) => ({
    ...r,
    bodyText: typeof r.data === "string" ? r.data : JSON.stringify(r.data).slice(0, 2400)
  }));
  const recipeIndex = new HybridIndex(recipeDocs, [
    { key: "name", weight: 6.0 },
    { key: "category", weight: 3.0 },
    { key: "sourceFile", weight: 2.0 },
    { key: "bodyText", weight: 1.0 }
  ]);
  cache.recipes = { data, recipeIndex, loadMs: shardLoadMs.recipes };
  return cache.recipes;
}

export function loadShadersShard() {
  if (cache.shaders) return cache.shaders;
  const data = readShardJson("shaders");
  const shaderIndex = new HybridIndex(data.shaders, [
    { key: "id", weight: 5.0 },
    { key: "title", weight: 4.0 },
    { key: "tags", weight: 4.0 },
    { key: "platform", weight: 3.0 },
    { key: "code", weight: 0.7 }
  ]);
  cache.shaders = { data, shaderIndex, loadMs: shardLoadMs.shaders };
  return cache.shaders;
}

export function loadAssetsShard() {
  if (cache.assets) return cache.assets;
  cache.assets = { data: readShardJson("assets"), loadMs: shardLoadMs.assets };
  return cache.assets;
}

export function loadSourcesShard() {
  if (cache.sources) return cache.sources;
  cache.sources = { data: readShardJson("sources"), loadMs: shardLoadMs.sources };
  return cache.sources;
}

export function loadClassesShard() {
  if (cache.classes) return cache.classes;
  cache.classes = { data: readShardJson("classes"), loadMs: shardLoadMs.classes };
  return cache.classes;
}

export function getVirtualDirectory() {
  return loadManifest().data.virtualFileDirectory || {};
}

export function getVirtualFile(filePath) {
  const dir = getVirtualDirectory();
  const key = dir[filePath] ? filePath : Object.keys(dir).find((k) => k.toLowerCase() === filePath.toLowerCase());
  if (!key) return null;
  const { shard } = dir[key];
  if (shard === "docs") return { key, content: loadDocsShard().data.virtualDocs[key] };
  if (shard === "shaders") {
    const sh = loadShadersShard().data;
    if (sh.airFiles?.[key]) return { key, content: sh.airFiles[key] };
    const found = (sh.shaders || []).find((s) => s.file === key);
    return found ? { key, content: found.code } : null;
  }
  if (shard === "assets") {
    const name = key.replace(/^weather-svg\//, "").replace(/\.svg$/, "");
    return { key, content: loadAssetsShard().data.assets?.weatherSvgs?.[name] || "" };
  }
  if (shard === "sources") return { key, content: loadSourcesShard().data.files?.[key] || "" };
  return null;
}

export function getShardStats() {
  return {
    loadedShards: Object.entries(cache).filter(([, v]) => Boolean(v)).map(([k]) => k),
    loadMsByShard: { ...shardLoadMs }
  };
}
