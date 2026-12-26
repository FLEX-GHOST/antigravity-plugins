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
    const keySyms = (t.aliases || t.tags || []).slice(0, 8).map((s) => `\`${s}\``).join(", ");
    return [
      `- Title: ${t.title}`,
      `- Frontend Topic ID: \`${t.id}\``,
      `- Description: ${t.summary}`,
      `- Key Concepts: ${keySyms}`,
      `- Indexed Coverage: ${t.totalFiles} docs · ${t.totalChunks} chunks · ${t.totalSnippets} snippets (~${t.totalTokens} tokens)`,
      `- Benchmark Score: ${t.benchmarkScore}/100 (4-Plane Hybrid RRF: ${score.toFixed(2)})`,
      `- Deep Inspection: \`query_frontend_docs(topicId="${t.id}", query="...")\` · \`grep_frontend_source\``
    ].join("\n");
  });
  const header = [
    `## Available Frontend Taste Subsystems (v${manifest.meta.version})`,
    `> **${st.canonicalTopics} canonical topics** · **${st.indexedMarkdownDocs} Markdown manuals (${st.semanticChunks.toLocaleString()} chunks)** · **${st.oklchThemes} OKLCH themes** · **${st.bundledInlineSvgIcons.toLocaleString()} inline SVG icons** · **${st.classifiedBrandLogos.toLocaleString()} brand logos** · **${st.googleFontsVerified.toLocaleString()} Google Fonts** · **${st.uiAuditRules} UI audit rules**`
  ].join("\n");
  return `${header}\n\n${cards.join(`\n${CARD_SEP}\n`)}`;
}

export function formatDocChunks(manifest, selected, usedTokens, budget, crossRefs = {}) {
  const blocks = selected.map(({ doc, score }) => [
    `### ${doc.heading}`,
    `- Topic: \`${doc.topicId}\` · File: \`${doc.doc}\` · Relevance: ${score.toFixed(2)}`,
    doc.symbols?.length ? `- Key Symbols: ${doc.symbols.slice(0, 10).map((s) => `\`${s}\``).join(", ")}` : null,
    "",
    doc.content
  ].filter(Boolean).join("\n"));

  const out = [
    `## Frontend Taste Verified Documentation — v${manifest.meta.version} (${selected.length} sections · ~${usedTokens}/${budget} tokens)`,
    "",
    blocks.join(`\n\n${SEP}\n\n`)
  ];

  const refLines = [];
  if (crossRefs.recipes?.length) refLines.push(`- **Production Recipes (\`get_frontend_recipe\`):** ${crossRefs.recipes.join(" · ")}`);
  if (crossRefs.components?.length) refLines.push(`- **Full Recovered Component Source (\`lookup_frontend_component\`):** ${crossRefs.components.join(" · ")}`);
  if (crossRefs.themes?.length) refLines.push(`- **Matched OKLCH Themes (\`export_frontend_tokens\`):** ${crossRefs.themes.join(" · ")}`);
  if (crossRefs.licenses?.length) refLines.push(`- **License Verification (\`check_frontend_license\`):** ${crossRefs.licenses.join(" · ")}`);
  if (refLines.length) out.push("", SEP, "### Cross-Referenced Frontend Intelligence", ...refLines);

  return clampOutput(out.join("\n"), "Pass maxTokens up to 16000 or focus topicId/query.");
}

export function formatRecipeResults(payload) {
  const out = [`## Frontend Taste Production Recipes — \`${payload.query}\` (${payload.results.length} matches)`, ""];
  for (const r of payload.results || []) {
    out.push(
      `### ${r.name} (\`${r.category}\`)`,
      `- Recipe ID: \`${r.id}\` · Source: \`${r.sourceFile}\` · Score: ${r.score}`,
      r.summary ? `- Summary: ${r.summary}` : null,
      "",
      r.code.includes("```") ? r.code : `\`\`\`tsx\n${r.code}\n\`\`\``,
      SEP,
      ""
    );
  }
  return clampOutput(out.filter((x) => x !== null).join("\n").trim());
}

