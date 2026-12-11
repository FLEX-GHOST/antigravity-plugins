import argparse
import json
import os
import re
import sys

REVIEW_EXTENSIONS = {".ts", ".tsx", ".js", ".jsx", ".css", ".scss", ".sass", ".html"}
IGNORED_DIRS = {"node_modules", ".git", ".next", ".turbo", "dist", "build", "coverage", "__pycache__"}

RULES = [
    {
        "id": "a11y-img-alt",
        "severity": "error",
        "category": "accessibility",
        "pattern": re.compile(r"<img\b(?![^>]*\balt\s*=)[^>]*>", re.I),
        "message": "Image is missing an alt attribute.",
    },
    {
        "id": "a11y-anchor-href",
        "severity": "error",
        "category": "accessibility",
        "pattern": re.compile(r"""<a\b[^>]*\bhref\s*=\s*["']#["'][^>]*>""", re.I),
        "message": "Anchor uses placeholder href='#'; use a button or real destination.",
    },
    {
        "id": "a11y-interactive-div",
        "severity": "error",
        "category": "interaction",
        "pattern": re.compile(r"<(div|span)\b[^>]*\bonClick\s*=", re.I),
        "message": "Non-semantic element has onClick; use a button/link or full keyboard semantics.",
    },
    {
        "id": "a11y-autofocus",
        "severity": "warning",
        "category": "accessibility",
        "pattern": re.compile(r"\bautoFocus(?:=\{true\})?"),
        "message": "Automatic focus can disorient keyboard and screen-reader users.",
    },
    {
        "id": "a11y-positive-tabindex",
        "severity": "error",
        "category": "accessibility",
        "pattern": re.compile(r"""\btabIndex\s*=\s*(?:\{|["'])?[1-9]\d*"""),
        "message": "Positive tabIndex creates an unexpected keyboard order.",
    },
    {
        "id": "a11y-target-blank",
        "severity": "warning",
        "category": "accessibility",
        "pattern": re.compile(r"""<a\b(?=[^>]*\btarget\s*=\s*["']_blank["'])(?![^>]*\brel\s*=)[^>]*>""", re.I),
        "message": 'target="_blank" should include rel="noopener noreferrer".',
        "fixable": True,
    },
    {
        "id": "focus-outline-none",
        "severity": "error",
        "category": "accessibility",
        "pattern": re.compile(r"\b(?:outline-none|focus:outline-none)\b"),
        "message": "Focus outline is removed without a focus-visible replacement on the same line.",
        "applies": lambda line, path: not re.search(r"\bfocus-visible:", line),
    },
    {
        "id": "motion-transition-all",
        "severity": "warning",
        "category": "motion",
        "pattern": re.compile(r"\btransition-all\b"),
        "message": "transition-all can animate unintended layout properties.",
    },
    {
        "id": "motion-long-duration",
        "severity": "warning",
        "category": "motion",
        "pattern": re.compile(r"\bduration-\[(?:[6-9]\d\d|[1-9]\d{3,})ms\]|\bduration-(?:700|1000)\b"),
        "message": "Long UI animation may make the interface feel unresponsive.",
    },
    {
        "id": "motion-hover-scale",
        "severity": "warning",
        "category": "motion",
        "pattern": re.compile(r"\bhover:scale-(?:\[.*?\]|\S+)"),
        "message": "Hover scaling causes layout shimmer; prefer click-only active scale.",
    },
    {
        "id": "responsive-fixed-width",
        "severity": "warning",
        "category": "responsive",
        "pattern": re.compile(r"\bw-\[(?:[5-9]\d\d|[1-9]\d{3,})px\]"),
        "message": "Large fixed width may overflow on smaller viewports.",
    },
    {
        "id": "responsive-min-width",
        "severity": "warning",
        "category": "responsive",
        "pattern": re.compile(r"\bmin-w-\[(?:[5-9]\d\d|[1-9]\d{3,})px\]"),
        "message": "Large minimum width may force horizontal overflow.",
    },
    {
        "id": "responsive-overflow-hidden",
        "severity": "info",
        "category": "responsive",
        "pattern": re.compile(r"\boverflow-x-hidden\b"),
        "message": "Horizontal overflow is hidden; verify this is not masking a responsive defect.",
    },
    {
        "id": "design-hardcoded-color",
        "severity": "info",
        "category": "design-system",
        "pattern": re.compile(r"(?:#[0-9a-f]{3,8}\b|rgba?\([^)]+\))", re.I),
        "message": "Hardcoded color may drift from project design tokens.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".css", ".scss", ".sass", ".tsx", ".jsx"},
    },
    {
        "id": "interaction-disabled-pointer",
        "severity": "warning",
        "category": "interaction",
        "pattern": re.compile(r"\bdisabled:pointer-events-none\b"),
        "message": "Disabled control blocks pointer affordances; verify tooltip and cursor clarity.",
    },
    {
        "id": "21st-portability-oklch-var",
        "severity": "warning",
        "category": "design-system",
        "pattern": re.compile(r"oklch\(\s*var\(--[a-z0-9-]+"),
        "message": "Non-portable oklch(var(--...)) inside component code; use Tailwind utilities (bg-primary) or var(--color-primary).",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".tsx", ".jsx"},
    },
    {
        "id": "ai-slop-ambient-glow",
        "severity": "warning",
        "category": "anti-slop",
        "pattern": re.compile(r"\bblur-3xl\b|\bblur-\[(?:[6-9]\d|\d{3,})px\]|radial-gradient\(\s*(?:circle|ellipse)\b", re.I),
        "message": "Ambient radial glow or giant blur orb reads as AI slop; use flat architectural surfaces, real imagery, or single-light shadows.",
    },
    {
        "id": "ai-slop-hero-grid",
        "severity": "warning",
        "category": "anti-slop",
        "pattern": re.compile(r"repeating-linear-gradient\(\s*(?:90deg|0deg|to\s+(?:right|bottom))\b|url\([\"']?[^)]*grid\.svg", re.I),
        "message": "Faint repeating grid backdrop reads as generic AI SaaS template; use clean space or authentic media.",
    },
    {
        "id": "ai-slop-gradient-text",
        "severity": "warning",
        "category": "anti-slop",
        "pattern": re.compile(r"(?:\bbg-clip-text\b.*\btext-transparent\b|\btext-transparent\b.*\bbg-clip-text\b|background-clip:\s*text\b)", re.I),
        "message": "Gradient text headline reads as AI cliche; establish hierarchy with scale, weight, and solid ink contrast.",
    },
    {
        "id": "ai-slop-neon-shadow",
        "severity": "warning",
        "category": "anti-slop",
        "pattern": re.compile(r"(?:drop-)?shadow-\[0_0_(?:[1-9]\d|\d{3,})px|\b0\s+0\s+(?:[2-9]\d|\d{3,})px\s+(?:rgba?|oklch|hsla?|#)", re.I),
        "message": "Centered neon glow shadow violates single-key-light physics; use layered downward contact and ambient shadows.",
    },
    {
        "id": "ai-slop-sparkle-badge",
        "severity": "warning",
        "category": "anti-slop",
        "pattern": re.compile(r"[\u2728\U0001f680]|\b(?:AI-Powered|Powered by AI|Supercharge your|Unlock the future)\b", re.I),
        "message": "Generic AI sparkle/rocket ornament or cliche copy; replace with concrete product copy.",
    },
    {
        "id": "ai-slop-eyebrow-spam",
        "severity": "warning",
        "category": "anti-slop",
        "pattern": re.compile(r"(?:\btracking-\[0\.[2-9]\d*em\]|\bletter-spacing:\s*0\.[2-9]\d*em\b|\btracking-widest\b.*\buppercase\b|\buppercase\b.*\btracking-widest\b)", re.I),
        "message": "Wide-tracked shouting uppercase eyebrow label reads as Wave-2 AI template; use calm sentence-case or plain index labels.",
    },
    {
        "id": "perf-svg-backdrop-filter",
        "severity": "error",
        "category": "performance",
        "pattern": re.compile(r"backdrop-?filter\s*[:=][^;\n]*url\(", re.I),
        "message": "SVG url(#...) inside backdrop-filter triggers Chrome 134+ cross-process readback stalls (Chromium #404285923); use WebGL or CSS specular rims.",
    },
    {
        "id": "perf-heavy-backdrop-blur",
        "severity": "warning",
        "category": "performance",
        "pattern": re.compile(r"(?:backdrop-filter\s*:[^;\n]*blur\(\s*(?:1[9]|[2-9]\d|\d{3,})px|\bbackdrop-blur-(?:2xl|3xl)\b)", re.I),
        "message": "Heavy backdrop-filter blur (>18px) multiplies GPU backdrop pixel reads by >=3.6x; cap blur at <=14-18px on bounded static surfaces.",
    },
    {
        "id": "perf-universal-will-change",
        "severity": "error",
        "category": "performance",
        "pattern": re.compile(r"(?:^|\s)(?:\*|html|body)\s*\{[^}]*\bwill-change\s*:", re.I),
        "message": "Blanket will-change on universal/root selector causes GPU texture layer explosion; scope will-change to narrow active elements only.",
    },
    {
        "id": "perf-raf-layout-thrash",
        "severity": "error",
        "category": "performance",
        "scope": "file",
        "pattern": re.compile(r"function\s+(?:tick|step|loop|renderFrame|animate)\s*\([^)]*\)\s*\{"),
        "message": "Layout read (getBoundingClientRect/getComputedStyle) inside an animation frame loop forces synchronous layout thrashing; cache rects in ResizeObserver.",
        "applies_file": lambda text, path: has_layout_read_in_raf_fn(text),
    },
    {
        "id": "perf-raf-no-visibility-pause",
        "severity": "warning",
        "category": "performance",
        "scope": "file",
        "pattern": re.compile(r"getContext\(\s*['\"](?:webgl|webgl2|2d)['\"]"),
        "message": "Canvas/WebGL requestAnimationFrame loop lacks visibilitychange/document.hidden or IntersectionObserver pause; off-screen loops drain FPS and battery.",
        "applies_file": lambda text, path: os.path.splitext(path)[1].lower() in {".js", ".ts", ".jsx", ".tsx"} and "requestAnimationFrame(" in text and not re.search(r"visibilitychange|document\.hidden|IntersectionObserver", text),
    },
    {
        "id": "bento-fixed-row-clip",
        "severity": "warning",
        "category": "responsive",
        "pattern": re.compile(r"grid-auto-rows\s*:\s*\d+(?:\.\d+)?(?:px|rem|em)\b", re.I),
        "message": "Fixed grid-auto-rows pixel/rem track clips multi-line card/bento text and bleeds across spans; use minmax(<min>, auto) or auto.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".css", ".scss", ".html", ".tsx", ".jsx", ".vue", ".svelte"},
    },
    {
        "id": "perf-animated-drop-shadow",
        "severity": "warning",
        "category": "performance",
        "pattern": re.compile(r"filter\s*:\s*[^;\n]*drop-shadow\([^)]*var\(", re.I),
        "message": "Dynamic var() inside filter: drop-shadow() invalidates Blink cull rects and forces saveLayer alpha blurs per frame; animate transform/opacity cleanly instead.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".css", ".scss", ".html", ".tsx", ".jsx", ".vue", ".svelte"},
    },
]

