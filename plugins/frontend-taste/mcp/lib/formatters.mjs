const SEP = "----------------------------------------";
const CARD_SEP = "----------";
const CHAR_LIMIT = 24000;

const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const mdTable = (headers, rows) => [
  `| ${headers.join(" | ")} |`,
  `| ${headers.map(() => ":---").join(" | ")} |`,
  ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`)
].join("\n");

const fmtLabel = (fmt) => fmt === "verbatim-tsx" ? "**V-TSX**" : fmt === "tsx" ? "**TSX**" : "JS";

export function clampOutput(text, footer = "") {
  if (text.length <= CHAR_LIMIT) return text;
  const cut = text.lastIndexOf("\n", CHAR_LIMIT - 220);
  const head = text.slice(0, cut > 0 ? cut : CHAR_LIMIT - 220);
  return `${head}\n\n${SEP}\n*Output trimmed cleanly at ${CHAR_LIMIT} chars.${footer ? ` ${footer}` : " Narrow query or adjust limit."}*`;
}

export function formatDiscoverResults(res) {
  if (res.abstained) {
    return `No strong match across the vault for \`${res.query}\`. Try broader EN/AR terms, a style (\`minimal\`, \`glass\`, \`brutalist\`), or a Tailwind v4 color family (\`emerald\`, \`slate\`, \`amber\`, \`olive\`).`;
  }
  const di = res.detectedIntent;
  const out = [
    `## Frontend Taste Smart Discovery — \`${res.query}\` (v${res.version})`,
    `> **Detected:** polarity=\`${di.polarity}\` · colors=\`${di.colorFamilies.join(",") || "any"}\` · surfaces=\`${di.surfaceFamilies.join(",") || "any"}\` · styles=\`${di.styleCategories.join(",") || "any"}\` · domains=\`${di.domains.join(",")}\` (~${res.estimatedTokens}/${res.budget} tokens)`,
    ""
  ];
  const r = res.results || {};
  if (r.themes?.length) {
    out.push(`### Themes (${r.themes.length})`, mdTable(
      ["Slug", "Name", "Polarity / Harmony", "Surface / Palette", "Q", "Radius"],
      r.themes.map((t) => [`\`${t.slug}\``, t.name, `${t.polarity} · ${t.harmony || "—"}`, `${t.surfaceFamily} · ${(t.paletteFamilies || []).slice(0, 4).join(", ") || "neutral"}`, t.qualityScore ?? "—", t.radius || "—"])
    ), "");
  }
  if (r.components?.length) {
    out.push(`### Components (${r.components.length})`, mdTable(
      ["ID", "Name", "Fmt / Group", "Colors", "Deps"],
      r.components.map((c) => [`\`${c.id}\``, c.name.slice(0, 32), `${fmtLabel(c.format)} · \`${c.group}\``, (c.dominantFamilies || []).join(", ") || "neutral", (c.deps || []).slice(0, 2).join(", ") || "zero-dep"])
    ), "");
  }
  if (r.templates?.length) {
    out.push(`### Templates / FX / Showcases (${r.templates.length})`, mdTable(
      ["Kind", "ID", "Name", "File"],
      r.templates.map((t) => [`\`${t.kind}\``, `\`${t.id}\``, t.name.slice(0, 40), t.file ? `\`${t.file}\`` : "—"])
    ), "");
  }
  if (r.docs?.length) {
    out.push(`### Docs (${r.docs.length})`, mdTable(
      ["Topic", "Heading", "Rel", "Excerpt"],
      r.docs.map((d) => [`\`${d.topicId}\``, d.heading.slice(0, 36), d.score, d.excerpt.replace(/\n/g, " ").slice(0, 96)])
    ), "");
  }
  if (r.recipes?.length) {
    out.push(`### Recipes (${r.recipes.length})`, mdTable(
      ["ID", "Name", "Category", "Summary"],
      r.recipes.map((x) => [`\`${x.id}\``, x.name, `\`${x.category}\``, x.summary.slice(0, 80)])
    ), "");
  }
  if (r.styles?.length) {
    out.push(`### Styles (${r.styles.length})`, mdTable(
      ["Style", "Perf / A11y", "Best For"],
      r.styles.map((s) => [s.name, `${s.perf} / ${s.a11y}`, s.bestFor])
    ), "");
  }
  if (r.fonts?.length) {
    out.push(`### Offline Local Fonts (${r.fonts.length})`, mdTable(
      ["Family", "Foundry / Script", "Category", "File"],
      r.fonts.map((f) => [f.family, `${f.foundry} · ${f.script}`, f.categoryAr ? `${f.category} (${f.categoryAr})` : f.category, `\`${f.file}\``])
    ), "");
  }
  if (r.icons?.length) out.push(`### Inline Icons: ${r.icons.map((i) => `\`${i.id}\``).join(" · ")}`, "");
  if (r.logos?.length) out.push(`### Brand Logos: ${r.logos.map((l) => `\`${l.file}\``).join(" · ")}`, "");
  return clampOutput(out.join("\n").trim());
}

