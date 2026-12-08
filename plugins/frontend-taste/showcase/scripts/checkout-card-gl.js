import { CARD_FS, CARD_THEMES, createGlProgram } from "./checkout-shaders.js";

const CARD_UNIFORMS = ["uRes", "uDpr", "uTime", "uTilt", "uLevel", "uSlope", "uWave", "uA", "uB", "uW", "uR", "uBub", "uOk", "uRip"];

export function createLiveCardEngine(w) {
  const h = Math.round(w / 1.586);
  const rad = Math.round(w * 0.052);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  const canvas = document.createElement("canvas");
  canvas.className = "wc-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;

  const glc = createGlProgram(canvas, CARD_FS, CARD_UNIFORMS);
  const ripBuf = new Float32Array(16);
  const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = rm.matches;
  rm.addEventListener("change", () => { reduced = rm.matches; });

  let host = null;
  let hostScene = null;
  let hostCard = null;
  let hostShadow = null;
  let io = null;

  const st = {
    theme: "sky",
    flipped: false,
    level: 0.42,
    bubbles: false,
    success: false,
    tx: 0, ty: 0, tvx: 0, tvy: 0,
    ax: 0, ay: 0, aimOn: false,
    flipA: 0, flipV: 0,
    slope: 0, slopeV: 0,
    lvl: 0.42, lvlV: 0,
    ok: 0, rips: [], time: 0, last: 0, lastDraw: 0, raf: 0, visible: false, rect: null,
  };

  function renderFrame() {
    if (hostCard) hostCard.style.transform = `rotateX(${(-st.ty * 13).toFixed(2)}deg) rotateY(${(st.tx * 17 + st.flipA).toFixed(2)}deg) rotateZ(${(st.tx * 2.2).toFixed(2)}deg)`;
    if (hostShadow) hostShadow.style.transform = `translate(${(st.tx * 14).toFixed(1)}px,${(18 + st.ty * 8).toFixed(1)}px) scale(${(0.92 - Math.abs(st.ty) * 0.04).toFixed(3)})`;
    if (!glc) return;
    const { gl, u } = glc;
    const pal = CARD_THEMES[st.theme] || CARD_THEMES.sky;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform1f(u.uTime, st.time);
    gl.uniform2f(u.uTilt, st.tx, st.ty);
    gl.uniform1f(u.uLevel, st.lvl);
    gl.uniform1f(u.uSlope, st.slope);
    gl.uniform1f(u.uWave, reduced ? 0 : Math.min(1.2 + Math.abs(st.slopeV) * 6 + Math.abs(st.lvlV) * 30, 6));
    gl.uniform3fv(u.uA, pal.a);
    gl.uniform3fv(u.uB, pal.b);
    gl.uniform3fv(u.uW, pal.w);
    gl.uniform1f(u.uR, rad);
    gl.uniform1f(u.uBub, st.bubbles && !reduced ? 1 : 0);
    gl.uniform1f(u.uOk, st.ok);
    ripBuf.fill(0);
    const recent = st.rips.slice(-4);
    for (let i = 0; i < recent.length; i += 1) {
      ripBuf[i * 4] = recent[i].x;
      ripBuf[i * 4 + 2] = recent[i].age;
      ripBuf[i * 4 + 3] = recent[i].amp;
    }
    gl.uniform4fv(u.uRip, ripBuf);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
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
    const activeAnim = st.aimOn || st.rips.length > 0 || st.bubbles || Math.abs((st.flipped ? 180 : 0) - st.flipA) > 0.25 || Math.abs(st.level - st.lvl) > 0.004 || Math.abs((st.success ? 1 : 0) - st.ok) > 0.01;
    if (now - st.lastDraw >= (activeAnim ? 16 : 45)) {
      const dt = st.last ? Math.min(0.034, (now - st.last) / 1000) : 1 / 60;
      st.last = now;
      st.lastDraw = now;
      st.time += dt;
      const aimX = st.aimOn ? st.ax : reduced ? 0 : Math.sin(st.time * 0.7) * 0.16;
      const aimY = st.aimOn ? st.ay : reduced ? 0 : Math.sin(st.time * 0.53 + 1) * 0.1;
      st.tvx += (60 * (aimX - st.tx) - 11 * st.tvx) * dt;
      st.tvy += (60 * (aimY - st.ty) - 11 * st.tvy) * dt;
      st.tx += st.tvx * dt;
      st.ty += st.tvy * dt;
      const prevFlip = st.flipA;
      st.flipV += (150 * ((st.flipped ? 180 : 0) - st.flipA) - 17 * st.flipV) * dt;
      st.flipA += st.flipV * dt;
      if (Math.abs(st.flipA - prevFlip) > 0.2) st.slopeV += (st.flipV > 0 ? 1 : -1) * dt * 1.4;
      st.slopeV += (26 * (-st.tx * 0.075 - st.slope) - 1.6 * st.slopeV) * dt;
      st.slope = Math.max(-0.35, Math.min(0.35, st.slope + st.slopeV * dt));
      st.lvlV += (14 * (st.level - st.lvl) - 5 * st.lvlV) * dt;
      st.lvl += st.lvlV * dt;
      st.ok += ((st.success ? 1 : 0) - st.ok) * Math.min(1, dt * 4);
      st.rips.forEach((r) => { r.age += dt; });
      st.rips = st.rips.filter((r) => r.age < 2);
      renderFrame();
    }
    if (!reduced || activeAnim) st.raf = requestAnimationFrame(tick);
    else st.last = 0;
  }

  function attach(cardShell, opts = {}) {
    if (hostCard && hostCard !== cardShell.cardEl) hostCard.style.transform = "";
    if (hostShadow && hostShadow !== cardShell.shadowEl) hostShadow.style.transform = "";
    io?.disconnect();
    host = cardShell;
    hostScene = cardShell.el;
    hostCard = cardShell.cardEl;
    hostShadow = cardShell.shadowEl;
    host.face.insertBefore(canvas, host.uiEl);
    io = new IntersectionObserver(([e]) => { st.visible = Boolean(e?.isIntersecting); st.visible ? wake() : stop(); });
    io.observe(hostScene);
    st.rect = null;
    update(opts);
  }

  function update(data) {
    if (!host) return;
    if (data.theme) {
      st.theme = data.theme;
      const pal = CARD_THEMES[st.theme] || CARD_THEMES.sky;
      hostScene.dataset.theme = st.theme;
      hostScene.style.setProperty("--wc-fg", pal.fg);
      hostScene.style.setProperty("--wc-soft", pal.soft);
      host.backEl.style.setProperty("--nc-back", pal.back);
    }
    if (data.number !== undefined) hostScene.querySelector(".wc-num").textContent = data.number;
    if (data.holder !== undefined) hostScene.querySelector(".wc-holder").textContent = data.holder;
    if (data.expiry !== undefined) hostScene.querySelector(".wc-exp").textContent = data.expiry;
    if (data.brand !== undefined) hostScene.querySelector(".wc-brand").textContent = data.brand;
    if (data.cvc !== undefined) hostScene.querySelector(".wc-cvc").textContent = data.cvc;
    if (data.flipped !== undefined) st.flipped = data.flipped;
    if (data.level !== undefined) st.level = data.level;
    if (data.bubbles !== undefined) st.bubbles = data.bubbles;
    if (data.success !== undefined) st.success = data.success;
    renderFrame();
    wake(1200);
  }

  function bindInteractive(sceneEl) {
    sceneEl.addEventListener("pointerenter", () => { if (sceneEl === hostScene) st.rect = sceneEl.getBoundingClientRect(); });
    sceneEl.addEventListener("pointermove", (e) => {
      if (sceneEl !== hostScene || e.pointerType === "touch") return;
      const r = st.rect || sceneEl.getBoundingClientRect();
      st.ax = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      st.ay = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      st.aimOn = true;
      wake();
    });
    sceneEl.addEventListener("pointerleave", () => { if (sceneEl === hostScene) { st.aimOn = false; st.rect = null; wake(); } });
    sceneEl.addEventListener("pointerdown", (e) => {
      if (sceneEl !== hostScene) return;
      const r = st.rect || sceneEl.getBoundingClientRect();
      st.rips.push({ x: e.clientX - r.left, age: 0, amp: 0.8 });
      wake();
    });
  }

  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : wake()));

  return {
    attach,
    update,
    bindInteractive,
    splash(amp = 1) {
      st.rips.push({ x: w * 0.5, age: 0, amp });
      st.lvlV += 0.25 * amp;
      wake();
    },
  };
}