export function formatThemeResults(res) {
  const out = [`## Frontend Taste Themes, Palettes & Type Pairings — \`${res.query || res.category || "all"}\``, ""];
  if (res.oklchThemes?.length) {
    out.push(`### Verified Light+Dark OKLCH / Tailwind v4 Themes (showing ${res.oklchThemes.length} of ${res.oklchThemesTotal}${res.category && res.category !== "all" ? ` · category: \`${res.category}\`` : ""})`, mdTable(
      ["Slug", "Name", "Categories", "Light Primary", "Dark BG", "Vibe"],
      res.oklchThemes.map((t) => [
        `\`${t.slug}\``, t.name, (t.categories || []).slice(0, 4).join(", "),
        `\`${t.lightPreview?.primary || "—"}\``, `\`${t.darkPreview?.background || "—"}\``,
        (t.vibe || "").slice(0, 64)
      ])
    ), "");
  }
  if (res.editorialPalettes?.length) {
    out.push(`### Editorial Palettes (showing ${res.editorialPalettes.length} of ${res.editorialPalettesTotal})`, mdTable(
      ["ID", "Name", "BG", "Surface", "Ink", "Accent", "Trades"],
      res.editorialPalettes.map((p) => [`\`${p.id}\``, p.name, `\`${p.bg}\``, `\`${p.surface}\``, `\`${p.ink}\``, `\`${p.accent}\``, (p.trades || []).slice(0, 4).join(", ")])
    ), "");
  }
  if (res.productPalettes?.length) {
    out.push(`### Product Color Systems (showing ${res.productPalettes.length} of ${res.productPalettesTotal})`, mdTable(
      ["Product Type", "Primary", "Secondary", "Accent", "BG", "FG", "Notes"],
      res.productPalettes.map((p) => [p["Product Type"], `\`${p.Primary}\``, `\`${p.Secondary}\``, `\`${p.Accent}\``, `\`${p.Background}\``, `\`${p.Foreground}\``, (p.Notes || "").slice(0, 64)])
    ), "");
  }
  if (res.editorialType?.length) {
    out.push(`### Editorial Typography Systems (${res.editorialType.length} of ${res.editorialTypeTotal})`, mdTable(
      ["ID", "Class", "Display", "Body", "Mono", "Suits"],
      res.editorialType.map((t) => [`\`${t.id}\``, t.class, t.display?.family || "—", t.text?.family || "—", t.mono?.family || "—", (t.suits || "").slice(0, 60)])
    ), "");
  }
  if (res.fontPairings?.length) {
    out.push(`### UI/UX Font Pairings (${res.fontPairings.length} of ${res.fontPairingsTotal})`, mdTable(
      ["Pairing", "Category", "Heading", "Body", "Best For"],
      res.fontPairings.map((p) => [p["Font Pairing Name"], p.Category, p["Heading Font"], p["Body Font"], (p["Best For"] || "").slice(0, 60)])
    ), "");
  }
  out.push("Next: call `export_frontend_tokens(theme=\"<slug>\", format=\"tailwind-v4\"|\"w3c-dtcg\"|\"css-vars\")` to generate drop-in tokens.");
  return clampOutput(out.join("\n").trim());
}