export function formatTopicResults(manifest, rows) {
  const st = manifest.meta.verifiedStats;
  const cards = rows.map(({ doc: t, score }) => {
    const keySyms = (t.aliases || t.tags || []).slice(0, 8).map((s) => `\`${s}\``).join(", ");
    const xd = t.crossDomain;
    return [
      `- Title: ${t.title}`,
      `- Frontend Topic ID: \`${t.id}\``,
      `- Description: ${t.summary}`,
      `- Key Concepts: ${keySyms}`,
      `- Indexed Coverage: ${t.totalFiles} docs · ${t.totalChunks} chunks · ${t.totalSnippets} snippets (~${t.totalTokens} tokens)`,
      xd ? `- Related Vault Assets: ${xd.themes} themes · ${xd.components} components · ${xd.recipes} recipes` : null,
      `- Benchmark Score: ${t.benchmarkScore}/100 (Hybrid RRF: ${score.toFixed(2)})`,
      `- Deep Inspection: \`query_frontend_docs(topicId="${t.id}", query="...")\``
    ].filter(Boolean).join("\n");
  });
  const header = [
    `## Available Frontend Taste Subsystems (v${manifest.meta.version})`,
    `> **${st.canonicalTopics} topics** · **${st.indexedMarkdownDocs} manuals (${st.semanticChunks.toLocaleString()} chunks)** · **${st.oklchThemes} OKLCH themes** · **${st.recoveredCodeComponents.toLocaleString()} components** · **${st.bundledInlineSvgIcons.toLocaleString()} SVGs** · **${st.uiAuditRules} UI rules**`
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
  if (crossRefs.recipes?.length) refLines.push(`- **Recipes (\`get_frontend_recipe\`):** ${crossRefs.recipes.join(" · ")}`);
  if (crossRefs.components?.length) refLines.push(`- **Components (\`lookup_frontend_component\`):** ${crossRefs.components.join(" · ")}`);
  if (crossRefs.themes?.length) refLines.push(`- **Themes (\`export_frontend_tokens\`):** ${crossRefs.themes.join(" · ")}`);
  if (crossRefs.licenses?.length) refLines.push(`- **Licenses (\`check_frontend_license\`):** ${crossRefs.licenses.join(" · ")}`);
  if (refLines.length) out.push("", SEP, "### Cross-Referenced Intelligence", ...refLines);

  return clampOutput(out.join("\n"), "Pass maxTokens up to 16000 or narrow topicId/query.");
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
  if (res.abstained) {
    return `No strong theme/palette match for \`${res.query}\` across ${res.oklchThemesTotal ?? 0} OKLCH themes. Try a mood/category (\`dark\`, \`minimal\`, \`glass\`, \`warm\`, \`brutalist\`, \`vercel\`, or Arabic \`داكن بسيط\`, \`زجاجي\`).`;
  }
  const out = [`## Frontend Taste Themes, Palettes & Type Pairings — \`${res.query || res.category || "all"}\``, ""];
  if (res.oklchThemes?.length) {
    out.push(`### Verified Light+Dark OKLCH Themes (${res.oklchThemes.length} of ${res.oklchThemesMatched ?? res.oklchThemesTotal}${res.category && res.category !== "all" ? ` · style: \`${res.category}\`` : ""}${res.polarity && res.polarity !== "all" ? ` · polarity: \`${res.polarity}\`` : ""}${res.colorFamily && res.colorFamily !== "all" ? ` · family: \`${res.colorFamily}\`` : ""}${res.surfaceFamily && res.surfaceFamily !== "all" ? ` · surface: \`${res.surfaceFamily}\`` : ""})`, mdTable(
      ["Slug", "Name", "Polarity / Harmony / Q", "Surface / Palette Families", "Styles", "Light Primary", "Radius"],
      res.oklchThemes.map((t) => [
        `\`${t.slug}\``, t.name,
        `${t.polarity || "dual"} · ${t.harmony?.type || "—"} · ${t.qualityScore ?? "—"}${t.contrastWarning ? " ⚠" : ""}`,
        `${t.surfaceFamily || "neutral"} · ${(t.paletteFamilies || []).slice(0, 4).join(", ") || "neutral"}`,
        (t.styleCategories || []).slice(0, 3).join(", "),
        `\`${t.lightPreview?.primary || "—"}\``,
        t.shape?.radius || "—"
      ])
    ), "");
  }
  if (res.builtinPresets?.length) {
    out.push(`### Builtin Editor Presets (${res.builtinPresets.length} of ${res.builtinPresetsTotal})`, mdTable(
      ["#", "Name", "Slug"],
      res.builtinPresets.map((p) => [p.index, p.name, `\`${p.slug}\``])
    ), "");
  }
  if (res.editorFonts?.length) {
    out.push(`### Curated Editor Fonts (${res.editorFonts.length} of ${res.editorFontsTotal})`, mdTable(
      ["Family", "Role"],
      res.editorFonts.map((f) => [f.family, `\`${f.role}\``])
    ), "");
  }
  if (res.editorialPalettes?.length) {
    out.push(`### Editorial Palettes (${res.editorialPalettes.length} of ${res.editorialPalettesTotal})`, mdTable(
      ["ID", "Name", "BG", "Surface", "Ink", "Accent", "Trades"],
      res.editorialPalettes.map((p) => [`\`${p.id}\``, p.name, `\`${p.bg}\``, `\`${p.surface}\``, `\`${p.ink}\``, `\`${p.accent}\``, (p.trades || []).slice(0, 4).join(", ")])
    ), "");
  }
  if (res.productPalettes?.length) {
    out.push(`### Product Color Systems (${res.productPalettes.length} of ${res.productPalettesTotal})`, mdTable(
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
  if (!res.oklchThemes?.length && !res.builtinPresets?.length && !res.editorFonts?.length && !res.editorialPalettes?.length && !res.productPalettes?.length && !res.editorialType?.length && !res.fontPairings?.length) {
    return `No themes or palettes matched \`${res.query || res.category}\`.`;
  }
  out.push("Next: `export_frontend_tokens(theme=\"<slug>\", format=\"tailwind-v4\"|\"w3c-dtcg\"|\"w3c-dtcg-resolver\"|\"shadcn-registry\"|\"css-light-dark\")` or `open_frontend_studio(theme=\"<slug>\")`.");
  return clampOutput(out.join("\n").trim());
}

export function formatAssetResults(res) {
  const { kind, query, results = [] } = res;
  if (!results.length) return `No \`${kind}\` assets matched \`${query}\`.`;
  const out = [`## Frontend Asset Lookup — \`${kind}\` (\`${query || "all"}\` · ${results.length} shown)`, ""];

  if (kind === "svg-icon") {
    out.push(`> Bundled Inline SVG Vault: **${res.totalBundled.toLocaleString()}** icons across ${res.families.length} families (**${res.upstreamCatalogTotal.toLocaleString()}** upstream).`, "");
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
  } else if (kind === "app-interface") {
    out.push(mdTable(["Category", "Issue", "Platform", "Severity", "Do"], results.map((r) => [r.Category, r.Issue, r.Platform, r.Severity, (r.Do || "").slice(0, 70)])));
  } else if (kind === "product-profile") {
    out.push(mdTable(["Product Type", "Style", "Landing Pattern", "Dashboard", "Color Focus"], results.map((r) => [r["Product Type"], r["Primary Style Recommendation"], r["Landing Page Pattern"], (r["Dashboard Style (if applicable)"] || "—").slice(0, 42), (r["Color Palette Focus"] || "").slice(0, 40)])));
  } else if (kind === "ui-reasoning") {
    out.push(mdTable(["UI Category", "Pattern", "Style Priority", "Color Mood", "Type Mood"], results.map((r) => [r.UI_Category, r.Recommended_Pattern, r.Style_Priority, (r.Color_Mood || "").slice(0, 40), (r.Typography_Mood || "").slice(0, 40)])));
  } else if (kind === "fx-component" || kind === "object-3d" || kind === "ui-fragment") {
    out.push(mdTable(["ID", "Name", "Family", "Files"], results.map((r) => [`\`${r.id}\``, r.name, r.family || (r.useFor || []).join(", ") || "ui", (r.files || []).slice(0, 3).map((f) => `\`${f}\``).join(", ")])));
  } else if (kind === "unslop-example" || kind === "showcase-script") {
    out.push(mdTable(["ID", "Name", "Bytes", "File"], results.map((r) => [`\`${r.id}\``, r.name, r.bytes, `\`${r.file}\``])));
  } else if (kind === "local-font") {
    out.push(mdTable(["Family", "Foundry / Script", "Category", "Style / Weight", "Format", "File"], results.map((r) => [r.family, `${r.foundry || "Bundled"} · ${r.script || "latin"}`, r.categoryAr ? `${r.category} (${r.categoryAr})` : (r.category || "—"), `${r.style} (${r.weight}${r.italic ? " italic" : ""})`, r.format, `\`${r.file}\``])));
  } else if (kind === "curated-photo") {
    out.push(mdTable(["ID", "Subject / Alt", "Trades", "Tone / Ratio", "Licence", "URL"], results.map((r) => [r.id, (r.alt || r.subject).slice(0, 60), (r.trades || []).join(", "), `${r.tone} · ${r.ratio}`, r.licence, r.url])));
  } else if (kind === "motion-demo") {
    out.push(mdTable(["ID", "Name", "Kind", "File"], results.map((r) => [`\`${r.id}\``, r.name, r.kind, `\`${r.file}\``])));
  } else if (kind === "media-asset") {
    out.push(mdTable(["Name", "Group", "Ext", "Bytes", "File"], results.map((r) => [r.name, r.group, r.ext, r.bytes, `\`${r.file}\``])));
  } else if (kind === "fx-effect") {
    out.push(mdTable(["ID", "Name", "Family", "Cost / Motion", "Look", "Files"], results.map((r) => [`\`${r.id}\``, r.name, r.family, `${r.cost} / ${r.motion}`, (r.look || "").slice(0, 62), (r.files || []).slice(0, 2).map((f) => `\`${f}\``).join(", ")])));
  } else if (kind === "scene" || kind === "moment") {
    out.push(mdTable(["ID", "Name", "Family/Kind", "Trigger / Cost", "Summary"], results.map((r) => [`\`${r.id}\``, r.name, r.family || r.kind, `${r.trigger} / ${r.cost}`, (r.look || "").slice(0, 74)])));
  } else if (kind === "hero") {
    out.push(mdTable(["ID", "Name", "Needs", "Job", "Demo"], results.map((r) => [`\`${r.id}\``, (r.name || "").slice(0, 42), (r.needs || []).join(", "), (r.job || "").slice(0, 68), (r.files || []).map((f) => `\`${f}\``).join(", ") || "—"])));
  } else if (kind === "background") {
    out.push(mdTable(["ID", "Class", "Kind", "Roles", "Mood"], results.map((r) => [`\`${r.id}\``, `\`${r.className}\``, r.kind, (r.roles || []).join(", "), (r.mood || "").slice(0, 68)])));
  } else if (kind === "diagram-preset") {
    out.push(mdTable(["ID", "Name", "Layout", "Types", "File/Alt"], results.map((r) => [`\`${r.id}\``, (r.name || "").slice(0, 46), r.layout, (r.types || []).join(", "), r.files?.length ? `\`${r.files[0]}\`` : (r.alt || "").slice(0, 48)])));
  } else if (kind === "showcase") {
    out.push(mdTable(["ID", "Site", "Pages", "Sample Files"], results.map((r) => [`\`${r.id}\``, r.name, r.pagesCount, (r.pages || []).slice(0, 3).map((p) => `\`${p.path}\``).join(", ")])));
  } else if (kind === "showcase-style") {
    out.push(mdTable(["ID", "Name", "Bytes", "File"], results.map((r) => [`\`${r.id}\``, r.name, r.bytes, `\`${r.file}\``])));
  } else if (kind === "dt-icon") {
    out.push(mdTable(["ID", "Set", "Name", "File"], results.map((r) => [`\`${r.id}\``, r.set, r.name, `\`${r.file}\``])));
  } else if (kind === "impeccable-font") {
    out.push(mdTable(["Family", "Weight", "Italic", "Variable"], results.map((r) => [r.family, r.weight, r.italic ? "yes" : "no", r.variable ? "yes" : "no"])));
  }
  return clampOutput(out.join("\n"));
}

export function formatFacetsReport(res) {
  const out = [`## Frontend Taste Catalog Facets (\`${res.domain}\`)`, ""];
  if (res.components) {
    const c = res.components;
    out.push(
      `### Components (${c.total.toLocaleString()} total · ${c.categoriesTotal} categories · ${c.singletonCategoriesCount} singletons)`,
      `- **Groups:** ${Object.entries(c.groups).map(([k, v]) => `\`${k}\` (${v})`).join(" · ")}`,
      `- **Tailwind v4 Families:** ${Object.entries(c.dominantFamilies || {}).map(([k, v]) => `\`${k}\` (${v})`).join(" · ")}`,
      `- **Sizes:** ${Object.entries(c.sizeTiers).map(([k, v]) => `\`${k}\` (${v})`).join(" · ")}`,
      `- **Categories page:** ${Object.entries(c.categoriesPage).map(([k, v]) => `\`${k}\` (${v})`).join(", ")}`,
      ""
    );
  }
  if (res.themes) {
    const t = res.themes;
    out.push(
      `### Themes (${t.total} OKLCH · ${t.builtinPresetsTotal} presets · ${t.editorFontsTotal} editor fonts · ${t.contrastWarningsCount} contrast warnings)`,
      `- **Polarity:** ${Object.entries(t.polarity).map(([k, v]) => `\`${k}\` (${v})`).join(" · ")}`,
      `- **Harmony:** ${Object.entries(t.harmonies || {}).map(([k, v]) => `\`${k}\` (${v})`).join(" · ")}`,
      `- **Brand Families:** ${Object.entries(t.brandFamilies || {}).map(([k, v]) => `\`${k}\` (${v})`).join(" · ")}`,
      `- **Surface Families:** ${Object.entries(t.surfaceFamilies || {}).map(([k, v]) => `\`${k}\` (${v})`).join(" · ")}`,
      `- **Style Categories:** ${Object.entries(t.styleCategories || {}).map(([k, v]) => `\`${k}\` (${v})`).join(" · ")}`,
      ""
    );
  }
  if (res.templates) {
    out.push(`### Live Templates & Showcase (\`shard-templates.br\`)`, mdTable(
      ["Key", "Count"],
      Object.entries(res.templates).filter(([k]) => k !== "version").map(([k, v]) => [`\`${k}\``, String(v)])
    ), "");
  }
  if (res.assets) {
    out.push(`### Assets Catalog (\`shard-assets.br\`)`, mdTable(
      ["Asset", "Count"],
      Object.entries(res.assets).filter(([k]) => k !== "stacks").map(([k, v]) => [`\`${k}\``, String(v)])
    ));
  }
  return clampOutput(out.join("\n").trim());
}

