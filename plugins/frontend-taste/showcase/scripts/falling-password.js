import { DT, PAD, R, STRIDE, applyCursorFlick, fallingPasswordMarkup, fpNoise, stepFallingPhysics } from "./falling-password-physics.js";

const PASS_KEY = "kova2026";
const EYE_OPEN = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.75"/></svg>`;
const EYE_OFF = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.75"/><path d="M4 20L20 4"/></svg>`;

export function mountFallingPassword(container) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const g = 2700, bounce = 0.42;
  let dots = [], nextId = 1, phase = "idle", reveal = false, peekTimer = 0, peekIdx = -1;
  let raf = 0, lastT = 0, accum = 0, stillTime = 0, ptrPrev = null, geo = null, okTimers = [];

  container.innerHTML = fallingPasswordMarkup(PASS_KEY, EYE_OFF);

  const shell = container.querySelector(".fp-shell");
  const card = container.querySelector("#fp-form");
  const pwBox = container.querySelector("#fp-pw-box");
  const pwInput = container.querySelector("#fp-pw");
  const eyeBtn = container.querySelector("#fp-eye");
  const checkEl = container.querySelector("#fp-check");
  const errEl = container.querySelector("#fp-err");
  const submitBtn = container.querySelector("#fp-submit");
  const stage = container.querySelector("#fp-stage");
  const caretEl = container.querySelector("#fp-caret");
  const lockBtn = container.querySelector("#fp-lock-btn");

  function measure() {
    const cr = card.getBoundingClientRect();
    const rel = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - cr.left - card.clientLeft, top: r.top - cr.top - card.clientTop, right: r.right - cr.left - card.clientLeft, bottom: r.bottom - cr.top - card.clientTop };
    };
    geo = { w: card.clientWidth, h: card.clientHeight, field: rel(pwBox), solid: [...card.querySelectorAll("[data-solid]")].map(rel) };
    return geo;
  }

  const slotAt = (slot) => [geo.field.left + PAD + STRIDE * (slot + 0.5) - pwInput.scrollLeft, (geo.field.top + geo.field.bottom) / 2];
  const insideField = (x) => x > geo.field.left + PAD - 1 && x < geo.field.right - 38;

  function paint(rem = 0) {
    if (!geo) measure();
    const val = pwInput.value;
    for (const d of dots) {
      if (d.mode === "slot") [d.x, d.y] = slotAt(d.slot);
      const isPeek = !reveal && d.mode === "slot" && d.slot === peekIdx;
      d.el.dataset.peek = String(isPeek);
      d.el.dataset.leaving = String(d.leaving);
      d.el.dataset.hidden = String((reveal && d.mode !== "free") || (d.mode === "join" && d.t >= 0.22));
      d.charEl.textContent = isPeek ? val[d.slot] || "" : "";
      d.el.style.visibility = d.mode === "free" || insideField(d.x) ? "visible" : "hidden";
      const ex = d.mode === "free" && d.t >= 0 ? rem : 0;
      d.el.style.transform = `translate3d(${(d.x + d.vx * ex - R).toFixed(2)}px,${(d.y - R).toFixed(2)}px,0)`;
    }
    const focused = document.activeElement === pwInput && !reveal && phase !== "checking" && phase !== "right";
    if (focused) {
      const [cx, cy] = slotAt((pwInput.selectionStart ?? val.length) - 0.5);
      caretEl.hidden = !insideField(cx);
      caretEl.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    } else caretEl.hidden = true;
  }

  function tick(now) {
    raf = 0;
    if (document.hidden || !card.isConnected) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    accum += dt;
    let active = false;
    for (const d of dots) {
      d.t += dt;
      if (d.mode === "free" && d.t < 0) active = true;
      if (d.mode === "join") {
        const u = Math.min(1, Math.max(0, d.t / 0.24));
        const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2;
        const [sx, sy] = slotAt(d.slot);
        d.x = sx + ((geo.field.left + geo.field.right) / 2 - sx) * ease;
        d.y = sy;
        if (d.t < 0.32) active = true;
      }
      if (d.leaving) { d.leaveT = (d.leaveT || 0) + dt; active = true; }
    }
    dots = dots.filter((d) => {
      if (d.leaving && d.leaveT > 0.24) { d.el.remove(); return false; }
      return true;
    });
    const free = dots.filter((d) => d.mode === "free" && d.t >= 0);
    while (accum >= DT) { stepFallingPhysics(free, geo, g, bounce); accum -= DT; }
    stillTime = free.some((d) => Math.hypot(d.vx, d.vy) > 24) ? 0 : stillTime + dt;
    paint(accum);
    if (active || (free.length > 0 && stillTime < 0.25)) raf = requestAnimationFrame(tick);
    else lastT = 0;
  }

  const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };

  function syncSlots() {
    measure();
    const len = pwInput.value.length;
    const prevCount = dots.filter((d) => d.mode === "slot").length;
    for (let s = prevCount; s < len; s += 1) {
      const [x, y] = slotAt(s);
      const old = dots.filter((d) => d.mode === "free" && !d.leaving).sort((a, b) => b.y - a.y || a.id - b.id)[0];
      if (old) old.leaving = true;
      const el = document.createElement("span");
      el.className = "fp-dot";
      el.innerHTML = `<span class="fp-dot-ball"></span><span class="fp-dot-char"></span>`;
      stage.append(el);
      dots.push({ id: nextId++, mode: "slot", slot: s, x, y, vx: 0, vy: 0, t: 0, leaving: false, el, charEl: el.querySelector(".fp-dot-char") });
    }
    dots = dots.filter((d) => { if (d.mode === "slot" && d.slot >= len) { d.el.remove(); return false; } return true; });
    clearTimeout(peekTimer);
    peekIdx = len - prevCount === 1 ? len - 1 : -1;
    if (peekIdx >= 0) peekTimer = setTimeout(() => { peekIdx = -1; paint(); }, 550);
    paint();
    wake();
  }

  pwInput.addEventListener("input", () => { pwInput.dataset.state = "idle"; errEl.textContent = ""; syncSlots(); });
  ["focus", "blur", "keyup", "click", "scroll"].forEach((ev) => pwInput.addEventListener(ev, () => paint()));
  eyeBtn.addEventListener("click", () => {
    reveal = !reveal;
    pwInput.type = reveal ? "text" : "password";
    pwInput.dataset.masked = String(!reveal);
    eyeBtn.innerHTML = reveal ? EYE_OPEN : EYE_OFF;
    eyeBtn.setAttribute("aria-pressed", String(reveal));
    eyeBtn.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    paint();
  });

  card.addEventListener("pointermove", (e) => {
    if (reduced || !geo) return;
    const r = card.getBoundingClientRect();
    const px = e.clientX - r.left - card.clientLeft;
    const py = e.clientY - r.top - card.clientTop;
    const now = performance.now();
    const prev = ptrPrev;
    ptrPrev = { x: px, y: py, at: now };
    if (prev && applyCursorFlick(dots, prev, px, py, now)) { stillTime = 0; wake(); }
  });
  card.addEventListener("pointerleave", () => { ptrPrev = null; });

  card.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (phase === "checking" || phase === "right") return;
    if (!pwInput.value) { pwInput.focus(); return; }
    measure();
    phase = "checking";
    submitBtn.textContent = "Signing in…";
    await new Promise((r) => setTimeout(r, 320));
    if (pwInput.value === PASS_KEY) {
      phase = "right";
      reveal = false;
      pwInput.type = "password";
      pwInput.dataset.masked = "true";
      pwInput.dataset.state = "right";
      pwBox.dataset.verified = "true";
      errEl.textContent = "";
      submitBtn.dataset.ok = "true";
      submitBtn.textContent = "Verified";
      const maxS = Math.max(1, pwInput.value.length - 1);
      for (const d of dots) {
        if (d.mode === "free") d.leaving = true;
        else { d.mode = "join"; d.t = -0.06 * (d.slot / maxS); }
      }
      wake();
      okTimers.forEach(clearTimeout);
      okTimers = [
        setTimeout(() => {
          dots.forEach((d) => { if (d.mode === "join") d.el.dataset.hidden = "true"; });
          checkEl.dataset.show = "true";
        }, reduced ? 20 : 250),
        setTimeout(() => { shell.dataset.unlocked = "true"; }, reduced ? 320 : 1180),
      ];
      return;
    }
    phase = "wrong";
    reveal = false;
    pwInput.type = "password";
    pwInput.dataset.masked = "true";
    pwInput.dataset.state = "wrong";
    errEl.textContent = `Wrong password. Try "${PASS_KEY}".`;
    submitBtn.textContent = "Sign in";
    if (!reduced) {
      card.animate([{ transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(7px)" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(0)" }], { duration: 340, easing: "ease-in-out" });
      const activeDots = dots.filter((d) => d.mode !== "free");
      const maxSlot = Math.max(0, ...activeDots.map((d) => d.slot));
      for (const d of activeDots) {
        d.mode = "free";
        d.t = -0.24 - (maxSlot - d.slot) * 0.026;
        d.vx = 255 + fpNoise(d.id + 5) * 45;
        d.vy = 0;
      }
      stillTime = 0;
      wake();
    } else { dots.forEach((d) => d.el.remove()); dots = []; }
    pwInput.value = "";
    pwInput.focus({ preventScroll: true });
    setTimeout(() => { if (phase === "wrong") phase = "idle"; }, 380);
  });

  lockBtn.addEventListener("click", () => {
    okTimers.forEach(clearTimeout);
    okTimers = [];
    shell.dataset.unlocked = "false";
    phase = "idle";
    checkEl.dataset.show = "false";
    pwBox.dataset.verified = "false";
    pwInput.value = "";
    pwInput.dataset.state = "idle";
    submitBtn.dataset.ok = "false";
    submitBtn.textContent = "Sign in";
    dots.forEach((d) => d.el.remove());
    dots = [];
    paint();
  });

  container.querySelectorAll("[data-fp-oauth]").forEach((btn) => {
    btn.addEventListener("click", () => { errEl.textContent = `OAuth redirect prepared for ${btn.dataset.fpOauth} (demo).`; });
  });
  new ResizeObserver(() => requestAnimationFrame(() => { measure(); paint(); })).observe(card);
  requestAnimationFrame(() => { measure(); paint(); });
}
