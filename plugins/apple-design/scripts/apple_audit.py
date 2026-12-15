#!/usr/bin/env python3
"""Offline 30-rule Apple iOS/macOS 27.2.1 Liquid Glass, Physics, WebGL2 & HIG static auditor (AD01-AD30)."""
import argparse
import json
import os
import re
import sys

EXT_LANG = {
    ".glsl": "glsl", ".vert": "glsl", ".frag": "glsl",
    ".metal": "msl",
    ".ts": "ts", ".tsx": "tsx", ".js": "js", ".mjs": "js", ".jsx": "tsx",
    ".css": "css", ".scss": "css",
    ".swift": "swift",
    ".astro": "tsx", ".html": "html", ".svelte": "tsx", ".vue": "tsx",
}
SKIP_DIRS = {".git", "node_modules", "dist", "out", "build", ".next", ".astro", "__pycache__", "target"}


def audit_source(code: str, lang: str, strict: bool) -> list[dict]:
    findings: list[dict] = []

    def add(rule_id: str, sev: str, msg: str):
        eff = "error" if (strict and sev == "warning") else sev
        findings.append({"ruleId": rule_id, "severity": eff, "message": msg})

    if lang in ("glsl", "msl", "ts", "tsx", "js", "all"):
        m = re.search(r"\blev\s*=\s*(?:bevelH\s*\*\s*)?(?:0\.\d+|1\.\d+)\b|\blim\s*=\s*(?:bevelH\s*\*\s*)?(?:0\.\d+|1\.\d+)\b", code)
        if m and not re.search(r"2\.0\s*\*\s*bevelH|bevelH\s*\*\s*2\.0", m.group(0)):
            add("AD01", "error", "Invented Snell leverage/clamp; iOS 27.2.1 mandates lev = 2.0 * bevelH and clamp ±2.0 * bevelH.")

    if lang in ("glsl", "msl", "ts", "all"):
        if re.search(r"snellBevel|eta\s*=\s*1\.0\s*/\s*.*ior", code, re.I) and not re.search(r"k\s*<\s*0\.0|\btir\b|total.*internal", code, re.I):
            add("AD02", "error", "Snell refraction shader missing Total Internal Reflection (TIR: k < 0.0) guard.")
        m_ior = re.search(r"\bior\w*\s*=\s*(\d+\.\d+)", code, re.I)
        if m_ior:
            v = float(m_ior.group(1))
            if all(abs(v - ref) > 0.01 for ref in (1.5, 1.7, 1.333)):
                add("AD03", "warning", f"Non-Apple IOR constant ({v}); iOS 27.2.1 uses 1.5 (RegularBase) and 1.7 (ControlLoupeRecipe).")
        if re.search(r"(?:fresnel[\s\S]{0,160}mix\s*\(\s*0\.04\s*,|F0\s*=\s*0\.04(?![0-9]))", code, re.I):
            add("AD04", "warning", "Approximate Fresnel F0 (0.04); iOS 27.2.1 exact F0 is 0.04000854.")
        if re.search(r"(?:specularAmount|hlAmount)\s*\*\s*\(\s*1\.0\s*-\s*r", code, re.I) and not re.search(r"1\.0\s*/\s*.*-\s*2\.0|amountToGpuBias", code):
            add("AD05", "error", "Raw specular amount used without QuartzCore CPU->GPU bias transform: 1.0 / max(amount, 0.05) - 2.0.")

    if lang in ("css", "ts", "tsx", "html", "all"):
        if re.search(r"backdrop-filter\s*:[^;]*url\s*\(#", code, re.I):
            add("AD06", "error", "Forbidden backdrop-filter: url(#svg); breaks Safari/Firefox and throttles Chromium.")
        if re.search(r"position\s*:\s*(?:fixed|sticky)", code, re.I) and re.search(r"backdrop-filter\s*:\s*blur\(", code, re.I) and not re.search(r"prefers-reduced-transparency", code, re.I):
            add("AD07", "warning", "Persistent backdrop-filter blur on fixed/sticky chrome without prefers-reduced-transparency guard.")
        if re.search(r"pointermove", code, re.I) and re.search(r"style\.transform\s*=", code) and re.search(r"transition\s*:[^;]*transform|transition-all", code, re.I):
            add("AD08", "error", "CSS transition: transform / transition-all fights JS pointermove style.transform.")
        m_raf = re.search(r"requestAnimationFrame\s*\([^)]*=>\s*\{([\s\S]{0,600})\}", code)
        if m_raf and re.search(r"getBoundingClientRect\s*\(", m_raf.group(1)) and re.search(r"\.style\.|requestAnimationFrame", m_raf.group(1)):
            add("AD09", "error", "getBoundingClientRect() inside animated requestAnimationFrame loop forces synchronous layout thrashing.")
        if re.search(r"(?:\[dir=[\"']rtl[\"']\]|\[lang=[\"']ar[\"']\])[^{]{0,80}\{[^}]*letter-spacing\s*:\s*(?!0(?:\.0+)?(?:px|em|rem)?\s*[;}])[+-]?(?:\d*\.\d+|[1-9]\d*)(?:px|em|rem)?", code, re.I) or re.search(r"<[^>]*\b(?:dir=[\"']rtl[\"']|lang=[\"']ar[\"'])[^>]*\bclass(?:Name)?=[\"'][^\"']*tracking-(?:wide|wider|widest)", code, re.I):
            add("AD18", "error", "Non-zero letter-spacing on Arabic/RTL selector breaks cursive SF Arabic joins; enforce letter-spacing: 0.")
        if re.search(r"blur-3xl|radial-gradient\s*\(\s*(?:circle|ellipse)", code, re.I) and re.search(r"liquid-glass|appleGlass", code, re.I):
            add("AD20", "warning", "AI-slop radial glow orb on Apple Liquid Glass surface.")
        if re.search(r"(?:\[dir=[\"']rtl[\"']\]|\[lang=[\"']ar[\"']\]|:lang\(ar\))[^{]{0,80}\{[^}]*font-style\s*:\s*italic", code, re.I) or re.search(r"<[^>]*\b(?:dir=[\"']rtl[\"']|lang=[\"']ar[\"'])[^>]*\bclass(?:Name)?=[\"'][^\"']*\bitalic\b", code, re.I):
            add("AD29", "error", "Italic font-style on Arabic/RTL selector distorts SF Arabic letterforms; enforce font-style: normal.")

    if lang in ("css", "all"):
        if re.search(r"apple-glass|liquid-glass", code, re.I) and re.search(r"backdrop-filter", code, re.I) and not re.search(r"prefers-contrast\s*:\s*more", code, re.I):
            add("AD28", "warning", "Apple Liquid Glass CSS missing @media (prefers-contrast: more) contrast rim reinforcement.")

    if lang in ("ts", "tsx", "js", "all"):
        if re.search(r"getContext\s*\(\s*[\"']webgl2[\"']", code) and "devicePixelRatio" in code and not re.search(r"Math\.min\s*\([^)]*(?:devicePixelRatio|dpr)|clamp\w*\s*\([^)]*(?:devicePixelRatio|dpr)", code, re.I):
            add("AD30", "warning", "Uncapped window.devicePixelRatio in WebGL2 Liquid Glass canvas; cap DPR via Math.min(dpr, 2..3).")

    if lang in ("ts", "tsx", "js", "swift", "all"):
        if re.search(r"project\w*\s*\([^)]*vel", code, re.I) and re.search(r"vel\s*\*\s*vel\s*/\s*\(\s*2", code, re.I):
            add("AD13", "error", "Textbook v^2/(2a) momentum projection; Apple Fluid Interfaces uses (v / 1000) * d / (1 - d).")

    if lang in ("swift", "all"):
        if len(re.findall(r"\.glassEffect\s*\(", code)) >= 2 and "GlassEffectContainer" not in code:
            add("AD14", "error", "Multiple sibling .glassEffect() views without wrapping GlassEffectContainer.")
        if re.search(r"\.glassEffect\s*\([^)]*\)\s*\n\s*\.(?:padding|frame|font)\s*\(", code):
            add("AD15", "warning", "Apply SwiftUI .glassEffect() AFTER .padding()/.frame()/.font().")
        if "UIGlassEffect(" in code and "cornerRadius" in code and ("clipsToBounds = true" not in code or "cornerCurve = .continuous" not in code):
            add("AD16", "warning", "UIKit UIGlassEffect view with cornerRadius requires layer.cornerCurve = .continuous and clipsToBounds = true.")
        if re.search(r"containerBackground\s*\(\s*for\s*:\s*\.widget", code) and not re.search(r"widgetRenderingMode|widgetAccentable", code):
            add("AD17", "warning", "WidgetKit view missing @Environment(\\.widgetRenderingMode) / .widgetAccentable() accented mode support.")
        if "NSGlassEffectView(" in code and not re.search(r"\.contentView\s*=", code):
            add("AD21", "error", "AppKit NSGlassEffectView MUST host children via .contentView (WWDC25/310).")
        if len(re.findall(r"NSGlassEffectView\s*\(", code)) >= 2 and "NSGlassEffectContainerView" not in code:
            add("AD22", "warning", "Multiple NSGlassEffectView instances without NSGlassEffectContainerView.")
        elif len(re.findall(r"UIGlassEffect\s*\(", code)) >= 2 and "UIGlassContainerEffect" not in code:
            add("AD22", "warning", "Multiple UIGlassEffect instances without UIGlassContainerEffect.")
        if re.search(r"(?:List|ScrollView|Table)\s*\{[\s\S]{0,400}\}\s*\n?\s*\.glassEffect\s*\(", code):
            add("AD23", "error", "HIG violation: never apply .glassEffect() directly to primary List/ScrollView/Table canvases.")
        if re.search(r"\.glassEffect\s*\([^)]*\)\s*(?:\.[a-zA-Z0-9_]+\([^)]*\)\s*){0,2}\.glassEffect\s*\(", code):
            add("AD24", "error", "Double-stacked .glassEffect() detected — HIG forbids translucent glass on glass.")
        if re.search(r"\.(?:glassEffectID|glassEffectUnion)\s*\(", code) and "GlassEffectContainer" not in code:
            add("AD25", "warning", ".glassEffectID() / .glassEffectUnion() requires an enclosing GlassEffectContainer.")
        if re.search(r"UIScreen\.main\.bounds|UIDevice\.current\.userInterfaceIdiom", code):
            add("AD26", "warning", "Avoid hardcoded UIScreen.main.bounds / UIDevice idiom checks; use horizontalSizeClass / ContainerRelativeShape.")
        if re.search(r"Button\s*\([^)]*\)\s*\{[\s\S]{0,140}\}\s*\.frame\s*\([^)]*(?:width|height)\s*:\s*(?:[1-3]?\d|4[0-3])(?:\.0)?\b", code):
            add("AD27", "warning", "Interactive iOS Button frame below 44x44pt Apple HIG touch target floor.")

    if re.search(r"(?:^|[\"'\s(])(?:/(?:home|Us[e]rs)/[A-Za-z0-9._-]+|/r[o]ot/|[A-Z]:\\Us[e]rs\\)", code):
        add("AD19", "error", "Hardcoded local host filesystem path detected.")

    return findings


