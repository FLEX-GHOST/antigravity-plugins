const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function makeAmbientPool(n) {
  return Array.from({ length: n }, (_, i) => ({
    x: i % 2 === 0 ? 0.06 + ((i * 23) % 28) / 100 : 0.66 + ((i * 29) % 28) / 100,
    y: ((i * 41 + 13) % 100) / 100, ox: 0, oy: 0,
    vx: (((i * 17) % 9) - 4) * 2.2, vy: 5 + (i % 5) * 2.6, size: 3.5 + (i % 5) * 2.1,
    rot: (i * 0.91) % (Math.PI * 2), vr: ((i % 2) * 2 - 1) * (0.32 + (i % 3) * 0.14), phase: i * 1.17,
  }));
}

function fillDot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function createAuraAtmosphere(canvas, host) {
  if (!canvas || !host || REDUCED) {
    return { setKind() {}, setCursor() {}, disperse() {}, spritz() {} };
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setKind() {}, setCursor() {}, disperse() {}, spritz() {} };

  let w = 0, h = 0, raf = 0, lastT = 0, clock = 0, visible = false, kind = "oudsmoke", curX = -9999, curY = -9999;
  const ambient = makeAmbientPool(18), bursts = [], blooms = [], jets = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(320, host.clientWidth);
    h = Math.max(420, host.clientHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawPetal(x, y, s, rot, tumble, fill, vein, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, 0.36 + 0.64 * Math.abs(Math.cos(tumble)));
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.92, -s * 0.5, s * 0.78, s * 0.68, 0, s);
    ctx.bezierCurveTo(-s * 0.78, s * 0.68, -s * 0.92, -s * 0.5, 0, -s);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = vein;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawSoftSunbeams() {
    ctx.save();
    ctx.translate(w * 0.52, -h * 0.1);
    ctx.rotate(0.44);
    for (let i = 0; i < 3; i += 1) {
      const bx = (i - 1) * (w * 0.2) + Math.sin(clock * 0.34 + i * 1.9) * 24;
      const bw = 125 + i * 24;
      const g = ctx.createLinearGradient(bx - bw, 0, bx + bw, 0);
      g.addColorStop(0, "rgba(218, 238, 174, 0)");
      g.addColorStop(0.5, "rgba(222, 240, 178, 0.055)");
      g.addColorStop(1, "rgba(218, 238, 174, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(bx - bw, 0, bw * 2, h * 1.4);
    }
    ctx.restore();
  }

  function drawElement(k, x, y, size, rot, tumble, idx, alpha = 1) {
    if (k === "petals" || k === "taif") {
      if (idx % 3 === 0) fillDot(ctx, x, y, size * 0.22, `rgba(255, 238, 232, ${(0.38 * alpha).toFixed(3)})`);
      else drawPetal(x, y, size * 0.85, rot, tumble, k === "taif" ? "rgba(214, 78, 108, 0.55)" : "rgba(162, 22, 46, 0.62)", "rgba(255, 200, 212, 0.26)", alpha);
    } else if (k === "orchids") {
      if (idx % 2 === 0) fillDot(ctx, x, y, size * 0.2, `rgba(224, 198, 255, ${(0.44 * alpha).toFixed(3)})`);
      else drawPetal(x, y, size * 0.8, rot, tumble, "rgba(116, 60, 176, 0.56)", "rgba(222, 180, 255, 0.28)", alpha);
    } else if (k === "wavespray") {
      ctx.strokeStyle = `rgba(208, 242, 255, ${(0.52 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1;
      fillDot(ctx, x, y, size * 0.34, `rgba(148, 214, 248, ${(0.24 * alpha).toFixed(3)})`);
      ctx.stroke();
    } else if (k === "sunbeams") {
      if (idx % 2 === 0) drawPetal(x, y, size * 0.72, rot, tumble, "rgba(68, 140, 82, 0.48)", "rgba(182, 230, 152, 0.24)", alpha);
      else fillDot(ctx, x, y, size * 0.2, `rgba(238, 230, 158, ${(0.42 * alpha).toFixed(3)})`);
    } else if (k === "silk" || k === "saffron") {
      const col = idx % 2 === 0 ? `rgba(188, 138, 56, ${(0.36 * alpha).toFixed(3)})` : `rgba(218, 186, 122, ${(0.46 * alpha).toFixed(3)})`;
      fillDot(ctx, x, y, size * 0.24, col);
    } else {
      const col = idx % 2 === 0 ? `rgba(244, 196, 94, ${(0.48 * alpha).toFixed(3)})` : `rgba(255, 228, 166, ${(0.32 * alpha).toFixed(3)})`;
      fillDot(ctx, x, y, size * 0.24, col);
    }
  }

  function drawJetCone(j, t) {
    const len = 24 + t * 185;
    const spread = 0.24 + t * 0.16;
    const a = Math.sin(t * Math.PI) * 0.44;
    ctx.save();
    ctx.translate(j.x, j.y);
    ctx.rotate(j.ang);
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, `rgba(255, 255, 255, ${(a * 1.15).toFixed(3)})`);
    g.addColorStop(0.28, `rgba(${j.rgb}, ${(a * 0.78).toFixed(3)})`);
    g.addColorStop(1, `rgba(${j.rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -1.5);
    ctx.lineTo(len, -len * Math.tan(spread));
    ctx.arc(0, 0, len, -spread, spread);
    ctx.lineTo(0, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function step(now) {
    raf = 0;
    if (!visible || document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    clock += dt;
    ctx.clearRect(0, 0, w, h);

    if (kind === "sunbeams") drawSoftSunbeams();

    for (let i = blooms.length - 1; i >= 0; i -= 1) {
      const b = blooms[i];
      b.life -= dt;
      if (b.life <= 0) { blooms.splice(i, 1); continue; }
      const t = 1 - b.life / b.maxLife;
      const rad = Math.min(w, h) * (0.08 + t * 0.52);
      const a = Math.sin(t * Math.PI) * 0.26;
      const g = ctx.createRadialGradient(b.x, b.y, rad * 0.05, b.x, b.y, rad);
      g.addColorStop(0, `rgba(${b.rgb}, ${a.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${b.rgb}, ${(a * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${b.rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    for (let i = jets.length - 1; i >= 0; i -= 1) {
      const j = jets[i];
      j.life -= dt;
      if (j.life <= 0) { jets.splice(i, 1); continue; }
      drawJetCone(j, 1 - j.life / j.maxLife);
    }

    for (let i = 0; i < ambient.length; i += 1) {
      const p = ambient[i];
      const up = kind === "oudsmoke" || kind === "wavespray" || kind === "saffron";
      p.x += ((p.vx + Math.sin(clock * 0.62 + p.phase) * 9) * dt) / Math.max(1, w);
      p.y += ((up ? -p.vy : p.vy) * dt) / Math.max(1, h);
      p.rot += p.vr * dt;
      if (p.y > 1.06) p.y = -0.06;
      if (p.y < -0.06) p.y = 1.06;
      if (p.x > 1.04) p.x = -0.04;
      if (p.x < -0.04) p.x = 1.04;

      const dx = p.x * w + p.ox - curX;
      const dy = p.y * h + p.oy - curY;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < 145) {
        const push = ((1 - dist / 145) ** 2) * 380 * dt;
        p.ox += (dx / dist) * push;
        p.oy += (dy / dist) * push;
      }
      p.ox *= 0.92;
      p.oy *= 0.92;
      drawElement(kind, p.x * w + p.ox, p.y * h + p.oy, p.size, p.rot, clock + p.phase, i, 0.85);
    }

    for (let i = bursts.length - 1; i >= 0; i -= 1) {
      const b = bursts[i];
      b.life -= dt;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      b.vx *= b.drag;
      b.vy = b.vy * b.drag + (b.lift || 0) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      const a = Math.max(0, Math.pow(b.life / b.maxLife, 0.78));
      if (b.isVapor) {
        const r = b.size * (2.6 - a * 1.45);
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
        g.addColorStop(0, `rgba(${b.rgb}, ${(a * 0.24).toFixed(3)})`);
        g.addColorStop(1, `rgba(${b.rgb}, 0)`);
        fillDot(ctx, b.x, b.y, r, g);
      } else if (b.isMist) {
        fillDot(ctx, b.x, b.y, b.size * (1.35 - a * 0.35), `rgba(${b.rgb}, ${(a * 0.72).toFixed(3)})`);
      } else {
        drawElement(b.kind, b.x, b.y, b.size, b.rot, clock * 1.8 + b.phase, i, a);
      }
    }
    raf = requestAnimationFrame(step);
  }

  function wake() { if (visible && !document.hidden && !raf) raf = requestAnimationFrame(step); }
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver((e) => { visible = Boolean(e[0]?.isIntersecting); if (visible) wake(); }, { threshold: 0.02 }).observe(host);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  resize();

  return {
    setKind(next) { kind = next; },
    setCursor(x, y) { curX = x; curY = y; },
    disperse(prevKind, mistRgb, dir) {
      const cx = w * 0.5, cy = h * 0.48;
      blooms.push({ x: cx, y: cy, rgb: mistRgb, life: 0.74, maxLife: 0.74 });
      for (let i = 0; i < 28; i += 1) {
        const ang = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
        const spd = 220 + Math.random() * 290;
        const maxLife = 0.68 + Math.random() * 0.42;
        bursts.push({ isMist: false, kind: prevKind, x: cx + Math.cos(ang) * 42, y: cy + Math.sin(ang) * 64, vx: Math.cos(ang) * spd - dir * 95, vy: Math.sin(ang) * spd * 0.78, size: 5 + Math.random() * 6, rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 4.5, phase: i * 0.7, drag: 0.945, life: maxLife, maxLife });
      }
      wake();
    },
    spritz(ox, oy, rgb, sprayDir = -1) {
      const sx = Number.isFinite(ox) ? ox : w * 0.5;
      const sy = Number.isFinite(oy) ? oy : h * 0.23;
      const baseAng = sprayDir < 0 ? -Math.PI * 0.78 : -Math.PI * 0.22;
      jets.push({ x: sx, y: sy, ang: baseAng, rgb, life: 0.21, maxLife: 0.21 });
      for (let i = 0; i < 54; i += 1) {
        const ang = baseAng + (Math.random() - 0.5) * 0.58;
        const spd = 240 + Math.random() * 440;
        const maxLife = 0.55 + Math.random() * 0.65;
        const useWhite = i % 3 === 0 ? "255, 255, 255" : rgb;
        bursts.push({ isMist: true, isVapor: false, rgb: useWhite, x: sx + Math.cos(ang) * 4, y: sy + Math.sin(ang) * 4, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, lift: -26, size: 0.95 + Math.random() * 1.9, rot: 0, vr: 0, phase: 0, drag: 0.905, life: maxLife, maxLife });
      }
      for (let i = 0; i < 24; i += 1) {
        const ang = baseAng + (Math.random() - 0.5) * 0.64;
        const spd = 140 + Math.random() * 270;
        const maxLife = 0.85 + Math.random() * 0.75;
        bursts.push({ isMist: false, isVapor: true, rgb, x: sx + Math.cos(ang) * 14, y: sy + Math.sin(ang) * 14, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, lift: -18, size: 11 + Math.random() * 16, rot: 0, vr: 0, phase: 0, drag: 0.918, life: maxLife, maxLife });
      }
      wake();
    },
  };
}
