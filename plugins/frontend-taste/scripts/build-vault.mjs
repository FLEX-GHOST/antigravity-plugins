#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { getBilingualTagsForText } from "../mcp/lib/nlp.mjs";
import { derivePrimarySymbol, COMPONENT_GROUP_SHARDS } from "../mcp/lib/vault.mjs";
import { UI_RULE_COUNT, SVG_RULE_COUNT } from "../mcp/lib/auditor.mjs";
import { scoreTheme, enrichComponentFromCode } from "./theme-quality.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, "..");
const VAULT_DIR = path.join(PLUGIN_ROOT, "mcp", "vault");
const THEMES_DISK = path.join(PLUGIN_ROOT, "skills", "design-vault-21st", "data", "themes.json");
const ICONS_DISK = path.join(PLUGIN_ROOT, "skills", "design-vault-21st", "data", "icons-vault.json");
const DT_ROOT = path.join(PLUGIN_ROOT, "skills", "design-taste-frontend");
const SHOWCASE_ROOT = path.join(PLUGIN_ROOT, "showcase");
const SOURCES_DIR = path.join(PLUGIN_ROOT, "vault-sources");
const TARGET_VERSION = "9.6.0";

const ARGS = new Set(process.argv.slice(2));
const FLAG_CHECK = ARGS.has("--check");
const FLAG_SYNC_META = ARGS.has("--sync-meta");
const FLAG_THEMES_ONLY = ARGS.has("--themes-only");
const FLAG_DOCS_ONLY = ARGS.has("--docs-only");
const FLAG_ALLOW_REMOVE = ARGS.has("--allow-remove");
const FLAG_FAST = ARGS.has("--fast");
const QUALITY_ARG = [...ARGS].find((a) => a.startsWith("--quality="));
const BROTLI_QUALITY = QUALITY_ARG ? Math.min(11, Math.max(1, Number(QUALITY_ARG.split("=")[1]))) : (FLAG_FAST ? 5 : 6);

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

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const readJson = (fp) => JSON.parse(fs.readFileSync(fp, "utf8").replace(/^\uFEFF/, ""));

function readShard(key) {
  const fp = path.join(VAULT_DIR, SHARD_FILES[key]);
  if (!fs.existsSync(fp)) return null;
  const brBuf = fs.readFileSync(fp);
  const rawBuf = zlib.brotliDecompressSync(brBuf);
  return { data: JSON.parse(rawBuf.toString("utf8")), rawBuf, brBuf, sha: sha256(brBuf) };
}

function writeShardAtomic(key, obj, prevMeta = null) {
  const fp = path.join(VAULT_DIR, SHARD_FILES[key]);
  const rawBuf = Buffer.from(JSON.stringify(obj), "utf8");
  if (prevMeta && prevMeta.rawBytes === rawBuf.length && fs.existsSync(fp)) {
    const existingBr = fs.readFileSync(fp);
    const existingRaw = zlib.brotliDecompressSync(existingBr);
    if (sha256(existingRaw) === sha256(rawBuf)) {
      return { file: SHARD_FILES[key], rawBytes: rawBuf.length, brBytes: existingBr.length, sha256: sha256(existingBr), skipped: true };
    }
  }
  const brBuf = zlib.brotliCompressSync(rawBuf, {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: BROTLI_QUALITY }
  });
  const tmp = `${fp}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, brBuf);
  fs.renameSync(tmp, fp);
  return { file: SHARD_FILES[key], rawBytes: rawBuf.length, brBytes: brBuf.length, sha256: sha256(brBuf), skipped: false };
}

function assertZeroShrink(label, prevIds, nextIds) {
  if (FLAG_ALLOW_REMOVE) return;
  const nextSet = new Set(nextIds);
  const lost = [...prevIds].filter((id) => !nextSet.has(id));
  if (lost.length > 0) {
    console.error(JSON.stringify({ ok: false, error: `ZERO-SHRINK GUARD BLOCKED: ${label} would lose ${lost.length} item(s). Pass --allow-remove only for intentional deletions.`, sampleLost: lost.slice(0, 20) }, null, 2));
    process.exit(1);
  }
}

function loadDroppedJson(subDir) {
  const dir = path.join(SOURCES_DIR, subDir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => readJson(path.join(dir, f)));
}

function cleanRecipeSummary(summary) {
  return String(summary || "").replace(/\s*```[a-z0-9_-]*\s*$/gi, "").trim();
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === "__pycache__") continue;
    const fp = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(fp, out);
    else out.push(fp);
  }
  return out;
}

