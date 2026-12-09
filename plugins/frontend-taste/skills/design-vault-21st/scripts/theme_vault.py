import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THEMES_PATH = os.path.join(ROOT, "data", "themes.json")
ICONS_VAULT_PATH = os.path.join(ROOT, "data", "icons-vault.json")

COLOR_TOKENS = [
    "--background",
    "--foreground",
    "--card",
    "--card-foreground",
    "--popover",
    "--popover-foreground",
    "--primary",
    "--primary-foreground",
    "--secondary",
    "--secondary-foreground",
    "--muted",
    "--muted-foreground",
    "--accent",
    "--accent-foreground",
    "--destructive",
    "--destructive-foreground",
    "--border",
    "--input",
    "--ring",
    "--chart-1",
    "--chart-2",
    "--chart-3",
    "--chart-4",
    "--chart-5",
    "--sidebar",
    "--sidebar-foreground",
    "--sidebar-primary",
    "--sidebar-primary-foreground",
    "--sidebar-accent",
    "--sidebar-accent-foreground",
    "--sidebar-border",
    "--sidebar-ring",
]

ICON_SETS = [
    {
        "slug": "phosphor",
        "name": "Phosphor Icons",
        "catalog_count": 9072,
        "browseable_count": 1512,
        "animated": False,
        "license": "MIT",
        "styles": ["stroke", "fill", "duotone"],
        "viewBox": "0 0 256 256",
        "stroke": "thin 0.75px | light 1.125px | regular 1.5px | bold 2.25px",
        "package": "@phosphor-icons/react",
        "best_for": "Editorial, luxury, expressive multi-weight UI needing duotone or thin cuts",
    },
    {
        "slug": "tabler",
        "name": "Tabler Icons",
        "catalog_count": 6184,
        "browseable_count": 5130,
        "animated": False,
        "license": "MIT",
        "styles": ["stroke", "fill"],
        "viewBox": "0 0 24 24",
        "stroke": "1 | 1.5 | 2 | 2.5 (default 2)",
        "package": "@tabler/icons-react",
        "best_for": "Dense dashboards, admin panels, floating docks, Aceternity UI ecosystems",
    },
    {
        "slug": "hugeicons",
        "name": "Hugeicons",
        "catalog_count": 5065,
        "browseable_count": 5271,
        "animated": True,
        "license": "MIT",
        "styles": ["stroke", "fill", "duotone"],
        "viewBox": "0 0 24 24",
        "stroke": "1 | 1.5 | 2 | 2.5 (default 2)",
        "package": "@hugeicons/react",
        "best_for": "Modern consumer SaaS and rounded friendly interfaces (206 animated variants)",
    },
    {
        "slug": "remix",
        "name": "Remix Icon",
        "catalog_count": 3188,
        "browseable_count": 1669,
        "animated": False,
        "license": "Apache-2.0",
        "styles": ["fill"],
        "viewBox": "0 0 24 24",
        "stroke": "none (fill-based currentColor line & solid glyphs)",
        "package": "@remixicon/react",
        "best_for": "Consistent crisp optical thickness at 16px-20px without stroke scaling drift",
    },
    {
        "slug": "lucide",
        "name": "Lucide",
        "catalog_count": 1768,
        "browseable_count": 2814,
        "animated": True,
        "license": "ISC",
        "styles": ["stroke"],
        "viewBox": "0 0 24 24",
        "stroke": "1 | 1.5 | 2 | 2.5 (default 2, round cap/join)",
        "package": "lucide-react",
        "best_for": "Default shadcn/ui & React tooling; pair strokeWidth=1.5 for refined typography",
    },
    {
        "slug": "heroicons",
        "name": "Heroicons",
        "catalog_count": 1288,
        "browseable_count": 640,
        "animated": True,
        "license": "MIT",
        "styles": ["stroke", "fill"],
        "viewBox": "0 0 24 24",
        "stroke": "1.5 default (plus 20x20 mini & 16x16 micro solid cuts)",
        "package": "@heroicons/react",
        "best_for": "Tailwind-native marketing & product interfaces wanting 1.5px calm strokes",
    },
    {
        "slug": "line-md",
        "name": "Material Line Icons (line-md)",
        "catalog_count": 1218,
        "browseable_count": 543,
        "animated": True,
        "license": "MIT",
        "styles": ["stroke", "fill", "duotone"],
        "viewBox": "0 0 24 24",
        "stroke": "1 | 1.5 | 2 | 2.5 (stroke-dasharray draw animations)",
        "package": "@iconify-json/line-md",
        "best_for": "Pure SVG stroke-dashoffset reveal & hover-draw state transitions",
    },
    {
        "slug": "animateicons-lucide",
        "name": "AnimateIcons / Lucide",
        "catalog_count": 580,
        "browseable_count": 580,
        "animated": True,
        "license": "MIT",
        "styles": ["stroke"],
        "viewBox": "0 0 24 24",
        "stroke": "2 (hover animated React + Motion)",
        "package": "https://21st.dev/community/icons",
        "best_for": "Hover-animated interactive Lucide buttons, docks, and nav items",
    },
    {
        "slug": "lucide-animated",
        "name": "Lucide Animated",
        "catalog_count": 466,
        "browseable_count": 466,
        "animated": True,
        "license": "MIT",
        "styles": ["stroke"],
        "viewBox": "0 0 24 24",
        "stroke": "2 (hover animated React + Motion)",
        "package": "https://21st.dev/community/icons",
        "best_for": "Micro-animated Lucide glyphs for toolbars and action triggers",
    },
    {
        "slug": "heroicons-animated",
        "name": "Heroicons Animated",
        "catalog_count": 316,
        "browseable_count": 316,
        "animated": True,
        "license": "MIT",
        "styles": ["stroke"],
        "viewBox": "0 0 24 24",
        "stroke": "1.5 (hover animated React + Motion)",
        "package": "https://21st.dev/community/icons",
        "best_for": "Subtle 1.5px animated icons for sidebars and status toggles",
    },
    {
        "slug": "animateicons-hugeicons",
        "name": "AnimateIcons / Hugeicons",
        "catalog_count": 206,
        "browseable_count": 206,
        "animated": True,
        "license": "MIT",
        "styles": ["stroke"],
        "viewBox": "0 0 24 24",
        "stroke": "2 (hover animated React + Motion)",
        "package": "https://21st.dev/community/icons",
        "best_for": "Playful animated consumer product icons",
    },
]


