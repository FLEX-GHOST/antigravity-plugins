import {
  getVirtualDirectory, getVirtualFile, loadDocsShard, loadRecipesShard,
  loadShadersShard, loadAssetsShard, loadSourcesShard, loadClassesShard
} from "./vault.mjs";
import { aliasArgs, normalizeGrepArgs, READ_ALIASES, TYPE_GLOBS, globToRegExp } from "./tool-args.mjs";
import { tokenize } from "./search.mjs";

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

export function grepAppleSource(rawArgs) {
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

  const dir = getVirtualDirectory();
  const paths = filterPaths(Object.keys(dir).sort(), args.path, args.glob, args.type);
  const mode = args.output_mode || "content";
  const ctxAll = Math.min(10, Math.max(0, Number(args["-C"]) || 0));
  const before = Math.min(10, Math.max(0, Number(args["-B"]) ?? ctxAll));
  const after = Math.min(10, Math.max(0, Number(args["-A"]) ?? ctxAll));
  const limit = Math.min(mode === "content" ? 100 : 200, Math.max(1, Number(args.head_limit) || 25));
  const offset = Math.max(0, Number(args.offset) || 0);

  if (mode === "files_with_matches" || mode === "count") {
    const rows = [];
    for (const fp of paths) {
      const f = getVirtualFile(fp);
      if (!f) continue;
      const lines = f.content.split("\n");
      let count = 0;
      for (let i = 0; i < lines.length; i++) if (re.test(lines[i])) count++;
      if (count > 0) rows.push(mode === "count" ? `${fp}: ${count}` : fp);
    }
    const page = rows.slice(offset, offset + limit);
    if (!page.length) return { isError: false, text: `No matches for /${args.pattern}/ across ${paths.length} Apple virtual files.` };
    return { isError: false, text: `# Apple Source Grep (${rows.length} matching files, showing ${page.length})\n\n${page.join("\n")}` };
  }

  const hits = [];
  for (const fp of paths) {
    const f = getVirtualFile(fp);
    if (!f) continue;
    const lines = f.content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (!re.test(lines[i])) continue;
      const start = Math.max(0, i - before);
      const end = Math.min(lines.length - 1, i + after);
      const block = [];
      for (let k = start; k <= end; k++) {
        block.push(`${fp}:${k + 1}${k === i ? ":" : "-"} ${lines[k].slice(0, 220)}`);
      }
      hits.push(block.join("\n"));
      if (hits.length >= offset + limit) break;
    }
    if (hits.length >= offset + limit) break;
  }

  const page = hits.slice(offset, offset + limit);
  if (!page.length) return { isError: false, text: `No content lines matched /${args.pattern}/ across ${paths.length} Apple virtual files.` };
  return {
    isError: false,
    text: `# Apple Source Grep (${page.length} matches shown across ${paths.length} scanned files)\n\n${page.join("\n--\n")}\n\nNext: call \`read_apple_source\` with \`file_path\` and \`offset\` to inspect full surrounding source.`
  };
}

export function globAppleSource(rawArgs = {}) {
  const dir = getVirtualDirectory();
  const paths = filterPaths(Object.keys(dir).sort(), rawArgs.path, rawArgs.pattern || "**/*", rawArgs.type);
  const limit = Math.min(200, Math.max(1, Number(rawArgs.head_limit) || 60));
  const offset = Math.max(0, Number(rawArgs.offset) || 0);
  const page = paths.slice(offset, offset + limit).map((fp) => {
    const meta = dir[fp];
    return `${fp} (${meta.lines} lines, ${(meta.bytes / 1024).toFixed(1)} KB, shard:${meta.shard})`;
  });
  if (!page.length) return { isError: false, text: `No Apple virtual source files matched "${rawArgs.pattern || "*"}".` };
  return { isError: false, text: `# Apple Virtual Source Files (${paths.length} total, showing ${page.length})\n\n${page.join("\n")}` };
}