SUPPRESS_RE = re.compile(r"21st-review-disable-next-line\s+([a-z0-9-]+)(?:\s+--\s+(.+))?", re.I)
TARGET_BLANK_FIX_RE = re.compile(
    r"""<a\b(?=[^>]*\btarget\s*=\s*["']_blank["'])(?![^>]*\brel\s*=)([^>]*)>""",
    re.I,
)


def has_layout_read_in_raf_fn(text):
    for m in re.finditer(r"function\s+(?:tick|step|loop|renderFrame|animate)\s*\([^)]*\)\s*\{", text):
        depth = 1
        pos = m.end()
        end = len(text)
        while pos < end and depth > 0:
            ch = text[pos]
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
            pos += 1
        body = text[m.end() : pos]
        if re.search(r"\b(?:getBoundingClientRect|getComputedStyle)\s*\(", body):
            return True
    return False


def collect_files(target):
    if not os.path.exists(target):
        raise FileNotFoundError(f"Review target does not exist: {target}")
    if os.path.isfile(target):
        return [os.path.abspath(target)] if os.path.splitext(target)[1].lower() in REVIEW_EXTENSIONS else []
    collected = []
    for root, dirs, files in os.walk(target):
        dirs[:] = sorted(d for d in dirs if not d.startswith(".") and d not in IGNORED_DIRS)
        for name in sorted(files):
            if os.path.splitext(name)[1].lower() in REVIEW_EXTENSIONS:
                collected.append(os.path.abspath(os.path.join(root, name)))
    return collected


