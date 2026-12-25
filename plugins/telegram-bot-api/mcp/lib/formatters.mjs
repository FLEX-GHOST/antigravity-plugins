export function formatTopicResults(manifest, rows) {
  const lines = [
    `# Telegram Bot API ${manifest.meta.botApiVersion} (${manifest.meta.botApiDate}) — Topic Resolution`,
    `> Indexed: **${manifest.meta.verifiedStats.methods}** official methods · **${manifest.meta.verifiedStats.types}** official types · **${manifest.meta.verifiedStats.topics}** canonical bibles · **${manifest.meta.verifiedStats.recipes}** recipes · **${manifest.meta.verifiedStats.auditRules}** audit rules`,
    "",
    "| Topic ID | Title | Score | Summary |",
    "| :--- | :--- | :---: | :--- |"
  ];
  for (const { doc, score } of rows) {
    lines.push(`| \`${doc.id}\` | ${doc.title} | ${score.toFixed(1)} | ${doc.summary} |`);
  }
  lines.push("", "Next: call `query_telegram_docs(topicId, query)` or `inspect_telegram_method` / `inspect_telegram_type`.");
  return lines.join("\n");
}

export function formatDocChunks(manifest, selected, usedTokens, budget, crossRefs) {
  const lines = [
    `# Telegram Bot API ${manifest.meta.botApiVersion} Documentation (${selected.length} sections · ~${usedTokens}/${budget} tokens)`
  ];
  if (crossRefs.methods?.length) lines.push(`- **Related Methods:** ${crossRefs.methods.join(" · ")}`);
  if (crossRefs.types?.length) lines.push(`- **Related Types:** ${crossRefs.types.join(" · ")}`);
  if (crossRefs.recipes?.length) lines.push(`- **Related Recipes:** ${crossRefs.recipes.join(" · ")}`);
  lines.push("");
  for (const { doc, score } of selected) {
    lines.push("---", `## ${doc.breadcrumb}  *(topic: \`${doc.topicId}\` · score: ${score.toFixed(1)})*`, "", doc.content, "");
  }
  return lines.join("\n");
}