export function formatAssetResults(res) {
  const { kind, query, results = [] } = res;
  if (!results.length) return `No \`${kind}\` assets matched \`${query}\`.`;
  const out = [`## Frontend Asset Lookup — \`${kind}\` (\`${query || "all"}\` · ${results.length} shown)`, ""];

  if (kind === "svg-icon") {
    out.push(`> Bundled Inline SVG Vault: **${res.totalBundled.toLocaleString()}** icons across ${res.families.length} families (representing **${res.upstreamCatalogTotal.toLocaleString()}** upstream icons).`, "");
    out.push(mdTable(["ID", "Family", "ViewBox", "Inline SVG Snippet"], results.map((r) => [`\`${r.id}\``, r.family, `\`${r.viewBox}\``, `\`${r.svg.slice(0, 140)}${r.svg.length > 140 ? "…" : ""}\``])));
  } else if (kind === "phosphor-icon") {
    out.push(mdTable(["Name", "React Import", "Categories", "Tags"], results.map((r) => [`\`${r.name}\``, `\`${r.pascal}\``, (r.categories || []).join(", "), (r.tags || []).slice(0, 6).join(", ")])));
  } else if (kind === "curated-icon") {
    out.push(mdTable(["Icon", "Category", "Library", "Import", "Best For"], results.map((r) => [`\`${r["Icon Name"]}\``, r.Category, r.Library, `\`${r["Import Code"]}\``, (r["Best For"] || "").slice(0, 60)])));
  } else if (kind === "google-font") {
    out.push(mdTable(["Family", "Category", "Variable Axes", "Subsets", "Popularity"], results.map((r) => [r.family, r.category, r.variableAxes || "static", (r.subsets || "").slice(0, 42), `#${r.popularity}`])));
  } else if (kind === "brand-logo") {
    out.push(mdTable(["Brand", "Mark Type", "Industry", "Anchors/Shapes", "Colors", "Techniques"], results.map((r) => [r.brand, r.markType || "—", r.industry || "—", `${r.anchors}/${r.shapes}`, (r.colors || []).slice(0, 3).join(", "), (r.techniques || []).slice(0, 3).join(", ")])));
  } else if (kind === "ui-style") {
    out.push(mdTable(["Style", "Best For", "Do Not Use For", "Perf / A11y", "Effects"], results.map((r) => [r["Style Category"], (r["Best For"] || "").slice(0, 56), (r["Do Not Use For"] || "").slice(0, 48), `${r.Performance} / ${r.Accessibility}`, (r["Effects & Animation"] || "").slice(0, 64)])));
  } else if (kind === "chart") {
    out.push(mdTable(["Data Type", "Best Chart", "Library", "A11y Grade / Fallback"], results.map((r) => [r["Data Type"], r["Best Chart Type"], r["Library Recommendation"], `${r["Accessibility Grade"]} · ${(r["A11y Fallback"] || "").slice(0, 48)}`])));
  } else if (kind === "motion") {
    out.push(mdTable(["Category", "Tier", "Trigger", "Duration / Easing", "GSAP Snippet"], results.map((r) => [r.Category, r["Intensity Tier"], r.Trigger, `${r.Duration} · ${r.Easing}`, `\`${(r["GSAP Snippet"] || "").slice(0, 80)}\``])));
  } else if (kind === "landing") {
    out.push(mdTable(["Pattern", "Section Order", "Primary CTA", "Color Strategy"], results.map((r) => [r["Pattern Name"], (r["Section Order"] || "").slice(0, 72), r["Primary CTA Placement"], (r["Color Strategy"] || "").slice(0, 48)])));
  } else if (kind === "ux-guideline" || kind === "react-perf") {
    out.push(mdTable(["Category", "Issue", "Severity", "Do", "Don't"], results.map((r) => [r.Category, r.Issue, r.Severity, (r.Do || "").slice(0, 68), (r["Don't"] || "").slice(0, 60)])));
  } else if (kind === "stack-guideline") {
    out.push(mdTable(["Stack", "Category", "Guideline", "Severity", "Do"], results.map((r) => [`\`${r.stack}\``, r.Category, r.Guideline, r.Severity, (r.Do || "").slice(0, 78)])));
  }
  return clampOutput(out.join("\n"));
}

