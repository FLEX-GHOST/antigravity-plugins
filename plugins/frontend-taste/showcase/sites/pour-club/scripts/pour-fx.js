const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function triggerLiquidSplash(canvas, colors, onPeak) {
  if (!canvas || REDUCED) { onPeak?.(); return; }
  const ctx = canvas.getContext("2d");
  if (!ctx) { onPeak?.(); return; }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const drops = Array.from({ length: 28 }, (_, i) => ({
    x: (i / 27) * w + ((i * 47) % 60) - 30,
    yOff: ((i * 83) % 140) - 70,
    r: 5 + (i % 7) * 3.8,
    sp: 0.85 + (i % 5) * 0.12,
  }));

  const dur = 680;
  let start = 0;
  let swapped = false;

  function drawWave(yTop, yBot, amp, freq, phase, fill) {
    ctx.beginPath();
    ctx.moveTo(0, yBot);
    for (let x = 0; x <= w + 40; x += 36) {
      const y = yTop + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.55 - phase * 1.3) * (amp * 0.55);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, yBot);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function frame(now) {
    if (!start) start = now;
    const p = Math.min(1, (now - start) / dur);
    ctx.clearRect(0, 0, w, h);

    if (p >= 0.45 && !swapped) {
      swapped = true;
      onPeak?.();
    }

    const easeIn = p < 0.48 ? 1 - Math.pow(1 - p / 0.48, 3) : 1;
    const easeOut = p < 0.48 ? 0 : Math.pow((p - 0.48) / 0.52, 2.2);
    const yLead = h + 110 - easeIn * (h + 230);
    const yTrail = h + 110 - easeOut * (h + 240);
    const phase = p * 9.5;

    ctx.save();
    drawWave(yLead - 18, yTrail + 20, 34, 0.0085, phase, colors[0]);
    drawWave(yLead + 24, yTrail - 12, 26, 0.011, phase + 1.4, colors[1]);

    ctx.globalAlpha = 0.58;
    drawWave(yLead + 4, yLead + 86, 20, 0.014, phase + 2.2, colors[2]);
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = 28;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-40, yLead + h * 0.42);
    ctx.bezierCurveTo(w * 0.32, yLead + h * 0.24, w * 0.68, yLead + h * 0.62, w + 40, yLead + h * 0.36);
    ctx.stroke();
    ctx.globalAlpha = 1;

    for (let i = 0; i < drops.length; i += 1) {
      const d = drops[i];
      const dy = (p < 0.48 ? yLead : yTrail) + d.yOff * d.sp - Math.sin(p * Math.PI) * 58;
      if (dy < -30 || dy > h + 30) continue;
      ctx.fillStyle = i % 3 === 0 ? colors[2] : (i % 2 === 0 ? colors[1] : colors[0]);
      ctx.beginPath();
      ctx.ellipse(d.x, dy, d.r, d.r * 1.35, (i % 5 - 2) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (p < 1) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, w, h);
  }

  requestAnimationFrame(frame);
}

export function createPourAmbientFX(canvas, host) {
  if (!canvas || !host || REDUCED) return { setKind() {}, setPointer() {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setKind() {}, setPointer() {} };

  let w = 0;
  let h = 0;
  let raf = 0;
  let lastT = 0;
  let clock = 0;
  let visible = false;
  let kind = "leaf";
  let px = 0;
  let py = 0;

  const items = Array.from({ length: 18 }, (_, i) => ({
    x: i % 2 === 0 ? 0.08 + ((i * 19) % 26) / 100 : 0.66 + ((i * 23) % 26) / 100,
    y: 0.14 + ((i * 31) % 72) / 100,
    r: 7 + (i % 5) * 3.2,
    rot: i * 0.9,
    vr: ((i % 2) * 2 - 1) * (0.28 + (i % 3) * 0.14),
    amp: 8 + (i % 4) * 4,
    phase: i * 1.15,
    depth: 0.45 + (i % 4) * 0.2,
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(320, host.clientWidth);
    h = Math.max(420, host.clientHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawItem(p, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    const s = p.r;

    if (kind === "leaf" || kind === "coconut" || kind === "mango" || kind === "berry") {
      if (kind === "mango" && p.phase % 2 > 0.9) {
        ctx.fillStyle = "rgba(235, 146, 28, 0.72)";
        ctx.beginPath();
        ctx.roundRect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4, 4);
        ctx.fill();
      } else if (kind === "coconut" && p.phase % 2 > 0.9) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.strokeStyle = "rgba(116, 78, 48, 0.65)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.8, 0.2, Math.PI - 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (kind === "berry" && p.phase % 2 > 0.9) {
        ctx.fillStyle = "rgba(208, 42, 82, 0.76)";
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(86, 134, 48, 0.66)";
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.8, 0, 0, s);
        ctx.quadraticCurveTo(-s * 0.8, 0, 0, -s);
        ctx.fill();
      }
    } else if (kind === "bean" || kind === "cocoa") {
      ctx.fillStyle = kind === "cocoa" ? "rgba(74, 42, 28, 0.78)" : "rgba(104, 62, 34, 0.76)";
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.72, s * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(246, 232, 212, 0.5)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, 0);
      ctx.quadraticCurveTo(0, s * 0.16, s * 0.55, 0);
      ctx.stroke();
    } else if (kind === "caramel") {
      ctx.fillStyle = "rgba(196, 112, 34, 0.68)";
      ctx.beginPath();
      ctx.roundRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1, 4);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(128, 86, 52, 0.68)";
      ctx.fillRect(-s * 0.9, -s * 0.22, s * 1.8, s * 0.44);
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

    for (let i = 0; i < items.length; i += 1) {
      const p = items[i];
      p.rot += p.vr * dt;
      const x = p.x * w + Math.cos(clock * 0.6 + p.phase) * p.amp + px * 32 * p.depth;
      const y = p.y * h + Math.sin(clock * 0.85 + p.phase) * p.amp + py * 20 * p.depth;
      drawItem(p, x, y);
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
