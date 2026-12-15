const SYNONYMS = {
  snell: ["refraction", "ior", "bevel", "tir", "lozenge", "torus", "fresnel", "lens"],
  refraction: ["snell", "ior", "bevel", "displacement", "lozenge", "dispersion"],
  fresnel: ["schlick", "rim", "reflection", "0.04000854", "specular"],
  blur: ["mipmap", "gaussian", "13-tap", "lod", "blurfill", "narrowblur", "edgebleed"],
  specular: ["highlight", "darkspecular", "keyfill", "lobe", "rim", "diffuse"],
  spring: ["flex", "gelatin", "rubberband", "damping", "response", "oscillator", "physics"],
  flex: ["gelatin", "spring", "rubberband", "glow", "drag", "uikit"],
  tabbar: ["liquidlens", "loupe", "pill", "dock", "segmented", "bar"],
  loupe: ["liquidlens", "controllouperecipe", "clearmode", "0.095", "1.7"],
  weather: ["weatherui", "sky", "gradient", "clouds", "rain", "droplets", "frost", "snow", "moon", "stars", "sun", "aegir"],
  sky: ["weather", "gradient", "elevation", "sun", "moon", "stars", "aegir"],
  rain: ["droplets", "weather", "precip", "storm", "streaks"],
  swiftui: ["glasseffect", "glasseffectcontainer", "morph", "union", "buttonstyle", "widgetkit", "concentricrectangle"],
  uikit: ["uiglasseffect", "uiglasscontainereffect", "uivisualeffectview", "scrollpocket", "flex", "liquidlens", "scrolledgeeffect"],
  macos: ["appkit", "tahoe", "nstoolbar", "nsglasseffectview", "nsglasseffectcontainerview", "corematerial"],
  visionos: ["spatial", "ornament", "corematerial3d", "pbr", "clearcoat", "glassbackgroundeffect"],
  concentric: ["concentricrectangle", "containerrelativeshape", "cornerconfiguration", "bezel", "radius"],
  arabic: ["rtl", "sf-arabic", "letter-spacing", "tracking", "bidi", "naskh"],
  haptic: ["haptics", "ahap", "corehaptics", "transient", "continuous", "intensity", "sharpness"],
  symbol: ["symbols", "sfsymbol", "sfsymbols", "icon", "icons", "bvg"],
  font: ["fonts", "sf-pro", "sf-mono", "sf-arabic", "new-york", "fvar", "variable", "typography", "dynamic-type"],
  color: ["colors", "rgba", "bgra8", "coreui", "car", "semantic", "vibrancy", "p3", "visualstyleset"],
  ycc: ["colormatrix", "set_ycc_composite", "luminance", "saturation", "facecm", "bleedcm"],
  sdf: ["casdf", "supercircle", "squircle", "jfa", "sdf_union", "metaball", "ovalization"],
  webgl: ["webgl2", "glsl", "shader", "fragment", "canvas", "120fps", "compositor"],
  metal: ["msl", "air", "metallib", "quartzcore", "agx", "half4"]
};
const STOP_WORDS = new Set(["the", "and", "for", "with", "that", "this", "from", "into", "how", "what", "when", "where", "does", "use", "using", "about", "are", "is", "in", "on", "of", "to", "a", "an", "or"]);
const RRF_K = 60;

export function tokenize(text) {
  if (!text) return [];
  const raw = String(text).replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().match(/[a-z0-9_.:/#-]+/g);
  if (!raw) return [];
  const out = [];
  for (const tok of raw) {
    if (tok.length < 2 || STOP_WORDS.has(tok)) continue;
    out.push(tok);
    if (/[_./-]/.test(tok)) {
      for (const part of tok.split(/[_./:-]+/)) if (part.length >= 2 && !STOP_WORDS.has(part)) out.push(part);
    }
  }
  return out;
}

export function extractTrigrams(text) {
  const norm = String(text || "").toLowerCase().replace(/[^a-z0-9_]+/g, " ").trim();
  const grams = new Set();
  for (const word of norm.split(/\s+/)) {
    if (word.length < 3) continue;
    const padded = ` ${word} `;
    for (let i = 0; i <= padded.length - 3; i++) grams.add(padded.slice(i, i + 3));
  }
  return grams;
}

export function damerauDistance(a, b, maxDist = 2) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  const d = Array.from({ length: la + 1 }, () => new Uint8Array(lb + 1));
  for (let i = 0; i <= la; i++) d[i][0] = i;
  for (let j = 0; j <= lb; j++) d[0][j] = j;
    for (let i = 1; i <= la; i++) {
      let rowMin = maxDist + 1;
      for (let j = 1; j <= lb; j++) {
        let val = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) val = Math.min(val, d[i - 2][j - 2] + 1);
        d[i][j] = val;
        if (val < rowMin) rowMin = val;
      }
      if (rowMin > maxDist) return maxDist + 1;
    }
    return d[la][lb];
}

