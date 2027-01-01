import { getVirtualDirectory, getVirtualFile } from "./vault.mjs";
import { aliasArgs, normalizeGrepArgs, READ_ALIASES, TYPE_GLOBS, globToRegExp } from "./tool-args.mjs";

function needsTree(pathPrefix, pattern, fileType, rootName) {
  const p = String(pathPrefix || "").replace(/^\/+/, "").toLowerCase();
  if (p) {
    if (p.startsWith("docs/") || p.startsWith("scripts/") || p.startsWith("rules/")) return false;
    if (p.startsWith(rootName)) return true;
    return false;
  }
  const t = String(fileType || "").toLowerCase();
  if (rootName === "components") {
    if (t && !["js", "ts", "tsx", "css"].includes(t)) return false;
    const g = String(pattern || "").toLowerCase();
    if (g && /\.(?:py|md|mjs|json|svg|html)$/.test(g)) return false;
    return true;
  }
  if (rootName === "templates") {
    if (t && ["html", "css", "js", "svg", "json", "glsl"].includes(t)) return true;
    return false;
  }
  return false;
}

function filterPaths(allPaths, pathPrefix, globPattern, fileType) {
  let paths = allPaths;
  if (pathPrefix) {
    const norm = String(pathPrefix).replace(/^\/+/, "").toLowerCase();
    paths = paths.filter((p) => p.toLowerCase() === norm || p.toLowerCase().startsWith(norm));
  }
  if (fileType) {
    const globs = TYPE_GLOBS[String(fileType).toLowerCase()] || [`*.${fileType}`];
    const regs = globs.map((g) => globToRegExp(g.includes("/") ? g : `**/${g}`));
    paths = paths.filter((p) => regs.some((r) => r.test(p)));
  }
  if (globPattern) {
    const g = String(globPattern);
    const re = globToRegExp(g.includes("/") ? g : `**/${g}`);
    paths = paths.filter((p) => re.test(p));
  }
  return paths;
}

export function globFrontendSource(rawArgs = {}) {
  const includeComponents = needsTree(rawArgs.path, rawArgs.pattern, rawArgs.type, "components");
  const includeTemplates = needsTree(rawArgs.path, rawArgs.pattern, rawArgs.type, "templates");
  const dir = getVirtualDirectory({ includeComponents, includeTemplates });
  const paths = filterPaths(Object.keys(dir).sort(), rawArgs.path, rawArgs.pattern || "**/*", rawArgs.type);
  const limit = Math.min(200, Math.max(1, Number(rawArgs.head_limit) || 60));
  const offset = Math.max(0, Number(rawArgs.offset) || 0);
  const page = paths.slice(offset, offset + limit).map((fp) => {
    const meta = dir[fp];
    return `${fp} (${meta.lines} lines, ${(meta.bytes / 1024).toFixed(1)} KB, shard:${meta.shard})`;
  });
  if (!page.length) return { isError: false, text: `No frontend-taste virtual files matched "${rawArgs.pattern || "*"}".` };
  return { isError: false, text: `# Frontend Taste Virtual Source Files (${paths.length} total, showing ${page.length})\n\n${page.join("\n")}` };
}

