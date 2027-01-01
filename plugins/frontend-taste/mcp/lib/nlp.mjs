const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "how", "what",
  "when", "where", "does", "use", "using", "about", "are", "is", "in", "on",
  "of", "to", "a", "an", "or", "by", "as", "at", "be", "it", "can", "will",
  "في", "من", "على", "الى", "إلى", "عن", "مع", "او", "أو", "هل", "ما", "كيف",
  "هذا", "هذه", "ذلك", "التي", "الذي", "الذين", "كل", "بين", "عند", "بعد", "قبل",
  "اريد", "أريد", "عايز", "بدي", "لي", "لنا", "ان", "أن", "لا", "نعم", "هو", "هي"
]);

const ARABIC_PREFIXES = ["وال", "بال", "كال", "فال", "لل", "ال"];
const ARABIC_SUFFIXES = ["ات", "ون", "ين", "ان", "ها", "هم", "هن", "كم", "يه", "ه", "ي"];

const ENGLISH_SYNONYMS = {
  oklch: ["color", "theme", "palette", "tokens", "tailwind", "gamut", "light-dark"],
  theme: ["oklch", "palette", "tokens", "dark-mode", "tailwind-v4", "css-vars"],
  glass: ["liquid-glass", "atlas", "specular", "backdrop-filter", "frosted", "surface", "rim"],
  glassmorphism: ["glass", "liquid-glass", "frosted", "backdrop-filter"],
  neumorphism: ["soft", "minimal", "shadow"],
  darkmode: ["dark"],
  lightmode: ["light"],
  dropdown: ["menu", "select"],
  snackbar: ["toast", "alert"],
  dropzone: ["upload", "file"],
  datepicker: ["calendar", "date"],
  navbar: ["navigation", "header"],
  slop: ["anti-slop", "zero-ai-aura", "deslop", "glow", "gradient-text", "cliche", "restraint"],
  dashboard: ["saas", "datagrid", "zenith", "analytics", "kpi", "telemetry", "admin", "table"],
  datagrid: ["table", "grid", "saas", "dashboard", "csv", "sort", "aria-grid", "tanstack"],
  ecommerce: ["shop", "store", "commerce", "product", "cart", "checkout", "pricing"],
  cmdk: ["command-palette", "search", "dialog", "keyboard", "docs", "shortcut"],
  gsap: ["scrolltrigger", "lenis", "splittext", "morphsvg", "drawsvg", "flip", "scrollsmoother", "usegsap"],
  lenis: ["smooth-scroll", "gsap", "scrolltrigger", "scroll", "wheel"],
  motion: ["animation", "spring", "easing", "gesture", "linear", "choreography", "reduced-motion", "waapi"],
  spring: ["motion", "linear", "physics", "stiffness", "damping", "bounce", "gesture"],
  threejs: ["webgl", "webgl2", "glsl", "shader", "r3f", "3d", "threepipe", "webgi", "pbr"],
  webgl: ["webgl2", "threejs", "glsl", "shader", "3d", "canvas", "60fps", "dpr"],
  arabic: ["rtl", "bidi", "naskh", "amiri", "scheherazade", "cairo", "letter-spacing", "bdi"],
  rtl: ["arabic", "bidi", "logical", "dir", "naskh", "mirroring"],
  favicon: ["icon", "svg", "dark-tab", "prefers-color-scheme", "manifest", "apple-touch-icon"],
  wcag: ["a11y", "accessibility", "aria", "apg", "contrast", "apca", "keyboard", "focus-visible"],
  a11y: ["wcag", "accessibility", "aria", "screen-reader", "contrast", "keyboard", "focus"],
  cwv: ["lcp", "inp", "cls", "seo", "performance", "lighthouse", "vitals", "budget"],
  react: ["react-19", "nextjs", "vercel", "rsc", "hooks", "waterfall", "view-transition", "shadcn"],
  tailwind: ["tailwind-v4", "theme", "css", "utility", "oklch", "shadcn"],
  shadcn: ["radix", "base-ui", "components", "registry", "dialog", "sheet", "tailwind"],
  svg: ["logo", "icon", "diagram", "lucide", "svgo", "squircle", "g2", "cornu", "viewbox"],
  logo: ["brand", "svg", "squircle", "g2", "cornu", "wordmark", "monogram", "audit"],
  icon: ["icons", "lucide", "phosphor", "tabler", "heroicons", "svg", "24x24"],
  mobile: ["responsive", "fab", "bottom-nav", "touch", "react-native", "cards", "viewport"],
  license: ["mit", "commercial", "trap", "free", "unlocked", "highcharts", "apexcharts", "primeui", "tailwind-plus"],
  bento: ["grid", "masonry", "packery", "cards", "grid-auto-rows", "overflow"],
  foley: ["audio", "sound", "sensory", "oscillator", "scrubber", "lightbox", "media"],
  css: ["baseline", "clamp", "popover", "anchor", "container-query", "starting-style", "light-dark"],
  divider: ["separator", "border", "hairline", "hr"],
  separator: ["divider", "border", "hairline"],
  toast: ["notification", "alert", "sonner", "snackbar"],
  modal: ["dialog", "sheet", "drawer", "overlay"],
  dialog: ["modal", "sheet", "drawer", "popover"]
};

