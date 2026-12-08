import { CARD_THEMES, renderCardSnapshot } from "./checkout-shaders.js";

export { CARD_THEMES };

export function buildCardShell(id, w, h) {
  const rad = Math.round(w * 0.052);
  const scene = document.createElement("div");
  scene.className = "wc-scene";
  scene.style.width = `${w}px`;
  scene.style.height = `${h}px`;
  scene.style.fontSize = `${(w * 0.042).toFixed(2)}px`;
  scene.style.setProperty("--nc-r", `${rad}px`);
  scene.innerHTML = `
    <div class="wc-shadow" aria-hidden="true"></div>
    <div class="wc-card">
      <div class="wc-edge" aria-hidden="true"></div>
      <div class="wc-face">
        <canvas class="wc-snap" aria-hidden="true"></canvas>
        <div class="wc-ui">
          <div class="wc-top">
            <span class="wc-logo">
              <svg width="20" height="14" viewBox="0 0 28 18" fill="currentColor" aria-hidden="true"><path d="M7.5 17h13.2a5.3 5.3 0 0 0 .8-10.5A7.2 7.2 0 0 0 7.8 5.4 5.8 5.8 0 0 0 7.5 17Z"/></svg>
              <span>kova</span>
            </span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M7.5 8.5a5 5 0 0 1 0 7M11 6a8.5 8.5 0 0 1 0 12M14.5 3.5a12 12 0 0 1 0 17"/></svg>
          </div>
          <svg class="wc-chip" viewBox="0 0 40 30" aria-hidden="true">
            <defs><linearGradient id="chip-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E7B0"/><stop offset=".5" stop-color="#D9B865"/><stop offset="1" stop-color="#F3DE98"/></linearGradient></defs>
            <rect x=".5" y=".5" width="39" height="29" rx="6" fill="url(#chip-${id})" stroke="rgba(120,90,20,.4)"/>
            <path d="M14 .5v29M26 .5v29M.5 10h13.5M26 10h13.5M.5 20h13.5M26 20h13.5M14 15h12" stroke="rgba(120,90,20,.4)" fill="none"/>
          </svg>
          <div class="wc-num"></div>
          <div class="wc-bottom">
            <div><span class="wc-lbl">Card holder</span><span class="wc-val wc-holder"></span></div>
            <div><span class="wc-lbl">Expires</span><span class="wc-val wc-exp"></span></div>
            <span class="wc-brand"></span>
          </div>
        </div>
      </div>
      <div class="wc-face wc-back" aria-hidden="true">
        <div class="wc-stripe"></div>
        <div class="wc-sigrow"><div class="wc-sig"></div><div class="wc-cvc"></div></div>
        <p class="wc-fine">KOVA Studio demo card · not a real payment card</p>
      </div>
    </div>
  `;
  return scene;
}

export function createSnapshotCard(opts) {
  const w = opts.width || 340;
  const h = Math.round(w / 1.586);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const scene = buildCardShell(opts.id, w, h);
  const snap = scene.querySelector(".wc-snap");
  const uiEl = scene.querySelector(".wc-ui");
  const backEl = scene.querySelector(".wc-back");
  const pal = CARD_THEMES[opts.theme] || CARD_THEMES.sky;
  scene.dataset.theme = opts.theme || "sky";
  scene.style.setProperty("--wc-fg", pal.fg);
  scene.style.setProperty("--wc-soft", pal.soft);
  backEl.style.setProperty("--nc-back", pal.back);
  scene.querySelector(".wc-num").textContent = opts.number || "";
  scene.querySelector(".wc-holder").textContent = opts.holder || "";
  scene.querySelector(".wc-exp").textContent = opts.expiry || "";
  scene.querySelector(".wc-brand").textContent = opts.brand || "";
  scene.querySelector(".wc-cvc").textContent = opts.cvc || "";
  renderCardSnapshot(snap, w, h, dpr, opts.theme || "sky");
  return {
    el: scene,
    face: scene.querySelector(".wc-face"),
    cardEl: scene.querySelector(".wc-card"),
    shadowEl: scene.querySelector(".wc-shadow"),
    uiEl,
    backEl,
  };
}
