const VALID_OTP = "482910";
const COUNT = 6;
const ORBIT_R = 32;
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function normalizeDigits(val) {
  return String(val || "")
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0))
    .replace(/\D/g, "");
}

export function mountOrbitalOtp(wrap, onStatus) {
  wrap.innerHTML = `
    <div class="otp-head">
      <label for="otp-0">One-time verification code</label>
      <button type="button" class="otp-fill-btn" id="otp-fill-demo">Autofill ${VALID_OTP}</button>
    </div>
    <div class="otp-stage" id="otp-stage" data-state="idle">
      <input id="otp-0" class="otp-hidden-input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" aria-label="6-digit verification code" />
      <svg class="otp-ring-track" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="34" stroke="currentColor" stroke-width="2" opacity="0.16" />
        <circle class="otp-ring-arc" cx="40" cy="40" r="34" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" pathLength="100" stroke-dasharray="28 72" />
      </svg>
      <div class="otp-cells" id="otp-cells" aria-hidden="true">
        ${Array.from({ length: COUNT }, (_, i) => `<span class="otp-cell" data-i="${i}" data-active="false" data-filled="false"><span class="otp-digit"></span><span class="otp-caret"></span></span>`).join("")}
      </div>
      <div class="otp-ok-wrap" aria-hidden="true">
        <span class="otp-ok-ring"></span>
        <svg class="otp-ok-svg" viewBox="0 0 52 52" fill="none">
          <circle cx="26" cy="26" r="23" fill="currentColor" opacity="0.14" />
          <circle class="otp-ok-circle" cx="26" cy="26" r="23" stroke="currentColor" stroke-width="3" pathLength="100" transform="rotate(-90 26 26)" />
          <path class="otp-ok-tick" d="M16 27l7 7 14-15" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" pathLength="100" />
        </svg>
      </div>
    </div>
    <div class="otp-actions">
      <span class="otp-hint-txt">Valid: ${VALID_OTP} · Try wrong digits to see recoil</span>
      <button type="button" class="otp-reset-btn" id="otp-reset" hidden>Try again</button>
    </div>
  `;

  const stage = wrap.querySelector("#otp-stage");
  const input = wrap.querySelector("#otp-0");
  const fillBtn = wrap.querySelector("#otp-fill-demo");
  const resetBtn = wrap.querySelector("#otp-reset");
  const cells = Array.from(wrap.querySelectorAll(".otp-cell"));
  const digits = cells.map((c) => c.querySelector(".otp-digit"));

  let state = "idle", code = "", raf = 0, lastT = 0, timers = [];
  let morph = 0, morphV = 0, morphTarget = 0;
  let spinAngle = 0, merge = 0, merging = false, homeX = [];

  function measureHomes() {
    const w = Math.max(240, stage.clientWidth);
    const cellW = Math.min(44, Math.floor((w - 28 - (COUNT - 1) * 7) / COUNT));
    const gap = Math.max(5, Math.min(8, Math.floor((w - 24 - COUNT * cellW) / (COUNT - 1))));
    const rowW = COUNT * cellW + (COUNT - 1) * gap;
    homeX = cells.map((c, i) => {
      c.style.width = `${cellW}px`;
      c.style.marginLeft = `${(-cellW / 2).toFixed(1)}px`;
      return -rowW / 2 + cellW / 2 + i * (cellW + gap);
    });
    paintCells();
  }

  function paintCells() {
    const radNow = ORBIT_R * Math.pow(Math.max(0, 1 - merge), 1.22);
    const scaleNow = 1 - morph * 0.34 - merge * 0.14;
    const hideMerged = state === "success" || merge >= 0.84;
    for (let i = 0; i < COUNT; i += 1) {
      const hx = homeX[i] || 0;
      const theta = -Math.PI / 2 + (i * Math.PI * 2) / COUNT + spinAngle;
      const ox = Math.cos(theta) * radNow;
      const oy = Math.sin(theta) * radNow;
      const x = hx + (ox - hx) * morph;
      const y = oy * morph;
      cells[i].style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${Math.max(0.2, scaleNow).toFixed(3)})`;
      cells[i].style.opacity = hideMerged ? "0" : "1";
      cells[i].style.visibility = hideMerged ? "hidden" : "visible";
      const dOp = merging ? Math.max(0, 1 - merge * 1.9) : 1;
      digits[i].style.opacity = dOp.toFixed(3);
      digits[i].style.transform = `scale(${(0.5 + dOp * 0.5).toFixed(3)})`;
    }
  }

  function tick(now) {
    raf = 0;
    if (document.hidden || !stage.isConnected) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;

    morphV += ((morphTarget - morph) * 175 - morphV * 19) * dt;
    morph = Math.max(0, Math.min(1.15, morph + morphV * dt));

    if (state === "orbit" || state === "merge") {
      const speed = state === "merge" ? 4.6 + merge * 6.8 : 4.2;
      spinAngle += speed * dt;
    }
    if (merging) {
      merge = Math.min(1, merge + dt * 2.25);
      if (merge >= 1) {
        merging = false;
        state = "success";
        stage.dataset.state = "success";
        resetBtn.hidden = false;
        onStatus?.("success", `Code ${code} verified — access granted.`);
      }
    }

    paintCells();
    const settled = state === "idle" || state === "success" || state === "error";
    const stillMoving = !settled || Math.abs(morphTarget - morph) > 0.004 || Math.abs(morphV) > 0.01;
    if (stillMoving) raf = requestAnimationFrame(tick);
    else { morph = morphTarget; morphV = 0; lastT = 0; paintCells(); }
  }

  const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  function syncText(prevLen) {
    const focused = document.activeElement === input && state === "idle";
    const activeIdx = Math.min(code.length, COUNT - 1);
    for (let i = 0; i < COUNT; i += 1) {
      const ch = code[i] || "";
      digits[i].textContent = ch;
      cells[i].dataset.filled = String(Boolean(ch));
      cells[i].dataset.active = String(focused && i === activeIdx);
      if (!REDUCED && ch && i >= prevLen) {
        digits[i].animate([
          { transform: "translate3d(0, 10px, 0) scale(0.62)", opacity: 0 },
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
        ], { duration: 220, easing: "cubic-bezier(0.22, 1.38, 0.36, 1)" });
      }
    }
  }

  function verify(val) {
    if (state !== "idle" || val.length !== COUNT) return;
    clearTimers();
    if (REDUCED) {
      if (val === VALID_OTP) {
        state = "success";
        stage.dataset.state = "success";
        resetBtn.hidden = false;
        input.blur();
        paintCells();
        onStatus?.("success", `Code ${val} verified.`);
      } else {
        state = "error";
        stage.dataset.state = "error";
        onStatus?.("error", `Wrong code (${val}). Type again or try ${VALID_OTP}.`);
        timers.push(setTimeout(() => reset(true), 520));
      }
      return;
    }

    state = "orbit";
    stage.dataset.state = "orbit";
    morphTarget = 1;
    merge = 0;
    merging = false;
    onStatus?.("orbit", "Verifying 6-digit code…");
    wake();

    timers.push(setTimeout(() => {
      if (val === VALID_OTP) {
        state = "merge";
        stage.dataset.state = "merge";
        merging = true;
        input.blur();
        wake();
      } else {
        state = "error";
        stage.dataset.state = "error";
        morphTarget = 0;
        wake();
        onStatus?.("error", `Wrong code (${val}). Type again or try ${VALID_OTP}.`);
        timers.push(setTimeout(() => {
          stage.animate([
            { transform: "translateX(0)" }, { transform: "translateX(-9px)" },
            { transform: "translateX(9px)" }, { transform: "translateX(-6px)" },
            { transform: "translateX(5px)" }, { transform: "translateX(0)" },
          ], { duration: 300, easing: "ease-in-out" });
        }, 180));
        timers.push(setTimeout(() => reset(true), 640));
      }
    }, 620));
  }

  function reset(refocus = false) {
    clearTimers();
    state = "idle";
    stage.dataset.state = "idle";
    code = "";
    input.value = "";
    morphTarget = 0;
    merge = 0;
    merging = false;
    spinAngle = 0;
    resetBtn.hidden = true;
    measureHomes();
    if (refocus) {
      input.focus({ preventScroll: true });
      try { input.setSelectionRange(0, 0); } catch {}
    }
    syncText(0);
    wake();
  }

  stage.addEventListener("pointerdown", () => {
    if (state === "error") reset(true);
    else if (state === "idle") requestAnimationFrame(() => input.focus({ preventScroll: true }));
  });
  input.addEventListener("keydown", (e) => {
    if (state === "error" && (e.key === "Backspace" || normalizeDigits(e.key).length === 1)) {
      reset(false);
    }
  });
  input.addEventListener("input", () => {
    if (state === "error") reset(false);
    if (state !== "idle") { input.value = code; return; }
    const prevLen = code.length;
    code = normalizeDigits(input.value).slice(0, COUNT);
    input.value = code;
    syncText(prevLen);
    if (code.length === COUNT) verify(code);
  });
  ["focus", "blur"].forEach((ev) => input.addEventListener(ev, () => syncText(code.length)));

  fillBtn.addEventListener("click", () => {
    reset(false);
    VALID_OTP.split("").forEach((ch, idx) => {
      timers.push(setTimeout(() => {
        const prevLen = code.length;
        code += ch;
        input.value = code;
        syncText(prevLen);
        if (code.length === COUNT) verify(code);
      }, REDUCED ? 0 : idx * 55));
    });
  });

  resetBtn.addEventListener("click", () => { reset(true); onStatus?.("idle", ""); });
  new ResizeObserver(() => requestAnimationFrame(measureHomes)).observe(stage);
  requestAnimationFrame(() => { measureHomes(); syncText(0); });

  return { verifyCurrent: () => verify(code), getCode: () => code, reset };
}