export function readAppleSource(rawArgs) {
  const args = aliasArgs(rawArgs, READ_ALIASES);
  const fp = String(args.file_path || "").replace(/^\/+/, "").trim();
  if (!fp) return { isError: true, text: 'Parameter "file_path" is required (discover paths via glob_apple_source).' };
  const f = getVirtualFile(fp);
  if (!f) {
    const dir = getVirtualDirectory();
    const suggestions = Object.keys(dir).filter((k) => k.toLowerCase().includes(fp.toLowerCase())).slice(0, 8);
    return {
      isError: true,
      text: `File not found in Apple virtual source tree: "${fp}".${suggestions.length ? ` Did you mean:\n- ${suggestions.join("\n- ")}` : " Call glob_apple_source to list files."}`
    };
  }
  const lines = f.content.split("\n");
  const start = Math.max(1, Number(args.offset) || 1);
  const count = Math.min(250, Math.max(1, Number(args.limit) || 120));
  const end = Math.min(lines.length, start + count - 1);
  const body = lines.slice(start - 1, end).map((l, idx) => `${start + idx}: ${l}`).join("\n");
  return { isError: false, text: `# \`${f.key}\` (lines ${start}–${end} of ${lines.length})\n\n\`\`\`\n${body}\n\`\`\`` };
}

export function findAppleSymbol(rawArgs = {}) {
  const sym = String(rawArgs.symbol || rawArgs.query || "").trim();
  if (!sym) return { isError: true, text: 'Parameter "symbol" is required.' };
  const ql = sym.toLowerCase();
  const kind = String(rawArgs.kind || "all").toLowerCase();
  const limit = Math.min(60, Math.max(1, Number(rawArgs.limit) || 20));
  const results = [];

  if (kind === "all" || kind === "swift5" || kind === "objc") {
    const { data: rec } = loadRecipesShard();
    const { data: cls } = loadClassesShard();
    if (kind === "all" || kind === "swift5") {
      for (const [fw, list] of Object.entries(cls.swift5Layouts || {})) {
        for (const t of list || []) {
          if (t.name.toLowerCase().includes(ql) || t.vmaddr.toLowerCase() === ql) {
            results.push({ kind: "swift5-layout", framework: fw, typeKind: t.kind, name: t.name, vmaddr: t.vmaddr, fieldsCount: t.fields?.length || 0, exact: t.name.toLowerCase() === ql || t.name.toLowerCase().endsWith(`.${ql}`) });
          }
        }
      }
      for (const [fw, map] of [["DesignLibrary", rec.swiftTypes.designLibrary], ["SwiftUICore", rec.swiftTypes.swiftUICore]]) {
        for (const [tName, schema] of Object.entries(map || {})) {
          if (tName.toLowerCase().includes(ql)) {
            results.push({ kind: "swift5-schema", framework: fw, name: tName, fieldsCount: Array.isArray(schema?.fields) ? schema.fields.length : undefined, exact: tName.toLowerCase() === ql });
          }
        }
      }
      for (const [fw, proof] of Object.entries(rec.machoProofs || {})) {
        for (const t of proof.matched_swift5_types || []) {
          if (t.name.toLowerCase().includes(ql) || t.vmaddr.toLowerCase() === ql) {
            results.push({ kind: "macho-swift5", framework: fw, typeKind: t.kind, name: t.name, vmaddr: t.vmaddr, exact: t.name.toLowerCase() === ql || t.vmaddr.toLowerCase() === ql });
          }
        }
      }
    }
    if (kind === "all" || kind === "objc") {
      for (const [fw, cMap] of Object.entries(cls.objcClasses || {})) {
        for (const [cname, c] of Object.entries(cMap || {})) {
          if (cname.toLowerCase().includes(ql)) {
            results.push({ kind: "objc-classdump", framework: fw, name: cname, instanceSize: c.instanceSize, ivarsCount: c.ivars?.length || 0, methodsCount: (c.instanceMethods?.length || 0) + (c.classMethods?.length || 0), exact: cname.toLowerCase() === ql });
          }
        }
      }
      for (const [fw, proof] of Object.entries(rec.machoProofs || {})) {
        for (const c of proof.matched_objc_classes || []) {
          if (c.toLowerCase().includes(ql)) results.push({ kind: "macho-objc-class", framework: fw, name: c, exact: c.toLowerCase() === ql });
        }
      }
    }
  }

  if (kind === "all" || kind === "air-shader") {
    const { data: sh } = loadShadersShard();
    for (const [osVer, fw, fn, stage, lines, entries, bindings, consts] of sh.airIndex || []) {
      const hay = `${fn} ${(entries || []).join(" ")}`.toLowerCase();
      if (hay.includes(ql)) {
        results.push({ kind: "air-2.9-shader", os: osVer, framework: fw, name: fn, stage, lines, entries: entries.slice(0, 4), bindings: bindings.slice(0, 6), consts: consts.slice(0, 6), exact: fn.toLowerCase() === ql });
      }
    }
  }

  if (kind === "all" || kind === "asm") {
    const { data: src } = loadSourcesShard();
    for (const fn of src.arm64AsmIndex || []) {
      const hay = `${fn.symbol} ${fn.file} ${fn.addr} ${(fn.callees || []).join(" ")} ${(fn.fmov || []).join(" ")}`.toLowerCase();
      if (hay.includes(ql)) {
        results.push({ kind: "arm64e-asm", file: fn.file, symbol: fn.symbol, addr: fn.addr, sizeBytes: fn.size_bytes, insns: fn.insns, fmov: fn.fmov, callees: (fn.callees || []).slice(0, 6), exact: fn.addr.toLowerCase() === ql || fn.symbol.toLowerCase() === ql });
      }
    }
  }

  if (kind === "all" || kind === "ca-atom") {
    const { data: ast } = loadAssetsShard();
    for (const [id, atom] of Object.entries(ast.assets?.caAtoms || {})) {
      if (String(atom).toLowerCase().includes(ql)) {
        results.push({ kind: "quartzcore-ca-atom", atomId: Number(id), name: atom, exact: String(atom).toLowerCase() === ql });
      }
    }
  }

  if (kind === "all" || kind === "framework-symbol" || kind === "function") {
    const { data: src } = loadSourcesShard();
    for (const [fp, txt] of Object.entries(src.files || {})) {
      if (!(fp.startsWith("symbols/") || fp.startsWith("webkit/"))) continue;
      const lines = txt.split("\n");
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(ql)) {
          results.push({ kind: "framework-symbol", file: fp, line: i + 1, text: lines[i].trim().slice(0, 180), exact: false });
          if (results.length > 250) break;
        }
      }
    }
  }

  results.sort((a, b) => Number(b.exact) - Number(a.exact));
  return { isError: false, text: JSON.stringify({ symbol: sym, totalFound: results.length, results: results.slice(0, limit) }, null, 2) };
}

