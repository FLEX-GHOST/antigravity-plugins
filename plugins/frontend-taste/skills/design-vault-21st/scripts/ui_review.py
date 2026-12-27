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
    {
        "id": "rtl-arabic-letter-spacing",
        "severity": "error",
        "category": "rtl",
        "pattern": re.compile(r"(?:lang=[\"']ar[\"']|dir=[\"']rtl[\"'])[^\n]*letter-spacing\s*:\s*(?!0(?:\.0+)?(?:px|em|rem|%)?(?:\s|;|!|\}|$))[+-]?(?:\d|\.\d)", re.I),
        "message": "Non-zero letter-spacing on Arabic/RTL breaks cursive ligature joins; always enforce letter-spacing: 0.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".css", ".scss", ".html", ".tsx", ".jsx"},
    },
    {
        "id": "rtl-arabic-tight-leading",
        "severity": "warning",
        "category": "rtl",
        "pattern": re.compile(r"(?:Amiri|Scheherazade|Aref Ruqaa|lang=[\"']ar[\"'])[^\n]*line-height\s*:\s*(?:0\.\d+|1\.[0-2]\d*)(?:\s|;|\})", re.I),
        "message": "Tight Latin line-height (<1.35) on calligraphic Arabic text causes ascender/descender vertical collisions; use 1.48-1.55 for headings.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".css", ".scss", ".html"},
    },
    {
        "id": "perf-forced-reflow-void-offset",
        "severity": "warning",
        "category": "performance",
        "pattern": re.compile(r"\bvoid\s+[\w$.]+\.offset(?:Width|Height|Top|Left)\b"),
        "message": "Synchronous forced layout reflow via void el.offsetWidth; restart micro-animations via Web Animations API el.animate().",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".js", ".ts", ".jsx", ".tsx"},
    },
    {
        "id": "media-scrub-pointermove-seek",
        "severity": "error",
        "category": "interaction",
        "scope": "file",
        "pattern": re.compile(r"\.currentTime\s*="),
        "message": "Assigning media.currentTime inside pointermove/mousemove/touchmove causes decoder speed-up and audio stutter; preview visually and commit once on pointerup.",
        "applies_file": lambda text, path: os.path.splitext(path)[1].lower() in {".js", ".ts", ".jsx", ".tsx"} and has_media_seek_in_pointermove(text),
    },
    {
        "id": "audio-slop-oscillator-or-hover",
        "severity": "warning",
        "category": "anti-slop",
        "pattern": re.compile(r"\.createOscillator\s*\(|addEventListener\(\s*[\"'](?:pointerenter|mouseenter|mouseover)[\"'][^;\n]*(?:\.play\(|playClip|new\s+Audio\()", re.I),
        "message": "Synthetic oscillator UI beeps or hover audio violate anti-sound-slop law; stay silent on hover and use multi-take CC0 Foley only on intentional commits.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".js", ".ts", ".jsx", ".tsx"},
    },
    {
        "id": "perf-fixed-backdrop-blur",
        "severity": "warning",
        "category": "performance",
        "pattern": re.compile(r"position\s*:\s*(?:fixed|sticky)\b[^}\n]*backdrop-filter\s*:[^;\n]*blur\(", re.I),
        "message": "Persistent backdrop-filter blur on fixed/sticky chrome causes heavy Chromium scroll readback; use high-opacity satin fills + inset hairlines instead.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".css", ".scss"} and not re.search(r"modal|lightbox|dialog|scrim|backdrop|overlay|sheet", line, re.I),
    },
    {
        "id": "perf-3d-backdrop-filter-stack",
        "severity": "error",
        "category": "performance",
        "scope": "file",
        "pattern": re.compile(r"backdrop-filter\s*:", re.I),
        "message": "Combining backdrop-filter with 3D rotateX/rotateY or preserve-3d in the same block triggers Chromium #40241108 nested saveLayer frame drops.",
        "applies_file": lambda text, path: os.path.splitext(path)[1].lower() in {".css", ".scss"} and has_3d_backdrop_conflict(text),
    },
    {
        "id": "a11y-otp-hidden-input-specificity",
        "severity": "warning",
        "category": "interaction",
        "pattern": re.compile(r"^\s*\.otp-hidden-input\s*\{"),
        "message": "Unqualified .otp-hidden-input (0,1,0) loses specificity to generic .field input (0,1,1) and crushes hit area; scope with #otp-stage .otp-hidden-input.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".css", ".scss"},
    },
    {
        "id": "ai-slop-cliche-icon-names",
        "severity": "warning",
        "category": "anti-slop",
        "pattern": re.compile(r"<(?:Sparkles|Wand2|WandSparkles|MagicWand|LayoutGrid)\b"),
        "message": "Generic AI cliché icon component (Sparkles/Wand/LayoutGrid); pick a literal domain-specific icon from icons-vault.json.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".tsx", ".jsx", ".html"},
    },
    {
        "id": "responsive-unspaced-json-preview",
        "severity": "warning",
        "category": "responsive",
        "pattern": re.compile(r"\.textContent\s*=\s*JSON\.stringify\(\s*[^,)]+\s*\)\s*;"),
        "message": "Unspaced JSON.stringify(obj) creates an unbreakable token string that clips horizontally inside cards; pass spacing or format with spaces after ':' and ','.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".js", ".ts", ".jsx", ".tsx"},
    },
    {
        "id": "a11y-missing-reduced-motion",
        "severity": "warning",
        "category": "accessibility",
        "scope": "file",
        "pattern": re.compile(r"@keyframes\s+[a-zA-Z0-9_-]+"),
        "message": "Stylesheet defines @keyframes without a @media (prefers-reduced-motion: reduce) guard.",
        "applies_file": lambda text, path: os.path.splitext(path)[1].lower() in {".css", ".scss"} and "prefers-reduced-motion" not in text,
    },
    {
        "id": "layout-dialog-uncentered",
        "severity": "warning",
        "category": "responsive",
        "scope": "file",
        "pattern": re.compile(r"^\.[a-z0-9_-]+-dialog\s*\{", re.I | re.M),
        "message": "Custom dialog selector omits explicit 'margin: auto'; global resets can pin <dialog> modals to top-left (0,0).",
        "applies_file": lambda text, path: os.path.splitext(path)[1].lower() in {".css", ".scss"} and has_uncentered_dialog(text),
    },
    {
        "id": "layout-dialog-body-unspaced",
        "severity": "warning",
        "category": "responsive",
        "scope": "file",
        "pattern": re.compile(r"^\.[a-z0-9_-]+-dialog-(?:inner|box|head)\s*\{", re.I | re.M),
        "message": "Dialog shell omits spaced dialog-body grid/flex flow (display: grid|flex + gap), risking 0px button/fact-card overlaps.",
        "applies_file": lambda text, path: os.path.splitext(path)[1].lower() in {".css", ".scss"} and has_unspaced_dialog_body(text),
    },
    {
        "id": "time-intl-hour12-false",
        "severity": "warning",
        "category": "typography",
        "pattern": re.compile(r"""\b(?:hour12\s*:\s*false|hourCycle\s*:\s*["']h2[34]["'])\b"""),
        "message": "24-hour UI clock config detected (hour12: false / h23); format human-facing UI times in 12-hour h12 format (8:25 AM/PM in English, 8:25 صباحاً/مساءً in Arabic).",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".js", ".ts", ".jsx", ".tsx"},
    },
    {
        "id": "time-24h-manual-format",
        "severity": "warning",
        "category": "typography",
        "pattern": re.compile(r"""getHours\(\)\)\.padStart\(\s*2\s*,\s*["']0["']\s*\)\}\s*:\s*\$\{"""),
        "message": "Manual 24-hour HH:MM string concatenation detected; use a shared 12-hour formatter (8:25 AM/PM in English, 8:25 صباحاً/مساءً in Arabic) with <bdi dir=\"ltr\"> around digits.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".js", ".ts", ".jsx", ".tsx"},
    },
    {
        "id": "drawer-backdrop-blur-anim",
        "severity": "warning",
        "category": "performance",
        "scope": "file",
        "pattern": re.compile(r"""\.[a-z0-9_-]*(?:drawer|sheet|modal|customizer)[a-z0-9_-]*-backdrop\s*\{""", re.I),
        "message": "Animating full-viewport backdrop-filter blur on a drawer/sheet scrim triggers heavy Chromium readback jank; use a clean alpha scrim animated on opacity only.",
        "applies_file": lambda text, path: os.path.splitext(path)[1].lower() in {".css", ".scss"} and bool(re.search(r"""\.[a-z0-9_-]*(?:drawer|sheet|modal|customizer)[a-z0-9_-]*-backdrop\s*\{[^}]*(?:backdrop-filter\s*:[^}]*(?:animation|transition)\s*:|(?:animation|transition)\s*:[^}]*backdrop-filter\s*:)""", text, re.I | re.S)),
    },
    {
        "id": "layout-dead-bottom-void",
        "severity": "warning",
        "category": "responsive",
        "pattern": re.compile(r"\bpb-(?:28|32|36|40|44|48)\b"),
        "message": "Large bottom padding (pb-28+) creates dead empty vertical voids on forms/sub-views without bottom navigation; scope bottom clearance strictly to bottom-nav views.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".tsx", ".jsx", ".html"},
    },
    {
        "id": "css-important-mobile-bottom-void",
        "severity": "warning",
        "category": "responsive",
        "pattern": re.compile(r"(?:padding-bottom\s*:\s*(?:1\d\d|[2-9]\d\d)px[^;\n]*!important|padding\s*:\s*[^;\n]*\s+(?:1\d\d|[2-9]\d\d)px(?:\s+[^;\n]*)?!important)", re.I),
        "message": "Oversized bottom padding (>=100px) with !important crushes sub-view overrides (.is-subview) and creates dead mobile voids; use a single-owner calc(var(--mobile-bottom-nav-height) + env(safe-area-inset-bottom, 0px) + 16px) without !important.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".css", ".scss"},
    },
    {
        "id": "chrome-apple-back-text-label",
        "severity": "warning",
        "category": "design-system",
        "pattern": re.compile(r"""className\s*=\s*["'][^"']*\bapple-back-label\b""", re.I),
        "message": "Apple iOS 26/27 HIG requires an icon-only circular Back button (chevron.backward + aria-label) with NO visible 'Back'/'رجوع' text label.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".tsx", ".jsx", ".html", ".astro", ".vue", ".svelte"},
    },
    {
        "id": "chrome-duplicate-back-or-refresh-in-view",
        "severity": "warning",
        "category": "design-system",
        "pattern": re.compile(r"""(?:<AppleBackButton\b|className\s*=\s*["'][^"']*\bsubview-back-btn\b|<span[^>]*>\s*(?:تحديث|تحديث السجل|Refresh)\s*</span>)""", re.I),
        "message": "Possible duplicated shell chrome (Back or manual Refresh control) inside a child view/card; keep Back and Refresh owned exclusively by the global sticky TopBar (or silent background auto-sync).",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".tsx", ".jsx", ".astro", ".vue", ".svelte"} and not re.search(r"(?:TopBar|NavBar|NavigationBar|Header|AppHeader|CommandPalette|AppleBackButton)\.", os.path.basename(path), re.I),
    },
    {
        "id": "rtl-table-cell-dir-mismatch",
        "severity": "warning",
        "category": "rtl",
        "pattern": re.compile(r"""<td\b[^>]*\bdir\s*=\s*["']ltr["'][^>]*>""", re.I),
        "message": "Bare dir='ltr' on <td> reverses text-align: start relative to RTL <th> headers, skewing column alignment; keep <td> direction inherited and wrap numeric/code tokens in <bdi dir='ltr'>.",
        "applies": lambda line, path: os.path.splitext(path)[1].lower() in {".tsx", ".jsx", ".html"},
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


def has_media_seek_in_pointermove(text):
    for m in re.finditer(r"addEventListener\(\s*[\"'](?:pointermove|mousemove|touchmove)[\"'][^\{]*\{", text):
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
        if re.search(r"\.currentTime\s*=", text[m.end() : pos]):
            return True
    return False


def has_3d_backdrop_conflict(text):
    for m in re.finditer(r"\{([^{}]+)\}", text):
        block = m.group(1)
        if re.search(r"backdrop-filter\s*:", block, re.I) and re.search(r"rotate[XY]\(|transform-style\s*:\s*preserve-3d", block, re.I):
            return True
    return False


def has_uncentered_dialog(text):
    for m in re.finditer(r"^\.[a-z0-9_-]+-dialog\s*\{([^}]+)\}", text, re.I | re.M):
        if not re.search(r"\bmargin\s*:\s*auto\b", m.group(1), re.I):
            return True
    return False


def has_unspaced_dialog_body(text):
    m = re.search(r"[.#][a-z0-9_-]+-dialog-body\s*\{([^}]+)\}", text, re.I)
    if not m:
        return True
    body = m.group(1)
    return not (re.search(r"display\s*:\s*(?:grid|flex)", body, re.I) and re.search(r"\bgap\s*:", body, re.I))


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
    parser = argparse.ArgumentParser(description="Deterministic offline UI reviewer (42 rules: MIT @21st-dev/cli + Zero-AI-Aura + RTL + Media/OTP + Dialog/Layout + 60/120fps Chromium checks).")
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
