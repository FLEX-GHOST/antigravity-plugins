export const SWEEP_TINTS = [
  "rgba(182, 82, 52, 0.88)",
  "rgba(146, 36, 44, 0.88)",
  "rgba(66, 126, 74, 0.88)",
  "rgba(196, 146, 56, 0.88)",
  "rgba(54, 46, 78, 0.90)",
  "rgba(180, 140, 74, 0.88)",
];

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function createSushiAmbient(canvas, host) {
  if (!canvas || !host || REDUCED) return { setAccent() {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setAccent() {} };

  let w = 0;
  let h = 0;
  let raf = 0;
  let visible = false;
  let lastT = 0;
  let accent = "rgba(214, 168, 92, 0.35)";

  const specs = Array.from({ length: 28 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 37) % 100) / 100,
    vx: ((i % 5) - 2) * 3.5,
    vy: -6 - (i % 7) * 2.2,
    r: i % 3 === 0 ? 3.2 : 1.9,
    rot: i * 0.7,
    vr: ((i % 2) * 2 - 1) * 0.6,
    kind: i % 4 === 0 ? "nori" : "sesame",
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(320, host.clientWidth);
    h = Math.max(260, host.clientHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function step(now) {
    raf = 0;
    if (!visible || document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < specs.length; i += 1) {
      const p = specs[i];
      p.x += (p.vx * dt) / Math.max(1, w);
      p.y += (p.vy * dt) / Math.max(1, h);
      p.rot += p.vr * dt;
      if (p.y < -0.04) p.y = 1.04;
      if (p.x < -0.04) p.x = 1.04;
      if (p.x > 1.04) p.x = -0.04;

      const px = p.x * w;
      const py = p.y * h;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.rot);
      if (p.kind === "nori") {
        ctx.fillStyle = "rgba(38, 62, 46, 0.55)";
        ctx.fillRect(-p.r * 1.4, -p.r * 0.7, p.r * 2.8, p.r * 1.4);
      } else {
        ctx.fillStyle = i % 2 === 0 ? "rgba(246, 234, 206, 0.42)" : accent;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.35, p.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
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
    setAccent(next) { accent = next; },
  };
}

export function triggerSoySweep(canvas, tint, onPeak) {
  if (!canvas || REDUCED) { onPeak?.(); return; }
  const ctx = canvas.getContext("2d");
  if (!ctx) { onPeak?.(); return; }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const dur = 580;
  let start = 0;
  let swapped = false;

  function draw(now) {
    if (!start) start = now;
    const p = Math.min(1, (now - start) / dur);
    ctx.clearRect(0, 0, w, h);

    if (p >= 0.46 && !swapped) {
      swapped = true;
      onPeak?.();
    }

    const lead = p < 0.5 ? p * 2 : 1;
    const trail = p < 0.5 ? 0 : (p - 0.5) * 2;
    const x1 = -120 + lead * (w + 260);
    const x0 = -120 + trail * (w + 260);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.bezierCurveTo(x0 + 70, h * 0.33, x0 - 60, h * 0.66, x0, h);
    ctx.lineTo(x1, h);
    ctx.bezierCurveTo(x1 - 80, h * 0.66, x1 + 80, h * 0.33, x1, 0);
    ctx.closePath();
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.restore();

    if (p < 1) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, w, h);
  }

  requestAnimationFrame(draw);
}

export function burstIngredientArc(plateEl, color) {
  if (!plateEl || REDUCED) return;
  for (let i = 0; i < 6; i += 1) {
    const dot = document.createElement("span");
    dot.className = "sv-arc-dot";
    dot.style.backgroundColor = color;
    plateEl.append(dot);
    const ang = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7;
    const sx = Math.cos(ang) * 95;
    const sy = Math.sin(ang) * 95 - 24;
    const anim = dot.animate([
      { transform: `translate3d(${sx.toFixed(0)}px, ${sy.toFixed(0)}px, 0) scale(1.2)`, opacity: 0 },
      { transform: `translate3d(${(sx * 0.45).toFixed(0)}px, ${(sy * 0.45 - 22).toFixed(0)}px, 0) scale(1)`, opacity: 1, offset: 0.45 },
      { transform: "translate3d(0, 0, 0) scale(0.35)", opacity: 0 },
    ], { duration: 480 + i * 35, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    anim.onfinish = () => dot.remove();
  }
}