const ARABIC_CONCEPTS = {
  "تصميم": ["design", "ui", "theme"],
  "ثيم": ["theme", "oklch", "palette"],
  "سمه": ["theme", "oklch"],
  "الوان": ["color", "palette", "oklch"],
  "لون": ["color", "palette"],
  "داكن": ["dark", "theme"],
  "مظلم": ["dark", "theme"],
  "ليلي": ["dark", "theme"],
  "فاتح": ["light", "theme"],
  "نهاري": ["light", "theme"],
  "بسيط": ["minimal", "clean"],
  "مبسط": ["minimal", "clean"],
  "احترافي": ["professional", "corporate", "modern"],
  "عصري": ["modern"],
  "دافئ": ["warm", "earthy"],
  "احادي": ["monochrome"],
  "ملون": ["colorful", "vibrant"],
  "نيون": ["neon", "cyberpunk"],
  "سايبر": ["cyberpunk", "neon"],
  "باستيل": ["pastel"],
  "طبيعي": ["nature", "earthy"],
  "كلاسيك": ["classic"],
  "تدرج": ["gradient"],
  "تدرجات": ["gradient"],
  "زجاجي": ["glass", "liquid-glass", "frosted"],
  "زجاج": ["glass", "liquid-glass", "frosted"],
  "لوحه": ["dashboard", "panel"],
  "تحكم": ["dashboard", "admin"],
  "اداره": ["admin", "dashboard"],
  "احصائيات": ["analytics", "chart", "dashboard"],
  "تحليلات": ["analytics", "chart", "dashboard"],
  "مخطط": ["chart", "graph"],
  "رسوم": ["chart", "graph"],
  "بياني": ["chart", "graph"],
  "زر": ["button"],
  "ازرار": ["button"],
  "بطاقه": ["card"],
  "بطاقات": ["card"],
  "جدول": ["table", "datagrid"],
  "جداول": ["table", "datagrid"],
  "شبكه": ["grid", "bento"],
  "بينتو": ["bento", "grid"],
  "متجر": ["ecommerce", "store", "shop"],
  "دفع": ["checkout", "payment", "credit-card"],
  "ايصال": ["receipt", "invoice"],
  "فاتوره": ["receipt", "invoice"],
  "سله": ["cart", "commerce"],
  "اسعار": ["pricing"],
  "خط": ["font", "typography"],
  "خطوط": ["font", "typography"],
  "عربي": ["arabic", "rtl", "naskh"],
  "عربيه": ["arabic", "rtl", "naskh"],
  "يمين": ["rtl", "arabic"],
  "نسخ": ["naskh", "amiri", "arabic"],
  "تباين": ["contrast", "wcag", "apca"],
  "وصول": ["accessibility", "wcag", "a11y"],
  "ايقونه": ["icon", "svg"],
  "ايقونات": ["icon", "svg"],
  "شعار": ["logo", "brand", "svg"],
  "لوجو": ["logo", "brand", "svg"],
  "حركه": ["motion", "animation", "spring"],
  "متحرك": ["animated", "motion", "animation"],
  "انميشن": ["animation", "motion", "gsap"],
  "تمرير": ["scroll", "lenis", "scrolltrigger"],
  "شيدر": ["shader", "webgl", "glsl"],
  "ثلاثي": ["3d", "webgl", "threejs"],
  "نموذج": ["form", "input"],
  "حقل": ["input", "form"],
  "بحث": ["search", "cmdk"],
  "قائمه": ["menu", "dropdown", "sidebar"],
  "شريط": ["navbar", "sidebar", "toolbar"],
  "جانبي": ["sidebar", "drawer"],
  "تنقل": ["navigation", "navbar", "tabs"],
  "تبويب": ["tabs", "tab"],
  "نافذه": ["modal", "dialog", "sheet"],
  "تنبيه": ["alert", "toast", "notification"],
  "اشعار": ["notification", "toast"],
  "اشعارات": ["notification", "feed"],
  "تحميل": ["loader", "loading", "skeleton", "spinner"],
  "انتظار": ["loader", "skeleton", "spinner"],
  "رفع": ["upload", "file-upload", "dropzone"],
  "ملف": ["file", "upload"],
  "كلمه": ["password"],
  "مرور": ["password"],
  "سر": ["password"],
  "تقويم": ["calendar", "date-picker"],
  "تاريخ": ["calendar", "date-picker"],
  "فاصل": ["divider", "separator"],
  "فواصل": ["divider", "separator"],
  "تاكيد": ["confirm", "slide-to-confirm"],
  "سحب": ["drag", "draggable", "swipe"],
  "تقييم": ["rating", "stars"],
  "خطوات": ["stepper", "wizard"],
  "اداء": ["performance", "60fps", "cwv"],
  "سرعه": ["performance", "60fps", "cwv"],
  "جوال": ["mobile", "responsive"],
  "موبايل": ["mobile", "responsive"],
  "متجاوب": ["responsive", "mobile"],
  "ترخيص": ["license", "mit"],
  "تراخيص": ["license", "mit"],
  "مكتبه": ["library", "package", "registry"],
  "مكتبات": ["library", "package", "registry"],
  "رخصه": ["license", "mit"],
  "رخص": ["license", "mit"],
  "مجاني": ["free", "mit", "oss"],
  "مجانيه": ["free", "mit", "oss"],
  "ظل": ["shadow"],
  "حدود": ["border", "radius"],
  "صوره": ["image", "avatar"],
  "مستخدم": ["user", "avatar", "profile"],
  "دردشه": ["chat", "ai-chat"],
  "محادثه": ["chat", "ai-chat"],
  "مقال": ["editorial", "blog"],
  "اخبار": ["news", "feed"],
  "تليفون": ["mobile", "phone"],
  "هاتف": ["mobile", "phone"],
  "خريطه": ["map"],
  "طقس": ["weather"],
  "مفتاح": ["switch", "toggle"],
  "تبديل": ["switch", "toggle"],
  "احمر": ["red"],
  "قرمزي": ["rose", "red"],
  "برتقالي": ["orange"],
  "كهرماني": ["amber"],
  "ذهبي": ["amber", "yellow"],
  "اصفر": ["yellow"],
  "ليموني": ["lime"],
  "اخضر": ["green", "emerald"],
  "زمردي": ["emerald"],
  "عشبي": ["green", "lime"],
  "فيروزي": ["teal", "cyan"],
  "تيل": ["teal"],
  "سماوي": ["sky", "cyan"],
  "ازرق": ["blue", "sky"],
  "نيلي": ["indigo"],
  "بنفسجي": ["violet", "purple"],
  "ارجواني": ["purple", "fuchsia"],
  "فوشي": ["fuchsia"],
  "وردي": ["pink", "rose"],
  "زهري": ["pink", "rose"],
  "اردوازي": ["slate"],
  "رمادي": ["gray", "neutral", "zinc"],
  "حجري": ["stone"],
  "زيتوني": ["olive"],
  "موف": ["mauve"],
  "ضبابي": ["mist"],
  "ترابي": ["stone", "taupe", "earthy"],
  "محايد": ["neutral"]
};