export function formatComponentResults(res) {
  const { query, category, group, includeCode, totalIndexed, categoriesCount, loadedShardsForStage2 = [], results = [] } = res;
  if (!results.length) {
    return `No recovered component source matched \`${query || category || group || "all"}\`. Total indexed: ${totalIndexed.toLocaleString()} full code components across ${categoriesCount} categories.`;
  }
  const stageNote = includeCode
    ? `Stage 2 loaded verbatim source ONLY from partitioned shard(s): ${loadedShardsForStage2.map((s) => `\`shard-${s}.br\``).join(", ")}`
    : "Stage 1 ranked Structured Component Contracts (5-Channel RRF + ICAIIC Readability Re-Scoring) from `shard-comp-index.br` with ZERO heavy code shards loaded";
  const out = [
    `## Frontend Taste Structured Component Vault — \`${query || category || group || "all"}\` (${results.length} of ${totalIndexed.toLocaleString()} across ${categoriesCount} categories)`,
    `> **Two-Stage Anti-Dilution Retrieval:** ${stageNote}.`,
    ""
  ];
  out.push(mdTable(
    ["ID", "Name", "Fmt / Group", "Props / Hooks", "Deps", "Key Symbols", "Signals"],
    results.map((r) => [
      `\`${r.id}\``,
      `${r.tier === "featured" ? "★ " : ""}${(r.name || r.slug).slice(0, 32)}`,
      `${r.format === "tsx" ? "**TSX**" : "JS"} · \`${r.group}\``,
      [...(r.props || []).slice(0, 3), ...(r.hooks || []).slice(0, 2)].join(", ") || "—",
      (r.deps || []).slice(0, 2).join(", ") || "zero-dep",
      (r.symbols || []).slice(0, 3).join(", ") || "—",
      (r.matchedSignals || []).join("+") || "—"
    ])
  ));
  if (includeCode) {
    out.push("");
    for (const r of results.slice(0, 3)) {
      const lang = r.format === "tsx" ? "tsx" : "js";
      out.push(
        `### Full Source: \`${r.file}\` (${(r.bytes / 1024).toFixed(1)} KB · ${r.lines} lines · shard: \`${r.shard}\` · deps: \`${(r.deps || []).join(", ")}\`)`,
        `\`\`\`${lang}`,
        (r.code || "").slice(0, 8500) + ((r.code || "").length > 8500 ? `\n// ... truncated preview; call read_frontend_source(file_path="${r.file}", offset=1, limit=250) for full lines` : ""),
        "```"
      );
      if (r.css) {
        out.push(`#### Custom Styles: \`${r.cssFile}\``, "```css", r.css.slice(0, 2000), "```");
      }
      out.push(SEP);
    }
  } else {
    out.push(
      "",
      `Next: call \`read_frontend_source(file_path="${results[0].file}")\`, \`lookup_frontend_component(query="...", includeCode=true, limit=2)\`, or open \`${results[0].resourceUri}\`.`
    );
  }
  return clampOutput(out.join("\n"));
}

export function formatTokenExport(res) {
  const lang = res.format === "w3c-dtcg" || res.format === "json" ? "json" : "css";
  return clampOutput([
    `## Frontend Design Tokens — ${res.theme} (\`${res.slug}\` · \`${res.format}\`)`,
    `- Tokens Exported: **${res.tokenCount}** · Origin: \`${res.origin}\``,
    "",
    `\`\`\`${lang}`,
    res.code,
    "```"
  ].join("\n"));
}

export function formatMathReport(res) {
  const out = [`## Deterministic Frontend Math — \`${res.mode}\``, ""];
  if (res.mode === "contrast") {
    out.push(
      mdTable(["Metric", "Value"], [
        ["Foreground", `${res.foreground.hex} · \`${res.foreground.oklch}\``],
        ["Background", `${res.background.hex} · \`${res.background.oklch}\``],
        ["WCAG 2.2 Ratio", `**${res.wcagRatio}:1** (AA Normal: ${res.wcagPass.normalTextAA ? "PASS" : "FAIL"} · AA Large/UI: ${res.wcagPass.largeTextAA ? "PASS" : "FAIL"} · AAA: ${res.wcagPass.normalTextAAA ? "PASS" : "FAIL"})`],
        ["APCA Perceptual Lc", `**Lc ${res.apcaLc}** — ${res.apcaLevel}`]
      ])
    );
  } else if (res.mode === "oklch") {
    out.push(`- **Hex:** \`${res.hex}\` · **RGB:** \`rgb(${res.rgb.join(", ")})\` · **CSS OKLCH:** \`${res.cssOklch}\` · **In sRGB Gamut:** \`${res.inSrgbGamut}\``, "");
    out.push(mdTable(["Step", "OKLCH", "Hex", "sRGB"], res.perceptualRamp.map((r) => [r.step, `\`${r.oklch}\``, `\`${r.hex}\``, r.inSrgb ? "yes" : "P3-wide"])));
  } else if (res.mode === "fluid-clamp") {
    out.push(`- **CSS Formula:** \`${res.css}\``, `- **WCAG 1.4.4 Zoom Check:** ${res.zoomNote}`);
  } else if (res.mode === "type-scale") {
    out.push(`- Base: \`${res.basePx}px\` · Ratio: \`${res.ratio}\``, "", mdTable(["Token", "px", "rem", "Line-Height", "Latin Tracking", "Arabic Tracking"], res.scale.map((s) => [`\`${s.token}\``, s.px, `\`${s.rem}\``, s.lineHeight, `\`${s.trackingLatin}\``, `\`${s.trackingArabic}\``])));
  } else if (res.mode === "spring-linear") {
    out.push(
      mdTable(["Parameter", "Value"], [
        ["Spring (k, c, m)", `stiffness=${res.inputs.stiffness}, damping=${res.inputs.damping}, mass=${res.inputs.mass}`],
        ["Damping Ratio (ζ) / Regime", `${res.dampingRatioZeta} (${res.regime})`],
        ["Settling Time / Overshoot", `${res.settlingTimeMs} ms · ${res.overshootPct}% overshoot`],
        ["Drop-in CSS Transition", `\`${res.cssTransition}\``]
      ]),
      "", "```css", `transition: ${res.cssTransition};`, "```"
    );
  } else {
    out.push("```json", JSON.stringify(res, null, 2), "```");
  }
  return clampOutput(out.join("\n"));
}