export function grepFrontendSource(rawArgs = {}) {
  const { args, error } = normalizeGrepArgs(rawArgs);
  if (error) return { isError: true, text: error };
  if (!args.pattern) return { isError: true, text: 'Parameter "pattern" is required.' };

  let re;
  try {
    const pat = args["-F"] ? String(args.pattern).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : String(args.pattern);
    const wrapped = args["-w"] ? `\\b(?:${pat})\\b` : pat;
    re = new RegExp(wrapped, args["-i"] ? "i" : "");
  } catch (e) {
    return { isError: true, text: `Invalid regex pattern: ${e.message}` };
  }

  const includeComponents = needsTree(args.path, args.glob, args.type, "components");
  const includeTemplates = needsTree(args.path, args.glob, args.type, "templates");
  const dir = getVirtualDirectory({ includeComponents, includeTemplates });
  const paths = filterPaths(Object.keys(dir), args.path, args.glob, args.type).sort((a, b) => {
    const sa = dir[a]?.shard || "", sb = dir[b]?.shard || "";
    return sa < sb ? -1 : sa > sb ? 1 : a.localeCompare(b);
  });
  const mode = args.output_mode || "content";
  const ctxAll = Math.min(10, Math.max(0, Number(args["-C"]) || 0));
  const before = Math.min(10, Math.max(0, args["-B"] !== undefined ? Number(args["-B"]) : ctxAll));
  const after = Math.min(10, Math.max(0, args["-A"] !== undefined ? Number(args["-A"]) : ctxAll));
  const limit = Math.min(mode === "content" ? 100 : 200, Math.max(1, Number(args.head_limit) || 25));
  const offset = Math.max(0, Number(args.offset) || 0);

  if (mode === "files_with_matches" || mode === "count") {
    const rows = [];
    for (const fp of paths) {
      const f = getVirtualFile(fp);
      if (!f || !re.test(f.content)) continue;
      if (mode === "files_with_matches") rows.push(fp);
      else {
        const lines = f.content.split("\n");
        let count = 0;
        for (let i = 0; i < lines.length; i++) if (re.test(lines[i])) count++;
        if (count > 0) rows.push(`${fp}: ${count}`);
      }
      if (rows.length >= offset + limit) break;
    }
    const page = rows.slice(offset, offset + limit);
    if (!page.length) return { isError: false, text: `No matches for /${args.pattern}/ across ${paths.length} virtual files.` };
    return { isError: false, text: `# Frontend Source Grep (${rows.length} matching files, showing ${page.length})\n\n${page.join("\n")}` };
  }

  const hits = [];
  for (const fp of paths) {
    const f = getVirtualFile(fp);
    if (!f || !re.test(f.content)) continue;
    const lines = f.content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (!re.test(lines[i])) continue;
      const start = Math.max(0, i - before);
      const end = Math.min(lines.length - 1, i + after);
      const block = [];
      for (let k = start; k <= end; k++) block.push(`${fp}:${k + 1}${k === i ? ":" : "-"} ${lines[k].slice(0, 220)}`);
      hits.push(block.join("\n"));
      if (hits.length >= offset + limit) break;
    }
    if (hits.length >= offset + limit) break;
  }

  const page = hits.slice(offset, offset + limit);
  if (!page.length) return { isError: false, text: `No content lines matched /${args.pattern}/ across ${paths.length} virtual files.` };
  return {
    isError: false,
    text: `# Frontend Source Grep (${page.length} matches shown across ${paths.length} scanned files)\n\n${page.join("\n--\n")}\n\nNext: call \`read_frontend_source\` with \`file_path\` and \`offset\` to inspect full surrounding source.`
  };
}

export function readFrontendSource(rawArgs = {}) {
  const args = aliasArgs(rawArgs, READ_ALIASES);
  const fp = String(args.file_path || "").replace(/^\/+/, "").trim();
  if (!fp) return { isError: true, text: 'Parameter "file_path" is required (discover paths via glob_frontend_source).' };
  const f = getVirtualFile(fp);
  if (!f) {
    const dir = getVirtualDirectory({ includeComponents: true, includeTemplates: true });
    const suggestions = Object.keys(dir).filter((k) => k.toLowerCase().includes(fp.toLowerCase())).slice(0, 8);
    return {
      isError: true,
      text: `File not found in frontend-taste virtual tree: "${fp}".${suggestions.length ? ` Did you mean:\n- ${suggestions.join("\n- ")}` : " Call glob_frontend_source to list files."}`
    };
  }
  const lines = f.content.split("\n");
  const start = Math.max(1, Number(args.offset) || 1);
  const count = Math.min(250, Math.max(1, Number(args.limit) || 120));
  const end = Math.min(lines.length, start + count - 1);
  const body = lines.slice(start - 1, end).map((l, idx) => `${start + idx}: ${l}`).join("\n");
  return { isError: false, text: `# \`${f.key}\` (lines ${start}–${end} of ${lines.length})\n\n\`\`\`\n${body}\n\`\`\`` };
}