export const STYLE_CATEGORY_KEYWORDS = [
  "modern", "minimal", "professional", "website", "warm",
  "classic", "colorful", "monochrome", "pastel", "vibrant", "muted", "nature",
  "playful", "neon", "corporate", "earthy", "high-contrast", "retro",
  "brutalist", "cyberpunk", "glass", "gradient"
];

export const CATEGORY_KEYWORDS = ["dark", "light", ...STYLE_CATEGORY_KEYWORDS];

export const TW_COLOR_FAMILY_SET = new Set([
  "red", "orange", "amber", "yellow", "lime", "green", "emerald", "teal",
  "cyan", "sky", "blue", "indigo", "violet", "purple", "fuchsia", "pink", "rose",
  "slate", "gray", "zinc", "neutral", "stone", "mauve", "olive", "mist", "taupe"
]);

const TW_NEUTRAL_FAMILY_SET = new Set([
  "slate", "gray", "zinc", "neutral", "stone", "mauve", "olive", "mist", "taupe"
]);

const DOMAIN_HINTS = {
  theme: ["theme", "themes", "palette", "palettes", "oklch", "color", "colors", "preset", "presets", "tokens", "ثيم", "الوان"],
  component: ["component", "components", "button", "card", "modal", "dialog", "table", "grid", "form", "input", "picker", "upload", "kanban", "sidebar", "navbar", "tabs", "switch", "tooltip", "stepper", "receipt", "checkout", "مكون", "زر", "بطاقه", "جدول", "نموذج"],
  template: ["template", "templates", "showcase", "hero", "background", "effect", "effects", "scene", "moment", "diagram", "3d", "globe", "fx", "قالب", "مشهد", "مخطط"],
  font: ["font", "fonts", "typeface", "typography", "29lt", "naskh", "kufi", "serif", "mono", "woff2", "خط", "خطوط", "نسخ", "كوفي"],
  icon: ["icon", "icons", "svg", "lucide", "phosphor", "ايقونه", "ايقونات"],
  logo: ["logo", "logos", "brand", "wordmark", "شعار", "لوجو"],
  doc: ["guide", "docs", "rule", "rules", "audit", "contrast", "wcag", "rtl", "arabic", "gsap", "lenis", "webgl", "cwv", "license", "دليل", "قاعده", "تباين", "ترخيص"],
  recipe: ["recipe", "snippet", "example", "code", "وصفه", "كود"],
  style: ["style", "styles", "chart", "charts", "motion", "landing", "font", "fonts", "typography", "نمط", "خط", "خطوط"]
};

