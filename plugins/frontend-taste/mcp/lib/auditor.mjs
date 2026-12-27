import { parseColor, computeFrontendMath } from "./math-engine.mjs";

const SUPPRESS_RE = /21st-review-disable-next-line\s+([a-z0-9-]+)(?:\s+--\s+(.+))?/i;

function scanBalancedBlock(text, startIdx) {
  let depth = 1, pos = startIdx;
  while (pos < text.length && depth > 0) {
    if (text[pos] === "{") depth++;
    else if (text[pos] === "}") depth--;
    pos++;
  }
  return text.slice(startIdx, pos);
}

function hasLayoutReadInRaf(text) {
  const re = /function\s+(?:tick|step|loop|renderFrame|animate)\s*\([^)]*\)\s*\{/g;
  let m;
  while ((m = re.exec(text))) {
    const body = scanBalancedBlock(text, m.index + m[0].length);
    if (/\b(?:getBoundingClientRect|getComputedStyle)\s*\(/.test(body)) return true;
  }
  return false;
}

function hasMediaSeekInPointermove(text) {
  const re = /addEventListener\(\s*["'](?:pointermove|mousemove|touchmove)["'][^{]*\{/g;
  let m;
  while ((m = re.exec(text))) {
    const body = scanBalancedBlock(text, m.index + m[0].length);
    if (/\.currentTime\s*=/.test(body)) return true;
  }
  return false;
}

function has3dBackdropConflict(text) {
  const re = /\{([^{}]+)\}/g;
  let m;
  while ((m = re.exec(text))) {
    if (/backdrop-filter\s*:/i.test(m[1]) && /rotate[XY]\(|transform-style\s*:\s*preserve-3d/i.test(m[1])) return true;
  }
  return false;
}

function hasUncenteredDialog(text) {
  const re = /^\.[a-z0-9_-]+-dialog\s*\{([^}]+)\}/gim;
  let m;
  while ((m = re.exec(text))) {
    if (!/\bmargin\s*:\s*auto\b/i.test(m[1])) return true;
  }
  return false;
}

function hasUnspacedDialogBody(text) {
  const m = /[.#][a-z0-9_-]+-dialog-body\s*\{([^}]+)\}/i.exec(text);
  if (!m) return true;
  return !(/display\s*:\s*(?:grid|flex)/i.test(m[1]) && /\bgap\s*:/i.test(m[1]));
}

function hasRenderLoopAllocation(text) {
  const re = /(?:useFrame|requestAnimationFrame)\s*\([^)]*(?:=>|\{)/g;
  let m;
  while ((m = re.exec(text))) {
    const braceIdx = text.indexOf("{", m.index);
    if (braceIdx === -1 || braceIdx - m.index > 140) continue;
    const body = scanBalancedBlock(text, braceIdx + 1);
    if (/\bnew\s+(?:THREE\.)?(?:Vector[234]|Matrix[34]|Quaternion|Color|Euler|Box3|Raycaster|BufferGeometry|ShaderMaterial|MeshStandardMaterial|Texture)\s*\(/.test(body)) return true;
  }
  return false;
}

function hasMissingWebglDispose(text) {
  const createsGpu = /\bnew\s+(?:THREE\.)?(?:WebGLRenderer|BufferGeometry|BoxGeometry|SphereGeometry|PlaneGeometry|ShaderMaterial|MeshStandardMaterial|CanvasTexture|DataTexture)\s*\(/.test(text);
  return createsGpu && !/\.dispose\s*\(/.test(text);
}

function hasPhysicalRtlSpacing(text) {
  const re = /\[dir\s*=\s*["']rtl["']\][^{]*\{([^}]+)\}/gi;
  let m;
  while ((m = re.exec(text))) {
    if (/\b(?:margin|padding)-(?:left|right)\s*:/i.test(m[1])) return true;
  }
  return false;
}

const UI_RULES = [
  { id: "a11y-img-alt", severity: "error", category: "accessibility", pattern: /<img\b(?![^>]*\balt\s*=)[^>]*>/i, message: "Image is missing an alt attribute." },
  { id: "a11y-anchor-href", severity: "error", category: "accessibility", pattern: /<a\b[^>]*\bhref\s*=\s*["']#["'][^>]*>/i, message: "Anchor uses placeholder href='#'; use a button or real destination." },
  { id: "a11y-interactive-div", severity: "error", category: "interaction", pattern: /<(div|span)\b[^>]*\bonClick\s*=/i, message: "Non-semantic element has onClick; use a button/link or full keyboard semantics." },
  { id: "a11y-autofocus", severity: "warning", category: "accessibility", pattern: /\bautoFocus(?:=\{true\})?/, message: "Automatic focus can disorient keyboard and screen-reader users." },
  { id: "a11y-positive-tabindex", severity: "error", category: "accessibility", pattern: /\btabIndex\s*=\s*(?:\{|["'])?[1-9]\d*/, message: "Positive tabIndex creates an unexpected keyboard order." },
  { id: "a11y-target-blank", severity: "warning", category: "accessibility", pattern: /<a\b(?=[^>]*\btarget\s*=\s*["']_blank["'])(?![^>]*\brel\s*=)[^>]*>/i, message: 'target="_blank" should include rel="noopener noreferrer".' },
  { id: "focus-outline-none", severity: "error", category: "accessibility", pattern: /\b(?:outline-none|focus:outline-none)\b/, applies: (line) => !/\bfocus-visible:/.test(line), message: "Focus outline is removed without a focus-visible replacement on the same line." },
  { id: "motion-transition-all", severity: "warning", category: "motion", pattern: /\btransition-all\b/, message: "transition-all can animate unintended layout properties." },
  { id: "motion-long-duration", severity: "warning", category: "motion", pattern: /\bduration-\[(?:[6-9]\d\d|[1-9]\d{3,})ms\]|\bduration-(?:700|1000)\b/, message: "Long UI animation may make the interface feel unresponsive." },
  { id: "motion-hover-scale", severity: "warning", category: "motion", pattern: /\bhover:scale-(?:\[.*?\]|\S+)/, message: "Hover scaling causes layout shimmer; prefer click-only active scale." },
  { id: "responsive-fixed-width", severity: "warning", category: "responsive", pattern: /\bw-\[(?:[5-9]\d\d|[1-9]\d{3,})px\]/, message: "Large fixed width may overflow on smaller viewports." },
  { id: "responsive-min-width", severity: "warning", category: "responsive", pattern: /\bmin-w-\[(?:[5-9]\d\d|[1-9]\d{3,})px\]/, message: "Large minimum width may force horizontal overflow." },
  { id: "responsive-overflow-hidden", severity: "info", category: "responsive", pattern: /\boverflow-x-hidden\b/, message: "Horizontal overflow is hidden; verify this is not masking a responsive defect." },
  { id: "design-hardcoded-color", severity: "info", category: "design-system", pattern: /(?:#[0-9a-f]{3,8}\b|rgba?\([^)]+\))/i, message: "Hardcoded color may drift from project design tokens." },
  { id: "interaction-disabled-pointer", severity: "warning", category: "interaction", pattern: /\bdisabled:pointer-events-none\b/, message: "Disabled control blocks pointer affordances; verify tooltip and cursor clarity." },
  { id: "21st-portability-oklch-var", severity: "warning", category: "design-system", pattern: /oklch\(\s*var\(--[a-z0-9-]+/, message: "Non-portable oklch(var(--...)) inside component code; use Tailwind utilities or var(--color-primary)." },
  { id: "ai-slop-ambient-glow", severity: "warning", category: "anti-slop", pattern: /\bblur-3xl\b|\bblur-\[(?:[6-9]\d|\d{3,})px\]|radial-gradient\(\s*(?:circle|ellipse)\b/i, message: "Ambient radial glow or giant blur orb reads as AI slop; use flat architectural surfaces or single-light shadows." },
  { id: "ai-slop-hero-grid", severity: "warning", category: "anti-slop", pattern: /repeating-linear-gradient\(\s*(?:90deg|0deg|to\s+(?:right|bottom))\b|url\(["']?[^)]*grid\.svg/i, message: "Faint repeating grid backdrop reads as generic AI SaaS template." },
  { id: "ai-slop-gradient-text", severity: "warning", category: "anti-slop", pattern: /(?:\bbg-clip-text\b.*\btext-transparent\b|\btext-transparent\b.*\bbg-clip-text\b|background-clip:\s*text\b)/i, message: "Gradient text headline reads as AI cliche; establish hierarchy with scale, weight, and solid ink contrast." },
  { id: "ai-slop-neon-shadow", severity: "warning", category: "anti-slop", pattern: /(?:drop-)?shadow-\[0_0_(?:[1-9]\d|\d{3,})px|\b0\s+0\s+(?:[2-9]\d|\d{3,})px\s+(?:rgba?|oklch|hsla?|#)/i, message: "Centered neon glow shadow violates single-key-light physics; use layered 145deg downward shadows." },
  { id: "ai-slop-sparkle-badge", severity: "warning", category: "anti-slop", pattern: /[\u2728\u{1F680}]|\b(?:AI-Powered|Powered by AI|Supercharge your|Unlock the future)\b/iu, message: "Generic AI sparkle/rocket ornament or cliche copy; replace with concrete product copy." },
  { id: "ai-slop-eyebrow-spam", severity: "warning", category: "anti-slop", pattern: /(?:\btracking-\[0\.[2-9]\d*em\]|\bletter-spacing:\s*0\.[2-9]\d*em\b|\btracking-widest\b.*\buppercase\b|\buppercase\b.*\btracking-widest\b)/i, message: "Wide-tracked shouting uppercase eyebrow label reads as Wave-2 AI template." },
  { id: "perf-svg-backdrop-filter", severity: "error", category: "performance", pattern: /backdrop-?filter\s*[:=][^;\n]*url\(/i, message: "SVG url(#...) inside backdrop-filter triggers Chrome 134+ cross-process readback stalls (Chromium #404285923)." },
  { id: "perf-heavy-backdrop-blur", severity: "warning", category: "performance", pattern: /(?:backdrop-filter\s*:[^;\n]*blur\(\s*(?:1[9]|[2-9]\d|\d{3,})px|\bbackdrop-blur-(?:2xl|3xl)\b)/i, message: "Heavy backdrop-filter blur (>18px) multiplies GPU backdrop pixel reads; cap at <=14-18px." },
  { id: "perf-universal-will-change", severity: "error", category: "performance", pattern: /(?:^|\s)(?:\*|html|body)\s*\{[^}]*\bwill-change\s*:/i, message: "Blanket will-change on universal/root selector causes GPU texture layer explosion." },
  { id: "perf-raf-layout-thrash", severity: "error", category: "performance", scope: "file", pattern: /function\s+(?:tick|step|loop|renderFrame|animate)\s*\([^)]*\)\s*\{/, appliesFile: (text) => hasLayoutReadInRaf(text), message: "Layout read (getBoundingClientRect/getComputedStyle) inside rAF loop forces sync layout thrashing." },
  { id: "perf-raf-no-visibility-pause", severity: "warning", category: "performance", scope: "file", pattern: /getContext\(\s*['"](?:webgl|webgl2|2d)['"]/, appliesFile: (text) => text.includes("requestAnimationFrame(") && !/visibilitychange|document\.hidden|IntersectionObserver/.test(text), message: "Canvas/WebGL rAF loop lacks visibilitychange/document.hidden or IntersectionObserver pause." },
  { id: "bento-fixed-row-clip", severity: "warning", category: "responsive", pattern: /grid-auto-rows\s*:\s*\d+(?:\.\d+)?(?:px|rem|em)\b/i, message: "Fixed grid-auto-rows clips multi-line card/bento text; use minmax(104px, auto)." },
  { id: "perf-animated-drop-shadow", severity: "warning", category: "performance", pattern: /filter\s*:\s*[^;\n]*drop-shadow\([^)]*var\(/i, message: "Dynamic var() inside filter: drop-shadow() invalidates Blink cull rects; animate transform/opacity instead." },
  { id: "rtl-arabic-letter-spacing", severity: "error", category: "rtl", pattern: /(?:lang=["']ar["']|dir=["']rtl["'])[^\n]*letter-spacing\s*:\s*(?!0(?:\.0+)?(?:px|em|rem|%)?(?:\s|;|!|\}|$))[+-]?(?:\d|\.\d)/i, message: "Non-zero letter-spacing on Arabic/RTL breaks cursive ligature joins; enforce letter-spacing: 0." },
  { id: "rtl-arabic-italic", severity: "error", category: "rtl", pattern: /(?:lang=["']ar["']|dir=["']rtl["'])[^\n]*font-style\s*:\s*italic/i, message: "Italic styling breaks Arabic cursive typography; enforce font-style: normal." },
  { id: "rtl-arabic-tight-leading", severity: "warning", category: "rtl", pattern: /(?:Amiri|Scheherazade|Aref Ruqaa|lang=["']ar["'])[^\n]*line-height\s*:\s*(?:0\.\d+|1\.[0-2]\d*)(?:\s|;|\})/i, message: "Tight Latin line-height (<1.35) on calligraphic Arabic causes ascender/descender collisions; use 1.48-1.55." },
  { id: "perf-forced-reflow-void-offset", severity: "warning", category: "performance", pattern: /\bvoid\s+[\w$.]+\.offset(?:Width|Height|Top|Left)\b/, message: "Synchronous forced layout reflow via void el.offsetWidth; use Web Animations API el.animate()." },
  { id: "media-scrub-pointermove-seek", severity: "error", category: "interaction", scope: "file", pattern: /\.currentTime\s*=/, appliesFile: (text) => hasMediaSeekInPointermove(text), message: "Assigning media.currentTime inside pointermove causes decoder stutter; commit once on pointerup." },
  { id: "audio-slop-oscillator-or-hover", severity: "warning", category: "anti-slop", pattern: /\.createOscillator\s*\(|addEventListener\(\s*["'](?:pointerenter|mouseenter|mouseover)["'][^;\n]*(?:\.play\(|playClip|new\s+Audio\()/i, message: "Synthetic oscillator UI beeps or hover audio violate anti-sound-slop law." },
  { id: "perf-fixed-backdrop-blur", severity: "warning", category: "performance", pattern: /position\s*:\s*(?:fixed|sticky)\b[^}\n]*backdrop-filter\s*:[^;\n]*blur\(/i, applies: (line) => !/modal|lightbox|dialog|scrim|backdrop|overlay|sheet/i.test(line), message: "Persistent backdrop-filter blur on fixed/sticky chrome causes heavy Chromium scroll readback." },
  { id: "perf-3d-backdrop-filter-stack", severity: "error", category: "performance", scope: "file", pattern: /backdrop-filter\s*:/i, appliesFile: (text) => has3dBackdropConflict(text), message: "Combining backdrop-filter with 3D rotateX/rotateY or preserve-3d triggers Chromium #40241108 frame drops." },
  { id: "a11y-otp-hidden-input-specificity", severity: "warning", category: "interaction", pattern: /^\s*\.otp-hidden-input\s*\{/, message: "Unqualified .otp-hidden-input loses specificity to .field input; scope with #otp-stage .otp-hidden-input." },
  { id: "ai-slop-cliche-icon-names", severity: "warning", category: "anti-slop", pattern: /<(?:Sparkles|Wand2|WandSparkles|MagicWand|LayoutGrid)\b/, message: "Generic AI cliché icon component (Sparkles/Wand/LayoutGrid); pick a literal domain-specific icon." },
  { id: "responsive-unspaced-json-preview", severity: "warning", category: "responsive", pattern: /\.textContent\s*=\s*JSON\.stringify\(\s*[^,)]+\s*\)\s*;/, message: "Unspaced JSON.stringify(obj) creates an unbreakable token string that clips inside cards." },
  { id: "a11y-missing-reduced-motion", severity: "warning", category: "accessibility", scope: "file", pattern: /@keyframes\s+[a-zA-Z0-9_-]+/, appliesFile: (text) => !text.includes("prefers-reduced-motion"), message: "Stylesheet defines @keyframes without a @media (prefers-reduced-motion: reduce) guard." },
  { id: "layout-dialog-uncentered", severity: "warning", category: "responsive", scope: "file", pattern: /^\.[a-z0-9_-]+-dialog\s*\{/im, appliesFile: (text) => hasUncenteredDialog(text), message: "Custom dialog selector omits explicit 'margin: auto'; global resets can pin <dialog> modals to (0,0)." },
  { id: "layout-dialog-body-unspaced", severity: "warning", category: "responsive", scope: "file", pattern: /^\.[a-z0-9_-]+-dialog-(?:inner|box|head)\s*\{/im, appliesFile: (text) => hasUnspacedDialogBody(text), message: "Dialog shell omits spaced dialog-body grid/flex flow (display: grid|flex + gap)." },
  { id: "favicon-currentcolor-trap", severity: "warning", category: "accessibility", pattern: /<link\b[^>]*rel\s*=\s*["'][^"']*icon[^"']*["'][^>]*currentColor/i, message: "External SVG favicon using stroke/fill currentColor vanishes on dark browser tabs; embed explicit @media (prefers-color-scheme: dark) styles." },
  { id: "license-commercial-trap", severity: "warning", category: "licenses", pattern: /from\s+["'](?:highcharts|@fancyapps\/ui|@tailwindplus\/|prime(?:react|vue|ng)\/(?:11|5|22))/i, message: "Commercial/gated dependency detected; verify paid license or swap for verified MIT/Apache-2.0 alternative via check_frontend_license." },
  { id: "css-missing-hidden-safety", severity: "info", category: "accessibility", scope: "file", pattern: /display\s*:\s*(?:flex|grid)\b/, appliesFile: (text) => /\[hidden\]/.test(text) === false && text.length > 600 && /modal|drawer|tab-panel|accordion/i.test(text), message: "Consider adding global `[hidden] { display: none !important; }` so display:flex/grid rules never override the HTML hidden attribute." },
  { id: "react19-deprecated-forwardref", severity: "info", category: "react-19", pattern: /\b(?:React\.)?forwardRef\s*(?:<|\()/, message: "React 19 + Tailwind v4 shadcn components pass ref as a standard prop without forwardRef wrapper." },
  { id: "shadcn-deprecated-toast", severity: "warning", category: "design-system", pattern: /from\s+["']@\/components\/ui\/(?:toast|use-toast)["']/, message: "Legacy shadcn toast primitive is deprecated in Tailwind v4; migrate to sonner." },
  { id: "a11y-aria-activedescendant-tabindex", severity: "error", category: "accessibility", pattern: /\baria-activedescendant\s*=/i, applies: (line) => !/\btabIndex\s*=|\btabindex\s*=/.test(line), message: "Element with aria-activedescendant must be focusable via tabIndex={0} or tabIndex={-1} (WCAG 2.1.1)." },
  { id: "a11y-click-without-key-event", severity: "error", category: "accessibility", pattern: /<(?:div|span|li|section|article)\b(?=[^>]*\bonClick\s*=)(?![^>]*\bonKey(?:Down|Up|Press)\s*=)[^>]*>/i, message: "Clickable non-semantic element omits keyboard handler (onKeyDown/onKeyUp); use <button> or add keyboard support." },
  { id: "a11y-link-accessible-name", severity: "error", category: "accessibility", pattern: /<(?:a|Link)\b(?![^>]*(?:\baria-label|\baria-labelledby|\btitle)\s*=)[^>]*>\s*<(?:svg|[A-Z][A-Za-z0-9]*Icon)\b[^>]*\/?>\s*<\/(?:a|Link)>/i, message: "Icon-only link has no accessible name; add aria-label or sr-only text (WCAG 4.1.2)." },
  { id: "a11y-wcag22-target-size", severity: "warning", category: "accessibility", pattern: /<(?:button|a)\b[^>]*className\s*=\s*["'][^"']*\b(?:size-[345]|h-[345]\s+w-[345]|w-[345]\s+h-[345])\b/i, message: "Interactive target appears smaller than WCAG 2.2 AA 24x24px minimum (prefer >=24px desktop, >=44px touch)." },
  { id: "cwv-lcp-hero-lazy", severity: "error", category: "performance", pattern: /<img\b(?=[^>]*\bloading\s*=\s*["']lazy["'])(?=[^>]*(?:hero|banner|lcp|priority|fetchPriority\s*=\s*["']high["']))[^>]*>/i, message: "Hero/LCP image must never use loading='lazy'; use loading='eager' + fetchPriority='high'." },
  { id: "cwv-img-missing-dimensions", severity: "warning", category: "performance", pattern: /<img\b(?![^>]*(?:\bwidth\s*=|\bheight\s*=|\baspect-|\bfill\b|\bsize-|\bh-\d|\bw-\d))[^>]*>/i, message: "Image lacks explicit width/height or aspect-ratio reservation, risking Cumulative Layout Shift (CLS)." },
  { id: "webgl-renderloop-allocation", severity: "error", category: "performance", scope: "file", pattern: /(?:useFrame|requestAnimationFrame)\s*\(/, appliesFile: (text) => hasRenderLoopAllocation(text), message: "Per-frame Three.js object allocation (new Vector3/Matrix4/Color/Geometry) inside useFrame/rAF causes GC frame drops; hoist and reuse scratch objects." },
  { id: "webgl-missing-dispose", severity: "warning", category: "performance", scope: "file", pattern: /\bnew\s+(?:THREE\.)?(?:WebGLRenderer|BufferGeometry|ShaderMaterial|MeshStandardMaterial|CanvasTexture)\s*\(/, appliesFile: (text) => hasMissingWebglDispose(text), message: "Three.js GPU resource allocated without .dispose() cleanup on unmount; risks VRAM leak." },
  { id: "webgl-uncapped-dpr", severity: "warning", category: "performance", pattern: /\.setPixelRatio\(\s*window\.devicePixelRatio\s*\)/, message: "Uncapped setPixelRatio(window.devicePixelRatio) overdraws 9x pixels on 3x screens; cap with Math.min(window.devicePixelRatio, 2)." },
  { id: "rtl-physical-margins-paddings", severity: "warning", category: "rtl", scope: "file", pattern: /\[dir\s*=\s*["']rtl["']\]/i, appliesFile: (text) => hasPhysicalRtlSpacing(text), message: "Physical margin-left/right or padding-left/right inside RTL block; use CSS logical margin-inline/padding-inline properties." },
  { id: "rtl-lang-without-dir", severity: "error", category: "rtl", pattern: /<html\b(?=[^>]*\blang\s*=\s*["']ar(?:-[A-Z]{2})?["'])(?![^>]*\bdir\s*=\s*["']rtl["'])[^>]*>/i, message: 'Arabic <html lang="ar"> omits dir="rtl"; lang alone does not switch document layout direction.' },
  { id: "time-intl-hour12-false", severity: "warning", category: "typography", pattern: /\b(?:hour12\s*:\s*false|hourCycle\s*:\s*["']h2[34]["'])\b/, message: "24-hour UI clock config detected (hour12: false / h23); format human-facing UI times in 12-hour h12 format (8:25 AM/PM in English, 8:25 صباحاً/مساءً in Arabic)." },
  { id: "time-24h-manual-format", severity: "warning", category: "typography", pattern: /getHours\(\)\)\.padStart\(\s*2\s*,\s*["']0["']\s*\)\}\s*:\s*\$\{/, message: "Manual 24-hour HH:MM string concatenation detected; use a shared 12-hour formatter (8:25 AM/PM in English, 8:25 صباحاً/مساءً in Arabic) with <bdi dir=\"ltr\"> around digits." },
  { id: "drawer-backdrop-blur-anim", severity: "warning", category: "performance", scope: "file", pattern: /\.[a-z0-9_-]*(?:drawer|sheet|modal|customizer)[a-z0-9_-]*-backdrop\s*\{/i, appliesFile: (text) => /\.[a-z0-9_-]*(?:drawer|sheet|modal|customizer)[a-z0-9_-]*-backdrop\s*\{[^}]*(?:backdrop-filter\s*:[^}]*(?:animation|transition)\s*:|(?:animation|transition)\s*:[^}]*backdrop-filter\s*:)/is.test(text), message: "Animating full-viewport backdrop-filter blur on a drawer/sheet scrim triggers heavy Chromium readback jank; use a clean alpha scrim animated on opacity only." },
  { id: "layout-dead-bottom-void", severity: "warning", category: "responsive", pattern: /\bpb-(?:28|32|36|40|44|48)\b/, message: "Large bottom padding (pb-28+) creates dead empty vertical voids on forms/sub-views without bottom navigation; scope bottom clearance strictly to bottom-nav views." },
  { id: "css-important-mobile-bottom-void", severity: "warning", category: "responsive", pattern: /(?:padding-bottom\s*:\s*(?:1\d\d|[2-9]\d\d)px[^;\n]*!important|padding\s*:\s*[^;\n]*\s+(?:1\d\d|[2-9]\d\d)px(?:\s+[^;\n]*)?!important)/i, applies: (_line, filename) => /\.(?:css|scss)$/i.test(filename), message: "Oversized bottom padding (>=100px) with !important crushes sub-view overrides (.is-subview) and creates dead mobile voids; use a single-owner calc(var(--mobile-bottom-nav-height) + env(safe-area-inset-bottom, 0px) + 16px) without !important." },
  { id: "chrome-apple-back-text-label", severity: "warning", category: "design-system", pattern: /(?:className\s*=\s*["'][^"']*\bapple-back-label\b|<button\b[^>]*class(?:Name)?\s*=\s*["'][^"']*(?:apple-back-btn|nav-bar__back)[^"']*["'][^>]*>[\s\S]{0,400}<span[^>]*>(?:\s*Back\s*|\s*رجوع\s*|\{text\})<\/span>)/i, message: "Apple iOS 26/27 HIG requires an icon-only circular Back button (chevron.backward + aria-label) with NO visible 'Back'/'رجوع' text label." },
  { id: "chrome-duplicate-back-or-refresh-in-view", severity: "warning", category: "design-system", pattern: /(?:<AppleBackButton\b[^>]*variant\s*=\s*["']card["']|<AppleBackButton\b|className\s*=\s*["'][^"']*\bsubview-back-btn\b|<span[^>]*>\s*(?:تحديث|تحديث السجل|Refresh)\s*<\/span>)/i, applies: (_line, filename) => /\.(?:tsx|jsx|astro|vue|svelte)$/i.test(filename) && !/(?:TopBar|NavBar|NavigationBar|Header|AppHeader|CommandPalette|AppleBackButton)\./i.test(filename), message: "Possible duplicated shell chrome (Back or manual Refresh control) inside a child view/card; keep Back and Refresh owned exclusively by the global sticky TopBar (or silent background auto-sync)." },
  { id: "rtl-table-cell-dir-mismatch", severity: "warning", category: "rtl", pattern: /<td\b[^>]*\bdir\s*=\s*["']ltr["'][^>]*>/i, message: "Bare dir='ltr' on <td> reverses text-align: start relative to RTL <th> headers, skewing column alignment; keep <td> direction inherited and wrap numeric/code tokens in <bdi dir='ltr'>." },
  { id: "perf-missing-containment-hint", severity: "info", category: "performance", scope: "file", pattern: /overflow-y\s*:\s*auto|overflow-y-auto/, appliesFile: (text) => text.length > 1800 && /(?:DataGrid|VirtualList|TableBody|NotificationFeed|LogTable)/i.test(text) && !/contain\s*:|content-visibility\s*:/.test(text), message: "Large scrollable data/feed surface can scope Blink style/layout invalidation with `contain: layout paint style` or `content-visibility: auto`." }
];

export const UI_RULE_COUNT = UI_RULES.length;

function checkSuppression(lines, idx, ruleId) {
  if (idx <= 0) return { suppressed: false, missingReason: false };
  const m = SUPPRESS_RE.exec(lines[idx - 1]);
  if (!m || (m[1] !== ruleId && m[1] !== "all")) return { suppressed: false, missingReason: false };
  const reason = (m[2] || "").replace(/\s*(?:\*\/\}?|--\s*>)\s*$/, "").trim();
  return { suppressed: Boolean(reason), missingReason: !reason };
}

export function auditFrontendUi(code, filename = "snippet.tsx", strict = false) {
  const text = String(code || "");
  if (!text.trim()) return { error: "Parameter 'code' is required." };
  const lines = text.split(/\r?\n/);
  const findings = [];
  const lineRules = UI_RULES.filter((r) => r.scope !== "file");
  const fileRules = UI_RULES.filter((r) => r.scope === "file");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (SUPPRESS_RE.test(line)) continue;
    for (const rule of lineRules) {
      const m = rule.pattern.exec(line);
      if (!m) continue;
      if (rule.applies && !rule.applies(line, filename)) continue;
      const { suppressed, missingReason } = checkSuppression(lines, i, rule.id);
      if (suppressed) continue;
      if (missingReason) {
        findings.push({ ruleId: "suppression-requires-reason", severity: "warning", category: "design-system", line: i + 1, column: 1, message: `Suppression for ${rule.id} needs a reason after '--'.` });
      }
      findings.push({ ruleId: rule.id, severity: rule.severity, category: rule.category, line: i + 1, column: m.index + 1, message: rule.message });
    }
  }

  for (const rule of fileRules) {
    const m = rule.pattern.exec(text);
    if (!m) continue;
    if (rule.appliesFile && !rule.appliesFile(text, filename)) continue;
    const lineNum = text.slice(0, m.index).split("\n").length;
    const { suppressed } = checkSuppression(lines, lineNum - 1, rule.id);
    if (suppressed) continue;
    findings.push({ ruleId: rule.id, severity: rule.severity, category: rule.category, line: lineNum, column: 1, message: rule.message });
  }

  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;
  const suggestions = findings.filter((f) => f.severity === "info").length;
  const score = Math.max(0, 100 - errors * 20 - warnings * 7 - suggestions * 1);
  const passed = errors === 0 && (!strict || warnings === 0);

  return {
    auditor: "frontend-taste-ui",
    rulesChecked: UI_RULES.length,
    filename,
    strict,
    passed,
    score,
    summary: { errors, warnings, suggestions },
    findings
  };
}

export const SVG_RULE_COUNT = 18;

export function auditFrontendSvg(svg, mode = "icon", bg = null) {
  const raw = String(svg || "").trim();
  if (!raw) return { error: "Parameter 'svg' is required." };
  const findings = [];
  const add = (severity, code, message) => findings.push({ severity, code, message });

  if (!/<svg\b/i.test(raw) || !/<\/svg>/i.test(raw)) {
    add("error", "invalid-root", "SVG snippet must contain a valid <svg>...</svg> root element.");
  }
  const rootTag = (raw.match(/<svg\b[^>]*>/i) || [""])[0];
  const vbMatch = rootTag.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
  let vbNums = null;
  if (!vbMatch) {
    add("error", "missing-viewbox", 'Missing required viewBox attribute (e.g. viewBox="0 0 24 24").');
  } else {
    const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n)) || parts[2] <= 0 || parts[3] <= 0) {
      add("error", "invalid-viewbox", `Invalid viewBox "${vbMatch[1]}"; expected 4 numbers with positive width & height.`);
    } else {
      vbNums = parts;
      if (mode === "icon") {
        if (Math.abs(parts[2] - parts[3]) > 1e-6) add("warning", "non-square-viewbox", `Non-square icon viewBox "${vbMatch[1]}".`);
        if (parts.join(" ") !== "0 0 24 24") add("warning", "non-standard-icon-grid", `viewBox is "${vbMatch[1]}" (Lucide/Tabler standard is "0 0 24 24").`);
      }
      if (parts.some((n) => Math.abs(n - Math.round(n)) > 1e-6)) add("info", "fractional-viewbox", "Fractional viewBox values; prefer integer grids.");
    }
  }

  if (/<script\b/i.test(raw)) add("error", "forbidden-script", "Forbidden <script> element inside SVG.");
  if (/\bon[a-z]+\s*=/i.test(raw)) add("error", "inline-event-handler", "Forbidden inline event handler (on*) inside SVG.");
  if (/<image\b/i.test(raw)) add("error", "embedded-raster", "Forbidden embedded raster <image> inside vector SVG.");
  if (/<foreignObject\b/i.test(raw)) add("error", "foreign-object", "Forbidden <foreignObject> inside portable SVG.");
  if (/<text\b/i.test(raw)) add(mode === "logo" ? "error" : "warning", "live-text", "Contains live <text>; outline glyph paths so typography never breaks across OSes.");
  if (/<filter\b/i.test(raw)) add("warning", "svg-filter", "Contains <filter>; avoid GPU-heavy filters in icons and print-ready logos.");

  const hasAriaHidden = /\baria-hidden\s*=\s*["']true["']/i.test(rootTag);
  const hasRoleImg = /\brole\s*=\s*["']img["']/i.test(rootTag);
  const hasTitle = /<title\b[^>]*>[^<]+<\/title>/i.test(raw);
  if (mode === "icon" && !hasAriaHidden && !(hasRoleImg && hasTitle)) {
    add("warning", "a11y-semantics", 'Add aria-hidden="true" (decorative) or role="img" + <title> (semantic).');
  } else if (mode === "logo" && !hasTitle) {
    add("info", "missing-title", "Add <title>Brand name</title> for screen-reader accessibility.");
  }

  const longDec = (raw.match(/\d+\.\d{3,}/g) || []).length;
  if (longDec > 0) add("warning", "excess-precision", `${longDec} coordinate(s) exceed 2 decimal places; optimize via SVGO --precision=1 --multipass.`);

  if (/(?:sodipodi|inkscape:|sketch:|data-name)/i.test(raw)) {
    add("info", "editor-metadata", "Editor metadata attributes found; strip before production delivery.");
  }

  const colors = [...new Set([...raw.matchAll(/(?:fill|stroke)\s*[:=]\s*["']?(#[0-9a-f]{3,8}|rgb\([^)]+\))/gi)].map((m) => m[1].toLowerCase()))];
  if (mode === "icon") {
    const sws = [...new Set([...raw.matchAll(/\bstroke-width\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1].trim()))];
    if (sws.length > 1) add("warning", "mixed-stroke-width", `Mixed stroke-width values: ${sws.join(", ")}.`);
    if (/\bstroke\s*=\s*["'](?!none)/i.test(rootTag)) {
      if (!/\bstroke-linecap\s*=\s*["']round["']/i.test(rootTag)) add("warning", "stroke-linecap", 'Root stroke-linecap should be "round" for 24x24 UI icons.');
      if (!/\bstroke-linejoin\s*=\s*["']round["']/i.test(rootTag)) add("warning", "stroke-linejoin", 'Root stroke-linejoin should be "round" for 24x24 UI icons.');
    }
    if (colors.length > 0) add("warning", "hardcoded-icon-color", `Hardcoded icon colors (${colors.join(", ")}); prefer currentColor for UI icons.`);
    if (vbNums && vbNums.join(" ") === "0 0 24 24") {
      const sw = Number((rootTag.match(/\bstroke-width\s*=\s*["']([\d.]+)["']/i) || [])[1] || 2);
      const half = sw / 2;
      for (const m of raw.matchAll(/<rect\b([^>]+)>/gi)) {
        const attrs = m[1];
        const x = Number((attrs.match(/\bx\s*=\s*["']([\d.]+)["']/i) || [])[1] || 0);
        const y = Number((attrs.match(/\by\s*=\s*["']([\d.]+)["']/i) || [])[1] || 0);
        const w = Number((attrs.match(/\bwidth\s*=\s*["']([\d.]+)["']/i) || [])[1] || 0);
        const h = Number((attrs.match(/\bheight\s*=\s*["']([\d.]+)["']/i) || [])[1] || 0);
        if (w > 0 && h > 0 && (x - half < 0.99 || y - half < 0.99 || x + w + half > 23.01 || y + h + half > 23.01)) {
          add("warning", "safe-zone-clip", "<rect> stroke edge crosses the 1px safe zone [1..23] of a 24x24 icon.");
          break;
        }
      }
    }
  }

  if (mode === "favicon") {
    const usesCurrentColor = /\b(?:stroke|fill)\s*=\s*["']currentColor["']/i.test(raw);
    const hasPrefersDark = /prefers-color-scheme\s*:\s*dark/i.test(raw);
    if (usesCurrentColor && !hasPrefersDark) {
      add("error", "favicon-dark-tab-vanish", 'External SVG favicon uses currentColor without @media (prefers-color-scheme: dark); it renders black and vanishes on dark browser tabs.');
    }
  }

  if (mode === "logo") {
    if (colors.length > 4) add("warning", "many-colors", `${colors.length} distinct colors found; ~75% of enduring brand marks use <=3 colors.`);
    if (/<(?:linearGradient|radialGradient)\b/i.test(raw)) add("warning", "logo-gradient", "Contains SVG gradients; maintain a flat single-color vector master for print/embroidery.");
    if (vbNums && /<rect\b[^>]*\brx\s*=\s*["'][\d.]+["']/i.test(raw)) {
      add("info", "g1-circular-rx", "Full-tile <rect rx> uses circular G1 arcs; consider G2 squircle curves (geo_construct.py) for optical continuity.");
    }
    if (bg && parseColor(bg)) {
      for (const c of colors) {
        const res = computeFrontendMath({ mode: "contrast", foreground: c, background: bg });
        if (!res.error && res.wcagRatio < 3.0) {
          add("warning", "low-logo-contrast", `Color ${c} has low contrast (${res.wcagRatio}:1) against ${bg}; target >=3:1 for marks.`);
        }
      }
    }
  }

  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;
  const infos = findings.filter((f) => f.severity === "info").length;
  const score = Math.max(0, 100 - errors * 25 - warnings * 10 - infos * 2);

  return {
    auditor: "frontend-taste-svg",
    rulesChecked: SVG_RULE_COUNT,
    mode,
    bytes: Buffer.byteLength(raw, "utf8"),
    viewBox: vbNums,
    colors,
    passed: errors === 0,
    score,
    summary: { errors, warnings, infos },
    findings
  };
}