export function diffAppleVersions(rawArgs = {}) {
  const focus = String(rawArgs.topic || rawArgs.query || "").trim().toLowerCase();
  const { data: rec } = loadRecipesShard();
  const { data: docs } = loadDocsShard();
  const caDiff = rec.recipes["cafilter:CAFilterKeysDiff27"]?.data || {};
  const macRecipes = Object.values(rec.recipes).filter((r) => r.category === "macos-corematerial").map((r) => r.name);
  const diffChunks = docs.chunks
    .filter((c) => c.topicId === "/apple/evidence-and-diffs" && /diff|solarium|calistoga|26\.6\.2|27\.2\.1|cross-os|webkit|myth/i.test(`${c.heading} ${c.content}`))
    .filter((c) => !focus || tokenize(focus).some((t) => `${c.heading} ${c.content}`.toLowerCase().includes(t)))
    .slice(0, 4);

  const out = [
    "# Apple Liquid Glass Version Diff: Solarium (`26.6.2`) -> Calistoga (`iOS 27.2.1` & `macOS 27.2.1`)",
    "",
    "## New CAFilter Keys Added in `iOS 27.2.1` (`DesignLibrary` & `QuartzCore`)",
    `- \`designlibrary_new_in_27\` (${(caDiff.designlibrary_new_in_27 || []).length}): ${(caDiff.designlibrary_new_in_27 || []).slice(0, 35).join(", ")}`,
    `- \`quartzcore_new_in_27\` (${(caDiff.quartzcore_new_in_27 || []).length}): ${(caDiff.quartzcore_new_in_27 || []).slice(0, 35).join(", ")}`,
    `- \`macOS 27.2.1 (26B131) CoreMaterial Recipes\` (${macRecipes.length}): ${macRecipes.slice(0, 18).join(", ")}`,
    ""
  ];
  for (const c of diffChunks) out.push("---", `### ${c.breadcrumb}`, "", c.content, "");
  return { isError: false, text: out.join("\n") };
}
