#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { scoreTheme, findNearDuplicateThemes } from "./theme-quality.mjs";
import { getBilingualTagsForText } from "../mcp/lib/nlp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, "..");
const THEMES_PATH = path.join(PLUGIN_ROOT, "skills", "design-vault-21st", "data", "themes.json");

function parseArgs(argv) {
  const out = { file: null, slug: null, name: null, vibe: "", categories: [], bestFor: [], dryRun: false, allowDup: false, noBuild: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") out.dryRun = true;
    else if (a === "--allow-dup") out.allowDup = true;
    else if (a === "--no-build") out.noBuild = true;
    else if (a === "--slug") out.slug = argv[++i];
    else if (a === "--name") out.name = argv[++i];
    else if (a === "--vibe") out.vibe = argv[++i];
    else if (a === "--categories") out.categories = String(argv[++i] || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    else if (a === "--best-for") out.bestFor = String(argv[++i] || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    else if (!a.startsWith("--") && !out.file) out.file = a;
  }
  return out;
}

function parseCssVarsBlock(block) {
  const vars = {};
  for (const m of String(block || "").matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}\n]+)/gi)) {
    vars[m[1].trim()] = m[2].trim();
  }
  return vars;
}

function parseThemeInput(raw, filePath, opts) {
  if (filePath.endsWith(".css")) {
    const lightBlock = (raw.match(/:root\s*\{([^}]+)\}/i) || [])[1] || "";
    const darkBlock = (raw.match(/\.dark\s*\{([^}]+)\}/i) || [])[1] || "";
    const light = parseCssVarsBlock(lightBlock);
    const dark = parseCssVarsBlock(darkBlock);
    const baseSlug = opts.slug || path.basename(filePath, ".css").toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    return {
      name: opts.name || baseSlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      slug: baseSlug,
      categories: opts.categories.length ? opts.categories : ["modern"],
      vibe: opts.vibe,
      best_for: opts.bestFor,
      tags: [],
      light,
      dark
    };
  }
  const j = JSON.parse(raw);
  if (j.cssVars && (j.cssVars.light || j.cssVars.dark)) {
    const normMap = (m) => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [k.startsWith("--") ? k : `--${k}`, String(v)]));
    const light = { ...normMap(j.cssVars.theme), ...normMap(j.cssVars.light) };
    const dark = { ...normMap(j.cssVars.theme), ...normMap(j.cssVars.dark) };
    return {
      name: opts.name || j.title || j.name,
      slug: opts.slug || String(j.name || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
      categories: opts.categories.length ? opts.categories : (j.categories || ["modern"]),
      vibe: opts.vibe || j.description || "",
      best_for: opts.bestFor,
      tags: j.tags || [],
      light,
      dark
    };
  }
  if (j.light && j.dark) {
    return {
      name: opts.name || j.name,
      slug: opts.slug || j.slug,
      categories: opts.categories.length ? opts.categories : (j.categories || ["modern"]),
      vibe: opts.vibe || j.vibe || "",
      best_for: opts.bestFor.length ? opts.bestFor : (j.best_for || []),
      tags: j.tags || [],
      light: j.light,
      dark: j.dark
    };
  }
  throw new Error("Unsupported theme format. Provide .css (:root/.dark), shadcn registry:theme JSON, or {slug,name,light,dark} JSON.");
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.file) {
    console.error("Usage: node scripts/ingest-theme.mjs <theme.json|theme.css> [--slug s] [--name n] [--categories a,b] [--vibe text] [--dry-run] [--allow-dup] [--no-build]");
    process.exit(1);
  }
  const absFile = path.resolve(opts.file);
  const raw = fs.readFileSync(absFile, "utf8").replace(/^\uFEFF/, "");
  const candidate = parseThemeInput(raw, absFile, opts);
  if (!candidate.slug || !candidate.name) throw new Error("Theme requires both slug and name.");
  if (!Object.keys(candidate.light).length || !Object.keys(candidate.dark).length) {
    throw new Error("Theme must define non-empty light and dark CSS variable maps.");
  }

  const vault = JSON.parse(fs.readFileSync(THEMES_PATH, "utf8"));
  const existing = vault.themes || [];
  const quality = scoreTheme(candidate);
  const dups = findNearDuplicateThemes(candidate, existing, 0.022);
  const keywords = getBilingualTagsForText(`${candidate.name} ${candidate.slug} ${candidate.categories.join(" ")} ${candidate.vibe} ${(candidate.best_for || []).join(" ")}`);
  candidate.tags = [...new Set([...(candidate.tags || []), ...candidate.categories, quality.polarity === "dark-signature" ? "dark" : "light"])];
  candidate.keywords = keywords;

  const report = {
    slug: candidate.slug,
    name: candidate.name,
    polarity: quality.polarity,
    qualityScore: quality.qualityScore,
    completeness: quality.completeness,
    contrastSummary: quality.contrastSummary,
    nearDuplicates: dups.slice(0, 5),
    dryRun: opts.dryRun
  };

  if (dups.length && !opts.allowDup) {
    console.error(JSON.stringify({ ok: false, error: "Duplicate or near-duplicate theme detected (use --allow-dup to override).", ...report }, null, 2));
    process.exit(2);
  }
  if (quality.qualityScore < 55) {
    console.error(JSON.stringify({ ok: false, error: "Theme failed minimum quality/contrast threshold (<55/100).", ...report }, null, 2));
    process.exit(3);
  }

  if (!opts.dryRun) {
    const idx = existing.findIndex((t) => t.slug === candidate.slug);
    if (idx >= 0) existing[idx] = candidate;
    else existing.push(candidate);
    vault.themes = existing;
    fs.writeFileSync(THEMES_PATH, `${JSON.stringify(vault, null, 2)}\n`);
    if (!opts.noBuild) {
      execFileSync(process.execPath, [path.join(__dirname, "build-vault.mjs"), "--themes-only", "--sync-meta"], { stdio: "inherit" });
    }
  }

  console.log(JSON.stringify({ ok: true, totalThemes: existing.length, ...report }, null, 2));
}

main();
