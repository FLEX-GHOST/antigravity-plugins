import { clampOutput } from "./formatters.mjs";

const CARD_SEP = "----------";
const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const mdTable = (headers, rows) => [
  `| ${headers.join(" | ")} |`,
  `| ${headers.map(() => ":---").join(" | ")} |`,
  ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`)
].join("\n");

export function formatSfSymbols(query, totalCatalog, results) {
  if (!results.length) return `No SF Symbols matched \`${query}\` across ${totalCatalog.toLocaleString()} indexed symbols.`;
  const top = results[0].name;
  return clampOutput([
    `## Apple SF Symbols — \`${query}\` (${results.length} shown of ${totalCatalog.toLocaleString()} indexed)`,
    "",
    mdTable(
      ["SF Symbol", "Release", "Categories", "Keywords", "Scope"],
      results.map((r) => [
        `\`${r.name}\``,
        r.releases?.iOS ? `iOS ${r.releases.iOS} (${r.availability})` : String(r.availability || "—"),
        (r.categories || []).slice(0, 3).join(", ") || "—",
        (r.keywords || []).slice(0, 4).join(", ") || "—",
        r.isPrivate ? "Private" : "Public"
      ])
    ),
    "",
    "### Ready-to-Paste SwiftUI & UIKit Usage",
    "```swift",
    `Image(systemName: "${top}").symbolRenderingMode(.hierarchical).font(.title2.weight(.medium))`,
    `UIImage(systemName: "${top}", withConfiguration: UIImage.SymbolConfiguration(weight: .medium))`,
    "```"
  ].join("\n"));
}

export function formatColors(query, catalogsCount, results) {
  if (!results.length) return `No semantic colors matched \`${query}\` across ${catalogsCount} Apple .car catalogs.`;
  const dark = results.find((r) => /DarkStandard/i.test(r.catalog)) || results[0];
  const light = results.find((r) => /LightStandard/i.test(r.catalog)) || dark;
  const rgbaStr = (r) => (Array.isArray(r.rgba) ? `(${r.rgba.join(", ")})` : "—");
  return clampOutput([
    `## Apple 5-OS Semantic Colors — \`${query}\` (${results.length} matches across ${catalogsCount} binary \`.car\` catalogs)`,
    "",
    mdTable(
      ["Color Token", "Hex", "RGBA8", "Normalized sRGB", "Catalog / OS"],
      results.map((r) => [
        `\`${r.name}\``, `\`${r.hex || "—"}\``,
        Array.isArray(r.rgba8) ? `[${r.rgba8.join(", ")}]` : "—",
        rgbaStr(r), `\`${r.catalog}\``
      ])
    ),
    "",
    "### Ready-to-Paste CSS & SwiftUI Snippet",
    "```css",
    `--apple-${dark.name.replace(/Color$/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}: light-dark(${light.hex}, ${dark.hex});`,
    "```",
    "```swift",
    `Color(.sRGB, red: ${dark.rgba?.[0] ?? 0}, green: ${dark.rgba?.[1] ?? 0}, blue: ${dark.rgba?.[2] ?? 0}, opacity: ${dark.rgba?.[3] ?? 1}) // ${dark.catalog}`,
    "```"
  ].join("\n"));
}

