#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const VAULT = path.join(ROOT, "mcp", "vault");

const readShard = (f) => JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(path.join(VAULT, f))).toString("utf8"));

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === ".git" || e.name === "__pycache__" || e.name === "node_modules") continue;
    const fp = path.join(dir, e.name);
    if (e.isDirectory()) walk(fp, out);
    else out.push(path.relative(ROOT, fp).replace(/\\/g, "/"));
  }
  return out;
}

const isInfraIgnored = (rel) =>
  rel.startsWith("mcp/") ||
  rel.startsWith("scripts/") ||
  rel.startsWith("vault-sources/") ||
  /^(plugin\.json|mcp_config\.json|README\.md|assets\/logo\.svg|rules\/AGENTS\.md)$/.test(rel) ||
  /\/(LICENSE|CITATION\.cff|THIRD_PARTY_NOTICES\.md|package\.json|package-lock\.json|requirements\.txt|\.gitignore|manifest\.json|config\.json|VERSION|evals\.json|metadata\.json|docs-library\.json|types\.d\.ts)$/.test(rel) ||
  /\/(tests|fixtures|__tests__|evals)\//.test(rel) ||
  /^skills\/deslop\/references\/absorbed\/executing-plans\/scripts\/task-(start|done)$/.test(rel) ||
  /^skills\/impeccable\/scripts\/(impeccable|command-metadata\.json|modern-screenshot\.umd\.js)$/.test(rel) ||
  /\.(ya?ml|txt|sh|cmd|gz|cff)$/i.test(rel);

const isVendorBundle = (rel) =>
  /^showcase\/sites\/weatherly-glass\/assets\/.+\.js$/.test(rel) ||
  /^showcase\/sites\/zenith-saas\/_next\/static\/chunks\/.+\.js$/.test(rel);

const isDerivedGallery = (rel) =>
  rel === "skills/logo-design/assets/library/gallery.html" ||
  rel === "skills/design-taste-frontend/assets/icons/demo.html";

