import {
  getVirtualDirectory, getVirtualFile, loadApiSchemaShard, loadSpecsShard
} from "./vault.mjs";

function globToRegExp(glob) {
  const esc = String(glob || "**/*")
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "__DBLSTAR__")
    .replace(/\*/g, "[^/]*")
    .replace(/__DBLSTAR__/g, ".*")
    .replace(/\?/g, "[^/]");
  return new RegExp(`^${esc}$`, "i");
}

function filterPaths(allPaths, pathPrefix, globPattern) {
  let paths = allPaths;
  if (pathPrefix) {
    const norm = String(pathPrefix).replace(/^\/+/, "").toLowerCase();
    paths = paths.filter((p) => p.toLowerCase() === norm || p.toLowerCase().startsWith(norm));
  }
  if (globPattern) {
    const g = String(globPattern);
    const re = globToRegExp(g.includes("/") ? g : `**/${g}`);
    paths = paths.filter((p) => re.test(p));
  }
  return paths;
}

export function globTelegramSource(args = {}) {
  const dir = getVirtualDirectory();
  const paths = filterPaths(Object.keys(dir).sort(), args.path, args.pattern || "**/*");
  const limit = Math.min(200, Math.max(1, Number(args.head_limit) || 60));
  const offset = Math.max(0, Number(args.offset) || 0);
  const page = paths.slice(offset, offset + limit).map((fp) => {
    const meta = dir[fp];
    return `${fp} (${meta.lines} lines, ${(meta.bytes / 1024).toFixed(1)} KB, shard:${meta.shard})`;
  });
  if (!page.length) return { isError: false, text: `No virtual Telegram files matched "${args.pattern || "*"}".` };
  return { isError: false, text: `# Telegram Virtual Source Files (${paths.length} total, showing ${page.length})\n\n${page.join("\n")}` };
}

export function grepTelegramSource(args = {}) {
  if (!args.pattern) return { isError: true, text: 'Parameter "pattern" is required.' };
  let re;
  try {
    const pat = args["-F"] ? String(args.pattern).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : String(args.pattern);
    re = new RegExp(pat, args["-i"] ? "i" : "");
  } catch (e) {
    return { isError: true, text: `Invalid regex pattern: ${e.message}` };
  }
  const dir = getVirtualDirectory();
  const paths = filterPaths(Object.keys(dir).sort(), args.path, args.glob);
  const mode = args.output_mode || "content";
  const ctx = Math.min(10, Math.max(0, Number(args["-C"]) || 0));
  const limit = Math.min(mode === "content" ? 100 : 200, Math.max(1, Number(args.head_limit) || 25));
  const offset = Math.max(0, Number(args.offset) || 0);

  if (mode === "files_with_matches" || mode === "count") {
    const rows = [];
    for (const fp of paths) {
      const f = getVirtualFile(fp);
      if (!f) continue;
      let count = 0;
      for (const l of f.content.split("\n")) if (re.test(l)) count++;
      if (count > 0) rows.push(mode === "count" ? `${fp}: ${count}` : fp);
    }
    const page = rows.slice(offset, offset + limit);
    if (!page.length) return { isError: false, text: `No matches for /${args.pattern}/ across ${paths.length} files.` };
    return { isError: false, text: `# Telegram Source Grep (${rows.length} files matched)\n\n${page.join("\n")}` };
  }

  const hits = [];
  for (const fp of paths) {
    const f = getVirtualFile(fp);
    if (!f) continue;
    const lines = f.content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (!re.test(lines[i])) continue;
      const s = Math.max(0, i - ctx);
      const e = Math.min(lines.length - 1, i + ctx);
      const block = [];
      for (let k = s; k <= e; k++) block.push(`${fp}:${k + 1}${k === i ? ":" : "-"} ${lines[k].slice(0, 220)}`);
      hits.push(block.join("\n"));
      if (hits.length >= offset + limit) break;
    }
    if (hits.length >= offset + limit) break;
  }
  const page = hits.slice(offset, offset + limit);
  if (!page.length) return { isError: false, text: `No lines matched /${args.pattern}/ across ${paths.length} files.` };
  return {
    isError: false,
    text: `# Telegram Source Grep (${page.length} matches shown)\n\n${page.join("\n--\n")}\n\nNext: call \`read_telegram_source(file_path, offset, limit)\` to inspect full context.`
  };
}