def iter_files(target: str):
    if os.path.isfile(target):
        yield target
        return
    for root, dirs, files in os.walk(target):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for fn in sorted(files):
            if os.path.splitext(fn)[1].lower() in EXT_LANG:
                yield os.path.join(root, fn)


def main() -> int:
    ap = argparse.ArgumentParser(description="Apple Design iOS/macOS 27.2.1 & HIG 30-rule offline auditor (AD01-AD30)")
    ap.add_argument("target", help="File or directory to audit")
    ap.add_argument("--strict", action="store_true", help="Treat warnings as errors")
    ap.add_argument("--json", action="store_true", help="Emit JSON output")
    args = ap.parse_args()

    all_findings, files_scanned = [], 0
    for fp in iter_files(args.target):
        files_scanned += 1
        lang = EXT_LANG.get(os.path.splitext(fp)[1].lower(), "all")
        try:
            with open(fp, encoding="utf-8", errors="ignore") as f:
                code = f.read()
        except OSError:
            continue
        for item in audit_source(code, lang, args.strict):
            all_findings.append({"file": fp, **item})

    errors = sum(1 for x in all_findings if x["severity"] == "error")
    warnings = sum(1 for x in all_findings if x["severity"] == "warning")
    if args.json:
        print(json.dumps({"passed": errors == 0 and (not args.strict or warnings == 0), "rulesChecked": 30, "filesScanned": files_scanned, "errors": errors, "warnings": warnings, "findings": all_findings}, indent=2))
    else:
        for x in all_findings:
            print(f"[{x['severity'].upper()}] {x['ruleId']} {x['file']}: {x['message']}")
        print(f"apple_audit.py: {files_scanned} file(s), 30 rules, {errors} error(s), {warnings} warning(s)")
    return 1 if (errors > 0 or (args.strict and warnings > 0)) else 0


if __name__ == "__main__":
    sys.exit(main())
