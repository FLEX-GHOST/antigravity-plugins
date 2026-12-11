const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function makeStamp(drawFn) {
  const c = document.createElement("canvas");
  c.width = 28;
  c.height = 28;
  const g = c.getContext("2d");
  g.translate(14, 14);
  drawFn(g);
  return c;
}

function petalStamp(fill, vein) {
  return makeStamp((g) => {
    g.beginPath();
    g.moveTo(0, -10);
    g.bezierCurveTo(9, -5, 8, 7, 0, 10);
    g.bezierCurveTo(-8, 7, -9, -5, 0, -10);
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = vein;
    g.lineWidth = 0.8;
    g.stroke();
  });
}

function moteStamp(fill, rim) {
  return makeStamp((g) => {
    g.beginPath();
    g.arc(0, 0, 4.2, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    if (rim) { g.strokeStyle = rim; g.lineWidth = 1; g.stroke(); }
  });
}

const STAMPS = {
  petals: [petalStamp("rgba(166, 26, 52, 0.56)", "rgba(255, 200, 212, 0.25)"), moteStamp("rgba(255, 232, 224, 0.34)")],
  taif: [petalStamp("rgba(214, 78, 108, 0.52)", "rgba(255, 210, 220, 0.28)"), moteStamp("rgba(255, 236, 230, 0.36)")],
  orchids: [petalStamp("rgba(116, 60, 176, 0.52)", "rgba(222, 180, 255, 0.26)"), moteStamp("rgba(224, 198, 255, 0.4)")],
  wavespray: [moteStamp("rgba(148, 214, 248, 0.24)", "rgba(212, 244, 255, 0.48)"), moteStamp("rgba(208, 242, 255, 0.36)")],
  sunbeams: [petalStamp("rgba(68, 140, 82, 0.46)", "rgba(182, 230, 152, 0.22)"), moteStamp("rgba(238, 230, 158, 0.38)")],
  silk: [moteStamp("rgba(188, 138, 56, 0.34)"), moteStamp("rgba(218, 186, 122, 0.42)")],
  saffron: [moteStamp("rgba(188, 138, 56, 0.34)"), moteStamp("rgba(218, 186, 122, 0.42)")],
  oudsmoke: [moteStamp("rgba(244, 196, 94, 0.42)"), moteStamp("rgba(255, 228, 166, 0.28)")],
};

function makeAmbientPool(n) {
  return Array.from({ length: n }, (_, i) => ({
    x: i % 2 === 0 ? 0.04 + ((i * 19) % 18) / 100 : 0.78 + ((i * 23) % 18) / 100,
    y: ((i * 37 + 11) % 100) / 100,
    ox: 0, oy: 0,
    vx: (((i * 17) % 9) - 4) * 1.8, vy: 4 + (i % 4) * 2.2,
    size: 0.72 + (i % 4) * 0.24,
    rot: (i * 0.91) % (Math.PI * 2), vr: ((i % 2) * 2 - 1) * (0.28 + (i % 3) * 0.12), phase: i * 1.17,
  }));
}

export function createAuraAtmosphere(canvas, host) {
  if (!canvas || !host || REDUCED) return { setScene() {}, setCursor() {}, disperse() {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setScene() {}, setCursor() {}, disperse() {} };

  let w = 0, h = 0, raf = 0, lastT = 0, clock = 0, visible = false, scrollHold = 0, lastCursorAt = 0;
  let kind = "oudsmoke";
  let curX = -9999, curY = -9999;
  const ambient = makeAmbientPool(10);
  const bursts = [];

  function resize() {
    w = Math.max(320, host.clientWidth);
    h = Math.max(420, host.clientHeight);
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function step(now) {
    raf = 0;
    if (!visible || document.hidden) { lastT = 0; return; }
    if (now < scrollHold) {
      raf = requestAnimationFrame(step);
      return;
    }
    const interactive = bursts.length > 0 || (now - lastCursorAt < 500);
    if (!interactive && lastT && (now - lastT) < 34) {
      raf = requestAnimationFrame(step);
      return;
    }
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 30;
    lastT = now;
    clock += dt;
    ctx.clearRect(0, 0, w, h);

    const bank = STAMPS[kind] || STAMPS.oudsmoke;
    const up = kind === "oudsmoke" || kind === "wavespray" || kind === "saffron";

    for (let i = 0; i < ambient.length; i += 1) {
      const p = ambient[i];
      p.x += ((p.vx + Math.sin(clock * 0.55 + p.phase) * 7) * dt) / Math.max(1, w);
      p.y += ((up ? -p.vy : p.vy) * dt) / Math.max(1, h);
      p.rot += p.vr * dt;
      if (p.y > 1.05) p.y = -0.05;
      if (p.y < -0.05) p.y = 1.05;
      if (p.x > 1.04) p.x = -0.04;
      if (p.x < -0.04) p.x = 1.04;

      const px = p.x * w + p.ox;
      const py = p.y * h + p.oy;
      const dx = px - curX;
      const dy = py - curY;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < 130) {
        const push = ((1 - dist / 130) ** 2) * 320 * dt;
        p.ox += (dx / dist) * push;
        p.oy += (dy / dist) * push;
      }
      p.ox *= 0.9;
      p.oy *= 0.9;

      const stamp = bank[i % bank.length];
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.translate(p.x * w + p.ox, p.y * h + p.oy);
      ctx.rotate(p.rot);
      ctx.scale(p.size, p.size);
      ctx.drawImage(stamp, -14, -14);
      ctx.restore();
    }

    for (let i = bursts.length - 1; i >= 0; i -= 1) {
      const b = bursts[i];
      b.life -= dt;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      b.vx *= b.drag;
      b.vy *= b.drag;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      const bBank = STAMPS[b.kind] || STAMPS.oudsmoke;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.pow(b.life / b.maxLife, 0.75));
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.scale(b.size, b.size);
      ctx.drawImage(bBank[i % bBank.length], -14, -14);
      ctx.restore();
    }
    raf = requestAnimationFrame(step);
  }

  function wake() { if (visible && !document.hidden && !raf) raf = requestAnimationFrame(step); }
  new ResizeObserver(() => requestAnimationFrame(resize)).observe(host);
  new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; lastT = 0; } }, { threshold: 0.02 }).observe(host);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); else { cancelAnimationFrame(raf); raf = 0; lastT = 0; } });
  window.addEventListener("scroll", () => { scrollHold = performance.now() + 140; }, { passive: true });
  resize();

  return {
    setScene(world) { kind = world.fx; },
    setCursor(x, y) { curX = x; curY = y; lastCursorAt = performance.now(); },
    disperse(prevKind, _rgb, dir) {
      const cx = w * 0.5;
      const cy = h * 0.48;
      for (let i = 0; i < 20; i += 1) {
        const ang = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
        const spd = 210 + Math.random() * 260;
        const maxLife = 0.65 + Math.random() * 0.35;
        bursts.push({ kind: prevKind, x: cx + Math.cos(ang) * 42, y: cy + Math.sin(ang) * 60, vx: Math.cos(ang) * spd - dir * 90, vy: Math.sin(ang) * spd * 0.78, size: 0.8 + Math.random() * 0.6, rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 4, drag: 0.945, life: maxLife, maxLife });
      }
      wake();
    },
  };
}