export function formatComponentResults(res) {
  const { query, category, group, includeCode, abstained, totalIndexed, categoriesCount, loadedShardsForStage2 = [], results = [] } = res;
  if (!results.length || abstained) {
    return `No strong component match for \`${query || category || group || "all"}\` across ${totalIndexed.toLocaleString()} indexed components (${categoriesCount} categories). Try broader terms or filter by \`category\` / \`group\`.`;
  }
  const stageNote = includeCode
    ? `Stage 2 loaded source from shard(s): ${loadedShardsForStage2.map((s) => `\`shard-${s}.br\``).join(", ")}`
    : "Stage 1 ranked Structured Component Contracts from `shard-comp-index.br` (zero heavy code shards loaded)";
  const out = [
    `## Frontend Taste Component Vault — \`${query || category || group || "all"}\` (${results.length} of ${res.totalMatched ?? totalIndexed} matched · ${totalIndexed.toLocaleString()} indexed · ${categoriesCount} categories${res.diverse ? " · MMR diverse" : ""})`,
    `> ${stageNote}.`,
    ""
  ];
  out.push(mdTable(
    ["ID", "Name", "Fmt / Group", "Primary / Props", "Deps", "Hooks", "Signals"],
    results.map((r) => [
      `\`${r.id}\``,
      `${r.tier === "featured" ? "★ " : ""}${(r.name || r.slug).slice(0, 32)}`,
      `${fmtLabel(r.format)} · \`${r.group}\``,
      [r.primarySymbol, ...(r.props || []).slice(0, 2)].filter(Boolean).join(", ") || "—",
      (r.deps || []).slice(0, 2).join(", ") || "zero-dep",
      (r.hooks || []).slice(0, 2).join(", ") || "—",
      (r.matchedSignals || []).join("+") || "—"
    ])
  ));
  if (includeCode) {
    out.push("");
    for (const r of results.slice(0, 3)) {
      const lang = (r.format === "tsx" || r.format === "verbatim-tsx") ? "tsx" : "js";
      out.push(
        `### Source: \`${r.file}\` (${(r.bytes / 1024).toFixed(1)} KB · ${r.lines} lines · \`${r.shard}\` · deps: \`${(r.deps || []).join(", ")}\`)`,
        `\`\`\`${lang}`,
        (r.code || "").slice(0, 8500) + ((r.code || "").length > 8500 ? `\n// truncated preview; use read_frontend_source(file_path="${r.file}", offset=1, limit=250)` : ""),
        "```"
      );
      if (r.css) out.push(`#### Styles: \`${r.cssFile}\``, "```css", r.css.slice(0, 2000), "```");
      out.push(SEP);
    }
  } else {
    out.push("", `Next: \`read_frontend_source(file_path="${results[0].file}")\`, \`lookup_frontend_component(query="...", includeCode=true, limit=2)\`, or \`${results[0].resourceUri}\`.`);
  }
  return clampOutput(out.join("\n"));
}