function chunkMarkdown(content, docPath, topicId, version) {
  const lines = content.split(/\r?\n/);
  const chunks = [];
  let buf = [];
  let heading = path.basename(docPath, ".md");
  let idx = 0;
  const flush = () => {
    const text = buf.join("\n").trim();
    if (!text) return;
    const syms = [...new Set([...text.matchAll(/`([a-zA-Z0-9_.:@/-]{3,40})`/g)].map((m) => m[1]))].slice(0, 14);
    chunks.push({
      id: `${topicId}:${docPath}#${idx++}`,
      topicId,
      doc: docPath,
      heading,
      breadcrumb: heading,
      source: docPath,
      version,
      platforms: ["web"],
      symbols: syms,
      tokens: Math.ceil(text.length / 3.8),
      snippets: (text.match(/```/g) || []).length / 2 | 0,
      content: text,
      keywords: getBilingualTagsForText(`${heading} ${syms.join(" ")} ${text.slice(0, 400)}`)
    });
    buf = [];
  };
  for (const line of lines) {
    const hm = line.match(/^#{1,3}\s+(.+)/);
    if (hm && buf.length >= 4) {
      flush();
      heading = hm[1].trim();
    } else if (hm && !buf.length) {
      heading = hm[1].trim();
    }
    buf.push(line);
    if (buf.join("\n").length > 2600) flush();
  }
  flush();
  return chunks;
}

function buildTemplatesShard() {
  const files = {};
  const virtualFileDirectory = {};
  const addFile = (vk, content) => {
    files[vk] = content;
    virtualFileDirectory[vk] = { shard: "templates", lines: content.split("\n").length, bytes: Buffer.byteLength(content, "utf8") };
  };

  const fxComponents = [];
  const fxDir = path.join(DT_ROOT, "assets", "components");
  if (fs.existsSync(fxDir)) {
    for (const e of fs.readdirSync(fxDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!e.isDirectory()) continue;
      const d = path.join(fxDir, e.name);
      const htmlP = path.join(d, "component.html");
      const cssP = path.join(d, "component.css");
      const jsP = path.join(d, "component.js");
      const html = fs.existsSync(htmlP) ? fs.readFileSync(htmlP, "utf8") : "";
      const css = fs.existsSync(cssP) ? fs.readFileSync(cssP, "utf8") : "";
      const js = fs.existsSync(jsP) ? fs.readFileSync(jsP, "utf8") : "";
      const fileKeys = [];
      if (html) { const vk = `templates/fx/${e.name}/component.html`; addFile(vk, html); fileKeys.push(vk); }
      if (css) { const vk = `templates/fx/${e.name}/component.css`; addFile(vk, css); fileKeys.push(vk); }
      if (js) { const vk = `templates/fx/${e.name}/component.js`; addFile(vk, js); fileKeys.push(vk); }
      for (const jf of fs.readdirSync(d).filter((f) => f.endsWith(".json")).sort()) {
        const vk = `templates/fx/${e.name}/${jf}`;
        addFile(vk, fs.readFileSync(path.join(d, jf), "utf8"));
        fileKeys.push(vk);
      }
      const title = (html.match(/<title>([^<]+)<\/title>/i) || [])[1] || e.name.replace(/^fx-/, "").replace(/-/g, " ");
      fxComponents.push({
        id: `fx/${e.name}`,
        name: title,
        family: "fx-component",
        files: fileKeys,
        bytes: Buffer.byteLength(html + css + js, "utf8"),
        keywords: getBilingualTagsForText(`${e.name} ${title}`)
      });
    }
    for (const rootF of ["shared.js", "base.css", "index.html", "_lab.html"]) {
      const rp = path.join(fxDir, rootF);
      if (fs.existsSync(rp)) addFile(`templates/fx/${rootF}`, fs.readFileSync(rp, "utf8"));
    }
  }

  const effectsDir = path.join(DT_ROOT, "assets", "effects");
  const effectsJson = readJson(path.join(effectsDir, "index.json"));
  for (const efRoot of ["fx.js", "pick.js", "gallery.html", "lab.html"]) {
    const ep = path.join(effectsDir, efRoot);
    if (fs.existsSync(ep)) addFile(`templates/effects/${efRoot}`, fs.readFileSync(ep, "utf8"));
  }
  const effects = (effectsJson.effects || []).map((ef) => {
    const fileKeys = [];
    const jsSub = path.join(effectsDir, ef.id, "effect.js");
    const metaSub = path.join(effectsDir, ef.id, "meta.json");
    const htmlFlat = path.join(effectsDir, `${ef.id}.html`);
    const jsFlat = path.join(effectsDir, `${ef.id}.js`);
    if (fs.existsSync(jsSub)) { const vk = `templates/effects/${ef.id}/effect.js`; addFile(vk, fs.readFileSync(jsSub, "utf8")); fileKeys.push(vk); }
    if (fs.existsSync(metaSub)) { const vk = `templates/effects/${ef.id}/meta.json`; addFile(vk, fs.readFileSync(metaSub, "utf8")); fileKeys.push(vk); }
    if (fs.existsSync(htmlFlat)) { const vk = `templates/effects/${ef.id}.html`; addFile(vk, fs.readFileSync(htmlFlat, "utf8")); fileKeys.push(vk); }
    if (fs.existsSync(jsFlat)) { const vk = `templates/effects/${ef.id}.js`; addFile(vk, fs.readFileSync(jsFlat, "utf8")); fileKeys.push(vk); }
    return { id: ef.id, name: ef.name, family: ef.family, look: ef.look, bestOn: ef.bestOn, motion: ef.motion, cost: ef.cost, palettes: ef.palettes, params: ef.params, files: fileKeys, keywords: getBilingualTagsForText(`${ef.name} ${ef.family} ${ef.look}`) };
  });

  const scenesDir = path.join(DT_ROOT, "assets", "scenes");
  const scenesJson = readJson(path.join(scenesDir, "index.json"));
  for (const sr of ["lib.js", "print.js", "scenes.css", "scenes.js"]) {
    const sp = path.join(scenesDir, sr);
    if (fs.existsSync(sp)) addFile(`templates/scenes/${sr}`, fs.readFileSync(sp, "utf8"));
  }
  const scenesDemoDir = path.join(scenesDir, "_demo");
  if (fs.existsSync(scenesDemoDir)) {
    for (const fp of walkFiles(scenesDemoDir).filter((f) => /\.(css|html|js)$/i.test(f))) {
      addFile(`templates/scenes/_demo/${path.basename(fp)}`, fs.readFileSync(fp, "utf8"));
    }
  }
  const scenes = (scenesJson.scenes || []).map((sc) => {
    const fileKeys = [];
    const sd = path.join(scenesDir, sc.id);
    if (fs.existsSync(sd)) {
      for (const fp of walkFiles(sd).filter((f) => /\.(html|css|js|json|mjs)$/i.test(f))) {
        const rel = path.relative(scenesDir, fp).replace(/\\/g, "/");
        const vk = `templates/scenes/${rel}`;
        addFile(vk, fs.readFileSync(fp, "utf8"));
        fileKeys.push(vk);
      }
    }
    return {
      id: sc.id, name: sc.name, family: sc.family, look: sc.look, fits: sc.fits, types: sc.types, trigger: sc.trigger, cost: sc.cost, webgl: sc.webgl,
      files: fileKeys,
      keywords: getBilingualTagsForText(`${sc.name} ${sc.family} ${sc.look}`)
    };
  });

  const momentsDir = path.join(DT_ROOT, "assets", "moments");
  const momentsJson = readJson(path.join(momentsDir, "index.json"));
  for (const mr of ["gallery.html", "lib.js", "moments.js"]) {
    const mp = path.join(momentsDir, mr);
    if (fs.existsSync(mp)) addFile(`templates/moments/${mr}`, fs.readFileSync(mp, "utf8"));
  }
  const momentsDemoDir = path.join(momentsDir, "_demo");
  if (fs.existsSync(momentsDemoDir)) {
    for (const fp of walkFiles(momentsDemoDir).filter((f) => /\.(css|html|js)$/i.test(f))) {
      addFile(`templates/moments/_demo/${path.basename(fp)}`, fs.readFileSync(fp, "utf8"));
    }
  }
  const moments = (momentsJson.moments || []).map((mo) => {
    const fileKeys = [];
    const md = path.join(momentsDir, mo.id);
    if (fs.existsSync(md)) {
      for (const fp of walkFiles(md).filter((f) => /\.(html|css|js|json|mjs)$/i.test(f))) {
        const rel = path.relative(momentsDir, fp).replace(/\\/g, "/");
        const vk = `templates/moments/${rel}`;
        addFile(vk, fs.readFileSync(fp, "utf8"));
        fileKeys.push(vk);
      }
    }
    return {
      id: mo.id, name: mo.name, kind: mo.kind, fits: mo.fits, trigger: mo.trigger, cost: mo.cost, webgl: mo.webgl, look: mo.look,
      files: fileKeys,
      keywords: getBilingualTagsForText(`${mo.name} ${mo.kind} ${mo.look}`)
    };
  });

  const uiDir = path.join(DT_ROOT, "assets", "ui");
  const uiFragments = [];
  if (fs.existsSync(uiDir)) {
    for (const rootF of ["base.css", "ui.js", "cards.css", "cards.html", "index.html", "index.json"]) {
      const rp = path.join(uiDir, rootF);
      if (fs.existsSync(rp)) addFile(`templates/ui/${rootF}`, fs.readFileSync(rp, "utf8"));
    }
    const uiLabDir = path.join(uiDir, "_lab");
    if (fs.existsSync(uiLabDir)) {
      for (const f of fs.readdirSync(uiLabDir).filter((x) => /\.(html|css|js)$/i.test(x)).sort()) {
        addFile(`templates/ui/_lab/${f}`, fs.readFileSync(path.join(uiLabDir, f), "utf8"));
      }
    }
    const uiIconsDir = path.join(uiDir, "icons");
    if (fs.existsSync(uiIconsDir)) {
      for (const f of fs.readdirSync(uiIconsDir).filter((x) => /\.(svg|json)$/i.test(x)).sort()) {
        addFile(`templates/ui/icons/${f}`, fs.readFileSync(path.join(uiIconsDir, f), "utf8"));
      }
    }
    for (const e of fs.readdirSync(uiDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!e.isDirectory() || e.name.startsWith("_") || e.name === "icons") continue;
      const fd = path.join(uiDir, e.name);
      const keys = [];
      for (const fp of walkFiles(fd).filter((f) => /\.(html|css|js|json|svg)$/i.test(f))) {
        const rel = path.relative(uiDir, fp).replace(/\\/g, "/");
        const vk = `templates/ui/${rel}`;
        addFile(vk, fs.readFileSync(fp, "utf8"));
        keys.push(vk);
      }
      const metaP = path.join(fd, "meta.json");
      const meta = fs.existsSync(metaP) ? readJson(metaP) : {};
      uiFragments.push({
        id: `ui/${e.name}`,
        name: meta.title || e.name.replace(/-/g, " "),
        look: meta.shows || "",
        useFor: meta.useFor || [],
        files: keys,
        keywords: getBilingualTagsForText(`${e.name} ${meta.title || ""} ${meta.shows || ""} ${(meta.useFor || []).join(" ")}`)
      });
    }
  }

  const motionDir = path.join(DT_ROOT, "assets", "motion");
  const motionDemos = [];
  if (fs.existsSync(motionDir)) {
    for (const fp of walkFiles(motionDir).filter((f) => /\.(html|css|js|json)$/i.test(f))) {
      const rel = path.relative(motionDir, fp).replace(/\\/g, "/");
      addFile(`templates/motion/${rel}`, fs.readFileSync(fp, "utf8"));
    }
    if (files["templates/motion/demo.html"]) {
      motionDemos.push({
        id: "kit/motion-demo",
        name: "Stackline Motion Kit Demo",
        kind: "motion-kit",
        file: "templates/motion/demo.html",
        files: ["templates/motion/demo.html", "templates/motion/motion.css", "templates/motion/motion.js"],
        keywords: getBilingualTagsForText("motion micro-interaction buttons tabs cards faq demo")
      });
    }
  }

  const layoutDir = path.join(DT_ROOT, "assets", "layout");
  if (fs.existsSync(layoutDir)) {
    for (const fp of walkFiles(layoutDir).filter((f) => /\.(html|css|js|json)$/i.test(f))) {
      const rel = path.relative(layoutDir, fp).replace(/\\/g, "/");
      const vk = `templates/layout/${rel}`;
      if (!files[vk]) addFile(vk, fs.readFileSync(fp, "utf8"));
    }
  }

  for (const sysF of ["starter.html", "system.css", "system.js"]) {
    const sp = path.join(DT_ROOT, "assets", sysF);
    if (fs.existsSync(sp)) addFile(`templates/dt-system/${sysF}`, fs.readFileSync(sp, "utf8"));
  }
  const dtDiagDir = path.join(DT_ROOT, "assets", "diagrams");
  if (fs.existsSync(dtDiagDir)) {
    for (const f of ["demo.html", "diagram.css", "diagram.js", "lab.html", "mount.js"]) {
      const dp = path.join(dtDiagDir, f);
      if (fs.existsSync(dp)) addFile(`templates/diagrams/${f}`, fs.readFileSync(dp, "utf8"));
    }
  }
  const dtPhotosP = path.join(DT_ROOT, "assets", "photos", "photos.json");
  let curatedPhotos = [];
  if (fs.existsSync(dtPhotosP)) {
    const rawPh = fs.readFileSync(dtPhotosP, "utf8");
    addFile("templates/photos/photos.json", rawPh);
    const parsedPh = JSON.parse(rawPh);
    curatedPhotos = (parsedPh.photos || []).map((p) => ({
      id: String(p.id),
      alt: p.alt || "",
      subject: p.subject || "",
      motif: p.motif || "",
      trades: p.trades || [],
      orientation: p.orientation || "landscape",
      ratio: p.ratio || 1.5,
      tone: p.tone || "neutral",
      colours: p.colours || [],
      quality: p.quality || 3,
      mono: Boolean(p.mono),
      by: p.by || "",
      licence: p.licence || "",
      url: p.url || "",
      page: p.page || "",
      set: p.set || "",
      keywords: getBilingualTagsForText(`${p.alt || ""} ${p.subject || ""} ${p.motif || ""} ${(p.trades || []).join(" ")} ${(p.colours || []).join(" ")} ${p.tone || ""}`)
    }));
  }
  const dtLibDir = path.join(DT_ROOT, "library");
  if (fs.existsSync(dtLibDir)) {
    for (const f of fs.readdirSync(dtLibDir).filter((x) => x.endsWith(".json")).sort()) {
      addFile(`templates/dt-library/${f}`, fs.readFileSync(path.join(dtLibDir, f), "utf8"));
    }
  }
  const dtScriptsDir = path.join(DT_ROOT, "scripts");
  if (fs.existsSync(dtScriptsDir)) {
    for (const f of fs.readdirSync(dtScriptsDir).filter((x) => x.endsWith(".html")).sort()) {
      addFile(`templates/dt-scripts/${f}`, fs.readFileSync(path.join(dtScriptsDir, f), "utf8"));
    }
  }
  const svgExDir = path.join(PLUGIN_ROOT, "skills", "svg-diagram", "references", "absorbed", "svg-precision-skill", "scripts", "examples");
  if (fs.existsSync(svgExDir)) {
    for (const f of fs.readdirSync(svgExDir).filter((x) => x.endsWith(".json")).sort()) {
      addFile(`templates/svg-precision-examples/${f}`, fs.readFileSync(path.join(svgExDir, f), "utf8"));
    }
  }

  const unslopExamples = [];
  const exDir = path.join(PLUGIN_ROOT, "skills", "unslop", "examples");
  if (fs.existsSync(exDir)) {
    for (const f of fs.readdirSync(exDir).filter((x) => x.endsWith(".html")).sort()) {
      const vk = `templates/unslop-examples/${f}`;
      const content = fs.readFileSync(path.join(exDir, f), "utf8");
      addFile(vk, content);
      unslopExamples.push({
        id: `unslop/${path.basename(f, ".html")}`,
        name: `Unslop ${path.basename(f, ".html").replace(/[-_]/g, " ")}`,
        file: vk,
        bytes: Buffer.byteLength(content, "utf8"),
        keywords: getBilingualTagsForText(`unslop example ${f}`)
      });
    }
  }

  const showcaseScripts = [];
  const scScriptsDir = path.join(SHOWCASE_ROOT, "scripts");
  if (fs.existsSync(scScriptsDir)) {
    for (const f of fs.readdirSync(scScriptsDir).filter((x) => /\.(js|mjs)$/i.test(x)).sort()) {
      const vk = `templates/showcase-scripts/${f}`;
      const content = fs.readFileSync(path.join(scScriptsDir, f), "utf8");
      addFile(vk, content);
      showcaseScripts.push({
        id: `sc-script/${path.basename(f, path.extname(f))}`,
        name: path.basename(f, path.extname(f)).replace(/[-_]/g, " "),
        file: vk,
        bytes: Buffer.byteLength(content, "utf8"),
        keywords: getBilingualTagsForText(`showcase script ${f}`)
      });
    }
  }
  const masterIdx = path.join(SHOWCASE_ROOT, "index.html");
  if (fs.existsSync(masterIdx)) addFile("templates/showcase/index.html", fs.readFileSync(masterIdx, "utf8"));
  const scAssetsDir = path.join(SHOWCASE_ROOT, "assets");
  if (fs.existsSync(scAssetsDir)) {
    for (const f of fs.readdirSync(scAssetsDir).filter((x) => /\.(json|svg)$/i.test(x)).sort()) {
      const fp = path.join(scAssetsDir, f);
      if (fs.statSync(fp).size <= 250000) addFile(`templates/showcase/assets/${f}`, fs.readFileSync(fp, "utf8"));
    }
  }
  const shadcnShowDir = path.join(PLUGIN_ROOT, "skills", "shadcn", "assets", "showcase");
  if (fs.existsSync(shadcnShowDir)) {
    for (const f of fs.readdirSync(shadcnShowDir).sort()) {
      const fp = path.join(shadcnShowDir, f);
      if (fs.statSync(fp).isFile()) addFile(`templates/shadcn-showcase/${f}`, fs.readFileSync(fp, "utf8"));
    }
    motionDemos.push({
      id: "kit/shadcn-showcase",
      name: "shadcn State Matrix & Color Pair",
      kind: "shadcn-showcase",
      file: "templates/shadcn-showcase/state-matrix.tsx",
      files: ["templates/shadcn-showcase/state-matrix.tsx", "templates/shadcn-showcase/color-pair.tsx", "templates/shadcn-showcase/preview-states.css"],
      keywords: getBilingualTagsForText("shadcn state matrix color pair preview")
    });
  }
  const artTplDir = path.join(PLUGIN_ROOT, "skills", "canvas-and-generative-art", "references", "algorithmic-art", "templates");
  if (fs.existsSync(artTplDir)) {
    for (const f of fs.readdirSync(artTplDir).sort()) {
      const fp = path.join(artTplDir, f);
      if (fs.statSync(fp).isFile()) addFile(`templates/algorithmic-art/${f}`, fs.readFileSync(fp, "utf8"));
    }
    if (files["templates/algorithmic-art/viewer.html"]) {
      motionDemos.push({
        id: "kit/algorithmic-art-viewer",
        name: "Algorithmic Art Interactive Viewer",
        kind: "generative-art",
        file: "templates/algorithmic-art/viewer.html",
        files: ["templates/algorithmic-art/viewer.html", "templates/algorithmic-art/generator_template.js"],
        keywords: getBilingualTagsForText("algorithmic generative art canvas p5 viewer template")
      });
    }
  }
  const houseSvg = path.join(PLUGIN_ROOT, "skills", "svg-diagram", "assets", "house-style.svg");
  if (fs.existsSync(houseSvg)) addFile("templates/svg-gallery/house-style.svg", fs.readFileSync(houseSvg, "utf8"));

  const heroesJson = readJson(path.join(DT_ROOT, "assets", "layout", "heroes.json"));
  const heroes = (heroesJson.heroes || []).map((h) => {
    const fileKeys = [];
    if (h.demo) {
      const demoP = path.join(DT_ROOT, "assets", "layout", h.demo);
      if (fs.existsSync(demoP)) { const vk = `templates/heroes/${h.demo}`; addFile(vk, fs.readFileSync(demoP, "utf8")); fileKeys.push(vk); }
    }
    return { id: h.id, name: h.name, job: h.job, needs: h.needs, h1: h.h1, grid: h.grid, mistakes: h.mistakes, files: fileKeys, keywords: getBilingualTagsForText(`${h.name} ${h.job}`) };
  });

  const bgJson = readJson(path.join(DT_ROOT, "assets", "backgrounds", "index.json"));
  const backgrounds = (bgJson.grounds || []).map((g) => ({
    id: g.id, className: g.class, name: g.name, kind: g.kind, animated: g.animated, mood: g.mood, where: g.where, roles: g.roles, pairs: g.pairs, avoids: g.avoids,
    keywords: getBilingualTagsForText(`${g.name} ${g.kind} ${g.mood} ${g.where}`)
  }));
  for (const bf of ["backgrounds.css", "backgrounds.js", "check.html", "demo.html"]) {
    const bp = path.join(DT_ROOT, "assets", "backgrounds", bf);
    if (fs.existsSync(bp)) addFile(`templates/backgrounds/${bf}`, fs.readFileSync(bp, "utf8"));
  }

  const diagJson = readJson(path.join(DT_ROOT, "assets", "diagrams", "presets.json"));
  const diagEntries = Array.isArray(diagJson.presets)
    ? diagJson.presets.map((dp, i) => [`preset-${i + 1}`, dp])
    : Object.entries(diagJson.presets || {});
  const diagramPresets = diagEntries.map(([key, dp]) => ({
    id: `diagram/${key}`,
    name: `${dp.layout || key}: ${dp.alt || dp.center?.label || key}`.slice(0, 120),
    layout: dp.layout || key,
    types: dp.types || [],
    alt: dp.alt || "",
    preset: dp,
    keywords: getBilingualTagsForText(`${key} ${dp.layout} ${dp.alt} ${(dp.types || []).join(" ")}`)
  }));

  const galleryDir = path.join(PLUGIN_ROOT, "skills", "svg-diagram", "gallery");
  if (fs.existsSync(galleryDir)) {
    for (const f of fs.readdirSync(galleryDir).filter((x) => x.endsWith(".svg")).sort()) {
      const svg = fs.readFileSync(path.join(galleryDir, f), "utf8");
      const vk = `templates/svg-gallery/${f}`;
      addFile(vk, svg);
      diagramPresets.push({
        id: `svg-gallery/${path.basename(f, ".svg")}`,
        name: `SVG Diagram: ${path.basename(f, ".svg").replace(/[-_]/g, " ")}`,
        layout: "svg-diagram",
        types: ["diagram", "svg"],
        alt: `Curated SVG diagram ${f}`,
        files: [vk],
        keywords: getBilingualTagsForText(`${f} diagram svg`)
      });
    }
  }

  const objects3d = [];
  const objDir = path.join(DT_ROOT, "assets", "objects");
  if (fs.existsSync(objDir)) {
    const objIdx = path.join(objDir, "index.html");
    if (fs.existsSync(objIdx)) addFile("templates/objects3d/index.html", fs.readFileSync(objIdx, "utf8"));
    for (const e of fs.readdirSync(objDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!e.isDirectory()) continue;
      const d = path.join(objDir, e.name);
      const subFiles = walkFiles(d).filter((fp) => /\.(json|js|mjs|css|html|glsl|vert|frag)$/i.test(fp));
      const keys = [];
      for (const fp of subFiles) {
        if (fs.statSync(fp).size > 120000) continue;
        const rel = path.relative(objDir, fp).replace(/\\/g, "/");
        const vk = `templates/objects3d/${rel}`;
        addFile(vk, fs.readFileSync(fp, "utf8"));
        keys.push(vk);
      }
      objects3d.push({ id: `obj/${e.name}`, name: e.name.replace(/[-_]/g, " "), family: "webgl-3d-object", files: keys, keywords: getBilingualTagsForText(`${e.name} 3d webgl`) });
    }
  }

  const showcaseSites = [];
  const sitesDir = path.join(SHOWCASE_ROOT, "sites");
  if (fs.existsSync(sitesDir)) {
    for (const e of fs.readdirSync(sitesDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!e.isDirectory()) continue;
      const d = path.join(sitesDir, e.name);
      const allSiteFiles = walkFiles(d);
      const htmlFiles = allSiteFiles.filter((fp) => fp.endsWith(".html"));
      const cssFiles = allSiteFiles.filter((fp) => fp.endsWith(".css"));
      const jsFiles = allSiteFiles.filter((fp) => /\.(js|mjs)$/i.test(fp));
      const siteCssKeys = [];
      for (const fp of cssFiles) {
        if (fs.statSync(fp).size > 200000) continue;
        const rel = path.relative(SHOWCASE_ROOT, fp).replace(/\\/g, "/");
        const vk = `templates/showcase/${rel}`;
        addFile(vk, fs.readFileSync(fp, "utf8"));
        siteCssKeys.push(vk);
      }
      for (const fp of jsFiles) {
        if (fs.statSync(fp).size > 120000) continue;
        const rel = path.relative(SHOWCASE_ROOT, fp).replace(/\\/g, "/");
        addFile(`templates/showcase/${rel}`, fs.readFileSync(fp, "utf8"));
      }
      for (const fp of allSiteFiles.filter((f) => f.endsWith(".svg"))) {
        if (fs.statSync(fp).size > 120000) continue;
        const rel = path.relative(SHOWCASE_ROOT, fp).replace(/\\/g, "/");
        addFile(`templates/showcase/${rel}`, fs.readFileSync(fp, "utf8"));
      }
      const pages = [];
      for (const fp of htmlFiles) {
        const rel = path.relative(SHOWCASE_ROOT, fp).replace(/\\/g, "/");
        const vk = `templates/showcase/${rel}`;
        const content = fs.readFileSync(fp, "utf8");
        addFile(vk, content);
        const title = (content.match(/<title>([^<]+)<\/title>/i) || [])[1]?.trim() || path.basename(fp, ".html");
        pages.push({ path: vk, title, bytes: Buffer.byteLength(content, "utf8") });
      }
      showcaseSites.push({
        id: `showcase/${e.name}`,
        name: e.name.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        pagesCount: pages.length,
        cssFiles: siteCssKeys,
        pages: pages.slice(0, 100),
        keywords: getBilingualTagsForText(`${e.name} ${pages.map((p) => p.title).slice(0, 15).join(" ")}`)
      });
    }
  }

  const showcaseStyles = [];
  const stylesDir = path.join(SHOWCASE_ROOT, "styles");
  if (fs.existsSync(stylesDir)) {
    for (const f of fs.readdirSync(stylesDir).filter((x) => x.endsWith(".css")).sort()) {
      const content = fs.readFileSync(path.join(stylesDir, f), "utf8");
      const vk = `templates/showcase-styles/${f}`;
      addFile(vk, content);
      showcaseStyles.push({
        id: `style/${path.basename(f, ".css")}`,
        name: path.basename(f, ".css").replace(/-/g, " "),
        file: vk,
        bytes: Buffer.byteLength(content, "utf8"),
        keywords: getBilingualTagsForText(`${f} css style`)
      });
    }
  }

  const dtIcons = [];
  const dtIconsDir = path.join(DT_ROOT, "assets", "icons");
  if (fs.existsSync(dtIconsDir)) {
    for (const extra of ["icon.css", "index.json", "demo/icons-credits.json"]) {
      const ep = path.join(dtIconsDir, extra);
      if (fs.existsSync(ep)) addFile(`templates/dt-icons/${extra}`, fs.readFileSync(ep, "utf8"));
    }
    for (const fp of walkFiles(dtIconsDir).filter((x) => x.endsWith(".svg")).sort()) {
      const rel = path.relative(dtIconsDir, fp).replace(/\\/g, "/");
      const parts = rel.split("/");
      const set = parts.length > 1 ? parts[0] : "root";
      const name = path.basename(fp, ".svg");
      const vk = `templates/dt-icons/${rel}`;
      addFile(vk, fs.readFileSync(fp, "utf8"));
      dtIcons.push({ id: `${set}/${name}`, set, name, file: vk });
    }
  }

  const impPath = path.join(PLUGIN_ROOT, "skills", "impeccable", "scripts", "data", "font-index.json");
  let impeccableFonts = [];
  if (fs.existsSync(impPath)) {
    const imp = readJson(impPath);
    impeccableFonts = (imp.entries || []).map((row) => ({
      family: row[0],
      weight: row[1],
      italic: Boolean(row[2]),
      variable: Boolean(row[3])
    }));
  }

  const animTsxPath = path.join(SOURCES_DIR, "anim-icons-tsx", "bundle.json");
  let animatedTsxIcons = [];
  if (fs.existsSync(animTsxPath)) {
    const pack = readJson(animTsxPath);
    for (const ic of pack.icons || []) {
      if (ic.code && ic.file) addFile(ic.file, ic.code);
      animatedTsxIcons.push({
        id: ic.id,
        set: ic.set,
        name: ic.name,
        license: ic.license || "MIT",
        deps: ic.deps || ["motion/react"],
        animated: Boolean(ic.animated ?? true),
        svgPreview: ic.svgPreview || null,
        file: ic.file,
        keywords: getBilingualTagsForText(`${ic.name} ${ic.set} animated icon`)
      });
    }
  }

  return {
    meta: {
      version: TARGET_VERSION,
      fxComponentsCount: fxComponents.length,
      effectsCount: effects.length,
      uiFragmentsCount: uiFragments.length,
      unslopExamplesCount: unslopExamples.length,
      showcaseScriptsCount: showcaseScripts.length,
      scenesCount: scenes.length,
      momentsCount: moments.length,
      heroesCount: heroes.length,
      backgroundsCount: backgrounds.length,
      diagramPresetsCount: diagramPresets.length,
      objects3dCount: objects3d.length,
      showcaseSitesCount: showcaseSites.length,
      showcaseStylesCount: showcaseStyles.length,
      dtIconsCount: dtIcons.length,
      animatedTsxIconsCount: animatedTsxIcons.length,
      impeccableFontsCount: impeccableFonts.length,
      curatedPhotosCount: curatedPhotos.length,
      motionDemosCount: motionDemos.length,
      filesCount: Object.keys(files).length
    },
    fxComponents,
    effects,
    uiFragments,
    unslopExamples,
    showcaseScripts,
    scenes,
    moments,
    heroes,
    backgrounds,
    diagramPresets,
    objects3d,
    showcaseSites,
    showcaseStyles,
    dtIcons,
    animatedTsxIcons,
    impeccableFonts,
    curatedPhotos,
    motionDemos,
    files,
    virtualFileDirectory
  };
}

function runCheck() {
  const manifest = readShard("manifest").data;
  const issues = [];
  for (const [key, meta] of Object.entries(manifest.meta.shards || {})) {
    if (key === "manifest") continue;
    const fp = path.join(VAULT_DIR, meta.file);
    if (!fs.existsSync(fp)) {
      issues.push(`missing shard: ${meta.file}`);
      continue;
    }
    const actualSha = sha256(fs.readFileSync(fp));
    if (meta.sha256 && actualSha !== meta.sha256) {
      issues.push(`sha256 mismatch on ${meta.file}`);
    }
  }
  const docs = readShard("docs").data;
  const topicIds = new Set(manifest.topics.map((t) => t.id));
  for (const tid of new Set(docs.chunks.map((c) => c.topicId))) {
    if (!topicIds.has(tid)) issues.push(`orphan doc topicId: ${tid}`);
  }
  if (!docs.virtualDocs["docs/frontend-taste-mcp/SKILL.md"]) {
    issues.push("missing docs/frontend-taste-mcp/SKILL.md in virtualDocs");
  }
  const diskThemes = readJson(THEMES_DISK).themes || [];
  const vaultThemes = readShard("themes").data.themes || [];
  if (diskThemes.length !== vaultThemes.length) {
    issues.push(`themes count drift: disk=${diskThemes.length} vault=${vaultThemes.length}`);
  }
  const pluginJson = readJson(path.join(PLUGIN_ROOT, "plugin.json"));
  if (pluginJson.version !== manifest.meta.version) {
    issues.push(`version drift: plugin.json=${pluginJson.version} manifest=${manifest.meta.version}`);
  }
  if (!readShard("templates")) {
    issues.push("missing shard-templates.br");
  }
  console.log(JSON.stringify({ ok: issues.length === 0, version: manifest.meta.version, issues }, null, 2));
  process.exit(issues.length === 0 ? 0 : 1);
}

function syncMetadataDocs(stats, version, shardBytesMB) {
  const pluginPath = path.join(PLUGIN_ROOT, "plugin.json");
  const pluginJson = readJson(pluginPath);
  pluginJson.version = version;
  pluginJson.description =
    `Offline Frontend Taste MCP 2025-11-25 14-Shard Brotli Suite + 100% Offline Taste Hub MCP App (zero external font CDNs, official Tailwind v4.3.3 26-family OKLab palette matching, token-budgeted cross-domain discover_frontend, EN/AR hybrid BM25F/RRF + MMR diversity + abstention floor, W3C DTCG 2025.10 + Resolver + shadcn registry:theme, full bundled unslop CC BY 4.0 skill + scripts across ${stats.canonicalTopics} topics, ${stats.indexedMarkdownDocs} live disk manuals, ${stats.recoveredCodeComponents.toLocaleString()} AST-verified components, ${stats.oklchThemes} OKLCH themes, ${stats.builtinPresets} presets, ${stats.localFontFiles} local fonts, ${stats.mediaAssetFiles} media assets, ${stats.bundledInlineSvgIcons.toLocaleString()} inline SVGs (${(stats.animatedSvgIcons || 0).toLocaleString()} animated) + ${(stats.animatedTsxIcons || 0).toLocaleString()} animated Motion TSX icons + ${stats.extraDtIcons} icon SVGs + ${stats.classifiedBrandLogos.toLocaleString()} brand logos, ${stats.showcaseSites} showcase sites, ${stats.fxComponents} fx components, ${stats.fxEffects} fx effects, ${stats.uiFragments} UI fragments, ${stats.templateSourceFilesTotal.toLocaleString()} template files, ${stats.structuredRecipes} recipes, ${stats.uiAuditRules} UI + ${stats.svgAuditRules} SVG rules, 0-orphan SHA-256 reconciliation).`;
  fs.writeFileSync(pluginPath, `${JSON.stringify(pluginJson, null, 2)}\n`);

  const replacePatterns = (fp, rules) => {
    if (!fs.existsSync(fp)) return;
    let txt = fs.readFileSync(fp, "utf8");
    for (const [re, rep] of rules) txt = txt.replace(re, rep);
    fs.writeFileSync(fp, txt);
  };
  replacePatterns(path.join(PLUGIN_ROOT, "rules", "AGENTS.md"), [
    [/# Frontend Taste Directive \(`v[\d.]+`[^)]*\)/, `# Frontend Taste Directive (\`v${version}\` — 14-Shard Zero-Loss EN/AR MCP + Tailwind v4.3.3 OKLab + Frontend Taste Hub + ${stats.uiAuditRules}-Rule Auditor)`],
    [/`frontend-taste` MCP server \(`v[\d.]+`/g, `\`frontend-taste\` MCP server (\`v${version}\``],
    [/\*\*`4\d\d` Markdown manuals\*\*/g, `**\`${stats.indexedMarkdownDocs}\` Markdown manuals**`],
    [/`9,2\d+` total virtual files|`9,2\d+` virtual files/g, `\`${stats.virtualFilesTotal.toLocaleString()}\` virtual files`]
  ]);
}

function main() {
  if (FLAG_CHECK) return runCheck();

  const tStart = Date.now();
  const prevManifest = readShard("manifest").data;
  const prevShards = prevManifest.meta.shards || {};
  const shardMeta = { ...prevShards };

  const prevThemes = readShard("themes")?.data?.themes || [];
  const diskThemesBundle = readJson(THEMES_DISK);
  const droppedThemes = loadDroppedJson("themes");
  const themeBySlug = new Map();
  for (const t of diskThemesBundle.themes || []) themeBySlug.set(t.slug, t);
  for (const t of droppedThemes) {
    if (t?.slug && t.light && t.dark) themeBySlug.set(t.slug, t);
  }
  assertZeroShrink("themes", prevThemes.map((t) => t.slug), [...themeBySlug.keys()]);

  const enrichedThemes = [...themeBySlug.values()].map((t) => {
    const q = scoreTheme(t);
    const keywords = [...new Set([
      ...(t.keywords || []),
      ...getBilingualTagsForText(`${t.name} ${t.slug} ${q.styleCategories.join(" ")} ${q.paletteFamilies.join(" ")} ${q.surfaceFamily} ${t.vibe || ""} ${(t.best_for || []).join(" ")} ${(t.tags || []).join(" ")}`)
    ])];
    const cleanTheme = {
      ...t,
      rawCategories: q.rawCategories,
      styleCategories: q.styleCategories,
      categories: q.categories,
      polarity: q.polarity,
      primaryFamily: q.primaryFamily,
      surfaceFamily: q.surfaceFamily,
      darkSurfaceFamily: q.darkSurfaceFamily,
      brandFamilies: q.brandFamilies,
      chartFamilies: q.chartFamilies,
      destructiveFamily: q.destructiveFamily,
      paletteFamilies: q.paletteFamilies,
      harmony: q.harmony,
      shape: q.shape,
      chromaTier: q.chromaTier,
      lightnessTier: q.lightnessTier,
      qualityScore: q.qualityScore,
      completeness: q.completeness,
      contrastWarning: q.contrastWarning,
      incompleteTokens: q.incompleteTokens,
      accentChroma: q.accentChroma,
      contrastSummary: q.contrastSummary,
      keywords
    };
    delete cleanTheme.hueBucket;
    return cleanTheme;
  });

  const themesShardPrev = readShard("themes").data;
  const nextThemesShard = {
    meta: {
      source: `Curated Light+Dark OKLCH & Tailwind v4 Design Token Vault (${enrichedThemes.length} themes across ${(diskThemesBundle.categories || themesShardPrev.categories || []).length} categories)`,
      version: TARGET_VERSION,
      oklchThemesCount: enrichedThemes.length,
      themeCategoriesCount: (diskThemesBundle.categories || themesShardPrev.categories || []).length,
      builtinPresetsCount: (diskThemesBundle.editor_builtin_presets || themesShardPrev.builtinPresets || []).length,
      editorialPalettesCount: (themesShardPrev.editorialPalettes || []).length,
      productPalettesCount: (themesShardPrev.productPalettes || []).length,
      editorialTypeCount: (themesShardPrev.editorialType || []).length,
      fontPairingsCount: (themesShardPrev.fontPairings || []).length
    },
    categories: diskThemesBundle.categories || themesShardPrev.categories || [],
    styleCategories: (diskThemesBundle.categories || themesShardPrev.categories || []).filter((c) => c !== "dark" && c !== "light"),
    themes: enrichedThemes,
    editorFonts: diskThemesBundle.editor_fonts || themesShardPrev.editorFonts || {},
    builtinPresets: diskThemesBundle.editor_builtin_presets || themesShardPrev.builtinPresets || [],
    editorialPalettes: themesShardPrev.editorialPalettes || [],
    editorialType: themesShardPrev.editorialType || [],
    productPalettes: themesShardPrev.productPalettes || [],
    fontPairings: themesShardPrev.fontPairings || []
  };
  shardMeta.themes = writeShardAtomic("themes", nextThemesShard, prevShards.themes);

  let docsData = readShard("docs").data;
  let recipesData = readShard("recipes").data;
  let compIndexData = readShard("comp-index").data;
  let assetsData = readShard("assets").data;
  let sourcesData = readShard("sources").data;
  let templatesData = readShard("templates")?.data || null;

  const prevVDocsKeys = Object.keys(docsData.virtualDocs || {});
  const baseVfd = { ...(prevManifest.virtualFileDirectory || {}) };

  if (!FLAG_THEMES_ONLY) {
    const remapLegacyUnslop = (k) => {
      if (k === "docs/design-vault-21st/references/absorbed/unslop/GUIDE.md") return "docs/unslop/SKILL.md";
      if (k.startsWith("docs/design-vault-21st/references/absorbed/unslop/references/")) {
        return `docs/unslop/references/${k.slice("docs/design-vault-21st/references/absorbed/unslop/references/".length)}`;
      }
      return k;
    };
    const nextVDocs = {};
    for (const [vk, content] of Object.entries(docsData.virtualDocs || {})) {
      if (vk.startsWith("docs/design-vault-21st/references/absorbed/unslop/")) continue;
      const diskPath = path.join(PLUGIN_ROOT, vk.replace(/^docs\//, "skills/"));
      nextVDocs[vk] = fs.existsSync(diskPath) ? fs.readFileSync(diskPath, "utf8") : content;
    }
    let nextChunks = docsData.chunks
      .filter((c) => !c.doc.startsWith("docs/design-vault-21st/references/absorbed/unslop/"))
      .map((c) => {
        const diskPath = path.join(PLUGIN_ROOT, c.doc.replace(/^docs\//, "skills/"));
        return {
          ...c,
          version: TARGET_VERSION,
          origin: fs.existsSync(diskPath) ? "disk" : "embedded-archive",
          keywords: c.keywords || getBilingualTagsForText(`${c.heading} ${c.breadcrumb} ${(c.symbols || []).join(" ")} ${(c.content || "").slice(0, 400)}`)
        };
      });
    for (const oldKey of Object.keys(baseVfd)) {
      if (oldKey.startsWith("docs/design-vault-21st/references/absorbed/unslop/")) delete baseVfd[oldKey];
    }

    const unslopDir = path.join(PLUGIN_ROOT, "skills", "unslop");
    if (fs.existsSync(unslopDir)) {
      const unslopDocs = [
        path.join(unslopDir, "SKILL.md"),
        ...walkFiles(path.join(unslopDir, "references")).filter((fp) => fp.endsWith(".md"))
      ];
      for (const fp of unslopDocs) {
        if (!fs.existsSync(fp)) continue;
        const rel = path.relative(path.join(PLUGIN_ROOT, "skills"), fp).replace(/\\/g, "/");
        const vk = `docs/${rel}`;
        const content = fs.readFileSync(fp, "utf8");
        nextVDocs[vk] = content;
        baseVfd[vk] = { shard: "docs", lines: content.split("\n").length, bytes: Buffer.byteLength(content, "utf8") };
        nextChunks = nextChunks.filter((c) => c.doc !== vk);
        nextChunks.push(...chunkMarkdown(content, vk, "/frontend/zero-ai-slop", TARGET_VERSION).map((c) => ({ ...c, origin: "disk" })));
      }
      const staleScriptKey = "scripts/design-vault-21st/references/absorbed/unslop/scripts/story-path.mjs";
      if (sourcesData.files[staleScriptKey]) delete sourcesData.files[staleScriptKey];
      if (baseVfd[staleScriptKey]) delete baseVfd[staleScriptKey];
      for (const fp of walkFiles(path.join(unslopDir, "scripts")).filter((f) => /\.(mjs|js|py)$/i.test(f))) {
        const rel = path.relative(path.join(PLUGIN_ROOT, "skills"), fp).replace(/\\/g, "/");
        const vk = `scripts/${rel}`;
        const content = fs.readFileSync(fp, "utf8");
        sourcesData.files[vk] = content;
        baseVfd[vk] = { shard: "sources", lines: content.split("\n").length, bytes: Buffer.byteLength(content, "utf8") };
      }
    }

    const mcpSkillPath = path.join(PLUGIN_ROOT, "skills", "frontend-taste-mcp", "SKILL.md");
    const mcpSkillKey = "docs/frontend-taste-mcp/SKILL.md";
    if (fs.existsSync(mcpSkillPath)) {
      const skillContent = fs.readFileSync(mcpSkillPath, "utf8");
      nextVDocs[mcpSkillKey] = skillContent;
      baseVfd[mcpSkillKey] = { shard: "docs", lines: skillContent.split("\n").length, bytes: Buffer.byteLength(skillContent, "utf8") };
      nextChunks = nextChunks.filter((c) => c.doc !== mcpSkillKey);
      nextChunks.push(...chunkMarkdown(skillContent, mcpSkillKey, "/frontend/frontend-taste-mcp", TARGET_VERSION).map((c) => ({ ...c, origin: "disk" })));
    }
    assertZeroShrink("virtualDocs", prevVDocsKeys.map(remapLegacyUnslop), Object.keys(nextVDocs));
    docsData = { chunks: nextChunks, virtualDocs: nextVDocs };
    const rulesDisk = fs.readFileSync(path.join(PLUGIN_ROOT, "rules", "AGENTS.md"), "utf8");
    if (sourcesData.files["rules/AGENTS.md"]) sourcesData.files["rules/AGENTS.md"] = rulesDisk;
    shardMeta.docs = writeShardAtomic("docs", docsData, prevShards.docs);
    shardMeta.sources = writeShardAtomic("sources", sourcesData, prevShards.sources);
  }

  if (!FLAG_THEMES_ONLY && !FLAG_DOCS_ONLY) {
    const prevRecipeIds = Object.keys(recipesData.recipes || {});
    const nextRecipes = {};
    for (const [rk, rv] of Object.entries(recipesData.recipes || {})) {
      nextRecipes[rk] = { ...rv, summary: cleanRecipeSummary(rv.summary) };
    }
    for (const nr of loadDroppedJson("recipes")) {
      if (nr?.id && nr.code) nextRecipes[nr.id] = { ...nr, summary: cleanRecipeSummary(nr.summary) };
    }
    assertZeroShrink("recipes", prevRecipeIds, Object.keys(nextRecipes));
    recipesData = { recipes: nextRecipes, licenses: recipesData.licenses || [] };
    shardMeta.recipes = writeShardAtomic("recipes", recipesData, prevShards.recipes);

    const prevIconIds = (assetsData.iconsVault?.icons || []).map((i) => i.id);
    if (fs.existsSync(ICONS_DISK)) {
      const diskIcons = readJson(ICONS_DISK);
      if (Array.isArray(diskIcons.icons) && diskIcons.icons.length >= prevIconIds.length) {
        const famCounts = {};
        for (const ic of diskIcons.icons) famCounts[ic.family] = (famCounts[ic.family] || 0) + 1;
        if (diskIcons.meta?.families) {
          for (const [fk, fv] of Object.entries(diskIcons.meta.families)) {
            if (famCounts[fk] !== undefined) fv.count = famCounts[fk];
          }
        }
        assetsData = { ...assetsData, iconsVault: diskIcons };
      }
    }
    assertZeroShrink("icons", prevIconIds, (assetsData.iconsVault?.icons || []).map((i) => i.id));

    const allDiskFiles = walkFiles(PLUGIN_ROOT).filter((fp) => {
      const rel = path.relative(PLUGIN_ROOT, fp).replace(/\\/g, "/");
      return !rel.startsWith("mcp/vault/") && !rel.startsWith("mcp/app/");
    });
    const lt29CatPath = path.join(PLUGIN_ROOT, "skills", "modern-css-and-media", "assets", "fonts", "29lt", "catalog.json");
    const lt29ByRel = new Map();
    if (fs.existsSync(lt29CatPath)) {
      const ltCat = readJson(lt29CatPath);
      for (const row of ltCat.fonts || []) {
        if (!row.woff2Path) continue;
        const relKey = `skills/modern-css-and-media/assets/fonts/29lt/${row.woff2Path.replace(/^29LT_Fonts\//i, "")}`;
        if (!lt29ByRel.has(relKey) || row.isVariable) lt29ByRel.set(relKey, row);
      }
    }
    const localFonts = [];
    const mediaAssets = [];
    for (const fp of allDiskFiles) {
      const rel = path.relative(PLUGIN_ROOT, fp).replace(/\\/g, "/");
      const ext = path.extname(fp).toLowerCase();
      const buf = fs.readFileSync(fp);
      const digest = sha256(buf).slice(0, 16);
      if ([".ttf", ".otf", ".woff", ".woff2"].includes(ext)) {
        const lt = lt29ByRel.get(rel);
        if (lt) {
          const styleStr = lt.subfamily || "Regular";
          localFonts.push({
            id: rel,
            file: rel,
            family: lt.canonicalFamily || lt.family,
            fullName: lt.fullName || `${lt.canonicalFamily || lt.family} ${styleStr}`,
            psName: lt.psName || "",
            style: styleStr,
            weight: Number(lt.weight) || 400,
            italic: /italic|oblique|slanted/i.test(styleStr),
            variable: Boolean(lt.isVariable || /variable|vf/i.test(rel)),
            glyphCount: Number(lt.glyphCount) || 0,
            foundry: "29LT",
            script: "arabic-latin",
            category: lt.category || "Arabic Display",
            categoryAr: lt.categoryAr || "عربي",
            classification: lt.classification || "Modern",
            format: ext.slice(1),
            bytes: buf.length,
            sha256: digest,
            keywords: getBilingualTagsForText(`${lt.canonicalFamily || lt.family} ${styleStr} ${lt.category || ""} ${lt.categoryAr || ""} ${lt.classification || ""} 29lt arabic خط عربي`)
          });
        } else {
          const base = path.basename(fp, ext);
          const parts = base.split("-");
          const rawFam = parts[0].replace(/([a-z])([A-Z])/g, "$1 $2");
          const stylePart = (parts.slice(1).join("-") || "Regular").toLowerCase();
          const weight = /black/.test(stylePart) ? 900 : /extrabold/.test(stylePart) ? 800 : /bold/.test(stylePart) ? 700 : /semibold/.test(stylePart) ? 600 : /medium/.test(stylePart) ? 500 : /light/.test(stylePart) ? 300 : /thin/.test(stylePart) ? 100 : 400;
          const italic = /italic|oblique/.test(stylePart);
          const isMono = /mono|code|fira|jetbrains|iosevka|plex/i.test(rawFam);
          const isSerif = /serif|garamond|playfair|fraunces|lora|merriweather|crimson|baskerville|amiri|instrument serif/i.test(rawFam);
          const isArabic = /arabic|amiri|cairo|tajawal|ibm plex sans arabic|noto.*arabic|scheherazade|kufi|naskh|ruqaa/i.test(rawFam);
          const cat = isMono ? "Monospace" : isSerif ? "Serif" : "Sans-Serif";
          localFonts.push({
            id: rel,
            file: rel,
            family: rawFam,
            fullName: `${rawFam} ${parts.slice(1).join(" ") || "Regular"}`.trim(),
            psName: base,
            style: parts.slice(1).join("-") || "Regular",
            weight,
            italic,
            variable: /var|variable|\[/i.test(base),
            glyphCount: 0,
            foundry: "Bundled",
            script: isArabic ? "arabic-latin" : "latin",
            category: cat,
            categoryAr: isMono ? "أحادي العرض" : isSerif ? "سيريف" : "سانس سيريف",
            classification: cat,
            format: ext.slice(1),
            bytes: buf.length,
            sha256: digest,
            keywords: getBilingualTagsForText(`${rawFam} ${cat} ${isArabic ? "arabic خط عربي" : "latin"}`)
          });
        }
      } else if ([".webp", ".png", ".jpg", ".jpeg", ".mp3", ".m4a", ".pdf", ".ico"].includes(ext)) {
        const group = rel.split("/").slice(0, 2).join("/");
        mediaAssets.push({
          id: rel,
          file: rel,
          name: path.basename(fp, ext).replace(/[-_]/g, " "),
          group,
          ext: ext.slice(1),
          bytes: buf.length,
          sha256: digest
        });
      }
    }
    assetsData = { ...assetsData, localFonts, mediaAssets };
    shardMeta.assets = writeShardAtomic("assets", assetsData, prevShards.assets);

    const prevCompIds = (compIndexData.catalog || []).map((c) => c.id);
    const catMap = new Map();
    for (const c of compIndexData.catalog || []) catMap.set(c.id, c);
    const vfd = { ...(compIndexData.virtualFileDirectory || {}) };
    const groupDataMap = new Map();
    for (const gShard of COMPONENT_GROUP_SHARDS) groupDataMap.set(gShard, readShard(gShard).data);

    const droppedComps = loadDroppedJson("components");
    for (const dc of droppedComps) {
      if (!dc?.meta?.id || !dc.code) continue;
      const gShard = dc.meta.shard;
      if (!COMPONENT_GROUP_SHARDS.includes(gShard)) continue;
      const gd = groupDataMap.get(gShard);
      gd.files[dc.meta.file] = dc.code;
      if (dc.meta.cssFile && dc.css) gd.files[dc.meta.cssFile] = dc.css;
      vfd[dc.meta.file] = { shard: gShard, lines: dc.code.split("\n").length, bytes: Buffer.byteLength(dc.code, "utf8") };
      if (dc.meta.cssFile && dc.css) {
        vfd[dc.meta.cssFile] = { shard: gShard, lines: dc.css.split("\n").length, bytes: Buffer.byteLength(dc.css, "utf8") };
      }
      catMap.set(dc.meta.id, dc.meta);
    }

    assertZeroShrink("components", prevCompIds, [...catMap.keys()]);

    const enrichedCatalog = [...catMap.values()].map((c) => {
      const gd = groupDataMap.get(c.shard);
      const code = gd?.files?.[c.file] || "";
      const css = c.cssFile ? (gd?.files?.[c.cssFile] || "") : "";
      const enriched = enrichComponentFromCode(c, code, css);
      return { ...enriched, primarySymbol: derivePrimarySymbol(enriched) };
    });

    const countsByShard = {};
    for (const c of enrichedCatalog) countsByShard[c.shard] = (countsByShard[c.shard] || 0) + 1;
    const filesByShard = {};
    for (const meta of Object.values(vfd)) filesByShard[meta.shard] = (filesByShard[meta.shard] || 0) + 1;

    for (const gShard of COMPONENT_GROUP_SHARDS) {
      const gd = groupDataMap.get(gShard);
      const updated = {
        ...gd,
        meta: {
          ...gd.meta,
          version: TARGET_VERSION,
          totalComponents: countsByShard[gShard] || 0,
          totalFiles: filesByShard[gShard] || Object.keys(gd.files || {}).length
        }
      };
      shardMeta[gShard] = writeShardAtomic(gShard, updated, prevShards[gShard]);
    }

    const catsCovered = new Set(enrichedCatalog.map((c) => c.category)).size;
    compIndexData = {
      meta: {
        version: TARGET_VERSION,
        totalComponents: enrichedCatalog.length,
        tsxComponents: enrichedCatalog.filter((c) => c.format === "tsx" || c.format === "verbatim-tsx").length,
        featuredComponents: enrichedCatalog.filter((c) => c.tier === "featured").length,
        categoriesCovered: catsCovered,
        groupShards: COMPONENT_GROUP_SHARDS
      },
      catalog: enrichedCatalog,
      virtualFileDirectory: vfd
    };
    shardMeta["comp-index"] = writeShardAtomic("comp-index", compIndexData, prevShards["comp-index"]);

    templatesData = buildTemplatesShard();
    shardMeta.templates = writeShardAtomic("templates", templatesData, prevShards.templates);
  }

  const topicMap = new Map(prevManifest.topics.map((t) => [t.id, { ...t }]));
  if (!topicMap.has("/frontend/layout-containment")) {
    topicMap.set("/frontend/layout-containment", {
      id: "/frontend/layout-containment",
      title: "Zero-Overflow Containment, Dividers, Tables & Single-Owner Chrome",
      summary: "CSS @container zero-overflow containment, minmax(0,1fr) guards, single-owner mobile bottom clearance, 1px table alignment parity, 8-variant divider vault, silent auto-sync, and Apple iOS 26/27 icon-only back button rules.",
      aliases: ["layout-containment", "single-owner-chrome", "anti-duplication", "container-queries", "mobile-bottom-clearance", "dividers", "tables", "apple-back-button", "auto-sync", "12h-time"],
      tags: ["layout", "containment", "tables", "dividers", "chrome", "rtl", "mobile", "css"],
      totalFiles: 0, totalChunks: 0, totalSnippets: 0, totalTokens: 0, trustScore: 9.5, benchmarkScore: 97, versions: [TARGET_VERSION]
    });
  }
  if (!topicMap.has("/frontend/frontend-taste-mcp")) {
    topicMap.set("/frontend/frontend-taste-mcp", {
      id: "/frontend/frontend-taste-mcp",
      title: "Frontend Taste MCP Server, Theme Studio & Build Pipeline",
      summary: "Offline 14-shard Brotli MCP server, Theme Studio MCP App, Zero-Shrink vault builder, MMR diversity reranking, W3C DTCG 2025.10 + shadcn registry exporter, and 120-query eval harness.",
      aliases: ["mcp", "frontend-taste-mcp", "theme-studio", "build-vault", "ingest-theme", "eval-benchmark", "facets", "mmr"],
      tags: ["mcp", "vault", "pipeline", "themes", "search", "mmr", "dtcg"],
      totalFiles: 0, totalChunks: 0, totalSnippets: 0, totalTokens: 0, trustScore: 9.8, benchmarkScore: 99, versions: [TARGET_VERSION]
    });
  }

  const topicStats = new Map();
  for (const c of docsData.chunks) {
    let st = topicStats.get(c.topicId);
    if (!st) topicStats.set(c.topicId, (st = { files: new Set(), chunks: 0, snippets: 0, tokens: 0 }));
    st.files.add(c.doc);
    st.chunks++;
    st.snippets += Number(c.snippets || 0);
    st.tokens += Number(c.tokens || 0);
  }
  const nextTopics = [...topicMap.values()].map((t) => {
    const st = topicStats.get(t.id) || { files: new Set(), chunks: 0, snippets: 0, tokens: 0 };
    return {
      ...t,
      totalFiles: st.files.size,
      totalChunks: st.chunks,
      totalSnippets: st.snippets,
      totalTokens: st.tokens,
      versions: [TARGET_VERSION],
      keywords: getBilingualTagsForText(`${t.title} ${t.summary} ${(t.aliases || []).join(" ")} ${(t.tags || []).join(" ")}`)
    };
  });

  if (baseVfd["rules/AGENTS.md"] && sourcesData.files["rules/AGENTS.md"]) {
    const rc = sourcesData.files["rules/AGENTS.md"];
    baseVfd["rules/AGENTS.md"] = { shard: "sources", lines: rc.split("\n").length, bytes: Buffer.byteLength(rc, "utf8") };
  }

  const catalog = compIndexData.catalog || [];
  const totalCompFiles = Object.keys(compIndexData.virtualFileDirectory || {}).length;
  const totalTplFiles = templatesData ? Object.keys(templatesData.virtualFileDirectory || {}).length : 0;
  const totalBaseFiles = Object.keys(baseVfd).length;
  const tMeta = templatesData?.meta || {};
  const skillsCount = fs.readdirSync(path.join(PLUGIN_ROOT, "skills"), { withFileTypes: true }).filter((e) => e.isDirectory()).length;
  const stats = {
    canonicalTopics: nextTopics.length,
    skillsCovered: skillsCount,
    indexedMarkdownDocs: Object.keys(docsData.virtualDocs || {}).length,
    indexedScriptsAndRules: Object.keys(sourcesData.files || {}).length,
    recoveredCodeComponents: catalog.length,
    tsxAndVerbatimComponents: catalog.filter((c) => c.format === "tsx" || c.format === "verbatim-tsx").length,
    componentsWithSymbols: catalog.filter((c) => (c.symbols || []).length > 0).length,
    componentsWithProps: catalog.filter((c) => (c.props || []).length > 0).length,
    componentsWithA11y: catalog.filter((c) => c.hasA11y || (c.aria || []).length > 0).length,
    featuredCodeComponents: catalog.filter((c) => c.tier === "featured").length,
    componentCategoriesCovered: new Set(catalog.map((c) => c.category)).size,
    componentGroupShards: COMPONENT_GROUP_SHARDS.length,
    compShardLruMax: 2,
    componentSourceFilesTotal: totalCompFiles,
    templateSourceFilesTotal: totalTplFiles,
    virtualFilesTotal: totalBaseFiles + totalCompFiles + totalTplFiles,
    semanticChunks: docsData.chunks.length,
    oklchThemes: enrichedThemes.length,
    builtinPresets: nextThemesShard.builtinPresets.length,
    themeCategories: nextThemesShard.categories.length,
    editorialPalettes: nextThemesShard.editorialPalettes.length,
    productPalettes: nextThemesShard.productPalettes.length,
    totalColorSystems: enrichedThemes.length + nextThemesShard.editorialPalettes.length + nextThemesShard.productPalettes.length,
    editorCuratedFonts: Object.values(nextThemesShard.editorFonts || {}).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0),
    fontPairings: nextThemesShard.fontPairings.length,
    editorialTypeSystems: nextThemesShard.editorialType.length,
    googleFontsVerified: (assetsData.googleFonts || []).length,
    localFontFiles: (assetsData.localFonts || []).length,
    localFontFamilies: new Set((assetsData.localFonts || []).map((f) => f.family)).size,
    arabicLocalFonts: (assetsData.localFonts || []).filter((f) => f.script === "arabic-latin" || f.foundry === "29LT").length,
    mediaAssetFiles: (assetsData.mediaAssets || []).length,
    impeccableFonts: tMeta.impeccableFontsCount || 0,
    curatedPhotos: tMeta.curatedPhotosCount || 0,
    motionDemos: tMeta.motionDemosCount || 0,
    bundledInlineSvgIcons: (assetsData.iconsVault?.icons || []).length,
    animatedSvgIcons: (assetsData.iconsVault?.icons || []).filter((i) => i.animated).length,
    animatedTsxIcons: tMeta.animatedTsxIconsCount || 0,
    extraDtIcons: tMeta.dtIconsCount || 0,
    upstreamIconCatalogTotal: assetsData.iconsVault?.upstreamCatalogTotal || 36684,
    curatedUiIcons: (assetsData.curatedIcons || []).length,
    phosphorUpstreamIcons: (assetsData.phosphorIcons || []).length,
    classifiedBrandLogos: (assetsData.logos || []).length,
    uiStyles: (assetsData.styles || []).length,
    productProfiles: (assetsData.products || []).length,
    uiReasoningProfiles: (assetsData.reasoning || []).length,
    chartTypes: (assetsData.charts || []).length,
    motionPresets: (assetsData.motion || []).length,
    landingPatterns: (assetsData.landing || []).length,
    uxGuidelines: (assetsData.uxGuidelines || []).length,
    appInterfaceRules: (assetsData.appInterface || []).length,
    reactPerformanceRules: (assetsData.reactPerf || []).length,
    frameworkStacks: Object.keys(assetsData.stacks || {}).length,
    stackGuidelines: Object.values(assetsData.stacks || {}).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0),
    fxComponents: tMeta.fxComponentsCount || 0,
    fxEffects: tMeta.effectsCount || 0,
    uiFragments: tMeta.uiFragmentsCount || 0,
    unslopExamples: tMeta.unslopExamplesCount || 0,
    showcaseScripts: tMeta.showcaseScriptsCount || 0,
    scrollScenes: tMeta.scenesCount || 0,
    motionMoments: tMeta.momentsCount || 0,
    heroRecipes: tMeta.heroesCount || 0,
    backgroundGrounds: tMeta.backgroundsCount || 0,
    diagramPresets: tMeta.diagramPresetsCount || 0,
    objects3dEngines: tMeta.objects3dCount || 0,
    showcaseSites: tMeta.showcaseSitesCount || 0,
    showcaseStyles: tMeta.showcaseStylesCount || 0,
    structuredRecipes: Object.keys(recipesData.recipes || {}).length,
    licenseRegistryEntries: (recipesData.licenses || []).length,
    uiAuditRules: UI_RULE_COUNT,
    svgAuditRules: SVG_RULE_COUNT,
    deterministicMathModes: 10
  };

  const nextManifest = {
    version: TARGET_VERSION,
    meta: {
      name: "frontend-taste",
      version: TARGET_VERSION,
      mcpProtocol: "2025-11-25",
      builtAt: new Date().toISOString(),
      zeroShrinkGuard: !FLAG_ALLOW_REMOVE,
      verifiedStats: stats,
      shards: shardMeta
    },
    topics: nextTopics,
    virtualFileDirectory: baseVfd
  };
  const mInfo = writeShardAtomic("manifest", nextManifest, null);
  nextManifest.meta.shards.manifest = { file: mInfo.file, rawBytes: mInfo.rawBytes, brBytes: mInfo.brBytes };
  writeShardAtomic("manifest", nextManifest, null);

  const totalBrBytes = Object.values(nextManifest.meta.shards).reduce((acc, s) => acc + (s.brBytes || 0), 0);
  const totalBrMB = (totalBrBytes / (1024 * 1024)).toFixed(1);

  if (FLAG_SYNC_META) syncMetadataDocs(stats, TARGET_VERSION, totalBrMB);

  console.log(JSON.stringify({
    ok: true,
    version: TARGET_VERSION,
    elapsedMs: Date.now() - tStart,
    brotliQuality: BROTLI_QUALITY,
    totalBrotliMB: Number(totalBrMB),
    unchangedShardsSkipped: Object.values(shardMeta).filter((s) => s.skipped).length,
    verifiedStats: stats
  }, null, 2));
}

main();