def load_data():
    with open(THEMES_PATH, "r", encoding="utf-8") as handle:
        return json.load(handle)


def format_list(themes):
    header = f"{'SLUG':18s} {'RADIUS':12s} {'PRIMARY (L)':22s} {'FONT SANS':20s} VIBE"
    rows = [header, "-" * 110]
    for theme in themes:
        lt = theme["light"]
        font_sans = lt.get("--font-sans", "").split(",")[0].strip().strip('"')[:19]
        radius = lt.get("--radius", "-")[:11]
        primary = lt.get("--primary", "-")[:21]
        vibe = theme["vibe"][:52]
        rows.append(f"{theme['slug']:18s} {radius:12s} {primary:22s} {font_sans:20s} {vibe}")
    return "\n".join(rows)


def search_themes(themes, query):
    terms = [tok.lower() for tok in query.split() if tok.strip()]
    scored = []
    for theme in themes:
        lt = theme["light"]
        haystack = " ".join([
            theme["slug"],
            theme["name"],
            theme["vibe"],
            " ".join(theme["tags"]),
            " ".join(theme["best_for"]),
            lt.get("--font-sans", ""),
            lt.get("--font-serif", ""),
            lt.get("--font-mono", ""),
        ]).lower()
        score = sum(1 for term in terms if term in haystack)
        if score > 0:
            scored.append((score, theme["likes"] or 0, theme))
    scored.sort(key=lambda item: (-item[0], -item[1], item[2]["slug"]))
    return [item[2] for item in scored]


def render_var_block(selector, mapping):
    lines = [f"{selector} {{"]
    for key in sorted(mapping.keys()):
        lines.append(f"  {key}: {mapping[key]};")
    lines.append("}")
    return "\n".join(lines)


def render_v4_css(theme):
    parts = [
        '@import "tailwindcss";',
        "@custom-variant dark (&:where(.dark, .dark *));",
        "",
        render_var_block(":root", theme["light"]),
        "",
        render_var_block(".dark", theme["dark"]),
        "",
        "@theme inline {",
    ]
    present = set(theme["light"].keys()) | set(theme["dark"].keys())
    for token in COLOR_TOKENS:
        if token in present:
            short = token[2:]
            parts.append(f"  --color-{short}: oklch(var({token}));")
    parts.extend([
        "  --radius-sm: calc(var(--radius) - 4px);",
        "  --radius-md: calc(var(--radius) - 2px);",
        "  --radius-lg: var(--radius);",
        "  --radius-xl: calc(var(--radius) + 4px);",
        "  --font-sans: var(--font-sans);",
        "  --font-serif: var(--font-serif);",
        "  --font-mono: var(--font-mono);",
        "}",
    ])
    return "\n".join(parts)


def render_raw_css(theme):
    return render_var_block(":root", theme["light"]) + "\n\n" + render_var_block(".dark", theme["dark"])


def render_icons(animated_only, style_filter):
    rows = []
    for item in ICON_SETS:
        if animated_only and not item["animated"]:
            continue
        if style_filter and style_filter not in item["styles"]:
            continue
        anim = "yes" if item["animated"] else "no"
        rows.append(
            f"{item['name']} ({item['slug']}) | {item['catalog_count']} icons | "
            f"{item['license']} | viewBox={item['viewBox']} | animated={anim} | "
            f"styles={','.join(item['styles'])} | pkg={item['package']}\n"
            f"  stroke: {item['stroke']}\n"
            f"  best_for: {item['best_for']}"
        )
    return "\n".join(rows) if rows else "No matching icon sets."