export function formatMethodInspection(res) {
  const lines = [`# Official Telegram Bot API ${res.botApiVersion} Method Inspection (\`${res.query}\`)`, ""];
  for (const m of res.results) {
    lines.push(`## \`${m.name}\`  *(${m.section})*`);
    lines.push(`- **Endpoint:** \`POST https://api.telegram.org/bot<token>/${m.name}\``);
    lines.push(`- **Official Anchor:** ${m.url}`);
    if (m.description) lines.push("", m.description);
    if (m.params?.length) {
      lines.push("", "| Parameter | Type | Required | Description |", "| :--- | :--- | :---: | :--- |");
      for (const p of m.params) {
        lines.push(`| \`${p.name}\` | \`${p.type}\` | ${p.required ? "**Yes**" : "Optional"} | ${p.description.replace(/\|/g, "\\|")} |`);
      }
    } else {
      lines.push("", "_Requires no parameters._");
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function formatTypeInspection(res) {
  const lines = [`# Official Telegram Bot API ${res.botApiVersion} Type Inspection (\`${res.query}\`)`, ""];
  for (const t of res.results) {
    lines.push(`## \`${t.name}\`  *(${t.section})*`);
    lines.push(`- **Official Anchor:** ${t.url}`);
    if (t.description) lines.push("", t.description);
    if (t.subtypes?.length) {
      lines.push("", `**Union Subtypes (${t.subtypes.length}):** ${t.subtypes.map((s) => `\`${s}\``).join(", ")}`);
    }
    if (t.fields?.length) {
      lines.push("", "| Field | Type | Optional | Description |", "| :--- | :--- | :---: | :--- |");
      for (const f of t.fields) {
        lines.push(`| \`${f.name}\` | \`${f.type}\` | ${f.optional ? "Optional" : "**Required**"} | ${f.description.replace(/\|/g, "\\|")} |`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function formatWebAppInspection(res) {
  const lines = [`# Official Telegram Mini Apps JS SDK (\`${res.query}\` · ${res.results.length} matched)`, ""];
  for (const item of res.results) {
    lines.push(`## \`${item.name}\``);
    lines.push(`- **Official Anchor:** ${item.url}`);
    if (item.description) lines.push("", item.description);
    if (item.rows?.length) {
      lines.push("", "| Member / Event | Type / Signature | Description |", "| :--- | :--- | :--- |");
      for (const r of item.rows) {
        lines.push(`| \`${r.name}\` | \`${r.type}\` | ${r.description.replace(/\|/g, "\\|")} |`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function formatSymbolResults(res) {
  const lines = [`# Telegram Symbol Search: \`${res.symbol}\` (${res.totalFound} found, showing ${res.results.length})`, ""];
  lines.push("| Kind | Name / Key | Details |", "| :--- | :--- | :--- |");
  for (const r of res.results) {
    const nm = r.name || r.astType || r.field || r.code || r.mtproto || "";
    const detail = r.section
      ? `${r.section} (${r.params !== undefined ? `${r.params} params` : `${r.fields || 0} fields`})`
      : r.botApi
        ? `Bot API: \`${r.botApi}\` · HTML: \`${r.html || "-"}\` — ${r.notes || ""}`
        : r.fix
          ? `${r.cause} → ${r.fix}`
          : `${r.htmlTag || r.html || r.type || ""} ${r.notes || ""}`.trim();
    lines.push(`| \`${r.kind}\` | \`${nm}\` | ${detail.replace(/\|/g, "\\|")} |`);
  }
  return lines.join("\n");
}

export function formatVersionDiff(res) {
  const lines = [`# Official Telegram Bot API Changelog (${res.totalVersions} releases matched)`, ""];
  for (const rel of res.releases) {
    lines.push(`## ${rel.version} (${rel.date})`, "");
    for (const it of rel.items.slice(0, 30)) lines.push(`- ${it}`);
    lines.push("");
  }
  return lines.join("\n");
}

export function formatRecipes(res) {
  const lines = [`# Telegram Production Recipes (\`${res.query}\` · ${res.results.length} matched)`, ""];
  for (const r of res.results) {
    lines.push(`## ${r.title}  *(\`${r.category}:${r.name}\`)*`);
    if (r.summary) lines.push(r.summary);
    if (r.notes) lines.push("", `> **Production Invariants:** ${r.notes}`);
    if (r.code) lines.push("", `\`\`\`${r.lang || "json"}`, r.code, "```");
    lines.push("");
  }
  return lines.join("\n");
}

export function formatSpecs(res) {
  const lines = [`# Telegram Spec Table: \`${res.kind}\` (${res.results.length} of ${res.total})`, ""];
  if (!res.results.length) return `No spec entries matched "${res.query}" in kind '${res.kind}'.`;
  const cols = Object.keys(res.results[0]);
  lines.push(`| ${cols.join(" | ")} |`);
  lines.push(`| ${cols.map(() => ":---").join(" | ")} |`);
  for (const row of res.results) {
    lines.push(`| ${cols.map((c) => String(row[c] ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")).join(" | ")} |`);
  }
  return lines.join("\n");
}

export function formatValidation(res) {
  const status = res.valid === undefined ? "COMPUTED" : res.valid ? "PASS" : "FAIL";
  const lines = [`# Telegram Deterministic Validator — \`${res.mode}\` [${status}]`, "", "```json", JSON.stringify(res, null, 2), "```"];
  return lines.join("\n");
}

export function formatAudit(res) {
  const lines = [
    `# Telegram Code Audit — ${res.passed ? "PASS" : "FAIL"} (${res.summary.errors} ERROR · ${res.summary.warnings} WARN)`,
    ""
  ];
  if (!res.findings.length) {
    lines.push("Zero production violations detected.");
    return lines.join("\n");
  }
  lines.push("| Severity | Rule | Line | Issue | Remediation |", "| :---: | :---: | :---: | :--- | :--- |");
  for (const f of res.findings) {
    lines.push(`| **${f.severity}** | \`${f.ruleId}\` | ${f.line} | ${f.message.replace(/\|/g, "\\|")} | ${f.remediation.replace(/\|/g, "\\|")} |`);
  }
  return lines.join("\n");
}

export function formatEvidence(res) {
  const lines = [
    `# Telegram Bot API ${res.meta.botApiVersion} Offline Vault Evidence & Telemetry`,
    `- **Official Spec Source:** \`${res.meta.officialSource}\` (${res.meta.botApiVersion} · ${res.meta.botApiDate} · MTProto Layer ${res.meta.mtprotoLayer})`,
    `- **Loaded Shards:** ${res.runtimeShards.loadedShards.join(", ")}`,
    "",
    "| Metric | Verified Count |",
    "| :--- | :---: |"
  ];
  for (const [k, v] of Object.entries(res.meta.verifiedStats || {})) lines.push(`| \`${k}\` | **${v}** |`);
  lines.push("", "| Shard | Compressed Size | SHA-256 (prefix) |", "| :--- | :---: | :--- |");
  for (const [k, s] of Object.entries(res.meta.shards || {})) {
    lines.push(`| \`${k}\` | ${(s.bytes / 1024).toFixed(1)} KB | \`${String(s.sha256).slice(0, 16)}...\` |`);
  }
  return lines.join("\n");
}