export function formatDesignSystem(res) {
  const out = [
    `## Synthesized Frontend Design System — \`${res.query}\` (\`${res.stack}\`)`,
    `> **Design Read:** ${res.designRead}`,
    "",
    `### 1. Theme & Visual Direction`,
    `- **Matched OKLCH Theme:** **${res.oklchTheme.name}** (\`${res.oklchTheme.slug}\`) — ${res.oklchTheme.vibe}`,
    `- **Export Command:** \`${res.oklchTheme.exportHint}\``,
    res.recommendedStyle ? `- **Primary Aesthetic Style:** **${res.recommendedStyle.name}** (Perf: ${res.recommendedStyle.performance} · A11y: ${res.recommendedStyle.accessibility})` : null,
    res.palette ? `- **Product Color Tokens:** Primary \`${res.palette.Primary}\` · Accent \`${res.palette.Accent}\` · BG \`${res.palette.Background}\` · FG \`${res.palette.Foreground}\`` : null,
    res.typography ? `- **Typography:** ${res.rtl ? `${res.typography.heading} / ${res.typography.body} (letter-spacing: 0, display line-height: 1.52)` : `${res.typography["Font Pairing Name"]} (${res.typography["Heading Font"]} + ${res.typography["Body Font"]})`}` : null,
    res.landingPattern ? `- **Landing Architecture:** ${res.landingPattern.name} — ${res.landingPattern.sectionOrder}` : null,
    res.chartRecommendation ? `- **Charting Recommendation:** ${res.chartRecommendation.bestChart} via ${res.chartRecommendation.library} (A11y fallback: ${res.chartRecommendation.a11yFallback})` : null,
    ""
  ].filter((x) => x !== null);

  if (res.stackGuidelines?.length) {
    out.push(`### 2. Stack Engineering Guidelines (\`${res.stack}\`)`, mdTable(
      ["Category", "Guideline", "Severity", "Do"],
      res.stackGuidelines.map((g) => [g.category, g.guideline, g.severity, (g.do || "").slice(0, 82)])
    ), "");
  }
  out.push("### 3. Non-Negotiable Restraints", ...res.restraints.map((r) => `- ${r}`));
  return clampOutput(out.join("\n"));
}

export function formatLicenseReport(res) {
  const out = [`## Exa-Verified 2024–2026 Frontend License Registry — \`${res.query}\` (${res.matchedCount} of ${res.totalRegistry})`, ""];
  if (!res.results.length) return `${out[0]}\nNo library matched \`${res.query}\`. Pass \`query: "all"\` to inspect all ${res.totalRegistry} verified entries.`;
  out.push(mdTable(
    ["Library", "Status", "License", "Verdict", "Caveat / MIT Alternatives"],
    res.results.map((r) => [
      `**${r.name}**`, `\`${r.status}\``, r.license, r.verdict,
      `${r.caveat}${r.alternatives?.length ? ` · Alternatives: ${r.alternatives.join(", ")}` : ""}`
    ])
  ));
  return clampOutput(out.join("\n"));
}