export function expandQueryTokens(query) {
  const weights = new Map();
  for (const t of tokenize(query)) {
    weights.set(t, Math.max(weights.get(t) || 0, 1.0));
    for (const s of SYNONYMS[t] || []) for (const st of tokenize(s)) if (!weights.has(st)) weights.set(st, 0.42);
  }
  return weights;
}

export class HybridIndex {
  constructor(docs, fieldConfig) {
    this.docs = docs; this.k1 = 1.5; this.b = 0.75; this.N = docs.length;
    this.postings = new Map(); this.trigramPostings = new Map();
    this.docLengths = new Float32Array(this.N); this.docTrigramCounts = new Uint16Array(this.N);
    this.docNormTexts = new Array(this.N); this.docHeaderTokens = new Array(this.N); this.docSymbols = new Array(this.N);

    let totalLen = 0;
    for (let i = 0; i < this.N; i++) {
      const doc = docs[i];
      const termFreqs = new Map();
      let weightedLen = 0;
      for (const { key, weight } of fieldConfig) {
        const val = doc[key];
        if (!val) continue;
        const toks = tokenize(Array.isArray(val) ? val.join(" ") : String(val));
        weightedLen += toks.length;
        for (const tok of toks) termFreqs.set(tok, (termFreqs.get(tok) || 0) + weight);
      }
      this.docLengths[i] = Math.max(1, weightedLen);
      totalLen += this.docLengths[i];

      const headerStr = [
        doc.heading || "", doc.title || "", doc.name || "", doc.id || "",
        ...(Array.isArray(doc.symbols) ? doc.symbols : []),
        ...(Array.isArray(doc.aliases) ? doc.aliases : []),
        ...(Array.isArray(doc.tags) ? doc.tags : [])
      ].join(" ");
      this.docNormTexts[i] = headerStr.toLowerCase();
      this.docHeaderTokens[i] = tokenize(headerStr);
      this.docSymbols[i] = new Set((doc.symbols || doc.aliases || doc.tags || []).map((s) => String(s).toLowerCase()));

      for (const [term, tf] of termFreqs.entries()) {
        let list = this.postings.get(term);
        if (!list) this.postings.set(term, (list = []));
        list.push([i, tf]);
      }
      const grams = extractTrigrams(headerStr);
      this.docTrigramCounts[i] = grams.size;
      for (const g of grams) {
        let list = this.trigramPostings.get(g);
        if (!list) this.trigramPostings.set(g, (list = []));
        list.push(i);
      }
    }
    this.avgLen = totalLen / Math.max(1, this.N);
    this.vocab = Array.from(this.postings.keys()).filter((w) => w.length >= 4 && w.length <= 28);
  }

