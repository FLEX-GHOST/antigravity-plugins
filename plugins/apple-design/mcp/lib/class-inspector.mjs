import { loadClassesShard } from "./vault.mjs";

const SEP = "----------------------------------------";
const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const mdTable = (h, rows) => [`| ${h.join(" | ")} |`, `| ${h.map(() => ":---").join(" | ")} |`, ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`)].join("\n");

export function inspectAppleClassData(rawArgs = {}) {
  const q = String(rawArgs.name || rawArgs.symbol || rawArgs.query || "").trim();
  if (!q) return { error: "Parameter 'name' is required (e.g. 'CABackdropLayer', 'MTMaterialLayer', 'UIGlassEffect', '_UILiquidLensView', 'ConcentricRectangle')." };
  const ql = q.toLowerCase();
  const fwFilter = rawArgs.framework ? String(rawArgs.framework).toLowerCase() : "";
  const kind = String(rawArgs.kind || "all").toLowerCase();
  const methFilter = rawArgs.methodFilter ? String(rawArgs.methodFilter).toLowerCase() : "";
  const limit = Math.min(12, Math.max(1, Number(rawArgs.limit) || 4));
  const { data } = loadClassesShard();

  const objcHits = [];
  if (kind === "all" || kind === "objc") {
    for (const [fw, clsMap] of Object.entries(data.objcClasses || {})) {
      if (fwFilter && !fw.toLowerCase().includes(fwFilter)) continue;
      for (const [cname, c] of Object.entries(clsMap || {})) {
        const nl = cname.toLowerCase();
        if (!nl.includes(ql)) continue;
        const score = nl === ql ? 100 : nl.startsWith(ql) ? 50 : 10;
        const instM = methFilter ? (c.instanceMethods || []).filter((m) => m.sel.toLowerCase().includes(methFilter)) : (c.instanceMethods || []);
        const clsM = methFilter ? (c.classMethods || []).filter((m) => m.sel.toLowerCase().includes(methFilter)) : (c.classMethods || []);
        objcHits.push({
          framework: fw, name: cname, classVmaddr: c.classVmaddr,
          instanceStart: c.instanceStart, instanceSize: c.instanceSize,
          ivars: c.ivars || [], instanceMethods: instM, classMethods: clsM,
          totalMethods: (c.instanceMethods?.length || 0) + (c.classMethods?.length || 0), score
        });
      }
    }
  }
  objcHits.sort((a, b) => b.score - a.score || a.name.length - b.name.length);

  const swiftHits = [];
  if (kind === "all" || kind === "swift5") {
    for (const [fw, list] of Object.entries(data.swift5Layouts || {})) {
      if (fwFilter && !fw.toLowerCase().includes(fwFilter)) continue;
      for (const t of list || []) {
        const nl = t.name.toLowerCase();
        const fldHit = (t.fields || []).some((f) => f.name.toLowerCase().includes(ql));
        if (!nl.includes(ql) && !fldHit) continue;
        const shortName = nl.split(".").pop();
        const score = nl === ql || shortName === ql ? 100 : shortName.startsWith(ql) ? 55 : nl.includes(ql) ? 20 : 5;
        swiftHits.push({ framework: fw, ...t, score });
      }
    }
  }
  swiftHits.sort((a, b) => b.score - a.score || a.name.length - b.name.length);

  return {
    query: q,
    iosBuild: "iOS 27.2.1 (24B156)",
    objcMatchesTotal: objcHits.length,
    swift5MatchesTotal: swiftHits.length,
    objcClasses: objcHits.slice(0, limit),
    swift5Types: swiftHits.slice(0, limit)
  };
}

export function formatClassInspection(res) {
  if (!res.objcClasses.length && !res.swift5Types.length) {
    return `No ObjC classes or Swift5 field layouts matched \`${res.query}\` across 1,287 ObjC classes and 1,749 Swift5 layouts. Try \`find_apple_symbol\` or a shorter stem.`;
  }
  const out = [
    `## Apple Binary Class & ABI Layout Inspector — \`${res.query}\` (${res.iosBuild})`,
    `- Matched: **${res.objcMatchesTotal} ObjC classes** (showing ${res.objcClasses.length}) · **${res.swift5MatchesTotal} Swift5 \`__swift5_fieldmd\` types** (showing ${res.swift5Types.length})`,
    ""
  ];

  for (const c of res.objcClasses) {
    out.push(
      `### ObjC \`@interface ${c.name}\` (\`${c.framework}\`)`,
      `- Class VMAddr: \`${c.classVmaddr || "—"}\` · Instance Start/Size: \`${c.instanceStart ?? "?"} B / ${c.instanceSize ?? "?"} B\` · Ivars: **${c.ivars.length}** · Methods: **${c.totalMethods}**`,
      ""
    );
    if (c.ivars.length) {
      out.push(
        "#### Ivar Memory Layout",
        mdTable(["Offset (Hex)", "Offset (Bytes)", "Ivar"], c.ivars.slice(0, 35).map((iv) => [
          iv.byteOffset !== undefined ? `\`+0x${iv.byteOffset.toString(16)}\`` : "—",
          iv.byteOffset ?? "—",
          `\`${iv.name}\``
        ])),
        ""
      );
    }
    const hdr = [`// ${c.framework} · ${res.iosBuild} · size=${c.instanceSize ?? "?"} B`, `@interface ${c.name}`];
    if (c.ivars.length) {
      hdr.push("{");
      for (const iv of c.ivars.slice(0, 24)) hdr.push(`    id ${iv.name}; // +0x${(iv.byteOffset ?? 0).toString(16)}`);
      hdr.push("}");
    }
    for (const m of c.classMethods.slice(0, 20)) hdr.push(`+ (id)${m.sel};${m.cat ? ` /* (${m.cat}) */` : ""} // IMP ${m.imp || "?"}`);
    for (const m of c.instanceMethods.slice(0, 60)) hdr.push(`- (id)${m.sel};${m.cat ? ` /* (${m.cat}) */` : ""} // IMP ${m.imp || "?"}`);
    if (c.instanceMethods.length > 60) hdr.push(`// ... +${c.instanceMethods.length - 60} more selectors (pass methodFilter="..." to narrow)`);
    hdr.push("@end");
    out.push("```objc", hdr.join("\n"), "```", "", SEP, "");
  }

  for (const s of res.swift5Types) {
    out.push(
      `### Swift5 \`${s.kind} ${s.name}\` (\`${s.framework}\`)`,
      `- \`__swift5_fieldmd\` Descriptor VMAddr: \`${s.vmaddr}\`${s.super ? ` · Super: \`${s.super}\`` : ""} · Fields: **${s.fields.length}**`,
      ""
    );
    out.push(mdTable(["#", "Mutability", "Field Name", "Resolved Swift Type"], s.fields.map((f, idx) => [
      idx + 1, f.var ? "`var`" : "`let`", `\`${f.name}\``, `\`${f.type}\``
    ])), "");
    const swLines = [`// ${s.framework} · ${res.iosBuild} · __swift5_fieldmd @ ${s.vmaddr}`, `${s.kind} ${s.name} {`];
    for (const f of s.fields) swLines.push(`    ${f.var ? "var" : "let"} ${f.name}: ${f.type}`);
    swLines.push("}");
    out.push("```swift", swLines.join("\n"), "```", "", SEP, "");
  }
  return out.join("\n").trim();
}
