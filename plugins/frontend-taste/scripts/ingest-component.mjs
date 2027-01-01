#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { derivePrimarySymbol } from "../mcp/lib/vault.mjs";
import { scoreComponent } from "./theme-quality.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, "..");
const STAGING_DIR = path.join(PLUGIN_ROOT, "vault-sources", "components");

const GROUP_MAP = {
  layout: ["layout", "grid", "bento", "bento-grid", "tabs", "sidebar", "navbar", "navigation", "header", "footer", "card", "folder", "divider", "separator", "accordion", "panel"],
  forms: ["form", "input", "button", "select", "checkbox", "radio", "switch", "toggle", "slider", "upload", "dropzone", "otp", "password", "calendar", "date-picker", "textarea", "combobox"],
  feedback: ["alert", "toast", "notification", "modal", "dialog", "drawer", "sheet", "popover", "tooltip", "loader", "spinner", "skeleton", "progress", "badge", "banner", "stepper"],
  data: ["table", "datagrid", "chart", "graph", "kpi", "metric", "analytics", "timeline", "tree", "list", "feed", "log", "heatmap", "gauge", "dashboard"],
  commerce: ["pricing", "checkout", "cart", "receipt", "invoice", "product", "payment", "credit-card", "wallet", "store", "ecommerce", "order"],
  effects: ["shader", "webgl", "three", "3d", "particle", "aurora", "background", "cursor", "marquee", "parallax", "scroll", "text-effect", "animation", "glass", "spotlight", "globe"]
};

function inferGroup(category) {
  const c = String(category || "").toLowerCase();
  for (const [grp, keys] of Object.entries(GROUP_MAP)) {
    if (keys.some((k) => c === k || c.includes(k))) return grp;
  }
  return "layout";
}

function parseArgs(argv) {
  const out = { file: null, cssFile: null, category: null, name: null, tags: [], tier: "catalog", dryRun: false, noBuild: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") out.dryRun = true;
    else if (a === "--no-build") out.noBuild = true;
    else if (a === "--css") out.cssFile = argv[++i];
    else if (a === "--category") out.category = argv[++i];
    else if (a === "--name") out.name = argv[++i];
    else if (a === "--tier") out.tier = argv[++i];
    else if (a === "--tags") out.tags = String(argv[++i] || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    else if (!a.startsWith("--") && !out.file) out.file = a;
  }
  return out;
}

function extractContract(code) {
  const symbols = [...new Set([
    ...[...code.matchAll(/export\s+(?:default\s+)?(?:function|const|class)\s+([A-Z][A-Za-z0-9_]*)/g)].map((m) => m[1]),
    ...[...code.matchAll(/export\s*\{([^}]+)\}/g)].flatMap((m) => m[1].split(",").map((s) => s.trim().split(/\s+as\s+/).pop().trim()).filter((s) => /^[A-Z][A-Za-z0-9_]*$/.test(s)))
  ])];
  const props = [...new Set([...code.matchAll(/(?:interface|type)\s+\w*Props\b[^{]*\{([^}]+)\}/gs)].flatMap((m) => [...m[1].matchAll(/(?:^|[{;\n])\s*([a-zA-Z_][a-zA-Z0-9_]*)\??\s*:/g)].map((pm) => pm[1])))].slice(0, 20);
  const hooks = [...new Set([...code.matchAll(/\b(use[A-Z][A-Za-z0-9_]*)\s*\(/g)].map((m) => m[1]))];
  const aria = [...new Set([...code.matchAll(/\b(aria-[a-z-]+|role)\s*=/gi)].map((m) => m[1].toLowerCase()))];
  const events = [...new Set([...code.matchAll(/\b(on[A-Z][A-Za-z0-9_]*)\s*=/g)].map((m) => m[1]))].slice(0, 12);
  const imports = [...code.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
  const deps = [];
  if (imports.some((i) => /framer-motion|motion\/react/.test(i))) deps.push("motion/react");
  if (imports.some((i) => /^three|@react-three/.test(i))) deps.push("webgl/three");
  if (imports.some((i) => /^gsap/.test(i))) deps.push("gsap");
  if (imports.some((i) => /^lenis/.test(i))) deps.push("lenis");
  if (imports.some((i) => /^(?:@radix-ui|radix-ui)/.test(i))) deps.push("radix-ui");
  if (imports.some((i) => /^lucide-react/.test(i))) deps.push("lucide-react");
  if (imports.some((i) => /^recharts/.test(i))) deps.push("recharts");
  if (!deps.length) deps.push("zero-dep");
  const commercialTraps = imports.filter((i) => /^(highcharts|@fancyapps\/ui|@tailwindplus\/|prime(?:react|vue|ng)\/(?:11|5|22))/.test(i));
  return { symbols, props, hooks, deps, aria, events, commercialTraps };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.file || !opts.category) {
    console.error("Usage: node scripts/ingest-component.mjs <Component.tsx> --category <cat> [--name Name] [--tags a,b] [--css style.css] [--tier featured|catalog] [--dry-run] [--no-build]");
    process.exit(1);
  }
  const absFile = path.resolve(opts.file);
  const code = fs.readFileSync(absFile, "utf8").replace(/^\uFEFF/, "");
  const css = opts.cssFile ? fs.readFileSync(path.resolve(opts.cssFile), "utf8").replace(/^\uFEFF/, "") : null;
  const ext = path.extname(absFile).toLowerCase().replace(".", "") || "tsx";
  const slug = path.basename(absFile, path.extname(absFile)).toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  const cat = opts.category.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  const id = `${cat}/${slug}`;
  const group = inferGroup(cat);
  const shard = `comp-${group}`;
  const contract = extractContract(code);

  if (contract.commercialTraps.length) {
    console.error(JSON.stringify({ ok: false, error: "Commercial license trap import detected", imports: contract.commercialTraps }));
    process.exit(2);
  }

  const meta = {
    id,
    name: opts.name || contract.symbols[0] || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    slug,
    format: ext === "tsx" || ext === "ts" ? "verbatim-tsx" : "restored-js",
    category: cat,
    group,
    shard,
    tier: opts.tier === "featured" ? "featured" : "catalog",
    bookmarks: 0,
    tags: [...new Set([cat, group, ...opts.tags])],
    file: `components/${cat}/${slug}.${ext}`,
    cssFile: css ? `components/${cat}/${slug}.css` : null,
    bytes: Buffer.byteLength(code, "utf8"),
    lines: code.split("\n").length,
    symbols: contract.symbols,
    props: contract.props,
    hooks: contract.hooks,
    deps: contract.deps,
    aria: contract.aria,
    events: contract.events,
    hasA11y: contract.aria.length > 0,
    sha256: crypto.createHash("sha256").update(code).digest("hex")
  };
  meta.primarySymbol = derivePrimarySymbol(meta);
  meta.qualityScore = scoreComponent(meta);

  if (!opts.dryRun) {
    fs.mkdirSync(STAGING_DIR, { recursive: true });
    const outPath = path.join(STAGING_DIR, `${cat}__${slug}.json`);
    fs.writeFileSync(outPath, `${JSON.stringify({ meta, code, css }, null, 2)}\n`);
    if (!opts.noBuild) {
      execFileSync(process.execPath, [path.join(__dirname, "build-vault.mjs"), "--sync-meta"], { stdio: "inherit" });
    }
  }

  console.log(JSON.stringify({ ok: true, dryRun: opts.dryRun, meta }, null, 2));
}

main();