export function hasArabic(text) {
  return ARABIC_RE.test(String(text || ""));
}

export function normalizeArabic(text) {
  return String(text || "")
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\u0640/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0624/g, "\u0648")
    .replace(/\u0626/g, "\u064A")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}

export function lightStemArabic(word) {
  let w = normalizeArabic(word);
  if (w.length < 4 || !ARABIC_RE.test(w)) return w;
  for (const p of ARABIC_PREFIXES) {
    if (w.startsWith(p) && w.length - p.length >= 2) {
      w = w.slice(p.length);
      break;
    }
  }
  if (w.length >= 4 && w.startsWith("و") && w.length - 1 >= 3) {
    if (ARABIC_CONCEPTS[w.slice(1)]) w = w.slice(1);
  }
  for (const s of ARABIC_SUFFIXES) {
    if (w.endsWith(s) && w.length - s.length >= 3) {
      if (ARABIC_CONCEPTS[w]) return w;
      const cand = w.slice(0, w.length - s.length);
      if (ARABIC_CONCEPTS[cand]) return cand;
    }
  }
  return w;
}

export function stemEnglishMinimal(word) {
  const len = word.length;
  if (len < 3 || word[len - 1] !== "s" || ARABIC_RE.test(word)) return word;
  const prev = word[len - 2];
  if (prev === "u" || prev === "s") return word;
  if (prev === "e") {
    if (len > 3 && word[len - 3] === "i" && word[len - 4] !== "a" && word[len - 4] !== "e") {
      return `${word.slice(0, len - 3)}y`;
    }
    if (len > 3 && (word[len - 3] === "i" || word[len - 3] === "a" || word[len - 3] === "o" || word[len - 3] === "e")) {
      return word;
    }
  }
  return word.slice(0, len - 1);
}

