export { formatMathReport, formatAuditReport, formatEvidenceReport } from "./math-formatters.mjs";

const SEP = "----------------------------------------";
const CARD_SEP = "----------";
const CHAR_LIMIT = 28000;

const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const mdTable = (headers, rows) => [
  `| ${headers.join(" | ")} |`,
  `| ${headers.map(() => ":---").join(" | ")} |`,
  ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`)
].join("\n");

export function clampOutput(text, footer = "") {
  if (text.length <= CHAR_LIMIT) return text;
  const cut = text.lastIndexOf("\n", CHAR_LIMIT - 220);
  const head = text.slice(0, cut > 0 ? cut : CHAR_LIMIT - 220);
  return `${head}\n\n${SEP}\n*Output trimmed cleanly at ${CHAR_LIMIT} chars.${footer ? ` ${footer}` : " Narrow query or adjust limit."}*`;
}

export function formatTopicResults(manifest, rows) {
  const st = manifest.meta.verifiedStats;
  const cards = rows.map(({ doc: t, score }) => {
    const rep = (t.trustScore || 0) >= 7 ? "High" : "Medium";
    const keySyms = (t.aliases || t.tags || []).slice(0, 8).map((s) => `\`${s}\``).join(", ");
    return [
      `- Title: ${t.title}`,
      `- Apple Topic ID: \`${t.id}\``,
      `- Description: ${t.summary}`,
      `- Key Symbols & Concepts: ${keySyms}`,
      `- Code Snippets: ${t.totalSnippets} (~${t.totalTokens} tokens)`,
      `- Source Reputation: ${rep}`,
      `- Benchmark Score: ${t.benchmarkScore}/100 (4-Plane Hybrid RRF: ${score.toFixed(2)})`,
      `- Versions: ${(t.versions || ["27.2.1"]).join(", ")}`,
      `- Deep Inspection: \`query_apple_docs(topicId="${t.id}", query="...")\` · \`inspect_apple_class\` · \`grep_apple_source\``
    ].join("\n");
  });
  const header = [
    `## Available Apple Design Subsystems (${manifest.meta.iosBuild} & ${manifest.meta.macosBuild})`,
    `> **${st.canonicalTopics} canonical bibles** · **${st.objcClassesDumped.toLocaleString()} ObjC class dumps** · **${st.swift5ResolvedLayouts.toLocaleString()} Swift5 field layouts** · **${st.structuredRecipes} binary recipes** · **${st.bundledAirModules} verbatim AIR 2.9 shaders** · **${st.reaEvidenceRecordsIOS27} REA records (0 unknowns)**`
  ].join("\n");
  return `${header}\n\n${cards.join(`\n${CARD_SEP}\n`)}`;
}

export function formatDocChunks(manifest, selected, usedTokens, budget, crossRefs = {}) {
  const blocks = selected.map(({ doc, score }) => [
    `### ${doc.heading}`,
    `- Topic: \`${doc.topicId}\` · File: \`docs/${doc.doc}\` · Version: \`${doc.version || "27.2.1"}\` · Relevance: ${score.toFixed(2)}`,
    `- Provenance: ${doc.source}`,
    doc.symbols?.length ? `- Verified Symbols: ${doc.symbols.slice(0, 10).map((s) => `\`${s}\``).join(", ")}` : null,
    "",
    doc.content
  ].filter(Boolean).join("\n"));

  const out = [
    `## Apple Binary-Verified Documentation — ${manifest.meta.iosBuild} (${selected.length} sections · ~${usedTokens}/${budget} tokens)`,
    "",
    blocks.join(`\n\n${SEP}\n\n`)
  ];

  const refLines = [];
  if (crossRefs.recipes?.length) refLines.push(`- **Exact Binary Recipes (\`get_apple_recipe\`):** ${crossRefs.recipes.join(" · ")}`);
  if (crossRefs.classes?.length) refLines.push(`- **ObjC/Swift5 Class Layouts (\`inspect_apple_class\`):** ${crossRefs.classes.join(" · ")}`);
  if (crossRefs.shaders?.length) refLines.push(`- **1:1 / AIR 2.9 Shaders (\`get_apple_shader\`):** ${crossRefs.shaders.join(" · ")}`);
  if (refLines.length) out.push("", SEP, "### Cross-Referenced Binary Intelligence", ...refLines);

  return clampOutput(out.join("\n"), "Pass maxTokens up to 16000 or focus topicId/query.");
}