def check_suppression(lines, index, rule_id):
    if index <= 0:
        return False, False
    match = SUPPRESS_RE.search(lines[index - 1])
    if not match or (match.group(1) != rule_id and match.group(1) != "all"):
        return False, False
    reason = re.sub(r"\s*(?:\*/\}?|\-\->)\s*$", "", (match.group(2) or "")).strip()
    return bool(reason), not bool(reason)


def summarize(findings):
    return {
        "errors": sum(1 for item in findings if item["severity"] == "error"),
        "warnings": sum(1 for item in findings if item["severity"] == "warning"),
        "suggestions": sum(1 for item in findings if item["severity"] == "info"),
    }


def review_paths(targets, apply_fix=False, cwd=None):
    root = os.path.abspath(cwd or os.getcwd())
    unique_files = sorted({path for t in targets for path in collect_files(os.path.join(root, t))})
    findings = []
    fixed = []
    line_rules = [r for r in RULES if r.get("scope") != "file"]
    file_rules = [r for r in RULES if r.get("scope") == "file"]

    for filepath in unique_files:
        with open(filepath, "r", encoding="utf-8", errors="replace") as handle:
            original = handle.read()
        lines = original.splitlines()
        rel = os.path.relpath(filepath, root).replace("\\", "/")

        for idx, line in enumerate(lines):
            if SUPPRESS_RE.search(line):
                continue
            for rule in line_rules:
                match = rule["pattern"].search(line)
                if not match:
                    continue
                applies = rule.get("applies")
                if applies and not applies(line, filepath):
                    continue
                suppressed, missing_reason = check_suppression(lines, idx, rule["id"])
                if suppressed:
                    continue
                if missing_reason:
                    findings.append({
                        "ruleId": "suppression-requires-reason",
                        "severity": "warning",
                        "category": "design-system",
                        "file": rel,
                        "line": idx + 1,
                        "column": 1,
                        "message": f"Suppression for {rule['id']} needs a reason after '--'.",
                        "fixable": False,
                    })
                finding = {
                    "ruleId": rule["id"],
                    "severity": rule["severity"],
                    "category": rule["category"],
                    "file": rel,
                    "line": idx + 1,
                    "column": match.start() + 1,
                    "message": rule["message"],
                    "fixable": bool(rule.get("fixable")),
                }
                if apply_fix and rule["id"] == "a11y-target-blank":
                    patched = TARGET_BLANK_FIX_RE.sub(r'<a\1 rel="noopener noreferrer">', lines[idx])
                    if patched != lines[idx]:
                        lines[idx] = patched
                        fixed.append(finding)
                        continue
                findings.append(finding)

        for rule in file_rules:
            match = rule["pattern"].search(original)
            if not match:
                continue
            applies_file = rule.get("applies_file")
            if applies_file and not applies_file(original, filepath):
                continue
            line_num = original[: match.start()].count("\n") + 1
            suppressed, _ = check_suppression(lines, line_num - 1, rule["id"])
            if suppressed:
                continue
            findings.append({
                "ruleId": rule["id"],
                "severity": rule["severity"],
                "category": rule["category"],
                "file": rel,
                "line": line_num,
                "column": 1,
                "message": rule["message"],
                "fixable": False,
            })

        if apply_fix:
            trailing = "\n" if original.endswith("\n") else ""
            updated = "\n".join(lines) + trailing
            if updated != original:
                with open(filepath, "w", encoding="utf-8", newline="\n") as handle:
                    handle.write(updated)

    return {
        "version": 3,
        "filesReviewed": len(unique_files),
        "summary": summarize(findings),
        "findings": findings,
        "fixed": fixed,
    }