export function formatUiAudit(res) {
  const status = res.passed ? "PASS" : "FAIL";
  const out = [
    `## Frontend Taste Offline UI Audit — **${status}** (Score: **${res.score}/100**)`,
    `- File: \`${res.filename}\` · Rules Checked: **${res.rulesChecked}** · Strict: \`${res.strict}\` · Errors: **${res.summary.errors}** · Warnings: **${res.summary.warnings}** · Info: **${res.summary.suggestions}**`,
    ""
  ];
  if (!res.findings.length) {
    out.push("Zero findings — snippet passed all deterministic accessibility, anti-slop, 60/120fps Chromium, RTL, and layout checks.");
  } else {
    out.push(mdTable(
      ["Line:Col", "Severity", "Rule ID", "Category", "Message"],
      res.findings.map((f) => [`${f.line}:${f.column}`, `\`${f.severity}\``, `\`${f.ruleId}\``, f.category, f.message])
    ));
  }
  return clampOutput(out.join("\n"));
}

export function formatSvgAudit(res) {
  const status = res.passed ? "PASS" : "FAIL";
  const out = [
    `## Frontend Taste Offline SVG Audit (\`${res.mode}\`) — **${status}** (Score: **${res.score}/100**)`,
    `- Size: **${res.bytes} B** · viewBox: \`${res.viewBox ? res.viewBox.join(" ") : "missing"}\` · Colors: ${res.colors.length ? res.colors.map((c) => `\`${c}\``).join(", ") : "currentColor/none"} · Errors: **${res.summary.errors}** · Warnings: **${res.summary.warnings}** · Info: **${res.summary.infos}**`,
    ""
  ];
  if (!res.findings.length) {
    out.push("Zero findings — SVG passed all deterministic structure, safe-zone, precision, accessibility, and favicon checks.");
  } else {
    out.push(mdTable(["Severity", "Code", "Message"], res.findings.map((f) => [`\`${f.severity}\``, `\`${f.code}\``, f.message])));
  }
  return clampOutput(out.join("\n"));
}

export function formatEvidenceReport(res) {
  const st = res.meta.verifiedStats;
  const shardRows = Object.entries(res.meta.shards || {}).map(([k, s]) => [
    `\`${s.file}\``,
    `${(s.rawBytes / 1024).toFixed(1)} KB`,
    `${(s.brBytes / 1024).toFixed(1)} KB`,
    `${((1 - s.brBytes / Math.max(1, s.rawBytes)) * 100).toFixed(1)}%`,
    s.sha256 ? `\`${s.sha256.slice(0, 16)}\`` : "self",
    res.runtimeShards.loadMsByShard[k] !== undefined ? `${res.runtimeShards.loadMsByShard[k]} ms` : "lazy (unloaded)"
  ]);
  return clampOutput([
    `## Frontend Taste v${res.meta.version} — 13-Shard Partitioned Brotli Vault Evidence & Telemetry`,
    `- Protocol: **MCP \`${res.meta.mcpProtocol}\`** · Built: \`${res.meta.builtAt}\` · Loaded Shards: \`${res.runtimeShards.loadedShards.join(", ")}\` · Component LRU Resident: \`${(res.runtimeShards.residentCompShards || []).join(", ") || "none"}\` (cap: ${res.runtimeShards.compShardLruMax || 2}, evictions: ${res.runtimeShards.compShardEvictions || 0})`,
    "",
    "### Content-Addressed Partitioned Brotli Shards",
    mdTable(["Shard", "Raw Size", "Brotli Size", "Compression", "SHA-256", "Runtime Load"], shardRows),
    "",
    "### Verified Empirical Counts",
    mdTable(
      ["Asset / Index", "Verified Count"],
      Object.entries(st).map(([k, v]) => [`\`${k}\``, typeof v === "number" ? v.toLocaleString() : String(v)])
    )
  ].join("\n"));
}
