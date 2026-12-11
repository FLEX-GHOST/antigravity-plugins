export const MORPH_SHAPES = [
  { name: "Star", d: "M 50 10 L 61 36 L 89 38 L 67 57 L 74 86 L 50 70 L 26 86 L 33 57 L 11 38 L 39 36 Z" },
  { name: "Gem", d: "M 50 10 L 82 28 L 88 50 L 72 82 L 50 90 L 28 82 L 12 50 L 18 28 L 34 14 L 42 12 Z" },
  { name: "Shield", d: "M 50 10 L 82 22 L 82 52 L 74 70 L 50 88 L 26 70 L 18 52 L 18 22 L 34 16 L 42 13 Z" },
];

const parsePts = (d) => d.replace(/[MLZ]/g, " ").trim().split(/\s+/).map(Number);
const buildD = (n) => `M ${n[0].toFixed(1)} ${n[1].toFixed(1)}${n.slice(2).reduce((s, v, i) => (i % 2 ? `${s} ${v.toFixed(1)}` : `${s} L ${v.toFixed(1)}`), "")} Z`;
const setStops = (g, pts) => { pts.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const ln = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };

export function mountMorphController(root) {
  const path = root.querySelector("#ul-morph-path");
  let idx = 0;
  let raf = 0;
  root.querySelectorAll("[data-morph-idx]").forEach((btn) => btn.addEventListener("click", () => {
    const next = Number(btn.dataset.morphIdx);
    if (next === idx || !path) return;
    if (raf) cancelAnimationFrame(raf);
    const from = parsePts(path.getAttribute("d"));
    const to = parsePts(MORPH_SHAPES[next].d);
    idx = next;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 420);
      const e = 1 - Math.pow(1 - p, 3);
      path.setAttribute("d", buildD(from.map((v, i) => v + (to[i] - v) * e)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }));
}

function drawHand(ctx, ang, len, tail, w, bloom, shadow) {
  ctx.save();
  ctx.rotate(ang);
  if (shadow) {
    ctx.save();
    ctx.translate(2.4, 3.2);
    ctx.beginPath();
    ctx.moveTo(0, -len); ctx.lineTo(w, 0); ctx.lineTo(0, tail); ctx.lineTo(-w, 0);
    ctx.closePath();
    ctx.fillStyle = "oklch(0 0 0 / 0.34)";
    ctx.fill();
    ctx.restore();
  }
  for (const [hx, col] of [[-w, bloom ? "oklch(0.96 0.01 84)" : "oklch(0.84 0.015 250)"], [w, "oklch(0.54 0.02 252)"]]) {
    ctx.beginPath();
    ctx.moveTo(0, -len); ctx.lineTo(0, tail); ctx.lineTo(hx, 0);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

function drawWatchFrame(ctx, S, fx, ang) {
  const cx = S * 0.48, cy = S * 0.5, bzR = S * 0.37, dR = S * 0.305;
  ctx.clearRect(0, 0, S, S);

  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.translate(cx, cy + sgn * S * 0.31);
    ctx.fillStyle = setStops(ctx.createLinearGradient(-bzR * 0.52, 0, bzR * 0.52, 0), [[0, "oklch(0.32 0.02 250)"], [0.28, "oklch(0.68 0.02 250)"], [0.52, "oklch(0.26 0.02 250)"], [0.76, "oklch(0.74 0.02 250)"], [1, "oklch(0.28 0.02 250)"]]);
    ctx.beginPath();
    ctx.moveTo(-bzR * 0.54, -sgn * 14); ctx.lineTo(-bzR * 0.38, sgn * 24);
    ctx.lineTo(bzR * 0.38, sgn * 24); ctx.lineTo(bzR * 0.54, -sgn * 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "oklch(0.88 0.02 84 / 0.22)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(cx + bzR - 2, cy);
  ctx.fillStyle = setStops(ctx.createLinearGradient(0, -10, 0, 10), [[0, "oklch(0.8 0.025 84)"], [0.5, "oklch(0.45 0.02 252)"], [1, "oklch(0.25 0.02 252)"]]);
  ctx.beginPath(); ctx.roundRect(0, -10, 13, 20, 3); ctx.fill();
  ctx.strokeStyle = "oklch(0.92 0.02 84 / 0.45)";
  for (let y = -6; y <= 6; y += 3) ln(ctx, 4, y, 11, y);
  ctx.restore();

  const hi = fx.anisotropy ? 0.88 : 0.62;
  ctx.beginPath(); ctx.arc(cx, cy, bzR, 0, Math.PI * 2);
  ctx.fillStyle = setStops(ctx.createConicGradient(fx.anisotropy ? ang : -0.6, cx, cy), [[0, "oklch(0.42 0.02 250)"], [0.14, `oklch(${hi} 0.02 84)`], [0.32, "oklch(0.28 0.02 250)"], [0.52, "oklch(0.46 0.02 250)"], [0.66, `oklch(${hi - 0.04} 0.02 84)`], [0.85, "oklch(0.24 0.02 250)"], [1, "oklch(0.42 0.02 250)"]]);
  ctx.fill();
  ctx.strokeStyle = "oklch(0.92 0.02 84 / 0.48)"; ctx.lineWidth = 1.1; ctx.stroke();

  ctx.beginPath(); ctx.arc(cx, cy, dR + 4, 0, Math.PI * 2);
  ctx.fillStyle = "oklch(0.11 0.015 252)"; ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, dR, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = "oklch(0.17 0.025 252)";
  ctx.fillRect(cx - dR, cy - dR, dR * 2, dR * 2);
  if (fx.anisotropy) {
    ctx.fillStyle = setStops(ctx.createConicGradient(ang - 0.35, cx, cy), [[0, "oklch(0.24 0.04 252 / 0.7)"], [0.12, "oklch(0.56 0.06 238 / 0.42)"], [0.26, "oklch(0.14 0.02 254 / 0.72)"], [0.5, "oklch(0.22 0.03 252 / 0.65)"], [0.62, "oklch(0.54 0.06 238 / 0.38)"], [0.78, "oklch(0.13 0.02 254 / 0.74)"], [1, "oklch(0.24 0.04 252 / 0.7)"]]);
    ctx.fillRect(cx - dR, cy - dR, dR * 2, dR * 2);
  }
  if (fx.shadow) {
    ctx.fillStyle = setStops(ctx.createRadialGradient(cx, cy, dR * 0.72, cx, cy, dR), [[0, "oklch(0 0 0 / 0)"], [1, "oklch(0 0 0 / 0.54)"]]);
    ctx.fillRect(cx - dR, cy - dR, dR * 2, dR * 2);
  }

  for (let i = 0; i < 60; i += 1) {
    const major = i % 5 === 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / 60) * Math.PI * 2);
    ctx.strokeStyle = major ? "oklch(0.88 0.03 82 / 0.75)" : "oklch(0.75 0.015 250 / 0.32)";
    ctx.lineWidth = major ? 1.2 : 0.7;
    ln(ctx, 0, -dR + 2.5, 0, -dR + (major ? 6 : 4.2));
    if (major) {
      ctx.fillStyle = "oklch(0.92 0.03 84)";
      ctx.fillRect(i === 0 ? -2.4 : -1.5, -dR + 8, i === 0 ? 1.8 : 3, 10.5);
      if (i === 0) ctx.fillRect(0.6, -dR + 8, 1.8, 10.5);
      if (fx.bloom) {
        ctx.fillStyle = "oklch(0.98 0.02 82 / 0.55)";
        ctx.fillRect(i === 0 ? -2.2 : -1.2, -dR + 8, 1.2, 4);
      }
    }
    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "oklch(0.84 0.03 82 / 0.72)";
  ctx.font = "600 6.8px 'JetBrains Mono', monospace";
  ctx.fillText("CHRONO · CAL. 324", cx, cy - dR * 0.34);
  ctx.fillStyle = "oklch(0.72 0.02 250 / 0.58)";
  ctx.font = "500 5.6px 'JetBrains Mono', monospace";
  ctx.fillText("28,800 VPH", cx, cy + dR * 0.42);

  const now = new Date(), ms = Math.floor(now.getMilliseconds() / 125) * 125;
  ctx.save();
  ctx.translate(cx, cy);
  drawHand(ctx, (((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2, dR * 0.56, 8, 4.4, fx.bloom, fx.shadow);
  drawHand(ctx, ((now.getMinutes() + now.getSeconds() / 60) / 60) * Math.PI * 2, dR * 0.82, 10, 3.6, fx.bloom, fx.shadow);
  ctx.save();
  ctx.rotate(((now.getSeconds() + ms / 1000) / 60) * Math.PI * 2);
  if (fx.shadow) { ctx.strokeStyle = "oklch(0 0 0 / 0.34)"; ctx.lineWidth = 1.4; ln(ctx, 2.4, 17, 2.4, -dR * 0.86); }
  ctx.strokeStyle = "oklch(0.78 0.14 68)"; ctx.lineWidth = 1.3; ln(ctx, 0, 14, 0, -dR * 0.87);
  ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fillStyle = "oklch(0.84 0.11 72)"; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 1.4, 0, Math.PI * 2); ctx.fillStyle = "oklch(0.2 0.02 252)"; ctx.fill();
  ctx.restore();
  ctx.restore();

  if (fx.reflection) {
    const ox = Math.cos(ang) * 10, oy = Math.sin(ang) * 10;
    ctx.fillStyle = setStops(ctx.createLinearGradient(cx - dR + ox, cy - dR + oy, cx + dR * 0.35 + ox, cy + dR * 0.35 + oy), [[0, "oklch(0.98 0.03 210 / 0.22)"], [0.46, "oklch(0.98 0.01 230 / 0.08)"], [0.5, "oklch(1 0 0 / 0)"]]);
    ctx.fillRect(cx - dR, cy - dR, dR * 2, dR * 2);
    ctx.strokeStyle = fx.bloom ? "oklch(0.86 0.09 215 / 0.36)" : "oklch(0.82 0.05 220 / 0.2)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, dR - 1, -2.5 + ox * 0.02, -0.7 + ox * 0.02); ctx.stroke();
  }
  ctx.restore();
}

export function mountWebGIWatch(container) {
  if (!container) return;
  const fx = { reflection: true, bloom: true, anisotropy: true, shadow: true };
  let watchVisible = false, timer = 0, lightAng = -0.85, rect = null;

  container.innerHTML = `
    <div class="ul-head-row"><h3>Threepipe + WebGI Free Forever</h3><span class="bento-tag">WatchHandsPlugin</span></div>
    <div class="webgi-stage">
      <canvas id="ul-webgi-watch" class="webgi-canvas" width="212" height="212" aria-label="Interactive horology PBR timepiece preview"></canvas>
      <div class="webgi-chips">
        <button type="button" class="ul-btn" data-fx="reflection" aria-pressed="true">SSReflection</button>
        <button type="button" class="ul-btn" data-fx="bloom" aria-pressed="true">HDR Bloom</button>
        <button type="button" class="ul-btn" data-fx="anisotropy" aria-pressed="true">Anisotropy</button>
        <button type="button" class="ul-btn" data-fx="shadow" aria-pressed="true">Soft Shadow</button>
      </div>
      <code id="ul-vjson" class="webgi-vjson"></code>
    </div>`;

  const canvas = container.querySelector("#ul-webgi-watch");
  const ctx = canvas.getContext("2d");
  const vjsonEl = container.querySelector("#ul-vjson");
  const SIZE = 212, dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = SIZE * dpr; canvas.height = SIZE * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const repaint = () => drawWatchFrame(ctx, SIZE, fx, lightAng);
  const syncWebGI = () => {
    vjsonEl.textContent = `{ "SSReflection": ${fx.reflection}, "HDRBloom": ${fx.bloom}, "Anisotropy": ${fx.anisotropy}, "SoftShadow": ${fx.shadow} }`;
    repaint();
  };
  const syncTimer = () => {
    window.clearInterval(timer); timer = 0;
    if (watchVisible && !document.hidden && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      repaint(); timer = window.setInterval(repaint, 125);
    }
  };
  new ResizeObserver(() => requestAnimationFrame(() => { rect = canvas.getBoundingClientRect(); })).observe(canvas);
  canvas.addEventListener("pointermove", (e) => {
    if (!rect || rect.width < 1) rect = canvas.getBoundingClientRect();
    lightAng = Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2));
    repaint();
  }, { passive: true });
  canvas.addEventListener("pointerleave", () => { lightAng = -0.85; repaint(); });
  container.querySelectorAll("[data-fx]").forEach((b) => b.addEventListener("click", () => {
    fx[b.dataset.fx] = !fx[b.dataset.fx]; b.setAttribute("aria-pressed", String(fx[b.dataset.fx])); syncWebGI();
  }));
  new IntersectionObserver(([e]) => { watchVisible = Boolean(e?.isIntersecting); syncTimer(); }).observe(canvas);
  document.addEventListener("visibilitychange", syncTimer);
  syncWebGI();
}