def main():
    parser = argparse.ArgumentParser(description="Deterministic offline UI reviewer (29 rules: MIT @21st-dev/cli + Zero-AI-Aura + Bento/Shadow 60/120fps checks).")
    parser.add_argument("paths", nargs="*", default=["."], help="Files or directories to review")
    parser.add_argument("--fix", action="store_true", help="Apply safe deterministic autofixes")
    parser.add_argument("--strict", action="store_true", help="Exit nonzero on warnings as well as errors")
    parser.add_argument("--json", action="store_true", help="Emit structured JSON output")
    args = parser.parse_args()

    try:
        result = review_paths(args.paths, apply_fix=args.fix)
    except FileNotFoundError as exc:
        print(str(exc), file=sys.stderr)
        return 2

    if args.json:
        print(json.dumps(result, indent=2))
    else:
        for item in result["findings"]:
            print(f"{item['file']}:{item['line']}:{item['column']} {item['severity']} {item['ruleId']} {item['message']}")
        print(f"{result['filesReviewed']} file(s), {len(result['findings'])} finding(s), {len(result['fixed'])} fixed.")

    has_fail = any(
        item["severity"] == "error" or (args.strict and item["severity"] == "warning")
        for item in result["findings"]
    )
    return 1 if has_fail else 0


if __name__ == "__main__":
    raise SystemExit(main())
