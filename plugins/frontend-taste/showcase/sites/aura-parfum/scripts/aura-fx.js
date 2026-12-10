const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function makePool(n) {
  return Array.from({ length: n }, (_, i) => ({
    x: ((i * 61 + 17) % 100) / 100,
    y: ((i * 37 + 11) % 100) / 100,
    vx: (((i * 19) % 11) - 5) * 3.8,
    vy: 8 + (i % 7) * 4.2,
    size: 4 + (i % 6) * 2.8,
    rot: (i * 0.83) % (Math.PI * 2),
    vr: (((i % 2) * 2 - 1) * (0.45 + (i % 4) * 0.2)),
    phase: i * 1.13,
    depth: 0.4 + (i % 5) * 0.16,
  }));
}

export function createAuraAtmosphere(canvas, host) {
  if (!canvas || !host || REDUCED) return { setKind() {}, setPointer() {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setKind() {}, setPointer() {} };

  let w = 0, h = 0, raf = 0, lastT = 0, clock = 0, visible = false, kind = "petals", px = 0, py = 0;
  const pool = makePool(34);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(320, host.clientWidth);
    h = Math.max(420, host.clientHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawPetal(x, y, s, rot, tumble, fill, rim) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, 0.42 + 0.58 * Math.abs(Math.cos(tumble)));
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.55, s * 0.78, s * 0.65, 0, s);
    ctx.bezierCurveTo(-s * 0.78, s * 0.65, -s * 0.9, -s * 0.55, 0, -s);
    ctx.fillStyle = fill;
    ctx.fill();
    if (rim) {
      ctx.strokeStyle = rim;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSunbeams() {
    ctx.save();
    for (let i = 0; i < 4; i += 1) {
      const sway = Math.sin(clock * 0.42 + i * 1.4) * 34;
      const sx = w * (0.12 + i * 0.21) + sway + px * 26;
      const g = ctx.createLinearGradient(sx, 0, sx + w * 0.28, h * 0.88);
      g.addColorStop(0, "rgba(232, 240, 174, 0.14)");
      g.addColorStop(0.6, "rgba(186, 224, 152, 0.05)");
      g.addColorStop(1, "rgba(186, 224, 152, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 92 + i * 18, 0);
      ctx.lineTo(sx + w * 0.34, h);
      ctx.lineTo(sx + w * 0.19, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSilkRibbons() {
    ctx.save();
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      const baseY = h * (0.34 + i * 0.19) + py * 14;
      ctx.moveTo(-40, baseY);
      for (let x = 0; x <= w + 60; x += 90) {
        const y = baseY + Math.sin(x * 0.0042 + clock * (0.65 + i * 0.16) + i) * (28 + i * 10);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i === 1 ? "rgba(196, 154, 92, 0.16)" : "rgba(255, 248, 236, 0.36)";
      ctx.lineWidth = 22 + i * 12;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSmokePlumes() {
    ctx.save();
    for (let i = 0; i < 4; i += 1) {
      const cx = w * 0.5 + (i - 1.5) * 68 + px * 18;
      ctx.beginPath();
      for (let step = 0; step <= 14; step += 1) {
        const f = step / 14;
        const y = h * 0.88 - f * h * 0.78;
        const x = cx + Math.sin(f * 5.2 - clock * 0.95 + i * 1.6) * (24 + f * 48);
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const g = ctx.createLinearGradient(cx, h * 0.88, cx, h * 0.12);
      g.addColorStop(0, "rgba(232, 178, 86, 0)");
      g.addColorStop(0.35, "rgba(232, 178, 86, 0.12)");
      g.addColorStop(0.75, "rgba(248, 212, 134, 0.07)");
      g.addColorStop(1, "rgba(248, 212, 134, 0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 24 + i * 8;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.restore();
  }

  function step(now) {
    raf = 0;
    if (!visible || document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    clock += dt;
    ctx.clearRect(0, 0, w, h);

    if (kind === "sunbeams") drawSunbeams();
    else if (kind === "silk") drawSilkRibbons();
    else if (kind === "smoke") drawSmokePlumes();

    for (let i = 0; i < pool.length; i += 1) {
      const p = pool[i];
      const up = kind === "smoke" || kind === "wavespray";
      p.x += ((p.vx + Math.sin(clock * 0.8 + p.phase) * 14) * dt) / Math.max(1, w);
      p.y += ((up ? -p.vy * 1.15 : p.vy) * dt) / Math.max(1, h);
      p.rot += p.vr * dt;
      if (p.y > 1.06) { p.y = -0.06; p.x = (p.x + 0.37) % 1; }
      if (p.y < -0.06) { p.y = 1.06; p.x = (p.x + 0.29) % 1; }
      if (p.x > 1.06) p.x = -0.06;
      if (p.x < -0.06) p.x = 1.06;

      const x = p.x * w + px * 28 * p.depth;
      const y = p.y * h + py * 18 * p.depth;

      if (kind === "petals") {
        if (i % 3 === 0) {
          ctx.fillStyle = "rgba(255, 240, 232, 0.55)";
          ctx.beginPath();
          ctx.arc(x, y, p.size * 0.24, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawPetal(x, y, p.size * 0.95, p.rot, clock + p.phase, "rgba(168, 22, 48, 0.62)", "rgba(246, 152, 168, 0.28)");
        }
      } else if (kind === "orchids") {
        if (i % 2 === 0) {
          ctx.fillStyle = "rgba(222, 198, 255, 0.58)";
          ctx.beginPath();
          ctx.arc(x, y, p.size * 0.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawPetal(x, y, p.size * 0.9, p.rot, clock + p.phase, "rgba(116, 62, 174, 0.54)", "rgba(218, 174, 255, 0.28)");
        }
      } else if (kind === "wavespray") {
        ctx.fillStyle = i % 3 === 0 ? "rgba(224, 246, 255, 0.65)" : "rgba(134, 206, 246, 0.44)";
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.34, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "sunbeams") {
        if (i % 3 === 0) {
          drawPetal(x, y, p.size * 0.82, p.rot, clock + p.phase, "rgba(74, 146, 86, 0.56)", "rgba(186, 232, 154, 0.25)");
        } else {
          ctx.fillStyle = "rgba(242, 234, 162, 0.54)";
          ctx.beginPath();
          ctx.arc(x, y, p.size * 0.24, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === "silk") {
        ctx.fillStyle = i % 2 === 0 ? "rgba(186, 146, 78, 0.44)" : "rgba(255, 248, 232, 0.72)";
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.26, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = i % 2 === 0 ? "rgba(244, 196, 98, 0.56)" : "rgba(255, 232, 176, 0.38)";
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    raf = requestAnimationFrame(step);
  }

  function wake() {
    if (visible && !document.hidden && !raf) raf = requestAnimationFrame(step);
  }

  new ResizeObserver(resize).observe(host);
  new IntersectionObserver((entries) => {
    visible = Boolean(entries[0]?.isIntersecting);
    if (visible) wake();
  }, { threshold: 0.02 }).observe(host);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  resize();

  return {
    setKind(next) { kind = next; },
    setPointer(nx, ny) { px = nx; py = ny; },
  };
}

export function triggerAuraVeil(canvas, pair, onPeak) {
  if (!canvas || REDUCED) { onPeak?.(); return; }
  const ctx = canvas.getContext("2d");
  if (!ctx) { onPeak?.(); return; }
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const dur = 640;
  let start = 0;
  let swapped = false;

  function draw(now) {
    if (!start) start = now;
    const p = Math.min(1, (now - start) / dur);
    ctx.clearRect(0, 0, w, h);
    if (p >= 0.45 && !swapped) { swapped = true; onPeak?.(); }

    const alpha = p < 0.48 ? Math.sin((p / 0.48) * (Math.PI / 2)) : Math.cos(((p - 0.48) / 0.52) * (Math.PI / 2));
    const cx = w * (0.28 + p * 0.44), cy = h * 0.46;
    const r = Math.hypot(w, h) * (0.35 + alpha * 0.68);
    const g = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    g.addColorStop(0, pair[1]); g.addColorStop(0.55, pair[0]); g.addColorStop(1, pair[0]);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.96));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    if (p < 1) requestAnimationFrame(draw); else ctx.clearRect(0, 0, w, h);
  }
  requestAnimationFrame(draw);
}
