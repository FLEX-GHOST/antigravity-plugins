import { isScrolling, onScrollEnd } from "./scroll-guard.js";

const RECIPES = {
  aurora: { style: "streak", colors: ["#f4efe9", "#e9c2b8", "#c2433f", "#2a1e2a", "#22395e", "#6f97c2", "#e5edf4"], scale: 0.7, warp: 1.4, angle: -0.62, gloss: 0.18, veins: 0 },
  ember: { style: "marble", colors: ["#07090c", "#16252c", "#3d5f68", "#1a1416", "#a3201a", "#ef4a2b", "#ff8a5c"], scale: 0.62, warp: 3.2, angle: -0.5, gloss: 0.55, veins: 0.6 },
  dusk: { style: "marble", colors: ["#120c18", "#3e2850", "#8f6c9c", "#2b1a24", "#b3502f", "#eab08a", "#fbe7d2"], scale: 0.75, warp: 3.6, angle: 0.8, gloss: 0.5, veins: 0.5 },
  verdant: { style: "marble", colors: ["#070b08", "#173024", "#4f7a5a", "#141812", "#a7843a", "#e9cf87", "#fbf3d6"], scale: 0.7, warp: 3.4, angle: 2.1, gloss: 0.5, veins: 0.5 },
};

function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 1831565813) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFbm(seed) {
  const r = rng(seed);
  const perm = new Uint8Array(512);
  const grad = new Float32Array(512);
  const arr = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  for (let i = 0; i < 512; i += 1) perm[i] = arr[i & 255];
  for (let i = 0; i < 256; i += 1) {
    const a = r() * Math.PI * 2;
    grad[i * 2] = Math.cos(a);
    grad[i * 2 + 1] = Math.sin(a);
  }
  const noise = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const X = xi & 255;
    const Y = yi & 255;
    const aa = perm[X + perm[Y]] * 2;
    const ba = perm[X + 1 + perm[Y]] * 2;
    const ab = perm[X + perm[Y + 1]] * 2;
    const bb = perm[X + 1 + perm[Y + 1]] * 2;
    const g00 = grad[aa] * xf + grad[aa + 1] * yf;
    const g10 = grad[ba] * (xf - 1) + grad[ba + 1] * yf;
    const g01 = grad[ab] * xf + grad[ab + 1] * (yf - 1);
    const g11 = grad[bb] * (xf - 1) + grad[bb + 1] * (yf - 1);
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    return g00 + u * (g10 - g00) + v * (g01 - g00 + u * (g11 - g01 - g10 + g00));
  };
  return (x, y, oct) => {
    let sum = 0;
    let amp = 0.5;
    for (let i = 0; i < oct; i += 1) {
      sum += amp * noise(x, y);
      const nx = 1.6 * x + 1.2 * y + 7.1;
      y = -1.2 * x + 1.6 * y + 3.3;
      x = nx;
      amp *= 0.5;
    }
    return sum;
  };
}

function quantBounds(vals) {
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < vals.length; i += 1) {
    if (vals[i] < minV) minV = vals[i];
    if (vals[i] > maxV) maxV = vals[i];
  }
  const span = maxV - minV || 1;
  const hist = new Uint32Array(256);
  const scale = 255 / span;
  for (let i = 0; i < vals.length; i += 1) {
    hist[Math.min(255, Math.floor((vals[i] - minV) * scale))] += 1;
  }
  const loNeed = vals.length * 0.03;
  const hiNeed = vals.length * 0.97;
  let acc = 0;
  let loBin = 0;
  let hiBin = 255;
  for (let b = 0; b < 256; b += 1) {
    acc += hist[b];
    if (acc >= loNeed && loBin === 0) loBin = b;
    if (acc >= hiNeed) { hiBin = b; break; }
  }
  const lo = minV + (loBin / 255) * span;
  const hi = minV + (hiBin / 255) * span;
  return { lo, inv: 1 / (hi - lo || 1) };
}

const cache = new Map();
const queue = [];
let queueArmed = false;
let queueRaf = 0;