  search(query, opts = {}) {
    const { filter, targetPlatform, limit = 12 } = opts;
    const qStr = String(query || "").trim(), qLower = qStr.toLowerCase();
    const baseToks = tokenize(qStr), qWeights = expandQueryTokens(qStr);

    for (const tok of baseToks) {
      if (tok.length < 4 || this.postings.has(tok)) continue;
      const maxD = tok.length >= 6 ? 2 : 1;
      for (let v = 0; v < this.vocab.length; v++) {
        const cand = this.vocab[v], dist = damerauDistance(tok, cand, maxD);
        if (dist <= maxD) qWeights.set(cand, Math.max(qWeights.get(cand) || 0, dist === 1 ? 0.78 : 0.55));
      }
    }

    const rawIdents = (qStr.match(/(?:0x[0-9a-fA-F]+|[A-Za-z_][A-Za-z0-9_.:-]{2,})/g) || []).map((s) => s.toLowerCase());
    const bm25Scores = new Float64Array(this.N);
    for (const [term, qWeight] of qWeights.entries()) {
      const list = this.postings.get(term);
      if (!list) continue;
      const idf = Math.log(1 + (this.N - list.length + 0.5) / (list.length + 0.5));
      for (let j = 0; j < list.length; j++) {
        const [docIdx, tf] = list[j];
        bm25Scores[docIdx] += qWeight * idf * ((tf * (this.k1 + 1)) / (tf + this.k1 * (1 - this.b + this.b * (this.docLengths[docIdx] / this.avgLen))));
      }
    }

    const qGrams = extractTrigrams(qStr), triHits = new Uint16Array(this.N);
    for (const g of qGrams) { const list = this.trigramPostings.get(g); if (list) for (let j = 0; j < list.length; j++) triHits[list[j]]++; }

    const exactScores = new Float64Array(this.N);
    const bm25Rank = [], proxRank = [], triRank = [], exactRank = [];
    for (let i = 0; i < this.N; i++) {
      if (filter && !filter(this.docs[i])) continue;
      if (bm25Scores[i] > 0) bm25Rank.push([i, bm25Scores[i]]);
      if (baseToks.length >= 2) {
        const hToks = this.docHeaderTokens[i];
        let prox = 0;
        for (let t = 0; t < baseToks.length - 1; t++) {
          const p1 = hToks.indexOf(baseToks[t]), p2 = p1 >= 0 ? hToks.indexOf(baseToks[t + 1], p1) : -1;
          if (p1 >= 0 && p2 > p1 && p2 - p1 <= 4) prox += 1 / (p2 - p1);
        }
        if (prox > 0) proxRank.push([i, prox]);
      }
      if (qGrams.size > 0 && triHits[i] >= Math.min(2, qGrams.size)) {
        triRank.push([i, (2 * triHits[i]) / (qGrams.size + Math.max(1, this.docTrigramCounts[i]) * 0.25)]);
      }
      let ex = qLower.length >= 3 && this.docNormTexts[i].includes(qLower) ? 10 : 0;
      for (const ident of rawIdents) {
        if (this.docSymbols[i].has(ident)) ex += 12;
        else if (ident.startsWith("0x") && this.docNormTexts[i].includes(ident)) ex += 14;
        else if (ident.length >= 4 && this.docNormTexts[i].includes(ident)) ex += 4;
      }
      if (ex > 0) { exactScores[i] = ex; exactRank.push([i, ex]); }
    }

    const sortDesc = (a, b) => b[1] - a[1];
    bm25Rank.sort(sortDesc); proxRank.sort(sortDesc); triRank.sort(sortDesc); exactRank.sort(sortDesc);

    const fused = new Map();
    const addPlane = (arr, w) => { for (let r = 0; r < arr.length; r++) fused.set(arr[r][0], (fused.get(arr[r][0]) || 0) + w / (RRF_K + r + 1)); };
    addPlane(bm25Rank, 1.0); addPlane(proxRank, 0.85); addPlane(triRank, 0.72); addPlane(exactRank, 1.25);

    const ranked = [];
    for (const [i, rrf] of fused.entries()) {
      const doc = this.docs[i];
      let score = rrf * 100 + bm25Scores[i] * 0.08 + exactScores[i] * 0.15;
      if (targetPlatform && targetPlatform !== "all" && Array.isArray(doc.platforms) && doc.platforms.includes(targetPlatform)) score *= 1.32;
      ranked.push({ doc, score });
    }
    if (!ranked.length && qLower.length === 0 && filter) for (let i = 0; i < this.N; i++) if (filter(this.docs[i])) ranked.push({ doc: this.docs[i], score: 1 });
    ranked.sort((a, b) => b.score - a.score);
    return ranked.slice(0, limit);
  }
}

export { HybridIndex as BM25Index };

export function packChunksWithinBudget(ranked, maxTokens = 3200) {
  const budget = Math.max(400, Math.min(12000, Number(maxTokens) || 3200));
  const selected = [];
  let usedTokens = 0;
  for (const item of ranked) {
    const t = item.doc.tokens || Math.ceil((item.doc.content || "").length / 3.8);
    if (selected.length > 0 && usedTokens + t > budget) continue;
    selected.push(item);
    usedTokens += t;
    if (usedTokens >= budget * 0.94) break;
  }
  return { selected, usedTokens, budget };
}
