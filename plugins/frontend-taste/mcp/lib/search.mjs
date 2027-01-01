import { tokenize, tokenizeDual, expandQueryTokens, normalizeArabic, hasArabic } from "./nlp.mjs";

export { tokenize, tokenizeDual, expandQueryTokens, normalizeArabic, hasArabic };

const RRF_K = 60;

export function extractTrigrams(text) {
  const norm = normalizeArabic(String(text || "")).toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, " ").trim();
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

export class HybridIndex {
  constructor(docs, fieldConfig) {
    this.docs = docs;
    this.k1 = 1.4;
    this.b = 0.72;
    this.N = docs.length;
    this.exactPostings = new Map();
    this.stemPostings = new Map();
    this.trigramPostings = new Map();
    this.vocabTrigrams = new Map();
    this.prefixPostings = new Map();
    this.docLengths = new Float32Array(this.N);
    this.docTrigramCounts = new Uint16Array(this.N);
    this.docNormTexts = new Array(this.N);
    this.docHeaderTokens = new Array(this.N);
    this.docPrimarySymbols = new Array(this.N);
    this.docSymbols = new Array(this.N);
    this.vocabSet = new Set();

    let totalLen = 0;
    for (let i = 0; i < this.N; i++) {
      const doc = docs[i];
      const exactFreqs = new Map();
      const stemFreqs = new Map();
      let weightedLen = 0;

      for (const { key, weight } of fieldConfig) {
        const val = doc[key];
        if (!val) continue;
        const { exact, stemmed } = tokenizeDual(Array.isArray(val) ? val.join(" ") : String(val));
        weightedLen += exact.length;
        for (let k = 0; k < exact.length; k++) {
          const et = exact[k];
          const st = stemmed[k];
          exactFreqs.set(et, (exactFreqs.get(et) || 0) + weight);
          stemFreqs.set(st, (stemFreqs.get(st) || 0) + weight);
        }
      }

      this.docLengths[i] = Math.max(1, weightedLen);
      totalLen += this.docLengths[i];

      const primaryArr = [];
      if (doc.primarySymbol) primaryArr.push(String(doc.primarySymbol).toLowerCase());
      if (doc.name) primaryArr.push(String(doc.name).toLowerCase());
      if (doc.slug) primaryArr.push(String(doc.slug).toLowerCase());
      this.docPrimarySymbols[i] = new Set(primaryArr);

      const headerStr = normalizeArabic([
        doc.heading || "", doc.title || "", doc.name || "", doc.slug || "", doc.id || "",
        doc.primarySymbol || "",
        ...(Array.isArray(doc.symbols) ? doc.symbols : []),
        ...(Array.isArray(doc.aliases) ? doc.aliases : []),
        ...(Array.isArray(doc.tags) ? doc.tags : []),
        ...(Array.isArray(doc.keywords) ? doc.keywords : [])
      ].join(" ")).toLowerCase();
      this.docNormTexts[i] = headerStr;
      this.docHeaderTokens[i] = tokenize(headerStr);
      this.docSymbols[i] = new Set(
        [
          ...(Array.isArray(doc.symbols) ? doc.symbols : []),
          ...(Array.isArray(doc.aliases) ? doc.aliases : []),
          ...(Array.isArray(doc.tags) ? doc.tags : [])
        ].map((s) => normalizeArabic(String(s)).toLowerCase())
      );

      for (const [term, tf] of exactFreqs.entries()) {
        let list = this.exactPostings.get(term);
        if (!list) this.exactPostings.set(term, (list = []));
        list.push([i, tf]);
        if (term.length >= 4 && term.length <= 28 && !this.vocabSet.has(term)) {
          this.vocabSet.add(term);
          const vGrams = extractTrigrams(term);
          for (const g of vGrams) {
            let vl = this.vocabTrigrams.get(g);
            if (!vl) this.vocabTrigrams.set(g, (vl = []));
            if (vl.length < 400) vl.push(term);
          }
        }
      }

      for (const [term, tf] of stemFreqs.entries()) {
        let list = this.stemPostings.get(term);
        if (!list) this.stemPostings.set(term, (list = []));
        list.push([i, tf]);
      }

      const hPrefixSet = new Set();
      for (const ht of this.docHeaderTokens[i]) {
        if (ht.length >= 4) {
          for (const pLen of [3, 4]) {
            const p = ht.slice(0, pLen);
            if (hPrefixSet.has(p)) continue;
            hPrefixSet.add(p);
            let pl = this.prefixPostings.get(p);
            if (!pl) this.prefixPostings.set(p, (pl = []));
            if (pl.length < 500) pl.push(i);
          }
        }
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
  }

  expandTyposFast(tok) {
    if (tok.length < 4 || hasArabic(tok) || this.exactPostings.has(tok) || this.stemPostings.has(tok)) return [];
    const maxD = tok.length >= 6 ? 2 : 1;
    const tGrams = extractTrigrams(tok);
    if (!tGrams.size) return [];
    const counts = new Map();
    for (const g of tGrams) {
      const vl = this.vocabTrigrams.get(g);
      if (!vl) continue;
      for (let i = 0; i < vl.length; i++) {
        const w = vl[i];
        if (Math.abs(w.length - tok.length) > maxD) continue;
        counts.set(w, (counts.get(w) || 0) + 1);
      }
    }
    const candidates = [];
    for (const [w, hits] of counts.entries()) {
      if (hits >= Math.min(2, tGrams.size)) candidates.push([w, hits]);
    }
    candidates.sort((a, b) => b[1] - a[1]);
    const out = [];
    for (let i = 0; i < Math.min(48, candidates.length); i++) {
      const cand = candidates[i][0];
      const dist = damerauDistance(tok, cand, maxD);
      if (dist <= maxD) out.push([cand, dist === 1 ? 0.78 : 0.55]);
    }
    return out;
  }

  search(query, opts = {}) {
    const {
      filter,
      targetPlatform,
      limit = 12,
      minScore = 0,
      requireBaseHit = false
    } = opts;
    const qStr = normalizeArabic(String(query || "")).trim();
    const qLower = qStr.toLowerCase();
    const { weights: qWeights, termSlots, slotCount, exactBase, stemmedBase } = expandQueryTokens(qStr);
    const baseTokenSet = new Set([...exactBase, ...stemmedBase]);
    const fuzzyAdded = new Set();

    for (const tok of exactBase) {
      for (const [cand, w] of this.expandTyposFast(tok)) {
        if (!qWeights.has(cand)) {
          qWeights.set(cand, w);
          fuzzyAdded.add(cand);
          const origSlots = termSlots.get(tok);
          if (origSlots) termSlots.set(cand, new Set(origSlots));
        }
      }
    }

    const rawIdents = (qStr.match(/(?:--[a-z0-9-]+|@[a-z0-9/_-]+|[A-Za-z_][A-Za-z0-9_.:-]{2,})/g) || []).map((s) => s.toLowerCase());
    const bm25Scores = new Float64Array(this.N);
    const matchedAnyDirect = new Uint8Array(this.N);
    const matchedSlotsByDoc = new Map();

    const addBm25 = (postingsMap, term, qWeight, planeMult, isBaseOrDirect) => {
      const list = postingsMap.get(term);
      if (!list) return;
      const idf = Math.log(1 + (this.N - list.length + 0.5) / (list.length + 0.5));
      const slotsForTerm = termSlots.get(term);
      for (let j = 0; j < list.length; j++) {
        const [docIdx, tf] = list[j];
        const normTf = (tf * (this.k1 + 1)) / (tf + this.k1 * (1 - this.b + this.b * (this.docLengths[docIdx] / this.avgLen)));
        bm25Scores[docIdx] += qWeight * idf * normTf * planeMult;
        if (isBaseOrDirect) {
          matchedAnyDirect[docIdx] = 1;
          if (slotsForTerm) {
            let s = matchedSlotsByDoc.get(docIdx);
            if (!s) matchedSlotsByDoc.set(docIdx, (s = new Set()));
            for (const sl of slotsForTerm) s.add(sl);
          }
        }
      }
    };

    for (const [term, qWeight] of qWeights.entries()) {
      const isDirect = baseTokenSet.has(term) || qWeight >= 0.8 || fuzzyAdded.has(term);
      addBm25(this.exactPostings, term, qWeight, 1.18, isDirect);
      addBm25(this.stemPostings, term, qWeight, 0.82, isDirect);
    }

    const qGrams = extractTrigrams(qStr);
    const triHits = new Uint16Array(this.N);
    for (const g of qGrams) {
      const list = this.trigramPostings.get(g);
      if (list) for (let j = 0; j < list.length; j++) triHits[list[j]]++;
    }

    const prefixHits = new Uint8Array(this.N);
    if (exactBase.length === 1 && exactBase[0].length >= 3 && exactBase[0].length <= 6 && !hasArabic(exactBase[0])) {
      const pKey = exactBase[0].slice(0, Math.min(4, exactBase[0].length));
      const pl = this.prefixPostings.get(pKey);
      if (pl) for (let j = 0; j < pl.length; j++) prefixHits[pl[j]] = 1;
    }

    const exactScores = new Float64Array(this.N);
    const bm25Rank = [], proxRank = [], triRank = [], exactRank = [];

    for (let i = 0; i < this.N; i++) {
      if (filter && !filter(this.docs[i])) continue;
      if (bm25Scores[i] > 0) bm25Rank.push([i, bm25Scores[i]]);

      if (exactBase.length >= 2) {
        const hToks = this.docHeaderTokens[i];
        let prox = 0;
        for (let t = 0; t < exactBase.length - 1; t++) {
          const p1 = hToks.indexOf(exactBase[t]);
          const p2 = p1 >= 0 ? hToks.indexOf(exactBase[t + 1], p1) : -1;
          if (p1 >= 0 && p2 > p1 && p2 - p1 <= 4) prox += 1 / (p2 - p1);
        }
        if (prox > 0) proxRank.push([i, prox]);
      }

      if (qGrams.size > 0 && triHits[i] >= Math.min(3, Math.max(2, Math.floor(qGrams.size * 0.4)))) {
        triRank.push([i, (2 * triHits[i]) / (qGrams.size + Math.max(1, this.docTrigramCounts[i]) * 0.25)]);
      }

      let ex = 0;
      if (qLower.length >= 3 && this.docPrimarySymbols[i].has(qLower)) ex += 26;
      else if (qLower.length >= 3 && this.docNormTexts[i].includes(qLower)) ex += 12;

      for (const ident of rawIdents) {
        if (this.docPrimarySymbols[i].has(ident)) ex += 22;
        else if (this.docSymbols[i].has(ident)) ex += 9;
        else if (ident.length >= 4 && this.docNormTexts[i].includes(ident)) ex += 3.5;
      }
      if (prefixHits[i]) ex += 2.5;
      if (ex > 0) {
        exactScores[i] = ex;
        exactRank.push([i, ex]);
      }
    }

    const sortDesc = (a, b) => b[1] - a[1];
    bm25Rank.sort(sortDesc);
    proxRank.sort(sortDesc);
    triRank.sort(sortDesc);
    exactRank.sort(sortDesc);

    const fused = new Map();
    const signalsMap = new Map();
    const addPlane = (arr, w, planeName) => {
      for (let r = 0; r < arr.length; r++) {
        const idx = arr[r][0];
        fused.set(idx, (fused.get(idx) || 0) + w / (RRF_K + r + 1));
        let sigs = signalsMap.get(idx);
        if (!sigs) signalsMap.set(idx, (sigs = []));
        sigs.push(planeName);
      }
    };
    addPlane(bm25Rank, 1.0, "bm25");
    addPlane(proxRank, 0.85, "proximity");
    addPlane(triRank, 0.65, "trigram");
    addPlane(exactRank, 1.35, "exact-symbol");

    const effectiveSlots = Math.max(1, slotCount);
    const requireCoverage = requireBaseHit && effectiveSlots >= 2;
    const ranked = [];

    for (const [i, rrf] of fused.entries()) {
      const doc = this.docs[i];
      const signals = signalsMap.get(i) || [];
      const slotsHit = matchedSlotsByDoc.get(i)?.size || 0;
      if (requireBaseHit && !matchedAnyDirect[i] && exactScores[i] < 9) continue;
      if (requireCoverage && slotsHit < Math.min(2, effectiveSlots) && exactScores[i] < 12) continue;

      const consensusMult = signals.length >= 3 ? 1.14 : 1.0;
      const baseCoverage = Math.min(1, slotsHit / effectiveSlots);
      let score = (rrf * 100 + bm25Scores[i] * 0.09 + exactScores[i] * 0.18 + baseCoverage * 2.2) * consensusMult;

      if (targetPlatform && targetPlatform !== "all" && Array.isArray(doc.platforms) && doc.platforms.includes(targetPlatform)) {
        score *= 1.32;
      }
      if (minScore > 0 && score < minScore) continue;
      ranked.push({ doc, score, signals, bm25: bm25Scores[i], exact: exactScores[i], coverage: +baseCoverage.toFixed(2) });
    }

    if (!ranked.length && qLower.length === 0 && filter) {
      for (let i = 0; i < this.N; i++) {
        if (filter(this.docs[i])) ranked.push({ doc: this.docs[i], score: 1, signals: ["filter"], bm25: 0, exact: 0, coverage: 1 });
      }
    }

    ranked.sort((a, b) => b.score - a.score);
    return ranked.slice(0, limit);
  }
}

export function packChunksWithinBudget(ranked, maxTokens = 3200) {
  const budget = Math.max(400, Math.min(16000, Number(maxTokens) || 3200));
  const selected = [];
  const seenSets = [];
  let usedTokens = 0;

  for (const item of ranked) {
    const content = item.doc.content || "";
    const tokSet = new Set(tokenize(content).slice(0, 120));
    let isDup = false;
    if (tokSet.size >= 12) {
      for (const prev of seenSets) {
        let inter = 0;
        for (const t of tokSet) if (prev.has(t)) inter++;
        const union = tokSet.size + prev.size - inter;
        if (union > 0 && inter / union >= 0.84) {
          isDup = true;
          break;
        }
      }
    }
    if (isDup) continue;

    const t = item.doc.tokens || Math.ceil(content.length / 3.8);
    if (selected.length > 0 && usedTokens + t > budget) continue;
    selected.push(item);
    seenSets.push(tokSet);
    usedTokens += t;
    if (usedTokens >= budget * 0.94) break;
  }
  return { selected, usedTokens, budget };
}

export function mmrRerank(items, { lambda = 0.7, limit = 12, simFn } = {}) {
  if (!Array.isArray(items) || items.length <= 1 || !simFn) return (items || []).slice(0, limit);
  const k = Math.min(items.length, Math.max(1, limit));
  const maxScore = Math.max(1e-6, ...items.map((x) => Number(x.score) || 0));
  const pool = items.map((item) => ({ item, rel: (Number(item.score) || 0) / maxScore }));
  pool.sort((a, b) => b.rel - a.rel);

  const selected = [pool.shift()];
  while (selected.length < k && pool.length > 0) {
    let bestIdx = 0;
    let bestMmr = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const cand = pool[i];
      let maxSim = 0;
      for (let j = 0; j < selected.length; j++) {
        const s = simFn(cand.item, selected[j].item);
        if (s > maxSim) maxSim = s;
      }
      const mmr = lambda * cand.rel - (1 - lambda) * maxSim;
      if (mmr > bestMmr) {
        bestMmr = mmr;
        bestIdx = i;
      }
    }
    selected.push(pool.splice(bestIdx, 1)[0]);
  }
  return selected.map((s) => s.item);
}
