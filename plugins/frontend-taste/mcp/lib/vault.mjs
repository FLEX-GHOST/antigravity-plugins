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
  themes: "shard-themes.br",
  assets: "shard-assets.br",
  recipes: "shard-recipes.br",
  sources: "shard-sources.br",
  components: "shard-components.br"
};

const cache = {
  manifest: null,
  docs: null,
  themes: null,
  assets: null,
  recipes: null,
  sources: null,
  components: null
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

// Stage-1 lightweight component metadata index lives in manifest.br (ZERO heavy code load until Stage-2!)
export function loadComponentCatalogIndex() {
  const m = loadManifest();
  if (m.componentIndex) return m.componentIndex;
  const catalog = m.data.componentCatalog || [];
  const docs = catalog.map((c) => ({
    ...c,
    symbolText: (c.symbols || []).join(" "),
    traitText: `${(c.aria || []).join(" ")} ${(c.events || []).join(" ")}`
  }));
  m.componentIndex = new HybridIndex(docs, [
    { key: "slug", weight: 6.0 },
    { key: "id", weight: 5.5 },
    { key: "category", weight: 4.5 },
    { key: "group", weight: 3.5 },
    { key: "symbolText", weight: 5.0 },
    { key: "traitText", weight: 2.0 }
  ]);
  return m.componentIndex;
}

// Stage-2 lazy-loaded real component source shard (SimHash-deduplicated & Brotli-11 compressed)
export function loadComponentsShard() {
  if (cache.components) return cache.components;
  cache.components = { data: readShardJson("components"), loadMs: shardLoadMs.components };
  return cache.components;
}

export function getVirtualDirectory() {
  return loadManifest().data.virtualFileDirectory || {};
}

export function getVirtualFile(filePath) {
  const dir = getVirtualDirectory();
  const key = dir[filePath] ? filePath : Object.keys(dir).find((k) => k.toLowerCase() === filePath.toLowerCase());
  if (!key) return null;
  const { shard } = dir[key];
  if (shard === "docs") return { key, content: loadDocsShard().data.virtualDocs[key] || "" };
  if (shard === "sources") return { key, content: loadSourcesShard().data.files[key] || "" };
  if (shard === "components") return { key, content: loadComponentsShard().data.files[key] || "" };
  return null;
}

export function getShardStats() {
  return {
    loadedShards: Object.entries(cache).filter(([, v]) => Boolean(v)).map(([k]) => k),
    loadMsByShard: { ...shardLoadMs }
  };
}
