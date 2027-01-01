#!/usr/bin/env node
import {
  loadManifest, loadDocsShard, loadThemesShard, loadAssetsShard, loadTemplatesShard, loadComponentIndexShard, loadRecipesShard
} from "../mcp/lib/vault.mjs";
import { searchComponents, searchThemes, searchAssets, getCatalogFacets } from "../mcp/lib/asset-search.mjs";
import { executeTool } from "../mcp/lib/tools.mjs";

function main() {
  const manifest = loadManifest().data;
  const docs = loadDocsShard().data;
  const themes = loadThemesShard().data;
  const assets = loadAssetsShard().data;
  const templates = loadTemplatesShard().data;
  const compIndex = loadComponentIndexShard().data;
  const recipes = loadRecipesShard().data;

  const issues = [];
  const topicIds = new Set(manifest.topics.map((t) => t.id));
  const orphanTopics = [...new Set(docs.chunks.map((c) => c.topicId))].filter((id) => !topicIds.has(id));
  if (orphanTopics.length) issues.push(`orphan topics: ${orphanTopics.join(", ")}`);

  const compNoTags = compIndex.catalog.filter((c) => !(c.tags || []).length).length;
  if (compNoTags > 0) issues.push(`components missing tags: ${compNoTags}`);

  const compNoPrimary = compIndex.catalog.filter((c) => !c.primarySymbol).length;
  if (compNoPrimary > 0) issues.push(`components missing primarySymbol: ${compNoPrimary}`);

  const themesBadPol = themes.themes.filter((t) => !t.polarity || !t.primaryFamily || !t.surfaceFamily || !t.harmony || !Array.isArray(t.styleCategories)).length;
  if (themesBadPol > 0) issues.push(`themes missing polarity/primaryFamily/surfaceFamily/harmony/styleCategories: ${themesBadPol}`);
  const staleHue = themes.themes.filter((t) => "hueBucket" in t).length;
  if (staleHue > 0) issues.push(`themes still contain deprecated hueBucket: ${staleHue}`);
  const staleCompHue = compIndex.catalog.filter((c) => "dominantHue" in c).length;
  if (staleCompHue > 0) issues.push(`components still contain deprecated dominantHue: ${staleCompHue}`);

  const cardDiv = searchComponents({ query: "card", diverse: true, limit: 10 });
  const cardRaw = searchComponents({ query: "card", diverse: false, limit: 10 });
  const distinctNamesDiv = new Set(cardDiv.results.map((r) => r.rawName.toLowerCase())).size;
  const distinctCatsDiv = new Set(cardDiv.results.map((r) => r.category)).size;
  const distinctNamesRaw = new Set(cardRaw.results.map((r) => r.rawName.toLowerCase())).size;
  const distinctCatsRaw = new Set(cardRaw.results.map((r) => r.category)).size;

  const singletonCats = Object.entries(getCatalogFacets({ domain: "components", limit: 200 }).components.categoriesPage);
  const compCatCount = new Set(compIndex.catalog.map((c) => c.category)).size;
  let reachableCompCount = 0;
  for (let off = 0; off < compIndex.catalog.length; off += 30) {
    const p = searchComponents({ group: "all", diverse: false, offset: off, limit: 30 });
    reachableCompCount += p.results.length;
  }
  const uniqueSampleSingleton = compIndex.catalog.find((c) => compIndex.catalog.filter((x) => x.category === c.category).length === 1);
  const singletonHit = uniqueSampleSingleton ? searchComponents({ category: uniqueSampleSingleton.category, limit: 5 }).results.some((r) => r.id === uniqueSampleSingleton.id) : false;
  if (!singletonHit) issues.push("singleton category lookup failed");

  const deadChecks = {
    builtinPresets: searchThemes({ kind: "builtin-preset", limit: 10 }).builtinPresetsTotal,
    editorFonts: searchThemes({ kind: "editor-font", limit: 10 }).editorFontsTotal,
    appInterface: searchAssets({ kind: "app-interface", limit: 10 }).totalCatalog,
    productProfiles: searchAssets({ kind: "product-profile", limit: 10 }).totalCatalog,
    uiReasoning: searchAssets({ kind: "ui-reasoning", limit: 10 }).totalCatalog,
    fxComponents: searchAssets({ kind: "fx-component", limit: 10 }).totalCatalog,
    fxEffects: searchAssets({ kind: "fx-effect", limit: 10 }).totalCatalog,
    scenes: searchAssets({ kind: "scene", limit: 10 }).totalCatalog,
    moments: searchAssets({ kind: "moment", limit: 10 }).totalCatalog,
    heroes: searchAssets({ kind: "hero", limit: 10 }).totalCatalog,
    backgrounds: searchAssets({ kind: "background", limit: 10 }).totalCatalog,
    diagramPresets: searchAssets({ kind: "diagram-preset", limit: 10 }).totalCatalog,
    objects3d: searchAssets({ kind: "object-3d", limit: 10 }).totalCatalog,
    showcaseSites: searchAssets({ kind: "showcase", limit: 10 }).totalCatalog,
    showcaseStyles: searchAssets({ kind: "showcase-style", limit: 10 }).totalCatalog,
    dtIcons: searchAssets({ kind: "dt-icon", limit: 10 }).totalCatalog,
    impeccableFonts: searchAssets({ kind: "impeccable-font", limit: 10 }).totalCatalog,
    localFonts: searchAssets({ kind: "local-font", limit: 10 }).totalCatalog,
    curatedPhotos: searchAssets({ kind: "curated-photo", limit: 10 }).totalCatalog,
    motionDemos: searchAssets({ kind: "motion-demo", limit: 10 }).totalCatalog
  };
  for (const [k, v] of Object.entries(deadChecks)) {
    if (!v || v < 1) issues.push(`empty or unsearchable dataset: ${k}`);
  }

  const readLogo = executeTool("read_frontend_source", { file_path: "logos/stripe.svg", limit: 5 });
  const readFx = executeTool("read_frontend_source", { file_path: "templates/fx/fx-globe/component.html", limit: 5 });
  const readShow = executeTool("read_frontend_source", { file_path: "templates/showcase/sites/zenith-saas/dashboard/index.html", limit: 5 });
  const readDiag = executeTool("read_frontend_source", { file_path: "templates/svg-gallery/01-architecture-skill-loading.svg", limit: 5 });
  if (readDiag.isError) issues.push("cannot read templates/svg-gallery/01-architecture-skill-loading.svg");
  if (readLogo.isError) issues.push("cannot read logos/stripe.svg");
  if (readFx.isError) issues.push("cannot read templates/fx/fx-globe/component.html");
  if (readShow.isError) issues.push("cannot read templates/showcase/sites/zenith-saas/dashboard/index.html");

  const compGenericTotal = compIndex.catalog.filter((c) => / — /.test(c.name)).length;
  const themeContrastWarnings = themes.themes.filter((t) => t.contrastWarning).length;
  const themeBlindBoth = themes.themes.filter((t) => t.polarity !== "dual-balanced" && (t.categories || []).includes("dark") && (t.categories || []).includes("light")).length;
  if (themeBlindBoth > 0) issues.push(`signature themes still blind-tagged dark+light: ${themeBlindBoth}`);

  const inspower = themes.themes.find((t) => t.slug === "inspower");
  if (!inspower || !inspower.brandFamilies?.includes("emerald") || !inspower.brandFamilies?.includes("yellow")) {
    issues.push(`inspower multi-family palette check failed: ${JSON.stringify(inspower?.brandFamilies)}`);
  }
  const discRes = executeTool("discover_frontend", { query: "dark emerald fintech dashboard with charts", format: "json" });
  if (discRes.isError || discRes.structuredContent?.abstained) {
    issues.push("discover_frontend failed on dark emerald fintech dashboard");
  }
  const hubRes = executeTool("open_frontend_studio", { theme: "inspower" });
  if (hubRes.isError || !hubRes.structuredContent?.facets?.surfaceFamilies) {
    issues.push("open_frontend_studio hub payload missing dynamic facets");
  }
  const embeddedArchiveDocs = docs.chunks.filter((c) => c.origin === "embedded-archive").length;
  if (embeddedArchiveDocs > 0) issues.push(`unexpected embedded-archive docs remaining: ${embeddedArchiveDocs}`);
  const unslopDiskDocs = Object.keys(docs.virtualDocs).filter((k) => k.startsWith("docs/unslop/")).length;
  if (unslopDiskDocs < 8) issues.push(`expected >=8 disk-backed unslop docs, got ${unslopDiskDocs}`);

  console.log(JSON.stringify({
    ok: issues.length === 0,
    version: manifest.meta.version,
    totals: {
      topics: manifest.topics.length,
      virtualDocs: Object.keys(docs.virtualDocs).length,
      embeddedArchiveDocs,
      unslopDiskDocs,
      components: compIndex.catalog.length,
      componentsReachableByPagination: reachableCompCount,
      componentsCategories: compCatCount,
      componentsDisambiguatedNames: compGenericTotal,
      componentsMissingTags: compNoTags,
      componentsMissingSymbols: compIndex.catalog.filter((c) => !(c.symbols || []).length).length,
      componentsMissingProps: compIndex.catalog.filter((c) => !(c.props || []).length).length,
      themes: themes.themes.length,
      themesContrastWarnings: themeContrastWarnings,
      recipes: Object.keys(recipes.recipes).length,
      iconsBundled: assets.iconsVault.icons.length,
      logosCount: assets.logos.length,
      templatesFiles: Object.keys(templates.files).length
    },
    mmrDiversityTestCardTop10: {
      diverseDistinctNames: distinctNamesDiv,
      diverseDistinctCategories: distinctCatsDiv,
      rawDistinctNames: distinctNamesRaw,
      rawDistinctCategories: distinctCatsRaw
    },
    singletonSampleVerified: uniqueSampleSingleton ? { id: uniqueSampleSingleton.id, category: uniqueSampleSingleton.category, found: singletonHit } : null,
    activatedDatasets: deadChecks,
    sampleReadChecks: { logoOk: !readLogo.isError, fxOk: !readFx.isError, showcaseOk: !readShow.isError, diagOk: !readDiag.isError },
    issues
  }, null, 2));
  process.exit(issues.length === 0 ? 0 : 1);
}

main();
