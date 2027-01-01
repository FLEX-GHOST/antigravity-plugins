#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportFrontendTokens } from "../mcp/lib/token-exporter.mjs";
import { loadThemesShard } from "../mcp/lib/vault.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, "..");
const outIdx = process.argv.indexOf("--out");
const OUT_DIR = path.resolve(outIdx >= 0 ? process.argv[outIdx + 1] : path.join(PLUGIN_ROOT, "registry", "r"));
const HOMEPAGE = "https://github.com/FLEX-GHOST/antigravity-plugins";

function main() {
  const { data } = loadThemesShard();
  const themes = [...(data.themes || [])].sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const items = [];
  for (const t of themes) {
    const res = exportFrontendTokens({ theme: t.slug, format: "shadcn-registry" });
    if (res.error) continue;
    const obj = JSON.parse(res.code);
    fs.writeFileSync(path.join(OUT_DIR, `${t.slug}.json`), `${JSON.stringify(obj, null, 2)}\n`);
    items.push({
      name: obj.name,
      type: obj.type,
      title: obj.title,
      description: obj.description,
      categories: obj.categories
    });
  }
  const index = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "frontend-taste",
    homepage: HOMEPAGE,
    items
  };
  fs.writeFileSync(path.join(OUT_DIR, "registry.json"), `${JSON.stringify(index, null, 2)}\n`);
  console.log(JSON.stringify({ ok: true, outDir: OUT_DIR, exportedThemes: items.length }, null, 2));
}

main();