export function tokenize(text) {
  if (!text) return [];
  const pre = normalizeArabic(String(text)).replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  const raw = pre.match(/[\p{L}\p{N}_.:/#-]+/gu);
  if (!raw) return [];
  const out = [];
  for (const tok of raw) {
    const clean = tok.replace(/^[:.#]+|[:.#]+$/g, "");
    if (clean.length < 2 || STOP_WORDS.has(clean)) continue;
    out.push(clean);
    if (/[_./:-]/.test(clean)) {
      for (const part of clean.split(/[_./:-]+/)) {
        if (part.length >= 2 && !STOP_WORDS.has(part)) out.push(part);
      }
    }
  }
  return out;
}

export function tokenizeDual(text) {
  const exact = tokenize(text);
  const stemmed = [];
  for (const tok of exact) {
    const s = ARABIC_RE.test(tok) ? lightStemArabic(tok) : stemEnglishMinimal(tok);
    stemmed.push(s);
  }
  return { exact, stemmed };
}

const DIRECT_ALIASES = new Set([
  "glassmorphism", "neumorphism", "darkmode", "lightmode", "dropdown",
  "snackbar", "dropzone", "datepicker", "navbar", "cmdk", "datagrid"
]);

function quickEditDist1Or2(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const la = a.length, lb = b.length;
  const d = Array.from({ length: la + 1 }, () => new Uint8Array(lb + 1));
  for (let i = 0; i <= la; i++) d[i][0] = i;
  for (let j = 0; j <= lb; j++) d[0][j] = j;
  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      let v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2][j - 2] + 1);
      d[i][j] = v;
    }
  }
  return d[la][lb];
}

const ARABIC_COMPOUNDS = [
  ["كلمه مرور", ["password"]],
  ["كلمه سر", ["password"]],
  ["لوحه تحكم", ["dashboard", "admin"]],
  ["لوحه اداره", ["dashboard", "admin"]],
  ["رسم بياني", ["chart", "graph"]],
  ["رسوم بيانيه", ["chart", "graph"]],
  ["شريط جانبي", ["sidebar"]],
  ["شريط تنقل", ["navbar", "navigation"]],
  ["رفع ملف", ["upload", "dropzone"]],
  ["رفع ملفات", ["upload", "dropzone"]],
  ["احادي لون", ["monochrome"]],
  ["احادي اللون", ["monochrome"]],
  ["ثلاثي ابعاد", ["3d", "webgl"]],
  ["ثلاثي الابعاد", ["3d", "webgl"]],
  ["سحب افلات", ["draggable", "drag"]],
  ["اختيار تاريخ", ["calendar", "date-picker"]],
  ["جدول اسعار", ["pricing", "table"]],
  ["جدول بيانات", ["table", "datagrid"]],
  ["مؤشر تحميل", ["loader", "skeleton"]],
  ["شعار بحث", ["search"]],
  ["ايقونه بحث", ["search"]]
];