export function paintFbmImage(img, key, seed, w, h, clipD = null, scrim = false) {
  const recipe = RECIPES[key] || RECIPES.aurora;
  const cacheKey = `${key}:${seed}:${w}:${h}:${clipD ? 1 : 0}:${scrim ? 1 : 0}`;
  if (cache.has(cacheKey)) {
    img.src = cache.get(cacheKey);
    return;
  }

  const gw = Math.round(w * 0.36);
  const gh = Math.round(h * 0.36);
  const stops = recipe.colors.map((c, i) => ({ t: i / (recipe.colors.length - 1), c: hexToRgb(c) }));
  const fbm = makeFbm(seed * 977 + 13);
  const r = rng(seed + 1);
  const ox = r() * 40;
  const oy = r() * 40;
  const ang = recipe.angle + (r() - 0.5) * 0.4;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const minD = Math.min(gw, gh);
  const vals = new Float32Array(gw * gh);
  const ridge = new Float32Array(gw * gh);
  const streak = recipe.style === "streak";

  for (let y = 0; y < gh; y += 1) {
    for (let x = 0; x < gw; x += 1) {
      const nx = (x - gw / 2) / minD;
      const ny = (y - gh / 2) / minD;
      let px = (nx * ca - ny * sa) * recipe.scale;
      let py = (nx * sa + ny * ca) * recipe.scale;
      if (streak) { px *= 0.16; py *= 2.1; }
      px += ox;
      py += oy;
      const qx = fbm(px, py, 3);
      const qy = fbm(px + 5.2, py + 1.3, 3);
      const rx = fbm(px + recipe.warp * qx + 1.7, py + recipe.warp * qy + 9.2, 3);
      const ry = fbm(px + recipe.warp * qx + 8.3, py + recipe.warp * qy + 2.8, 3);
      vals[y * gw + x] = fbm(px + recipe.warp * rx, py + recipe.warp * ry, 4);
      ridge[y * gw + x] = Math.hypot(qx, qy);
    }
  }

  const { lo, inv } = quantBounds(vals);
  const pix = new Uint8ClampedArray(gw * gh * 4);
  for (let y = 0; y < gh; y += 1) {
    for (let x = 0; x < gw; x += 1) {
      const idx = y * gw + x;
      const t = Math.max(0, Math.min(1, (vals[idx] - lo) * inv));
      let sIdx = 1;
      while (sIdx < stops.length - 1 && stops[sIdx].t < t) sIdx += 1;
      const a = stops[sIdx - 1];
      const b = stops[sIdx];
      let f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1)));
      f = f * f * (3 - 2 * f);
      const gx = (vals[x < gw - 1 ? idx + 1 : idx] - vals[x > 0 ? idx - 1 : idx]) * inv * minD * 0.015;
      const gy = (vals[y < gh - 1 ? idx + gw : idx] - vals[y > 0 ? idx - gw : idx]) * inv * minD * 0.015;
      const ndl = (-gx * -0.55 - gy * -0.65 + 0.52) / Math.hypot(gx, gy, 1);
      const spec = Math.pow(Math.max(0, ndl), 20) * recipe.gloss * 255;
      const vein = recipe.veins * Math.max(0, 1 - Math.abs(ridge[idx] - 0.42) * 14) * 0.55;
      const shade = (0.84 + 0.24 * ndl) * (1 - vein);
      pix[idx * 4] = Math.min(255, (a.c[0] + (b.c[0] - a.c[0]) * f) * shade + spec);
      pix[idx * 4 + 1] = Math.min(255, (a.c[1] + (b.c[1] - a.c[1]) * f) * shade + spec);
      pix[idx * 4 + 2] = Math.min(255, (a.c[2] + (b.c[2] - a.c[2]) * f) * shade + spec);
      pix[idx * 4 + 3] = 255;
    }
  }

  const raw = document.createElement("canvas");
  raw.width = gw;
  raw.height = gh;
  const rctx = raw.getContext("2d");
  rctx?.putImageData(new ImageData(pix, gw, gh), 0, 0);

  let out = raw;
  if (clipD) {
    out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const octx = out.getContext("2d");
    if (octx) {
      const path = new Path2D(clipD);
      octx.save();
      octx.clip(path);
      octx.drawImage(raw, 0, 0, w, h);
      const sheen = octx.createLinearGradient(0, 0, 0, h * 0.28);
      sheen.addColorStop(0, "rgba(255,255,255,0.24)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      octx.fillStyle = sheen;
      octx.fillRect(0, 0, w, h * 0.28);
      octx.restore();
      octx.strokeStyle = "rgba(255,255,255,0.48)";
      octx.lineWidth = 1.2;
      octx.stroke(path);
    }
  } else if (scrim && rctx) {
    const grd = rctx.createLinearGradient(0, 0, 0, gh * 0.42);
    grd.addColorStop(0, "rgba(0,0,0,0.46)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    rctx.fillStyle = grd;
    rctx.fillRect(0, 0, gw, gh * 0.42);
  }
  const url = out.toDataURL("image/png");
  cache.set(cacheKey, url);
  img.src = url;
}

function drainQueue() {
  queueRaf = 0;
  if (document.hidden || !queueArmed || !queue.length || isScrolling()) return;
  const start = performance.now();
  while (queue.length && performance.now() - start < 5.5) {
    const job = queue.shift();
    if (job.img.isConnected) paintFbmImage(job.img, job.key, job.seed, job.w, job.h, job.clipD, job.scrim);
    if (isScrolling()) break;
  }
  if (queue.length && !document.hidden && !isScrolling()) queueRaf = requestAnimationFrame(drainQueue);
}

onScrollEnd(() => { if (queueArmed && queue.length && !queueRaf && !document.hidden) queueRaf = requestAnimationFrame(drainQueue); });

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && queueArmed && queue.length && !queueRaf && !isScrolling()) queueRaf = requestAnimationFrame(drainQueue);
});

export function scheduleFbmPaint(img, key, seed, w, h, clipD = null, scrim = false) {
  const cacheKey = `${key}:${seed}:${w}:${h}:${clipD ? 1 : 0}:${scrim ? 1 : 0}`;
  if (cache.has(cacheKey)) { img.src = cache.get(cacheKey); return; }
  queue.push({ img, key, seed, w, h, clipD, scrim });
  if (queueArmed && !queueRaf) queueRaf = requestAnimationFrame(drainQueue);
}

export function armFbmQueue() {
  if (queueArmed) return;
  queueArmed = true;
  if (queue.length && !queueRaf) queueRaf = requestAnimationFrame(drainQueue);
}