def search_icon_vault(query, family, emit_svg, limit):
    if not os.path.isfile(ICONS_VAULT_PATH):
        return "Icon vault data/icons-vault.json not found."
    with open(ICONS_VAULT_PATH, "r", encoding="utf-8") as fh:
        vault = json.load(fh)
    terms = [t.strip().lower() for t in (query or "").split() if t.strip()]
    fam = (family or "").strip().lower()
    hits = []
    for ic in vault.get("icons", []):
        if fam and ic["family"] != fam:
            continue
        hay = f"{ic['family']} {ic['name']}".lower()
        if all(t in hay for t in terms):
            hits.append(ic)
            if len(hits) >= limit:
                break
    if not hits:
        return f"No bundled icons matched query='{query}' family='{family}' (total vault: {vault['meta']['total']})."
    out = [f"Matched {len(hits)} real SVG icons (vault total: {vault['meta']['total']} across {len(vault['meta']['families'])} families):"]
    for ic in hits:
        vb = ic.get("vb") or ic.get("viewBox", "0 0 24 24")
        if emit_svg:
            out.append(f"[{ic['id']}] <svg viewBox=\"{vb}\" width=\"24\" height=\"24\" fill=\"none\" aria-hidden=\"true\">{ic['body']}</svg>")
        else:
            out.append(f"  {ic['id']:42s} viewBox={vb}")
    return "\n".join(out)


def main():
    parser = argparse.ArgumentParser(description="Query and export 21st.dev OKLCH themes, fonts, and 1,556 real verified SVG icons.")
    parser.add_argument("--list", action="store_true", help="List all verified Light+Dark OKLCH themes")
    parser.add_argument("--presets", action="store_true", help="List all 100 built-in theme editor preset names")
    parser.add_argument("--search", type=str, help="Search themes by vibe, color, font, or domain")
    parser.add_argument("--export", type=str, help="Export a theme by slug")
    parser.add_argument("--format", choices=["v4", "raw", "json"], default="v4", help="Export output format")
    parser.add_argument("--icons", action="store_true", help="List verified open-source icon sets or query offline SVG icon vault")
    parser.add_argument("--icon-search", type=str, help="Search 1,556 bundled real SVG icons by keyword (e.g. 'book', 'sidebar', 'wallet')")
    parser.add_argument("--family", type=str, help="Filter icon vault by family (lucide, ph, tabler, hugeicons, heroicons, ri, solar, line-md)")
    parser.add_argument("--svg", action="store_true", help="Output complete copy-ready <svg> markup for matched icons")
    parser.add_argument("--limit", type=int, default=12, help="Max icon matches to return (default 12)")
    parser.add_argument("--animated", action="store_true", help="Filter icon sets with hover-animated variants")
    parser.add_argument("--style", choices=["stroke", "fill", "duotone"], help="Filter icon sets by geometry style")
    parser.add_argument("--fonts", action="store_true", help="List verified theme editor font families")
    parser.add_argument("--group", choices=["sans", "serif", "mono", "all"], default="all", help="Font group filter")
    args = parser.parse_args()

    data = load_data()
    themes = data["themes"]

    if args.list:
        print(format_list(themes))
        return 0

    if args.presets:
        presets = data["editor_builtin_presets"]
        print(f"Total built-in presets: {len(presets)}")
        print(", ".join(presets))
        return 0

    if args.icon_search is not None or (args.icons and args.family):
        print(search_icon_vault(args.icon_search or "", args.family, args.svg, args.limit))
        return 0

    if args.search:
        matches = search_themes(themes, args.search)
        if not matches:
            print(f"No themes matched query: {args.search}")
            return 1
        print(format_list(matches))
        return 0

    if args.export:
        target = args.export.strip().lower()
        found = next((t for t in themes if t["slug"] == target or t["name"].lower() == target), None)
        if not found:
            valid = ", ".join(t["slug"] for t in themes)
            print(f"Unknown theme slug '{args.export}'. Available: {valid}", file=sys.stderr)
            return 1
        if args.format == "v4":
            print(render_v4_css(found))
        elif args.format == "raw":
            print(render_raw_css(found))
        else:
            print(json.dumps(found, ensure_ascii=False, indent=2))
        return 0

    if args.icons:
        print(render_icons(args.animated, args.style))
        return 0

    if args.fonts:
        fonts = data["editor_fonts"]
        groups = ["sans", "serif", "mono"] if args.group == "all" else [args.group]
        for grp in groups:
            vals = fonts[grp]
            print(f"{grp.upper()} ({len(vals)}): " + ", ".join(vals))
        return 0

    parser.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