export function readTelegramSource(args = {}) {
  const fp = String(args.file_path || "").replace(/^\/+/, "").trim();
  if (!fp) return { isError: true, text: 'Parameter "file_path" is required (list paths via glob_telegram_source).' };
  const f = getVirtualFile(fp);
  if (!f) {
    const suggestions = Object.keys(getVirtualDirectory()).filter((k) => k.toLowerCase().includes(fp.toLowerCase())).slice(0, 8);
    return { isError: true, text: `File not found: "${fp}".${suggestions.length ? ` Did you mean:\n- ${suggestions.join("\n- ")}` : ""}` };
  }
  const lines = f.content.split("\n");
  const start = Math.max(1, Number(args.offset) || 1);
  const count = Math.min(250, Math.max(1, Number(args.limit) || 120));
  const end = Math.min(lines.length, start + count - 1);
  const body = lines.slice(start - 1, end).map((l, idx) => `${start + idx}: ${l}`).join("\n");
  return { isError: false, text: `# \`${f.key}\` (lines ${start}–${end} of ${lines.length})\n\n\`\`\`\n${body}\n\`\`\`` };
}

export function findTelegramSymbol(args = {}) {
  const sym = String(args.symbol || "").trim();
  if (!sym) return { error: 'Parameter "symbol" is required.' };
  const ql = sym.toLowerCase();
  const kind = String(args.kind || "all").toLowerCase();
  const limit = Math.min(60, Math.max(1, Number(args.limit) || 20));
  const results = [];

  if (kind === "all" || kind === "method" || kind === "type") {
    const { data: api } = loadApiSchemaShard();
    if (kind === "all" || kind === "method") {
      for (const m of Object.values(api.methods || {})) {
        if (m.name.toLowerCase().includes(ql)) {
          results.push({ kind: "method", name: m.name, section: m.section, params: m.params?.length || 0, url: m.url, exact: m.name.toLowerCase() === ql });
        }
      }
    }
    if (kind === "all" || kind === "type") {
      for (const t of Object.values(api.types || {})) {
        if (t.name.toLowerCase().includes(ql)) {
          results.push({ kind: "type", name: t.name, section: t.section, fields: t.fields?.length || 0, subtypes: t.subtypes?.length || 0, url: t.url, exact: t.name.toLowerCase() === ql });
        }
      }
    }
  }

  if (kind === "all" || ["rich-block", "rich-text", "update", "error", "mtproto"].includes(kind)) {
    const { data: sp } = loadSpecsShard();
    const scan = (arr, kName, fields) => {
      for (const item of arr || []) {
        const hay = fields.map((f) => String(item[f] || "")).join(" ").toLowerCase();
        if (hay.includes(ql)) {
          results.push({ kind: kName, ...item, exact: fields.some((f) => String(item[f] || "").toLowerCase() === ql) });
        }
      }
    };
    if (kind === "all" || kind === "rich-block") scan(sp.richBlocks, "rich-block", ["astType", "typeTag", "htmlTag", "mtproto"]);
    if (kind === "all" || kind === "rich-text") scan(sp.richTexts, "rich-text", ["astType", "html", "notes"]);
    if (kind === "all" || kind === "update") scan(sp.updateTypes, "update", ["field", "type", "notes"]);
    if (kind === "all" || kind === "error") scan(sp.errorCodes, "error", ["code", "pattern", "cause", "fix"]);
    if (kind === "all" || kind === "mtproto") scan(sp.mtprotoMap, "mtproto", ["mtproto", "botApi", "html", "notes"]);
  }

  results.sort((a, b) => Number(b.exact) - Number(a.exact));
  return { symbol: sym, totalFound: results.length, results: results.slice(0, limit) };
}

export function diffTelegramVersions(args = {}) {
  const { data: api } = loadApiSchemaShard();
  const ver = String(args.version || "").trim().toLowerCase();
  const q = String(args.query || "").trim().toLowerCase();
  let entries = api.changelog || [];
  if (ver && ver !== "all") entries = entries.filter((e) => e.version.toLowerCase().includes(ver) || e.date.toLowerCase().includes(ver));
  if (q) entries = entries.filter((e) => `${e.version} ${e.date} ${e.items.join(" ")}`.toLowerCase().includes(q));
  return { versionFilter: ver || "all", query: q || "", totalVersions: entries.length, releases: entries.slice(0, 12) };
}