function main() {
  const docs = readShard("shard-docs.br");
  const sources = readShard("shard-sources.br");
  const templates = readShard("shard-templates.br");
  const assets = readShard("shard-assets.br");

  const docSet = new Set(Object.keys(docs.virtualDocs || {}).map((k) => k.replace(/^docs\//, "skills/")));
  const srcSet = new Set(Object.keys(sources.files || {}).map((k) => k.replace(/^scripts\//, "skills/")));
  const tplSet = new Set(Object.keys(templates.files || {}));
  const fontSet = new Set((assets.localFonts || []).map((f) => f.file));
  const mediaSet = new Set((assets.mediaAssets || []).map((m) => m.file));
  const logoSet = new Set((assets.logos || []).map((l) => `skills/logo-design/assets/library/svg/${l.file || `${l.brand}.svg`}`));

  const diskFiles = walk(ROOT);
  const accounted = { docs: 0, sources: 0, templates: 0, fonts: 0, media: 0, logos: 0, structuredData: 0, vendorBundles: 0, derivedGalleries: 0, infra: 0 };
  const orphans = [];

  for (const rel of diskFiles) {
    if (isInfraIgnored(rel)) { accounted.infra++; continue; }
    if (docSet.has(rel)) { accounted.docs++; continue; }
    if (srcSet.has(rel)) { accounted.sources++; continue; }
    if (fontSet.has(rel)) { accounted.fonts++; continue; }
    if (mediaSet.has(rel)) { accounted.media++; continue; }
    if (logoSet.has(rel)) { accounted.logos++; continue; }
    const asTpl =
      rel.startsWith("showcase/scripts/") && tplSet.has(`templates/showcase-scripts/${path.basename(rel)}`) ||
      rel.startsWith("showcase/styles/") && tplSet.has(`templates/showcase-styles/${path.basename(rel)}`) ||
      rel.startsWith("showcase/") && tplSet.has(`templates/${rel}`) ||
      rel.startsWith("skills/unslop/examples/") && tplSet.has(`templates/unslop-examples/${path.basename(rel)}`) ||
      rel.startsWith("skills/shadcn/assets/showcase/") && tplSet.has(`templates/shadcn-showcase/${path.basename(rel)}`) ||
      rel.startsWith("skills/canvas-and-generative-art/references/algorithmic-art/templates/") && tplSet.has(`templates/algorithmic-art/${path.basename(rel)}`) ||
      rel.startsWith("skills/svg-diagram/gallery/") && tplSet.has(`templates/svg-gallery/${path.basename(rel)}`) ||
      rel === "skills/svg-diagram/assets/house-style.svg" && tplSet.has("templates/svg-gallery/house-style.svg") ||
      rel.startsWith("skills/design-taste-frontend/assets/icons/") && tplSet.has(`templates/dt-icons/${rel.slice("skills/design-taste-frontend/assets/icons/".length)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/components/") && tplSet.has(`templates/fx/${rel.slice("skills/design-taste-frontend/assets/components/".length)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/effects/") && tplSet.has(`templates/effects/${rel.slice("skills/design-taste-frontend/assets/effects/".length)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/objects/") && tplSet.has(`templates/objects3d/${rel.slice("skills/design-taste-frontend/assets/objects/".length)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/backgrounds/") && tplSet.has(`templates/backgrounds/${path.basename(rel)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/scenes/") && tplSet.has(`templates/scenes/${rel.slice("skills/design-taste-frontend/assets/scenes/".length)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/moments/") && tplSet.has(`templates/moments/${rel.slice("skills/design-taste-frontend/assets/moments/".length)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/ui/") && tplSet.has(`templates/ui/${rel.slice("skills/design-taste-frontend/assets/ui/".length)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/motion/") && tplSet.has(`templates/motion/${rel.slice("skills/design-taste-frontend/assets/motion/".length)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/layout/") && (tplSet.has(`templates/layout/${rel.slice("skills/design-taste-frontend/assets/layout/".length)}`) || tplSet.has(`templates/heroes/${path.basename(rel)}`)) ||
      /^skills\/design-taste-frontend\/assets\/(starter\.html|system\.css|system\.js)$/.test(rel) && tplSet.has(`templates/dt-system/${path.basename(rel)}`) ||
      rel.startsWith("skills/design-taste-frontend/assets/diagrams/") && tplSet.has(`templates/diagrams/${path.basename(rel)}`) ||
      rel === "skills/design-taste-frontend/assets/photos/photos.json" && tplSet.has("templates/photos/photos.json") ||
      rel.startsWith("skills/design-taste-frontend/library/") && tplSet.has(`templates/dt-library/${path.basename(rel)}`) ||
      rel.startsWith("skills/design-taste-frontend/scripts/") && tplSet.has(`templates/dt-scripts/${path.basename(rel)}`) ||
      rel.startsWith("skills/svg-diagram/references/absorbed/svg-precision-skill/scripts/examples/") && tplSet.has(`templates/svg-precision-examples/${path.basename(rel)}`);
    if (asTpl) { accounted.templates++; continue; }
    if (isVendorBundle(rel)) { accounted.vendorBundles++; continue; }
    if (isDerivedGallery(rel)) { accounted.derivedGalleries++; continue; }
    if (/\.(csv|json)$/i.test(rel) && /(ui-ux-pro-max\/data|design-vault-21st\/data|impeccable\/scripts\/data|logo-design|modern-css-and-media\/assets\/fonts\/29lt|design-taste-frontend\/assets\/(?:diagrams|effects|scenes|moments|backgrounds|layout))/.test(rel)) {
      accounted.structuredData++;
      continue;
    }
    orphans.push(rel);
  }

  console.log(JSON.stringify({
    ok: orphans.length === 0,
    totalDiskFiles: diskFiles.length,
    accounted,
    orphanCount: orphans.length,
    orphansByDir: Object.entries(orphans.reduce((m, f) => {
      const k = f.split("/").slice(0, 3).join("/");
      m[k] = (m[k] || 0) + 1;
      return m;
    }, {})).sort((a, b) => b[1] - a[1]).slice(0, 30),
    sampleOrphans: orphans.slice(0, 25)
  }, null, 2));
  process.exit(orphans.length === 0 ? 0 : 1);
}

main();