export function formatFonts(query, payload) {
  const { matches = [], summary = {} } = payload;
  if (!matches.length) return `No system fonts matched \`${query}\`.`;
  const vfs = matches.filter((m) => m.variable);
  const stat = matches.filter((m) => !m.variable);
  const out = [`## Apple System Fonts — \`${query}\` (${matches.length} matches · ${summary.total_fonts || 264} total / ${summary.variable_fonts || 28} variable \`fvar\`)`, ""];
  if (vfs.length) {
    out.push("### Variable Fonts (`fvar` Axes)", mdTable(
      ["Family", "File", "Variable Axes"],
      vfs.map((v) => [v.family || "—", `\`${v.file}\``, (v.axes || []).map((a) => `\`${a.tag}\`(${a.min}..${a.max})`).join(", ")])
    ), "");
  }
  if (stat.length) {
    out.push("### System Font Files", mdTable(
      ["Category", "Font Entry"],
      stat.slice(0, 25).map((s) => [s.category, `\`${typeof s.entry === "string" ? s.entry : s.entry?.file || JSON.stringify(s.entry)}\``])
    ), "");
  }
  if (/arabic|rtl/i.test(query)) {
    out.push("### SF Arabic Mandatory RTL Invariant", "```css", `[dir="rtl"], :lang(ar) { font-family: "SF Arabic", -apple-system, sans-serif; letter-spacing: 0; font-style: normal; }`, "```");
  }
  return clampOutput(out.join("\n").trim());
}

export function formatHaptics(query, totalAhap, results) {
  if (!results.length) return `No CoreHaptics .ahap patterns matched \`${query}\` across ${totalAhap} waveforms.`;
  const cards = results.map((h) => [
    `### \`${h.name}\` (\`${h.category}\`)`,
    h.description ? `- Description: ${h.description}` : null,
    "```json",
    JSON.stringify(h.ahap || h.pattern || h, null, 2).slice(0, 1800),
    "```"
  ].filter(Boolean).join("\n"));
  return clampOutput(`## Apple CoreHaptics Waveforms — \`${query}\` (${results.length} of ${totalAhap})\n\n${cards.join(`\n${CARD_SEP}\n`)}`);
}

export function formatWeatherGradients(query, res) {
  const conds = Object.entries(res.matched_conditions || {});
  const tables = Object.entries(res.matched_tables || {});
  const out = [`## Apple WeatherUI Sky Gradients — \`${query}\` (${res.build || "iOS 27.2.1"})`, ""];
  if (conds.length) {
    out.push("### 1. Matched Weather Conditions (`38 -> 15 Tables`)", mdTable(["Condition", "Sky Gradient Table"], conds.map(([c, t]) => [`\`${c}\``, `\`${t}\``])), "");
  }
  for (const [tName, stops] of tables.slice(0, 3)) {
    const arr = Array.isArray(stops) ? stops : [];
    out.push(`### 2. Full Solar Elevation Table: \`${tName}\` (${arr.length} stops)`);
    out.push("```json", JSON.stringify(arr, null, 0).slice(0, 4800), "```", "");
  }
  if (res.shader_constants) out.push("### 3. Verified WeatherUI Shader Constants", "```json", JSON.stringify(res.shader_constants, null, 2).slice(0, 2000), "```", "");
  if (res.preferred_fps_by_condition) out.push("### 4. Preferred FPS Caps", "```json", JSON.stringify(res.preferred_fps_by_condition, null, 2).slice(0, 1200), "```");
  return clampOutput(out.join("\n").trim());
}

export function formatWeatherSvgs(query, total, svgs) {
  if (!svgs.length) return `No decoded Weather SVGs matched \`${query}\` (${total} available).`;
  const blocks = svgs.map((s) => `### \`weather-svg/${s.name}.svg\`\n\n\`\`\`xml\n${s.svg.slice(0, 3200)}\n\`\`\``);
  return clampOutput(`## Apple Decoded Weather SVGs — \`${query}\` (${svgs.length} of ${total})\n\n${blocks.join(`\n${CARD_SEP}\n`)}`);
}

export function formatCaAtoms(query, total, hits) {
  if (!hits.length) return `No QuartzCore CA atoms matched \`${query}\` across ${total} atoms.`;
  return clampOutput([
    `## QuartzCore Static CA Atoms — \`${query}\` (${hits.length} of ${total})`,
    "",
    mdTable(["Atom ID", "QuartzCore Key"], hits.map((h) => [h.id, `\`${h.atom}\``]))
  ].join("\n"));
}