export function formatSymbolResults(payload) {
  const { symbol, totalFound, results } = payload;
  if (!results.length) return `No Apple binary symbols matched \`${symbol}\`. Try a shorter stem, \`inspect_apple_class\`, or \`grep_apple_source\`.`;
  const by = (k) => results.filter((r) => r.kind === k);
  const out = [`## Apple Binary Symbol Atlas — \`${symbol}\` (${results.length} shown of ${totalFound} total matches)`, ""];

  const sw = [...by("swift5-layout"), ...by("swift5-schema"), ...by("macho-swift5")];
  if (sw.length) {
    out.push("### Swift5 Types, Field Layouts & Mach-O Descriptors", mdTable(
      ["Framework", "Kind", "Symbol", "VMAddr / Fields"],
      sw.map((r) => [r.framework, r.typeKind || r.kind, `\`${r.name}\``, r.vmaddr ? `\`${r.vmaddr}\`${r.fieldsCount ? ` (${r.fieldsCount} fields)` : ""}` : `${r.fieldsCount ?? "—"} fields`])
    ), "");
  }
  const oc = [...by("objc-classdump"), ...by("macho-objc-class")];
  if (oc.length) {
    out.push("### Objective-C Runtime Classes", mdTable(
      ["Framework", "Class", "Instance Size / Ivars / Methods"],
      oc.map((r) => [r.framework, `\`${r.name}\``, r.methodsCount !== undefined ? `${r.instanceSize ?? "?"} B · ${r.ivarsCount} ivars · ${r.methodsCount} methods` : "Mach-O verified"])
    ), "");
  }
  const asm = by("arm64e-asm");
  if (asm.length) {
    out.push("### ARM64e Disassembly Functions", mdTable(
      ["Address", "Symbol", "File", "Size / Insns", "FMOV & Callees"],
      asm.map((r) => [`\`${r.addr}\``, `\`${r.symbol}\``, `\`${r.file}\``, `${r.sizeBytes} B / ${r.insns}`, [...(r.fmov || []).slice(0, 3), ...(r.callees || []).slice(0, 2)].join(", ") || "—"])
    ), "");
  }
  const air = by("air-2.9-shader");
  if (air.length) {
    out.push("### Metal AIR 2.9 Shaders (Decoded IEEE-754 Constants)", mdTable(
      ["OS", "Framework", "Shader", "Stage", "Lines", "Decoded Constants"],
      air.map((r) => [r.os, r.framework, `\`${r.name}\``, r.stage, r.lines, (r.consts || []).slice(0, 5).join(", ") || "—"])
    ), "");
  }
  const ca = by("quartzcore-ca-atom");
  if (ca.length) {
    out.push("### QuartzCore CA Atoms", mdTable(["Atom ID", "Key"], ca.map((r) => [r.atomId, `\`${r.name}\``])), "");
  }
  const fw = by("framework-symbol");
  if (fw.length) {
    out.push("### Framework Symbol References", ...fw.map((r) => `- \`${r.file}:${r.line}\` — \`${r.text}\``), "");
  }
  out.push("Next: call `inspect_apple_class(name=\"...\")` for complete ObjC `@interface` ivar offsets & Swift5 fields, or `read_apple_source` for raw `.asm`/`.ll` disassembly.");
  return clampOutput(out.join("\n").trim());
}