export function expandQueryTokens(query) {
  const weights = new Map();
  const termSlots = new Map();
  const normQ = normalizeArabic(String(query || "")).toLowerCase();
  const { exact, stemmed } = tokenizeDual(query);
  const consumed = new Set();
  const addW = (tok, w, slot) => {
    if (!tok || tok.length < 2 || STOP_WORDS.has(tok)) return;
    if (w > (weights.get(tok) || 0)) weights.set(tok, w);
    if (slot !== undefined) {
      let set = termSlots.get(tok);
      if (!set) termSlots.set(tok, (set = new Set()));
      set.add(slot);
    }
  };

  let slotCount = 0;
  for (const [phrase, mapped] of ARABIC_COMPOUNDS) {
    const pNorm = normalizeArabic(phrase);
    if (normQ.includes(pNorm)) {
      const slot = slotCount++;
      for (const pt of tokenize(pNorm)) {
        consumed.add(pt);
        consumed.add(lightStemArabic(pt));
        addW(pt, 1.0, slot);
      }
      for (const m of mapped) {
        for (const mt of tokenize(m)) {
          addW(mt, 0.94, slot);
          const mst = stemEnglishMinimal(mt);
          if (mst !== mt) addW(mst, 0.88, slot);
        }
      }
    }
  }

  for (let i = 0; i < exact.length; i++) {
    const t = exact[i];
    const st = stemmed[i];
    if (consumed.has(t) || consumed.has(st)) continue;
    const slot = slotCount++;
    addW(t, 1.0, slot);
    if (st !== t) addW(st, 0.92, slot);

    const arTargets = ARABIC_CONCEPTS[t] || ARABIC_CONCEPTS[st];
    if (arTargets) {
      for (const mapped of arTargets) {
        for (const mt of tokenize(mapped)) {
          addW(mt, 0.88, slot);
          const mst = stemEnglishMinimal(mt);
          if (mst !== mt) addW(mst, 0.80, slot);
        }
      }
    }

    let synKey = ENGLISH_SYNONYMS[t] ? t : ENGLISH_SYNONYMS[st] ? st : null;
    if (!synKey && t.length >= 6 && !hasArabic(t)) {
      for (const ak of DIRECT_ALIASES) {
        if (quickEditDist1Or2(t, ak) <= 2) {
          synKey = ak;
          break;
        }
      }
    }
    if (synKey) {
      const synW = DIRECT_ALIASES.has(synKey) ? 0.90 : 0.42;
      for (const syn of ENGLISH_SYNONYMS[synKey]) {
        for (const subt of tokenize(syn)) {
          if (!weights.has(subt)) addW(subt, synW, synW >= 0.8 ? slot : undefined);
        }
      }
    }
  }
  return { weights, termSlots, slotCount, exactBase: exact, stemmedBase: stemmed };
}

export function extractIntentFacets(query) {
  const { exact, stemmed } = tokenizeDual(query);
  const categories = new Set();
  const colorFamilies = new Set();
  const surfaceFamilies = new Set();
  const domains = new Set();
  let polarity = null;
  const residual = [];

  for (let i = 0; i < exact.length; i++) {
    const t = exact[i];
    const st = stemmed[i];
    const ar = ARABIC_CONCEPTS[t] || ARABIC_CONCEPTS[st] || [];
    const candidates = [t, st, ...ar];
    let matchedCat = false;
    for (const c of candidates) {
      if (c === "dark" && !polarity) polarity = "dark";
      else if (c === "light" && !polarity) polarity = "light";
      if (STYLE_CATEGORY_KEYWORDS.includes(c)) {
        categories.add(c);
        matchedCat = true;
      }
      if (TW_COLOR_FAMILY_SET.has(c)) {
        if (TW_NEUTRAL_FAMILY_SET.has(c)) surfaceFamilies.add(c);
        else colorFamilies.add(c);
        matchedCat = true;
      }
      for (const [dom, terms] of Object.entries(DOMAIN_HINTS)) {
        if (terms.includes(c)) domains.add(dom);
      }
    }
    if (!matchedCat) residual.push(t);
  }

  return {
    categories: [...categories],
    colorFamilies: [...colorFamilies],
    surfaceFamilies: [...surfaceFamilies],
    domains: [...domains],
    polarity,
    hasArabic: hasArabic(query),
    residual
  };
}

export function getBilingualTagsForText(text) {
  const low = normalizeArabic(String(text || "")).toLowerCase();
  const out = new Set();
  for (const [ar, enList] of Object.entries(ARABIC_CONCEPTS)) {
    if (enList.some((en) => low.includes(en))) {
      out.add(ar);
    }
  }
  return [...out].slice(0, 12);
}
