const DECK_PLATES = [
  { id: "p1", code: "PLATE 01", title: "Refractive Optics", note: "Isolated z-index: 0 lens layer with 4.5:1 foreground contrast scrim.", tone: "cobalt" },
  { id: "p2", code: "PLATE 02", title: "Single Key Light", note: "145° upper-left directional lighting with zero floating AI halos.", tone: "terracotta" },
  { id: "p3", code: "PLATE 03", title: "1D Spring Physics", note: "Coupled 2-substep collision transfer and damped pendulum tags.", tone: "pine" },
  { id: "p4", code: "PLATE 04", title: "OKLCH Token Vault", note: "47 verified Light + Dark palettes mapped via @theme inline.", tone: "slate" },
];

export function mountFanDeckAndAuth(deckRoot, authRoot) {
  if (deckRoot) mountDeck(deckRoot);
  if (authRoot) mountAuth(authRoot);
}

function mountDeck(root) {
  let active = 1;
  const stage = document.createElement("div");
  stage.className = "fandeck-stage";
  const controls = document.createElement("div");
  controls.className = "fandeck-controls";
  const summary = document.createElement("p");
  summary.className = "fandeck-summary";
  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "icon-btn";
  nextBtn.textContent = "Next plate";
  controls.append(summary, nextBtn);
  root.append(stage, controls);

  const cards = DECK_PLATES.map((plate, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fandeck-card";
    btn.dataset.tone = plate.tone;
    btn.innerHTML = `<span class="fandeck-code">${plate.code}</span><div><div class="fandeck-title">${plate.title}</div></div>`;
    btn.addEventListener("click", () => { active = idx; sync(); });
    stage.append(btn);
    return btn;
  });

  nextBtn.addEventListener("click", () => { active = (active + 1) % DECK_PLATES.length; sync(); });

  function sync() {
    const mid = (DECK_PLATES.length - 1) / 2;
    cards.forEach((el, idx) => {
      const off = idx - mid;
      el.style.setProperty("--offset", String(off));
      el.style.setProperty("--abs", String(Math.abs(off)));
      el.dataset.active = String(idx === active);
      el.style.zIndex = idx === active ? "10" : String(5 - Math.abs(idx - active));
    });
    summary.textContent = `${DECK_PLATES[active].code}: ${DECK_PLATES[active].note}`;
  }
  sync();
}

function mountAuth(root) {
  let mode = "password";
  let showPw = false;

  root.innerHTML = `
    <div class="segmented" role="radiogroup" aria-label="Authentication method">
      <button type="button" id="auth-tab-pw" class="seg-btn" role="radio" aria-checked="true">Password</button>
      <button type="button" id="auth-tab-magic" class="seg-btn" role="radio" aria-checked="false">Magic Link</button>
      <button type="button" id="auth-tab-otp" class="seg-btn" role="radio" aria-checked="false">6-Digit OTP</button>
    </div>
    <form id="kova-auth-form" class="auth-form" novalidate>
      <div class="field">
        <label for="auth-email">Work email</label>
        <input id="auth-email" name="email" type="email" autocomplete="email" placeholder="alex@kova.studio" required />
      </div>
      <div id="auth-pw-wrap" class="field">
        <label for="auth-password">Password</label>
        <div class="field-input-row">
          <input id="auth-password" name="password" type="password" autocomplete="current-password" placeholder="Enter password" />
          <button type="button" id="pw-toggle" class="pw-toggle" aria-pressed="false" aria-label="Show password">Show</button>
        </div>
      </div>
      <div id="auth-otp-wrap" class="field" hidden>
        <label for="otp-0">One-time verification code</label>
        <div class="otp-row">
          ${Array.from({ length: 6 }, (_, i) => `<input id="otp-${i}" class="otp-slot" inputmode="numeric" maxlength="6" autocomplete="${i === 0 ? "one-time-code" : "off"}" aria-label="Digit ${i + 1}" />`).join("")}
        </div>
      </div>
      <button type="submit" id="auth-submit" class="btn-primary">Sign in with password</button>
    </form>
    <div class="oauth-divider"><span>or continue with</span></div>
    <div class="oauth-grid">
      <button type="button" class="btn-outline" data-oauth="Google">Google</button>
      <button type="button" class="btn-outline" data-oauth="GitHub">GitHub</button>
    </div>
    <p id="auth-status" class="auth-status" aria-live="polite"></p>
  `;

  const tabs = {
    password: root.querySelector("#auth-tab-pw"),
    magic: root.querySelector("#auth-tab-magic"),
    otp: root.querySelector("#auth-tab-otp"),
  };
  const pwWrap = root.querySelector("#auth-pw-wrap");
  const otpWrap = root.querySelector("#auth-otp-wrap");
  const otpInputs = Array.from(root.querySelectorAll(".otp-slot"));
  const pwInput = root.querySelector("#auth-password");
  const pwToggle = root.querySelector("#pw-toggle");
  const submitBtn = root.querySelector("#auth-submit");
  const status = root.querySelector("#auth-status");

  function setMode(next) {
    mode = next;
    Object.entries(tabs).forEach(([k, btn]) => btn.setAttribute("aria-checked", String(k === mode)));
    pwWrap.hidden = mode !== "password";
    otpWrap.hidden = mode !== "otp";
    submitBtn.textContent = mode === "password" ? "Sign in with password" : mode === "magic" ? "Send one-time magic link" : "Verify 6-digit code";
    status.textContent = "";
  }

  Object.entries(tabs).forEach(([k, btn]) => btn.addEventListener("click", () => setMode(k)));

  otpInputs.forEach((slot, idx) => {
    slot.addEventListener("input", () => {
      const digits = slot.value.replace(/\D/g, "");
      if (!digits) { slot.value = ""; return; }
      digits.slice(0, otpInputs.length - idx).split("").forEach((ch, offset) => {
        otpInputs[idx + offset].value = ch;
      });
      otpInputs[Math.min(idx + digits.length, otpInputs.length - 1)].focus();
    });
    slot.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !slot.value && idx > 0) otpInputs[idx - 1].focus();
    });
    slot.addEventListener("paste", (e) => {
      const digits = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
      if (!digits) return;
      e.preventDefault();
      digits.split("").forEach((ch, j) => { if (otpInputs[j]) otpInputs[j].value = ch; });
      otpInputs[Math.min(digits.length, 5)].focus();
    });
  });

  pwToggle.addEventListener("click", () => {
    showPw = !showPw;
    pwInput.type = showPw ? "text" : "password";
    pwToggle.textContent = showPw ? "Hide" : "Show";
    pwToggle.setAttribute("aria-pressed", String(showPw));
  });

  root.querySelector("#kova-auth-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = root.querySelector("#auth-email").value.trim();
    if (!email || !email.includes("@")) { status.textContent = "Enter a valid work email first."; return; }
    if (mode === "otp") {
      const code = otpInputs.map((i) => i.value).join("");
      status.textContent = code.length === 6 ? `Verified OTP ${code} for ${email} (demo).` : "Enter all 6 digits to verify OTP.";
      return;
    }
    status.textContent = mode === "password" ? `Authenticated ${email} via password flow (demo).` : `Sent magic link to ${email} (demo).`;
  });

  root.querySelectorAll("[data-oauth]").forEach((btn) => {
    btn.addEventListener("click", () => { status.textContent = `OAuth redirect prepared for ${btn.dataset.oauth} (demo).`; });
  });
}
