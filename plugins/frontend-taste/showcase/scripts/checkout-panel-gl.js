import { PANEL_FS, createGlProgram } from "./checkout-shaders.js";

const PAD = 14;
const PANEL_UNIFORMS = ["uRes", "uDpr", "uTime", "uCard", "uCardR", "uBox", "uBoxR", "uSat", "uRip", "uMouse", "uFront", "uDark", "uAmb", "uBlue", "uHasRip"];
const NOOP = { flow() {}, ripple() {}, shake() {}, setBlue() {}, setDark() {}, pointer() {}, resize() {} };

export function createLiquidPanel(panelEl, canvasEl, getTarget) {
  const glc = createGlProgram(canvasEl, PANEL_FS, PANEL_UNIFORMS);
  if (!glc) return NOOP;
  const { gl, u } = glc;

  const boxBuf = new Float32Array(8);
  const boxRBuf = new Float32Array(2);
  const satBuf = new Float32Array(16);
  const ripBuf = new Float32Array(24);
  const mkBox = () => ({ x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, vw: 0, vh: 0 });
  const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = rm.matches;
  rm.addEventListener("change", () => { reduced = rm.matches; });

  const st = {
    a: mkBox(), b: mkBox(), lead: 0, lagUntil: 0, sats: [], rips: [],
    mouse: { x: 0, y: 0, s: 0, on: false, idleAt: 0 },
    blue: 0, blueT: 0, dark: 0, moving: false, split: false, ready: false,
    w: 0, h: 0, ch: 0, dpr: 1, visible: false, raf: 0, last: 0, time: 0,
  };

  function shape(bx, s, ut, targetR) {
    const W = bx.w * (1 - s * ut);
    const H = bx.h * (1 - s * 0.4 * ut);
    return { w: W, h: H, r: Math.max(0, Math.min(targetR + (Math.min(W, H) - targetR) * ut, W, H)) };
  }

  function draw() {
    const H = st.lead === 0 ? st.a : st.b;
    const T = st.lead === 0 ? st.b : st.a;
    const q = getTarget();
    const rRad = (q && q.r) || 14;
    const dist = Math.hypot(H.x - T.x, H.y - T.y) - (Math.min(H.w, H.h) + Math.min(T.w, T.h));
    const ut = Math.max(0, Math.min(1, (dist + 40) / 60));
    const sH = shape(H, 0.25, ut, rRad);
    const sT = shape(T, 0.55, ut, rRad);
    gl.viewport(0, 0, canvasEl.width, canvasEl.height);
    gl.uniform2f(u.uRes, st.w + PAD * 2, st.ch);
    gl.uniform1f(u.uDpr, st.dpr);
    gl.uniform1f(u.uTime, st.time);
    gl.uniform4f(u.uCard, PAD, PAD, st.w, st.h);
    gl.uniform1f(u.uCardR, 28);
    boxBuf.set([H.x, H.y, sH.w > 1 && sH.h > 1 ? sH.w : 0, sH.h, T.x, T.y, sT.w > 1 && sT.h > 1 ? sT.w : 0, sT.h]);
    boxRBuf.set([sH.r, sT.r]);
    gl.uniform4fv(u.uBox, boxBuf);
    gl.uniform1fv(u.uBoxR, boxRBuf);
    satBuf.fill(0);
    for (let i = 0; i < Math.min(4, st.sats.length); i += 1) {
      satBuf[i * 4] = st.sats[i].x;
      satBuf[i * 4 + 1] = st.sats[i].y;
      satBuf[i * 4 + 2] = st.sats[i].r;
    }
    gl.uniform4fv(u.uSat, satBuf);
    ripBuf.fill(0);
    const recent = st.rips.slice(-6);
    for (let i = 0; i < recent.length; i += 1) {
      ripBuf[i * 4] = recent[i].x;
      ripBuf[i * 4 + 1] = recent[i].y;
      ripBuf[i * 4 + 2] = recent[i].age;
      ripBuf[i * 4 + 3] = recent[i].amp;
    }
    gl.uniform4fv(u.uRip, ripBuf);
    gl.uniform3f(u.uMouse, st.mouse.x, st.mouse.y, st.mouse.s);
    gl.uniform3f(u.uFront, H.x + H.w, reduced ? 0 : Math.min(Math.abs(H.vw) * 0.01, 3.5), 0);
    gl.uniform1f(u.uDark, st.dark);
    gl.uniform1f(u.uAmb, reduced ? 0 : 1);
    gl.uniform1f(u.uBlue, st.blue);
    gl.uniform1f(u.uHasRip, st.rips.length > 0 ? 1 : 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function resize() {
    st.dpr = Math.min(window.devicePixelRatio || 1, 1);
    st.w = panelEl.offsetWidth;
    st.h = panelEl.offsetHeight;
    const cw = st.w + PAD * 2;
    const ch = Math.ceil((st.h + PAD * 2) / 96) * 96;
    if (st.ch !== ch || canvasEl.width !== Math.round(cw * st.dpr)) {
      st.ch = ch;
      canvasEl.width = Math.max(1, Math.round(cw * st.dpr));
      canvasEl.height = Math.max(1, Math.round(ch * st.dpr));
      canvasEl.style.width = `${cw}px`;
      canvasEl.style.height = `${ch}px`;
    }
    const q = getTarget();
    if (q && !st.ready) { Object.assign(st.a, q); Object.assign(st.b, q); st.ready = true; }
    draw();
    wake();
  }

  function stop() {
    if (st.raf) cancelAnimationFrame(st.raf);
    st.raf = 0;
    st.last = 0;
  }

  function wake() {
    if (!st.raf && st.visible && !document.hidden) st.raf = requestAnimationFrame(tick);
  }

  function tick(now) {
    st.raf = 0;
    if (!st.visible || document.hidden) { st.last = 0; return; }
    const dt = st.last ? Math.min(0.033, (now - st.last) / 1000) : 1 / 60;
    st.last = now;
    st.time += dt;
    st.blue += (st.blueT - st.blue) * Math.min(1, dt * 5);
    const q = getTarget();
    let settled = Math.abs(st.blueT - st.blue) <= 0.01;

    if (q) {
      if (!st.ready) { Object.assign(st.a, q); Object.assign(st.b, q); st.ready = true; }
      if (reduced) {
        [st.a, st.b].forEach((bx) => Object.assign(bx, { x: q.x, y: q.y, w: q.w, h: q.h, vx: 0, vy: 0, vw: 0, vh: 0 }));
        st.sats = [];
      } else {
        [st.a, st.b].forEach((bx, idx) => {
          const isLead = idx === st.lead;
          const k = isLead ? 210 : 60;
          const d = isLead ? 25 : 13;
          const scale = !isLead && now < st.lagUntil ? 0.04 : 1;
          bx.vx += (k * (q.x - bx.x) - d * bx.vx) * dt * scale;
          bx.vy += (k * (q.y - bx.y) - d * bx.vy) * dt * scale;
          bx.vw += (k * (q.w - bx.w) - d * bx.vw) * dt * scale;
          bx.vh += (k * (q.h - bx.h) - d * bx.vh) * dt * scale;
          bx.x += bx.vx * dt;
          bx.y += bx.vy * dt;
          bx.w = Math.max(0, bx.w + bx.vw * dt);
          bx.h = Math.max(0, bx.h + bx.vh * dt);
          if (Math.abs(q.x - bx.x) + Math.abs(q.y - bx.y) + Math.abs(q.w - bx.w) + Math.abs(bx.vx) + Math.abs(bx.vy) > 0.6) settled = false;
        });
        const leadB = st.lead === 0 ? st.a : st.b;
        const lagB = st.lead === 0 ? st.b : st.a;
        const dist = Math.hypot(leadB.x - lagB.x, leadB.y - lagB.y);
        if (!st.split && st.moving && dist > Math.min(leadB.w, leadB.h) + Math.min(lagB.w, lagB.h) + 6) {
          st.split = true;
          [0.3, 0.55, 0.8].forEach((f, i) => st.sats.push({ x: lagB.x + (leadB.x - lagB.x) * f + (i - 1) * 8, y: lagB.y + (leadB.y - lagB.y) * f, vx: (leadB.vx + lagB.vx) * 0.3, vy: (leadB.vy + lagB.vy) * 0.3, r: 7.5 - i * 1.2, k: 75 + i * 25 }));
        }
        st.sats = st.sats.filter((s) => {
          s.vx += (s.k * (leadB.x - s.x) - 9 * s.vx) * dt;
          s.vy += (s.k * (leadB.y - s.y) - 9 * s.vy) * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (Math.abs(leadB.x - s.x) < leadB.w * 0.8 && Math.abs(leadB.y - s.y) < leadB.h * 0.9) s.r -= dt * 30;
          return s.r > 0.6;
        });
        if (st.sats.length) settled = false;
      }
      if (st.moving && settled) { st.moving = false; if (!reduced) st.rips.push({ x: q.x, y: q.y, age: 0, amp: st.split ? 1 : 0.5 }); }
    }

    st.rips.forEach((r) => { r.age += dt; });
    st.rips = st.rips.filter((r) => r.age < 2.4);
    const pointerActive = now < st.mouse.idleAt;
    st.mouse.s += ((pointerActive ? 1 : 0) - st.mouse.s) * Math.min(1, dt * 7);
    draw();

    const needsMore = !settled || st.rips.length > 0 || pointerActive || st.mouse.s > 0.015 || st.moving;
    if (needsMore) st.raf = requestAnimationFrame(tick);
    else st.last = 0;
  }

  new ResizeObserver(() => requestAnimationFrame(resize)).observe(panelEl);
  new IntersectionObserver(([e]) => { st.visible = Boolean(e?.isIntersecting); st.visible ? wake() : stop(); }).observe(panelEl);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : wake()));
  resize();

  return {
    flow(lag = 90) {
      const q = getTarget();
      if (q) st.lead = Math.hypot(q.x - st.a.x, q.y - st.a.y) <= Math.hypot(q.x - st.b.x, q.y - st.b.y) ? 0 : 1;
      st.lagUntil = performance.now() + lag;
      st.moving = true;
      st.split = false;
      wake();
    },
    ripple(x, y, amp = 0.8) { st.rips.push({ x: x + PAD, y: y + PAD, age: 0, amp }); wake(); },
    shake() { if (reduced) return; const b = st.lead === 0 ? st.a : st.b; b.vx += 420; b.vw -= 160; st.moving = true; wake(); },
    setBlue(v) { st.blueT = v; wake(); },
    setDark(v) { st.dark = v ? 1 : 0; draw(); wake(); },
    pointer(x, y, on) { st.mouse.x = x + PAD; st.mouse.y = y + PAD; st.mouse.on = on; st.mouse.idleAt = on ? performance.now() + 900 : 0; wake(); },
    resize,
  };
}
