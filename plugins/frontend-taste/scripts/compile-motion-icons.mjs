#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PACK_PATH = path.join(ROOT, "vault-sources", "anim-icons-tsx", "bundle.json");
const ESBUILD_CANDIDATES = [
  process.env.ESBUILD_PATH,
  path.join(ROOT, "node_modules", "esbuild", "lib", "main.js"),
  "C:\\Users\\Flex\\.gemini\\antigravity\\brain\\803289c1-ff37-4db5-87d9-d194e91593fa\\scratch\\studio-build\\node_modules\\esbuild\\lib\\main.js"
].filter(Boolean);

const esbuildPath = ESBUILD_CANDIDATES.find((p) => fs.existsSync(p));
if (!esbuildPath) {
  console.error("esbuild not found");
  process.exit(1);
}
const esbuild = await import(`file:///${esbuildPath.replace(/\\/g, "/")}`);

const SVG_TAGS = new Set([
  "svg", "g", "path", "line", "circle", "rect", "ellipse", "polyline", "polygon",
  "defs", "clipPath", "mask", "linearGradient", "radialGradient", "stop", "text", "tspan", "use", "symbol", "pattern"
]);
const ATTR_MAP = {
  strokeWidth: "stroke-width", strokeLinecap: "stroke-linecap", strokeLinejoin: "stroke-linejoin",
  strokeDasharray: "stroke-dasharray", strokeDashoffset: "stroke-dashoffset", strokeOpacity: "stroke-opacity",
  fillOpacity: "fill-opacity", fillRule: "fill-rule", clipRule: "clip-rule", clipPath: "clip-path",
  viewBox: "viewBox", preserveAspectRatio: "preserveAspectRatio", stopColor: "stop-color", stopOpacity: "stop-opacity",
  className: "class", vectorEffect: "vector-effect", paintOrder: "paint-order", textAnchor: "text-anchor",
  fontSize: "font-size", fontWeight: "font-weight", fontFamily: "font-family", dominantBaseline: "dominant-baseline",
  xlinkHref: "href", maskUnits: "maskUnits", patternUnits: "patternUnits", gradientUnits: "gradientUnits",
  gradientTransform: "gradientTransform", patternTransform: "patternTransform"
};
const SKIP_PROPS = new Set([
  "children", "key", "ref", "variants", "animate", "initial", "exit", "transition", "custom",
  "whileHover", "whileTap", "whileFocus", "whileInView", "layout", "layoutId", "style",
  "onMouseEnter", "onMouseLeave", "onClick", "onAnimationComplete", "onAnimationStart",
  "dangerouslySetInnerHTML", "xmlns"
]);
const GEOM_ATTRS = new Set(["x1", "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "width", "height", "d"]);
const TF_PROPS = ["x", "translateX", "y", "translateY", "rotate", "rotateX", "rotateY", "scale", "scaleX", "scaleY", "skewX", "skewY"];

const h = (tag, props, ...children) => ({
  tag,
  props: props || {},
  children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== true)
});
const Frag = ({ children }) => children;

const motionProxy = new Proxy({}, {
  get(_, tagName) {
    return (props) => h(
      `motion.${String(tagName)}`,
      props,
      ...(Array.isArray(props?.children) ? props.children : props?.children !== undefined ? [props.children] : [])
    );
  }
});

const escA = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const numVal = (v) => (typeof v === "number" && Number.isFinite(v)) ? v : (typeof v === "string" && /^-?\d*\.?\d+$/.test(v.trim()) ? Number(v) : null);

function resolveOriginAndBox(styleObj, normalObj, animObj) {
  let origin = "center";
  if (styleObj?.transformOrigin) {
    origin = String(styleObj.transformOrigin);
  } else {
    const ox = animObj?.originX ?? normalObj?.originX ?? styleObj?.originX;
    const oy = animObj?.originY ?? normalObj?.originY ?? styleObj?.originY;
    if (ox !== undefined || oy !== undefined) {
      const f = (v) => (typeof v === "number" ? `${Math.round(v * 100)}%` : String(v ?? "50%"));
      origin = `${f(ox)} ${f(oy)}`;
    }
  }
  const hasPx = /\dpx\b/i.test(origin);
  const box = styleObj?.transformBox
    ? String(styleObj.transformBox)
    : (hasPx ? "view-box" : "fill-box");
  return { origin, box };
}

function mapEase(ease, transition) {
  if (Array.isArray(ease) && ease.length === 4 && ease.every((n) => typeof n === "number" && Number.isFinite(n))) {
    return `cubic-bezier(${ease.join(",")})`;
  }
  if (typeof ease === "string") {
    const m = {
      linear: "linear", easeIn: "ease-in", easeOut: "ease-out", easeInOut: "ease-in-out",
      circOut: "cubic-bezier(0,0.55,0.45,1)", backOut: "cubic-bezier(0.34,1.56,0.64,1)"
    };
    if (m[ease]) return m[ease];
  }
  if (transition?.type === "spring") return "cubic-bezier(0.34,1.45,0.64,1)";
  return "cubic-bezier(0.22,1,0.36,1)";
}

function pickVariantPair(variants, capturedImperative, custom) {
  if (variants && typeof variants === "object") {
    const keys = Object.keys(variants);
    const normKey = ["normal", "initial", "visible", "rest", "idle"].find((k) => k in variants) || (keys.length > 1 ? keys[0] : null);
    const animKey = ["animate", "active", "hover", "fadeOut", "fadeIn", "firstState", "open", "on"].find((k) => k in variants && k !== normKey)
      || keys.find((k) => k !== normKey && !["waiting", "failed", "done", "working"].includes(k))
      || keys.find((k) => k !== normKey);
    let normal = normKey ? variants[normKey] : {};
    let animate = animKey ? variants[animKey] : null;
    if (typeof normal === "function") { try { normal = normal(custom ?? 0); } catch { normal = {}; } }
    if (typeof animate === "function") { try { animate = animate(custom ?? 0); } catch { animate = null; } }
    if (animate && typeof animate === "object") return { normal: (normal && typeof normal === "object") ? normal : {}, animate };
  }
  if (capturedImperative.length) {
    for (const entry of capturedImperative) {
      let anim = typeof entry === "function" ? (() => { try { return entry(custom ?? 0); } catch { return null; } })() : entry;
      if (anim && typeof anim === "object") return { normal: {}, animate: anim };
    }
  }
  return null;
}

function buildElementAnim(variants, transition, custom, styleObj, baseProps, capturedImperative) {
  const pair = pickVariantPair(variants, capturedImperative, custom);
  if (!pair) return null;
  const { normal, animate } = pair;

  const tr = { ...(transition || {}), ...(animate.transition || {}) };
  let dur = Number(tr.duration);
  if (!Number.isFinite(dur) || dur <= 0) dur = tr.type === "spring" ? 0.55 : 0.65;
  dur = Math.max(0.22, Math.min(2.4, dur));
  const delay = Math.max(0, Math.min(1.2, Number(tr.delay) || 0));
  const ease = mapEase(tr.ease, tr);
  const iterations = tr.repeat === Infinity || tr.repeat >= 2 ? 2 : (Number(tr.repeat) === 1 ? 2 : 1);
  const direction = tr.repeatType === "reverse" || tr.repeatType === "mirror" ? "alternate" : "normal";

  const hasTf = TF_PROPS.some((k) => animate[k] !== undefined);
  const hasOp = animate.opacity !== undefined;
  const hasPathLen = animate.pathLength !== undefined || animate.pathOffset !== undefined;
  const hasDash = animate.strokeDashoffset !== undefined;
  const hasSW = animate.strokeWidth !== undefined;
  const hasFillOp = animate.fillOpacity !== undefined;

  const geomAnims = [];
  for (const ga of GEOM_ATTRS) {
    if (animate[ga] !== undefined) {
      const fromV = normal[ga] !== undefined ? normal[ga] : baseProps[ga];
      const toRaw = animate[ga];
      const arr = Array.isArray(toRaw) ? toRaw : [fromV !== undefined ? fromV : toRaw, toRaw];
      if (arr.length >= 2 && (JSON.stringify(arr[0]) !== JSON.stringify(arr[arr.length - 1]) || arr.length > 2)) {
        geomAnims.push([ga, arr, +dur.toFixed(3), +delay.toFixed(3)]);
      }
    }
  }

  let waSpec = null;
  let needsPathLenAttr = false;

  if (hasTf || hasOp || hasPathLen || hasDash || hasSW || hasFillOp) {
    const keys = [
      ...TF_PROPS.filter((k) => animate[k] !== undefined),
      ...(hasOp ? ["opacity"] : []),
      ...(animate.pathLength !== undefined ? ["pathLength"] : []),
      ...(animate.pathOffset !== undefined ? ["pathOffset"] : []),
      ...(hasDash ? ["strokeDashoffset"] : []),
      ...(hasSW ? ["strokeWidth"] : []),
      ...(hasFillOp ? ["fillOpacity"] : [])
    ];
    let maxSteps = 2;
    const series = {};
    for (const k of keys) {
      const v = animate[k];
      if (Array.isArray(v) && v.length >= 2) {
        series[k] = v;
        if (v.length > maxSteps) maxSteps = v.length;
      } else {
        const defNorm = ["scale", "scaleX", "scaleY", "opacity", "pathLength", "fillOpacity"].includes(k) ? 1 : 0;
        const start = normal[k] !== undefined ? normal[k] : defNorm;
        const nextVal = (k === "pathLength" && Number(v) === 1 && Number(start) === 1) ? [0, 1] : [start, v, start];
        series[k] = nextVal;
        if (nextVal.length > maxSteps) maxSteps = nextVal.length;
      }
    }
    const sampleAt = (arr, t) => arr[Math.min(arr.length - 1, Math.round(t * (arr.length - 1)))];
    const times = Array.isArray(tr.times) && tr.times.length === maxSteps ? tr.times : null;
    const frames = [];
    for (let s = 0; s < maxSteps; s++) {
      const frac = times ? times[s] : (maxSteps === 1 ? 1 : s / (maxSteps - 1));
      const frame = {};
      if (times) frame.offset = +Number(frac).toFixed(3);
      if (hasTf) {
        const parts = [];
        const tx = series.x ? sampleAt(series.x, frac) : (series.translateX ? sampleAt(series.translateX, frac) : null);
        const ty = series.y ? sampleAt(series.y, frac) : (series.translateY ? sampleAt(series.translateY, frac) : null);
        if (tx !== null && ty !== null) parts.push(`translate(${numVal(tx) !== null ? `${tx}px` : tx},${numVal(ty) !== null ? `${ty}px` : ty})`);
        else if (tx !== null) parts.push(`translateX(${numVal(tx) !== null ? `${tx}px` : tx})`);
        else if (ty !== null) parts.push(`translateY(${numVal(ty) !== null ? `${ty}px` : ty})`);
        if (series.rotate) { const rv = sampleAt(series.rotate, frac); parts.push(`rotate(${numVal(rv) !== null ? `${rv}deg` : rv})`); }
        if (series.rotateX) { const rv = sampleAt(series.rotateX, frac); parts.push(`rotateX(${numVal(rv) !== null ? `${rv}deg` : rv})`); }
        if (series.rotateY) { const rv = sampleAt(series.rotateY, frac); parts.push(`rotateY(${numVal(rv) !== null ? `${rv}deg` : rv})`); }
        if (series.scale) parts.push(`scale(${sampleAt(series.scale, frac)})`);
        if (series.scaleX) parts.push(`scaleX(${sampleAt(series.scaleX, frac)})`);
        if (series.scaleY) parts.push(`scaleY(${sampleAt(series.scaleY, frac)})`);
        if (series.skewX) { const sv = sampleAt(series.skewX, frac); parts.push(`skewX(${numVal(sv) !== null ? `${sv}deg` : sv})`); }
        if (series.skewY) { const sv = sampleAt(series.skewY, frac); parts.push(`skewY(${numVal(sv) !== null ? `${sv}deg` : sv})`); }
        if (parts.length) frame.transform = parts.join(" ");
      }
      if (hasOp) frame.opacity = Number(sampleAt(series.opacity, frac));
      if (hasPathLen) {
        needsPathLenAttr = true;
        const pl = series.pathLength ? Number(sampleAt(series.pathLength, frac)) : 1;
        const po = series.pathOffset ? Number(sampleAt(series.pathOffset, frac)) : 0;
        frame.strokeDasharray = `${pl.toFixed(3)} 1.05`;
        frame.strokeDashoffset = `${(-po).toFixed(3)}`;
      } else if (hasDash) {
        frame.strokeDashoffset = String(sampleAt(series.strokeDashoffset, frac));
      }
      if (hasSW) frame.strokeWidth = String(sampleAt(series.strokeWidth, frac));
      if (hasFillOp) frame.fillOpacity = Number(sampleAt(series.fillOpacity, frac));
      frames.push(frame);
    }
    if (frames.length >= 2) {
      const { origin, box } = resolveOriginAndBox(styleObj, normal, animate);
      waSpec = {
        k: frames,
        d: Math.round(dur * 1000),
        l: Math.round(delay * 1000),
        e: ease,
        i: iterations,
        r: direction,
        o: origin,
        b: box
      };
      if (animate.strokeDasharray) waSpec.da = String(animate.strokeDasharray);
    }
  }

  if (!waSpec && !geomAnims.length) return null;
  return { waSpec, needsPathLenAttr, geomAnims };
}

function compileIcon(ic) {
  const transformed = esbuild.transformSync(ic.code, {
    loader: "tsx",
    format: "cjs",
    jsx: "transform",
    jsxFactory: "React.createElement",
    jsxFragment: "React.Fragment",
    target: "es2022"
  });

  const capturedStarts = [];
  const effects = [];
  let handleRef = null;
  let stateToggle = true;

  const mockReact = {
    createElement: h,
    Fragment: Frag,
    forwardRef: (fn) => Object.assign((props) => fn(props || {}, {}), { __isComp: true }),
    memo: (fn) => fn,
    useRef: (v) => ({ current: v }),
    useState: (v) => {
      const init = typeof v === "function" ? v() : v;
      return [typeof init === "boolean" && stateToggle ? true : init, () => {}];
    },
    useEffect: (fn) => { effects.push(fn); },
    useLayoutEffect: () => {},
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
    useId: () => "id1",
    useImperativeHandle: (_r, fn) => { try { handleRef = fn(); } catch {} },
    useContext: () => ({}),
    createContext: (v) => ({ Provider: ({ children }) => children, Consumer: ({ children }) => children(v) })
  };

  const controlsObj = {
    __isControls: true,
    start: (arg) => {
      if (typeof arg === "function" || (arg && typeof arg === "object")) capturedStarts.push(arg);
      return Promise.resolve();
    },
    stop: () => {},
    set: () => {}
  };

  const mockMotion = {
    motion: motionProxy,
    m: motionProxy,
    LazyMotion: ({ children }) => children,
    domMin: {},
    domAnimation: {},
    domMax: {},
    AnimatePresence: ({ children }) => children,
    useAnimation: () => controlsObj,
    useAnimationControls: () => controlsObj,
    useReducedMotion: () => false,
    useMotionValue: (v) => ({ get: () => v, set: () => {} }),
    useTransform: () => ({ get: () => 0 }),
    useSpring: (v) => v,
    cubicBezier: (a, b, c, d) => [a, b, c, d],
    easeIn: "easeIn",
    easeOut: "easeOut",
    easeInOut: "easeInOut",
    animate: () => {}
  };

  function mockRequire(mod) {
    if (mod === "react") return mockReact;
    if (mod === "motion/react" || mod === "framer-motion") return mockMotion;
    if (mod.includes("utils")) return { cn: (...a) => a.filter(Boolean).join(" ") };
    if (mod.includes("use-icon-trigger")) return { useIconTrigger: () => ({ current: null }) };
    if (mod.includes("icon-state")) return { useIconState: () => ({ initial: "normal", mark: { mask: null }, strokeDasharray: undefined }), IconStateMark: () => null };
    return {};
  }

  const mod = { exports: {} };
  const fn = vm.runInNewContext(`(function(require,module,exports,React){${transformed.code}\n})`, {
    console: { log: () => {}, warn: () => {}, error: () => {} },
    Math, Number, String, Array, Object, Boolean, JSON, Infinity, NaN, parseInt, parseFloat, isNaN,
    setTimeout: () => 0, clearTimeout: () => {}
  });
  fn(mockRequire, mod, mod.exports, mockReact);

  const comp = mod.exports.default || Object.values(mod.exports).find((v) => typeof v === "function");
  if (!comp) return { ok: false, reason: "no-export" };

  function renderTree(node, depth = 0) {
    if (depth > 30 || node === null || node === undefined) return null;
    if (Array.isArray(node)) return node.map((n) => renderTree(n, depth + 1)).flat().filter(Boolean);
    if (typeof node !== "object") return node;
    if (typeof node.tag === "function") {
      const out = node.tag({ ...node.props, children: node.children });
      return renderTree(out, depth + 1);
    }
    return {
      tag: node.tag,
      props: node.props,
      children: (node.children || []).map((c) => renderTree(c, depth + 1)).flat().filter(Boolean)
    };
  }

  stateToggle = false;
  const tree = renderTree(h(comp, { size: 24 }));
  if (handleRef?.startAnimation) { try { handleRef.startAnimation(); } catch {} }
  if (!capturedStarts.length) {
    stateToggle = true;
    effects.length = 0;
    try { renderTree(h(comp, { size: 24 })); } catch {}
    for (const ef of effects) { try { ef(); } catch {} }
  }

  function findSvg(node) {
    if (!node || typeof node !== "object") return null;
    if (Array.isArray(node)) {
      for (const c of node) { const r = findSvg(c); if (r) return r; }
      return null;
    }
    if (String(node.tag || "").replace(/^(?:motion|m)\./, "") === "svg") return node;
    for (const c of node.children || []) {
      const r = findSvg(c);
      if (r) return r;
    }
    return null;
  }

  const svgNode = findSvg(tree);
  if (!svgNode) return { ok: false, reason: "no-svg" };

  let waCount = 0;
  let maCount = 0;

  function serialize(node, isRoot = false) {
    if (typeof node === "string" || typeof node === "number") return escA(node);
    if (!node || typeof node !== "object") return "";
    const isMotionTag = /^(?:motion|m)\./.test(String(node.tag || ""));
    const rawTag = String(node.tag || "").replace(/^(?:motion|m)\./, "");
    if (!SVG_TAGS.has(rawTag)) return (node.children || []).map((c) => serialize(c, false)).join("");

    const p = node.props || {};
    let animInfo = null;
    const usesControls = p.animate?.__isControls;
    if (p.variants || (p.animate && typeof p.animate === "object" && !usesControls) || (isMotionTag && usesControls && capturedStarts.length)) {
      const variants = p.variants || (!usesControls && p.animate && typeof p.animate === "object" ? { normal: p.initial || {}, animate: p.animate } : null);
      animInfo = buildElementAnim(variants, p.transition, p.custom, p.style, p, usesControls ? capturedStarts : []);
    }

    const attrs = [];
    if (isRoot) {
      attrs.push(`xmlns="http://www.w3.org/2000/svg"`);
      attrs.push(`class="mi"`);
      attrs.push(`viewBox="${escA(p.viewBox || "0 0 24 24")}"`);
      attrs.push(`width="24" height="24"`);
      attrs.push(`fill="${escA(p.fill || "none")}"`);
      attrs.push(`stroke="${escA(p.stroke || "currentColor")}"`);
      attrs.push(`stroke-width="${escA(p.strokeWidth || "1.8")}"`);
      attrs.push(`stroke-linecap="${escA(p.strokeLinecap || "round")}"`);
      attrs.push(`stroke-linejoin="${escA(p.strokeLinejoin || "round")}"`);
      attrs.push(`aria-hidden="true"`);
    } else {
      if (animInfo?.needsPathLenAttr && p.pathLength === undefined) attrs.push(`pathLength="1"`);
      for (const [k, v] of Object.entries(p)) {
        if (SKIP_PROPS.has(k) || v === undefined || v === null || typeof v === "function" || typeof v === "object") continue;
        const mapped = ATTR_MAP[k] || k;
        attrs.push(`${mapped}="${escA(v)}"`);
      }
    }

    const waAttr = animInfo?.waSpec ? ` data-wa="${escA(JSON.stringify(animInfo.waSpec))}"` : "";
    const maAttr = animInfo?.geomAnims?.length ? ` data-ma="${escA(JSON.stringify(animInfo.geomAnims))}"` : "";
    if (waAttr) waCount++;
    if (maAttr) maCount++;

    const inner = (node.children || []).map((c) => serialize(c, false)).join("");
    if (isRoot) {
      if (waAttr || maAttr) {
        return `<svg ${attrs.join(" ")}><g${waAttr}${maAttr}>${inner}</g></svg>`;
      }
      return `<svg ${attrs.join(" ")}>${inner}</svg>`;
    }
    return inner ? `<${rawTag} ${attrs.join(" ")}${waAttr}${maAttr}>${inner}</${rawTag}>` : `<${rawTag} ${attrs.join(" ")}${waAttr}${maAttr}/>`;
  }

  const svg = serialize(svgNode, true);
  return { ok: true, animated: waCount > 0 || maCount > 0, waCount, maCount, svg };
}

const pack = JSON.parse(fs.readFileSync(PACK_PATH, "utf8"));
let ok = 0, animated = 0, waTotal = 0, maTotal = 0, fail = 0;

for (let i = 0; i < pack.icons.length; i++) {
  const ic = pack.icons[i];
  const r = compileIcon(ic);
  if (r.ok) {
    ok++;
    if (r.animated) {
      animated++;
      waTotal += r.waCount;
      maTotal += r.maCount;
      ic.svgPreview = r.svg;
      ic.animated = true;
    }
  } else {
    fail++;
  }
}

fs.writeFileSync(PACK_PATH, JSON.stringify(pack));
console.log(JSON.stringify({
  ok: true,
  total: pack.icons.length,
  compiled: ok,
  liveAnimated: animated,
  waTargetsTotal: waTotal,
  maTargetsTotal: maTotal,
  fail,
  alarmClockPlus: pack.icons.find((x) => x.id === "animateicons-lucide:alarm-clock-plus")?.svgPreview,
  alignRight: pack.icons.find((x) => x.id === "lucide-animated:align-right")?.svgPreview
}, null, 2));
