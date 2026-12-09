const INKS = [
  { id: "cobalt", name: "Cobalt Blue", from: "oklch(0.68 0.14 252)", to: "oklch(0.42 0.21 260)" },
  { id: "obsidian", name: "Obsidian Ink", from: "oklch(0.36 0.02 255)", to: "oklch(0.16 0.02 255)" },
  { id: "crimson", name: "Sealing Crimson", from: "oklch(0.62 0.18 24)", to: "oklch(0.42 0.22 20)" },
];

const WU = 26;
const RL = 300;
const CT = 74;
const M0 = -31;

let fontPromise = null;
function loadFont() {
  if (!fontPromise) fontPromise = fetch("assets/cursive-glyphs.json").then((r) => r.json());
  return fontPromise;
}

function r1(n) { return Math.round(n * 10) / 10; }

function buildStroke(pts) {
  if (pts.length < 2) return { d: "", pts: [], acc: [0], len: 0 };
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  const flat = [pts[0][0], pts[0][1]];
  const acc = [0];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${r1(c1x)} ${r1(c1y)} ${r1(c2x)} ${r1(c2y)} ${r1(p2[0])} ${r1(p2[1])}`;
    const steps = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 12));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const mt = 1 - t;
      const x = mt * mt * mt * p1[0] + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * p2[0];
      const y = mt * mt * mt * p1[1] + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * p2[1];
      total += Math.hypot(x - flat[flat.length - 2], y - flat[flat.length - 1]);
      flat.push(x, y);
      acc.push(total);
    }
  }
  return { d, pts: flat, acc, len: total };
}

function layoutWord(word, font) {
  const main = [];
  const dots = [];
  let cursor = 0;
  let lastPt = null;
  for (const ch of String(word || "Kova Atelier").normalize("NFD").replace(/[\u0300-\u036f]/g, "")) {
    if (ch === " ") { lastPt = null; cursor += font.advSpace; continue; }
    const g = font.glyphs[ch] || font.glyphs[ch.toLowerCase()];
    if (!g) { lastPt = null; cursor += font.advSpace * 0.7; continue; }
    const strokes = g[1].split("|").map((seg) => {
      const nums = seg.trim().split(/\s+/).map(Number);
      const pts = [];
      for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i] + cursor, font.baseline - nums[i + 1]]);
      return pts;
    }).filter((p) => p.length > 1);
    strokes.forEach((pts, idx) => {
      const prev = main[main.length - 1];
      if (lastPt && prev && Math.hypot(pts[0][0] - lastPt[0], pts[0][1] - lastPt[1]) < font.joinDist) {
        prev.push(...pts.slice(1));
        lastPt = pts[pts.length - 1];
        return;
      }
      const avgY = pts.reduce((a, b) => a + b[1], 0) / pts.length;
      if (idx > 0 && pts.length <= 4 && avgY < font.baseline - 260) { dots.push(pts); return; }
      main.push(pts);
      lastPt = pts[pts.length - 1];
    });
    cursor += g[0];
  }
  const built = [...main, ...dots].map(buildStroke).filter((s) => s.len > 0);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  built.forEach((s) => {
    for (let i = 0; i < s.pts.length; i += 2) {
      minX = Math.min(minX, s.pts[i]); minY = Math.min(minY, s.pts[i + 1]);
      maxX = Math.max(maxX, s.pts[i]); maxY = Math.max(maxY, s.pts[i + 1]);
    }
  });
  return { strokes: built, box: built.length ? { x: minX, y: minY, w: maxX - minX, h: maxY - minY } : { x: 0, y: 0, w: 1200, h: 500 } };
}

function pointAt(stroke, dist) {
  const { acc, pts } = stroke;
  if (dist <= 0) return [pts[0], pts[1]];
  if (dist >= stroke.len) return [pts[pts.length - 2], pts[pts.length - 1]];
  let lo = 0, hi = acc.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (acc[mid] < dist) lo = mid; else hi = mid;
  }
  const u = (dist - acc[lo]) / (acc[hi] - acc[lo] || 1);
  return [pts[lo * 2] + (pts[hi * 2] - pts[lo * 2]) * u, pts[lo * 2 + 1] + (pts[hi * 2 + 1] - pts[lo * 2 + 1]) * u];
}

export function mountPenStudio(root) {
  let ink = INKS[0];
  let word = "Kova Atelier";
  let marksDrawn = true;
  let penRaf = 0;
  let visible = true;
  let fontData = null;

  root.innerHTML = `
    <div class="st-card-head">
      <div>
        <h3 class="st-card-title">Cursive Fountain Pen &amp; Ink Studio</h3>
        <p class="st-card-meta">94 real calligraphy strokes · Tapered barrel + lift cast shadow</p>
      </div>
      <div style="display:flex;gap:.4rem;align-items:center;">
        <label class="sr-only" for="pen-word-in">Signature text</label>
        <input id="pen-word-in" class="pen-word-input" value="Kova Atelier" maxlength="16" />
        <button type="button" id="pen-replay-btn" class="st-chip" aria-pressed="true">Sign again</button>
      </div>
    </div>
    <div class="pen-pad">
      <svg id="pen-svg" class="pen-svg" viewBox="-120 0 2800 1050" aria-label="Calligraphy fountain pen signature"></svg>
      <div class="pen-bar">
        <div class="ink-swatches" role="group" aria-label="Select ink shade">
          ${INKS.map((i, idx) => `<button type="button" class="ink-btn" data-ink="${i.id}" aria-label="${i.name}" aria-pressed="${idx === 0 ? "true" : "false"}" style="background:${i.to}"></button>`).join("")}
        </div>
        <button type="button" id="at-toggle-btn" class="st-chip" aria-pressed="true">Toggle Pen Marks</button>
      </div>
    </div>
    <div class="at-excerpt" id="at-excerpt" data-drawn="true">
      Authentic editorial print pairs <span class="at-word">cotton rag paper<svg class="at-mark" viewBox="0 0 120 26" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 14 Q 60 6 118 15" stroke="oklch(0.88 0.14 95 / 0.55)" stroke-width="14" stroke-linecap="butt"/></svg></span> with a balanced <span class="at-word">14K gold nib<svg class="at-mark" viewBox="0 0 110 30" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M4 15 C 10 2, 100 2, 106 15 C 108 28, 10 28, 6 15" stroke="oklch(0.55 0.21 24)" stroke-width="2.2" stroke-linecap="round"/></svg></span> and fluid <span class="at-word">archival cobalt<svg class="at-mark" viewBox="0 0 120 26" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 24 Q 60 21 118 24" stroke="oklch(0.5 0.2 258)" stroke-width="2.2" stroke-linecap="round"/></svg></span> ink.
    </div>
  `;

  const svg = root.querySelector("#pen-svg");
  const wordIn = root.querySelector("#pen-word-in");
  const excerpt = root.querySelector("#at-excerpt");
  const toggleMarksBtn = root.querySelector("#at-toggle-btn");

  function renderAndSign() {
    if (!fontData) return;
    window.cancelAnimationFrame(penRaf);
    const { strokes, box } = layoutWord(word, fontData);
    const padX = 160, padY = 160;
    const vx = box.x - padX, vy = box.y - padY, vw = Math.max(900, box.w + padX * 2 + 280), vh = Math.max(680, box.h + padY * 2);
    svg.setAttribute("viewBox", `${r1(vx)} ${r1(vy)} ${r1(vw)} ${r1(vh)}`);
    const base = fontData.baseline;
    svg.innerHTML = `
      <defs>
        <linearGradient id="spf-ink" x1="${vx}" y1="0" x2="${vx + vw}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${ink.from}"/><stop offset="1" stop-color="${ink.to}"/></linearGradient>
        <linearGradient id="spf-body" x1="0" y1="${-CT}" x2="0" y2="${CT}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0.99 0.002 90)"/><stop offset="0.34" stop-color="oklch(0.95 0.004 90)"/><stop offset="0.82" stop-color="oklch(0.81 0.006 90)"/><stop offset="1" stop-color="oklch(0.68 0.008 90)"/></linearGradient>
        <linearGradient id="spf-nib" x1="0" y1="-9" x2="0" y2="9" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0.64 0.01 90)"/><stop offset="0.35" stop-color="oklch(0.88 0.01 90)"/><stop offset="1" stop-color="oklch(0.46 0.01 90)"/></linearGradient>
        <linearGradient id="spf-fade" x1="0" y1="0" x2="2200" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0 0 0)" stop-opacity="0.24"/><stop offset="0.4" stop-color="oklch(0 0 0)" stop-opacity="0.12"/><stop offset="1" stop-color="oklch(0 0 0)" stop-opacity="0"/></linearGradient>
        <filter id="spf-wet" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.2"/></filter>
        <filter id="spf-sh" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="28"/></filter>
      </defs>
      <g opacity="0.52">
        <line x1="${r1(box.x - 40)}" y1="${base + 50}" x2="${r1(box.x + box.w + 60)}" y2="${base + 50}" stroke="oklch(0.45 0.01 255)" stroke-opacity="0.45" stroke-width="5" stroke-dasharray="4 22" stroke-linecap="round"/>
        <path d="M${r1(box.x - 36)} ${base - 18}l44 44m0 -44l-44 44" stroke="oklch(0.45 0.01 255)" stroke-opacity="0.7" stroke-width="8" stroke-linecap="round" fill="none"/>
      </g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#spf-wet)" opacity="0.24" stroke="url(#spf-ink)" stroke-width="40">
        ${strokes.map((s, i) => `<path id="sp-w-${i}" d="${s.d}" pathLength="1000" stroke-dasharray="1000 1000" stroke-dashoffset="1000"/>`).join("")}
      </g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="url(#spf-ink)" stroke-width="24">
        ${strokes.map((s, i) => `<path id="sp-m-${i}" d="${s.d}" pathLength="1000" stroke-dasharray="1000 1000" stroke-dashoffset="1000"/>`).join("")}
      </g>
      <g id="sp-shadow" pointer-events="none"><path d="M0 0L2200 ${-CT * 1.4}L2200 ${CT * 2.8}Z" fill="url(#spf-fade)" filter="url(#spf-sh)"/></g>
      <g id="sp-pen" pointer-events="none">
        <rect x="${RL - 2}" y="${-CT}" width="2600" height="${CT * 2}" fill="url(#spf-body)"/>
        <rect x="${RL}" y="${-CT * 0.62}" width="2600" height="${CT * 0.16}" rx="${CT * 0.08}" fill="oklch(1 0 0)" opacity="0.88"/>
        <path d="M${WU} -10C${RL * 0.45} ${-CT * 0.62} ${RL * 0.78} ${-CT * 0.98} ${RL} ${-CT}L${RL} ${CT}C${RL * 0.78} ${CT * 0.98} ${RL * 0.45} ${CT * 0.62} ${WU} 10Z" fill="url(#spf-body)"/>
        <path d="M0 0Q6 -8 ${WU} -10L${WU} 10Q6 8 0 0Z" fill="url(#spf-nib)"/>
      </g>
    `;

    const totalLen = strokes.reduce((acc, s) => acc + s.len, 0) || 1;
    const penEl = svg.querySelector("#sp-pen");
    const shEl = svg.querySelector("#sp-shadow");
    const mPaths = strokes.map((_, i) => svg.querySelector(`#sp-m-${i}`));
    const wPaths = strokes.map((_, i) => svg.querySelector(`#sp-w-${i}`));

    const setProgress = (p) => {
      let rem = p * totalLen;
      let tip = [box.x + box.w + 90, box.y + box.h * 0.35];
      let lift = p >= 1 ? 0.55 : 0;
      for (let i = 0; i < strokes.length; i++) {
        const s = strokes[i];
        const frac = Math.max(0, Math.min(1, rem / s.len));
        const off = String(r1(1000 * (1 - frac)));
        mPaths[i].style.strokeDashoffset = off;
        wPaths[i].style.strokeDashoffset = off;
        if (rem >= 0 && rem <= s.len) tip = pointAt(s, rem);
        rem -= s.len;
      }
      const dl = lift * 90;
      penEl.setAttribute("transform", `translate(${r1(tip[0])} ${r1(tip[1])}) rotate(${M0}) scale(${(1 + lift * 0.035).toFixed(3)})`);
      shEl.setAttribute("transform", `translate(${r1(tip[0] + dl * 0.62)} ${r1(tip[1] + dl * 0.95)}) rotate(${M0 + 44})`);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setProgress(1); return; }
    const t0 = performance.now();
    const draw = (now) => {
      penRaf = 0;
      if (document.hidden || !visible) return;
      const t = Math.min(1, (now - t0) / 1600);
      setProgress(t);
      if (t < 1) penRaf = window.requestAnimationFrame(draw);
    };
    if (visible) penRaf = window.requestAnimationFrame(draw);
    else setProgress(1);
  }

  let hasTriggeredInView = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
      if (!visible) window.cancelAnimationFrame(penRaf);
      else if (!hasTriggeredInView && fontData) {
        hasTriggeredInView = true;
        renderAndSign();
      }
    }, { threshold: 0.15 }).observe(root);
  }

  root.querySelectorAll(".ink-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      ink = INKS.find((i) => i.id === btn.dataset.ink) || ink;
      root.querySelectorAll(".ink-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      renderAndSign();
    });
  });
  root.querySelector("#pen-replay-btn").addEventListener("click", renderAndSign);
  wordIn.addEventListener("change", () => { word = wordIn.value.trim() || "Kova Atelier"; renderAndSign(); });
  toggleMarksBtn.addEventListener("click", () => {
    marksDrawn = !marksDrawn;
    excerpt.dataset.drawn = String(marksDrawn);
    toggleMarksBtn.setAttribute("aria-pressed", String(marksDrawn));
  });

  loadFont().then((f) => { fontData = f; renderAndSign(); });
}