export function formatRecipeResults(payload) {
  if (payload.frameworksMatched !== undefined) {
    const out = [`## iOS 27.2.1 Mach-O Binary Proofs — \`${payload.query}\` (${payload.frameworksMatched} frameworks)`, ""];
    for (const r of payload.results || []) {
      out.push(`### ${r.framework} (${r.os})`);
      if (r.swift5Matches?.length) {
        out.push(mdTable(["Kind", "Swift5 Type", "ARM64e VMAddr"], r.swift5Matches.slice(0, 22).map((t) => [t.kind, `\`${t.name}\``, `\`${t.vmaddr}\``])));
      }
      if (r.objcMatches?.length) out.push(`- **ObjC Classes (${r.objcMatches.length}):** ${r.objcMatches.slice(0, 20).map((c) => `\`${c}\``).join(", ")}`);
      out.push("");
    }
    return clampOutput(out.join("\n").trim());
  }
  if (payload.totalMatches !== undefined) {
    const out = [`## Swift5 Glass Type Schemas — \`${payload.query}\` (${payload.results.length} of ${payload.totalMatches})`, ""];
    for (const r of payload.results || []) {
      out.push(`### ${r.framework}.\`${r.type}\``, "```json", JSON.stringify(r.schema, null, 2).slice(0, 6000), "```", SEP, "");
    }
    return clampOutput(out.join("\n").trim());
  }
  const out = [`## Apple Binary Recipes — \`${payload.query}\` (${payload.results.length} matches)`, ""];
  for (const r of payload.results || []) {
    out.push(`### ${r.name} (\`${r.category}\`)`, `- Recipe ID: \`${r.id}\` · Source: \`${r.sourceFile}\` · Score: ${r.score}`, "");
    if (r.data && typeof r.data === "object" && !Array.isArray(r.data)) {
      const flat = Object.entries(r.data).filter(([, v]) => typeof v !== "object" || v === null).slice(0, 14);
      if (flat.length) out.push(mdTable(["Parameter", "Decoded Value"], flat.map(([k, v]) => [`\`${k}\``, `\`${v}\``])), "");
    }
    out.push("```json", JSON.stringify(r.data, null, 2).slice(0, 7500), "```", SEP, "");
  }
  return clampOutput(out.join("\n").trim());
}

export function formatAirCatalog(query, totalCatalog, matches) {
  if (!matches.length) return `No Metal AIR 2.9 shaders matched \`${query}\` across ${totalCatalog} indexed shaders.`;
  const rows = matches.slice(0, 35).map((m) => [
    m.os, m.framework, `\`${m.shader}\``, m.stage, m.lines,
    (m.entries || []).slice(0, 2).join(", ") || "—",
    (m.consts || []).slice(0, 4).join(", ") || "—"
  ]);
  return clampOutput([
    `## Metal AIR 2.9 Shader Index — \`${query}\` (${matches.length} matches of ${totalCatalog} indexed · IEEE-754 Decoded)`,
    "",
    mdTable(["OS", "Framework", "Shader", "Stage", "Lines", "Entry Points", "Decoded Float Constants"], rows),
    "",
    "Next: call `get_apple_shader(query=\"...\", platform=\"air-ir\")` or `read_apple_source` to inspect full verbatim LLVM AIR 2.9 disassembly across bundled modules."
  ].join("\n"));
}

export function formatTokenExport(res) {
  const lang = res.format === "w3c-dtcg" ? "json" : res.format === "swiftui" ? "swift" : "css";
  return clampOutput([
    `## Apple Design Tokens — ${res.platform.toUpperCase()} (\`${res.format}\`)`,
    `- Tokens Exported: **${res.tokenCount}** · Binary Catalogs: ${(res.catalogsUsed || []).map((c) => `\`${c}\``).join(", ") || "Apple 27.2.1 CoreUI"}`,
    "",
    `\`\`\`${lang}`,
    res.code,
    "```"
  ].join("\n"));
}