export function formatTokenExport(res) {
  const lang = res.format.startsWith("w3c-dtcg") || res.format === "shadcn-registry" || res.format === "json" ? "json" : "css";
  return clampOutput([
    `## Design Tokens — ${res.theme} (\`${res.slug}\` · \`${res.format}\`${res.spec ? ` · ${res.spec}` : ""})`,
    `- Tokens: **${res.tokenCount}** · Origin: \`${res.origin}\``,
    "",
    `\`\`\`${lang}`,
    res.code,
    "```"
  ].join("\n"));
}

export function formatMathReport(res) {
  const out = [`## Deterministic Frontend Math — \`${res.mode}\``, ""];
  if (res.mode === "contrast") {
    out.push(mdTable(["Metric", "Value"], [
      ["Foreground", `${res.foreground.hex} · \`${res.foreground.oklch}\``],
      ["Background", `${res.background.hex} · \`${res.background.oklch}\``],
      ["WCAG 2.2 Ratio", `**${res.wcagRatio}:1** (AA: ${res.wcagPass.normalTextAA ? "PASS" : "FAIL"} · Large/UI: ${res.wcagPass.largeTextAA ? "PASS" : "FAIL"} · AAA: ${res.wcagPass.normalTextAAA ? "PASS" : "FAIL"})`],
      ["OKLab ΔE_OK", `**${res.deltaEOk}**`],
      ["APCA Perceptual Lc", `**Lc ${res.apcaLc}** — ${res.apcaLevel}`]
    ]));
  } else if (res.mode === "oklch") {
    out.push(`- **Hex:** \`${res.hex}\` · **RGB:** \`rgb(${res.rgb.join(", ")})\` · **OKLCH:** \`${res.cssOklch}\` · **sRGB:** \`${res.inSrgbGamut}\``, "");
    out.push(mdTable(["Step", "OKLCH", "Hex", "sRGB"], res.perceptualRamp.map((r) => [r.step, `\`${r.oklch}\``, `\`${r.hex}\``, r.inSrgb ? "yes" : "P3-wide"])));
  } else if (res.mode === "fluid-clamp") {
    out.push(`- **CSS:** \`${res.css}\``, `- **WCAG 1.4.4:** ${res.zoomNote}`);
  } else if (res.mode === "type-scale") {
    out.push(`- Base: \`${res.basePx}px\` · Ratio: \`${res.ratio}\``, "", mdTable(["Token", "px", "rem", "Line-Height", "Latin Tracking", "Arabic Tracking"], res.scale.map((s) => [`\`${s.token}\``, s.px, `\`${s.rem}\``, s.lineHeight, `\`${s.trackingLatin}\``, `\`${s.trackingArabic}\``])));
  } else if (res.mode === "spring-linear") {
    out.push(
      mdTable(["Parameter", "Value"], [
        ["Spring (k, c, m)", `stiffness=${res.inputs.stiffness}, damping=${res.inputs.damping}, mass=${res.inputs.mass}`],
        ["Damping Ratio (ζ)", `${res.dampingRatioZeta} (${res.regime})`],
        ["Settling / Overshoot", `${res.settlingTimeMs} ms · ${res.overshootPct}%`],
        ["CSS Transition", `\`${res.cssTransition}\``]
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
    `## Synthesized Design System — \`${res.query}\` (\`${res.stack}\`)`,
    `> **Design Read:** ${res.designRead}`,
    "",
    `### 1. Theme & Direction`,
    `- **OKLCH Theme:** **${res.oklchTheme.name}** (\`${res.oklchTheme.slug}\`, \`${res.oklchTheme.polarity}\`${res.oklchTheme.qualityScore !== null ? `, Q:${res.oklchTheme.qualityScore}/100` : ""}) — ${res.oklchTheme.vibe}`,
    `- **Export:** \`${res.oklchTheme.exportHint}\``,
    res.recommendedStyle ? `- **Style:** **${res.recommendedStyle.name}** (Perf: ${res.recommendedStyle.performance} · A11y: ${res.recommendedStyle.accessibility})` : null,
    res.palette ? `- **Product Colors:** Primary \`${res.palette.Primary}\` · Accent \`${res.palette.Accent}\` · BG \`${res.palette.Background}\` · FG \`${res.palette.Foreground}\`` : null,
    res.typography ? `- **Typography:** ${res.rtl ? `${res.typography.heading} / ${res.typography.body} (letter-spacing: 0, display line-height: 1.52)` : `${res.typography["Font Pairing Name"]} (${res.typography["Heading Font"]} + ${res.typography["Body Font"]})`}` : null,
    res.landingPattern ? `- **Landing:** ${res.landingPattern.name} — ${res.landingPattern.sectionOrder}` : null,
    res.chartRecommendation ? `- **Chart:** ${res.chartRecommendation.bestChart} via ${res.chartRecommendation.library} (A11y: ${res.chartRecommendation.a11yFallback})` : null,
    ""
  ].filter((x) => x !== null);

  if (res.stackGuidelines?.length) {
    out.push(`### 2. Stack Guidelines (\`${res.stack}\`)`, mdTable(
      ["Category", "Guideline", "Severity", "Do"],
      res.stackGuidelines.map((g) => [g.category, g.guideline, g.severity, (g.do || "").slice(0, 82)])
    ), "");
  }
  out.push("### 3. Non-Negotiable Restraints", ...res.restraints.map((r) => `- ${r}`));
  return clampOutput(out.join("\n"));
}

export function formatLicenseReport(res) {
  const out = [`## Frontend License Registry — \`${res.query}\` (${res.matchedCount} of ${res.totalRegistry})`, ""];
  if (!res.results.length) return `${out[0]}\nNo library matched \`${res.query}\`. Pass \`query: "all"\` to inspect all ${res.totalRegistry} entries.`;
  out.push(mdTable(
    ["Library", "Status", "License", "Verdict", "Caveat / Alternatives"],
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
    `## Offline UI Audit — **${status}** (Score: **${res.score}/100**)`,
    `- File: \`${res.filename}\` · Rules: **${res.rulesChecked}** · Strict: \`${res.strict}\` · Errors: **${res.summary.errors}** · Warnings: **${res.summary.warnings}** · Info: **${res.summary.suggestions}**`,
    ""
  ];
  if (!res.findings.length) {
    out.push("Zero findings — passed all accessibility, anti-slop, 60/120fps, RTL, and layout checks.");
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
    `## Offline SVG Audit (\`${res.mode}\`) — **${status}** (Score: **${res.score}/100**)`,
    `- Size: **${res.bytes} B** · viewBox: \`${res.viewBox ? res.viewBox.join(" ") : "missing"}\` · Colors: ${res.colors.length ? res.colors.map((c) => `\`${c}\``).join(", ") : "currentColor/none"} · Errors: **${res.summary.errors}** · Warnings: **${res.summary.warnings}** · Info: **${res.summary.infos}**`,
    ""
  ];
  if (!res.findings.length) {
    out.push("Zero findings — passed all SVG structure, safe-zone, precision, accessibility, and favicon checks.");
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
    res.runtimeShards.loadMsByShard[k] !== undefined ? `${res.runtimeShards.loadMsByShard[k]} ms` : "lazy"
  ]);
  return clampOutput([
    `## Frontend Taste v${res.meta.version} — Vault Evidence & Telemetry`,
    `- Protocol: **MCP \`${res.meta.mcpProtocol}\`** · Built: \`${res.meta.builtAt}\` · Loaded: \`${res.runtimeShards.loadedShards.join(", ")}\` · Comp LRU: \`${(res.runtimeShards.residentCompShards || []).join(", ") || "none"}\` (cap: ${res.runtimeShards.compShardLruMax || 2}, evictions: ${res.runtimeShards.compShardEvictions || 0})`,
    "",
    "### Shards",
    mdTable(["Shard", "Raw", "Brotli", "Ratio", "SHA-256", "Load"], shardRows),
    "",
    "### Verified Counts",
    mdTable(
      ["Asset / Index", "Count"],
      Object.entries(st).map(([k, v]) => [`\`${k}\``, typeof v === "number" ? v.toLocaleString() : String(v)])
    )
  ].join("\n"));
}
