import { AURA_WORLDS } from "./aura-data.js";
import { applyChrome, renderBagDrawer, renderGallery, renderWorldText } from "./aura-dom.js";
import { createAuraAtmosphere } from "./aura-fx.js";
import { createAuraOptics } from "./aura-optics.js";
import { I18N } from "./aura-i18n.js";
import { createAuraMist } from "./aura-mist.js";
import { createAuraSpritz } from "./aura-spritz.js";
import { mountWearAndMagnet } from "./aura-wear.js";

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const $ = (id) => document.getElementById(id);

let lang = "ar", active = 0, vol = 100, catFilter = "all", giftWrap = false;
let busy = false, wheelLock = 0, heroRect = null, activeAnims = [];
const bag = [];
const matchState = { mood: "royal", intensity: "extrait" };

const stage = $("aura-stage"), bgPrev = $("aura-bg-prev"), bgCurr = $("aura-bg-curr");
const bottlePrev = $("aura-bottle-prev"), flaconRig = $("aura-flacon-rig"), bottleHit = $("aura-bottle-hit");
const wmEl = $("aura-wm"), copyBox = $("aura-copy"), rightHud = $("aura-right-hud"), bagDrawer = $("aura-bag-drawer");
const wearCtrl = mountWearAndMagnet({
  rangeEl: $("aura-wear-range"), stagesEl: $("aura-wear-stages"), phaseEl: $("aura-wear-phase"),
  gridEl: $("aura-pyramid-grid"), btnSelectors: [".aura-spritz-btn", ".aura-add-btn"], reduced: REDUCED,
  getState: () => ({ world: AURA_WORLDS[active], lang, dict: I18N[lang] }),
});
const fx = createAuraAtmosphere($("aura-fx-canvas"), stage);
const optics = createAuraOptics({ stageEl: stage, flaconRig, bodyLitEl: $("aura-body-lit"), opticsEl: $("aura-bottle-optics"), causticCanvas: $("aura-caustic-canvas") });
const mist = createAuraMist($("aura-mist-canvas"), stage);
const spritzCtrl = createAuraSpritz({
  stageEl: stage, hitEl: bottleHit, bodyEl: $("aura-body-curr"), capEl: $("aura-cap-curr"),
  atomizerEl: $("aura-atomizer"), atomizerImg: $("aura-atomizer-img"), orificeEl: $("aura-orifice-anchor"),
});

function fireSpritz() { spritzCtrl.trigger(AURA_WORLDS[active], (ox, oy, rgb, dir, isLight) => mist.spritz(ox, oy, rgb, dir, isLight)); }

function preloadNeighbors(idx) {
  const n = AURA_WORLDS.length;
  [-1, 1].forEach((step) => {
    const w = AURA_WORLDS[(idx + step + n) % n];
    [w.bg, w.body, w.cap, w.atomizer].forEach((u) => { new Image().src = u; });
  });
}

function syncMatcher() {
  const hit = AURA_WORLDS.find((w) => w.mood === matchState.mood && w.intensity === matchState.intensity)
    || AURA_WORLDS.find((w) => w.mood === matchState.mood)
    || AURA_WORLDS[0];
  const c = hit[lang];
  $("aura-match-name").textContent = c.name;
  $("aura-match-desc").textContent = `${c.conc} — ${c.desc}`;
  $("aura-match-go").dataset.idx = String(AURA_WORLDS.indexOf(hit));
}

function mountWorldImmediate(idx) {
  const w = AURA_WORLDS[idx];
  spritzCtrl.cancel();
  mist.clear();
  document.body.dataset.world = w.id;
  fx.setScene(w);
  optics.setScene(w, true);
  bgCurr.src = w.bg;
  spritzCtrl.applyWorld(w, lang);
  wmEl.textContent = w[lang].wm;
  renderWorldText(w, idx, AURA_WORLDS.length, lang, vol, I18N[lang]);
  wearCtrl.syncWear(w, lang, I18N[lang]);
  preloadNeighbors(idx);
}

function goWorld(nextIdx, explicitDir) {
  const n = AURA_WORLDS.length;
  const target = ((nextIdx % n) + n) % n;
  if (target === active || busy) return;
  busy = true;
  spritzCtrl.cancel();
  mist.clear();

  const prevWorld = AURA_WORLDS[active];
  const nextWorld = AURA_WORLDS[target];
  const rawDir = explicitDir || (target > active ? 1 : -1);
  const visualDir = lang === "ar" ? -rawDir : rawDir;
  active = target;

  if (REDUCED) { mountWorldImmediate(target); busy = false; return; }

  fx.disperse(prevWorld.fx, prevWorld.mistRgb, visualDir);
  bgPrev.src = prevWorld.bg;
  bottlePrev.src = prevWorld.bottle;
  bgCurr.src = nextWorld.bg;
  spritzCtrl.applyWorld(nextWorld, lang);
  document.body.dataset.world = nextWorld.id;
  fx.setScene(nextWorld);
  optics.setScene(nextWorld, true);
  wmEl.textContent = nextWorld[lang].wm;
  renderWorldText(nextWorld, target, n, lang, vol, I18N[lang]);
  wearCtrl.syncWear(nextWorld, lang, I18N[lang]);
  preloadNeighbors(target);

  activeAnims.forEach((a) => a.cancel());
  activeAnims = [
    bgPrev.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 720, easing: "ease-out", fill: "forwards" }),
    bgCurr.animate([{ opacity: 0, transform: "scale(1.06)" }, { opacity: 1, transform: "scale(1.03)" }], { duration: 760, easing: EASE }),
    bottlePrev.animate([
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)" },
      { opacity: 0, transform: `translate3d(${-visualDir * 135}px, -18px, 0) scale(0.84) rotate(${-visualDir * 6}deg)` },
    ], { duration: 540, easing: "cubic-bezier(0.32, 0, 0.67, 0)", fill: "forwards" }),
    flaconRig.animate([
      { opacity: 0, transform: `translate3d(${visualDir * 135}px, 22px, 0) scale(0.88) rotate(${visualDir * 5}deg)` },
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)" },
    ], { duration: 780, easing: EASE }),
    wmEl.animate([
      { opacity: 0, transform: `translate3d(${visualDir * 44}px, -50%, 0)` },
      { opacity: 1, transform: "translate3d(0, -50%, 0)" },
    ], { duration: 740, easing: EASE }),
    rightHud.animate([
      { opacity: 0, transform: "translate3d(0, 14px, 0)" },
      { opacity: 1, transform: "translate3d(0, 0, 0)" },
    ], { duration: 580, delay: 90, easing: EASE, fill: "backwards" }),
  ];

  Array.from(copyBox.children).forEach((el, k) => {
    activeAnims.push(el.animate([{ opacity: 0, transform: "translate3d(0, 14px, 0)" }, { opacity: 1, transform: "translate3d(0, 0, 0)" }], { duration: 520, delay: 60 + k * 45, easing: EASE, fill: "backwards" }));
  });
  setTimeout(() => { busy = false; }, 680);
}

$("aura-lang-btn").addEventListener("click", () => {
  lang = lang === "ar" ? "en" : "ar";
  applyChrome(lang, I18N[lang], AURA_WORLDS, active, vol, catFilter, matchState, bag, giftWrap);
  mountWorldImmediate(active);
  syncMatcher();
});

$("aura-dots").addEventListener("click", (e) => { const b = e.target.closest("[data-idx]"); if (b) goWorld(Number(b.dataset.idx)); });
$("aura-prev").addEventListener("click", () => goWorld(active - 1, -1));
$("aura-next").addEventListener("click", () => goWorld(active + 1, 1));
bottleHit.addEventListener("pointerdown", () => spritzCtrl.prime());
bottleHit.addEventListener("click", fireSpritz);
$("aura-spritz-btn").addEventListener("pointerdown", () => spritzCtrl.prime());
$("aura-spritz-btn").addEventListener("click", fireSpritz);
document.querySelectorAll(".aura-size-btn").forEach((btn) => btn.addEventListener("click", () => {
  vol = Number(btn.dataset.ml);
  document.querySelectorAll(".aura-size-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  $("aura-price").textContent = `$${AURA_WORLDS[active].prices[vol]}`;
}));

function openBagDrawer() {
  const wasHidden = bagDrawer.hidden;
  bagDrawer.hidden = false;
  if (!wasHidden || REDUCED) return;
  const sx = lang === "ar" ? -24 : 24;
  bagDrawer.animate([{ opacity: 0, transform: `translate3d(${sx}px, -6px, 0) scale(0.97)` }, { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }], { duration: 280, easing: EASE });
}

$("aura-add-btn").addEventListener("click", () => {
  const w = AURA_WORLDS[active], d = I18N[lang], price = w.prices[vol];
  bag.push({ id: w.id, name: w[lang].name, vol: d.volLabels[vol], price, bottle: w.bottle, card: w.card });
  $("aura-bag-status").textContent = "";
  renderBagDrawer($("aura-bag-btn"), bagDrawer, bag, giftWrap, d);
  $("aura-toast").textContent = d.addedMsg(w[lang].name, d.volLabels[vol], `$${price}`);
  fireSpritz();
  openBagDrawer();
});

$("aura-bag-btn").addEventListener("click", () => { if (bagDrawer.hidden) openBagDrawer(); else bagDrawer.hidden = true; });
$("aura-bag-close").addEventListener("click", () => { bagDrawer.hidden = true; });
document.addEventListener("pointerdown", (e) => {
  if (!bagDrawer.hidden && !e.target.closest("#aura-bag-drawer, #aura-bag-btn, #aura-add-btn")) bagDrawer.hidden = true;
});
$("aura-gift-chk").addEventListener("change", (e) => { giftWrap = e.target.checked; renderBagDrawer($("aura-bag-btn"), bagDrawer, bag, giftWrap, I18N[lang]); });
$("aura-bag-list").addEventListener("click", (e) => {
  const b = e.target.closest("[data-rm]");
  if (!b) return;
  bag.splice(Number(b.dataset.rm), 1);
  renderBagDrawer($("aura-bag-btn"), bagDrawer, bag, giftWrap, I18N[lang]);
});
$("aura-bag-order").addEventListener("click", () => { if (bag.length) $("aura-bag-status").textContent = I18N[lang].bagDone; });

$("aura-cat-bar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  catFilter = b.dataset.cat;
  $("aura-cat-bar").querySelectorAll(".aura-cat-btn").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  renderGallery($("aura-gallery-grid"), AURA_WORLDS, lang, catFilter, I18N[lang]);
});
$("aura-gallery-grid").addEventListener("click", (e) => {
  const c = e.target.closest("[data-world-idx]");
  if (!c) return;
  goWorld(Number(c.dataset.worldIdx));
  stage.scrollIntoView({ behavior: "smooth" });
});

[["aura-moods", "mood"], ["aura-intensities", "intensity"]].forEach(([id, key]) => {
  $(id).addEventListener("click", (e) => {
    const b = e.target.closest("[data-val]");
    if (!b) return;
    matchState[key] = b.dataset.val;
    $(id).querySelectorAll(".aura-pill").forEach((p) => p.setAttribute("aria-checked", String(p === b)));
    syncMatcher();
  });
});
$("aura-match-go").addEventListener("click", (e) => { goWorld(Number(e.currentTarget.dataset.idx || 0)); stage.scrollIntoView({ behavior: "smooth" }); });

if (!REDUCED) {
  const refresh = () => { heroRect = stage.getBoundingClientRect(); };
  new ResizeObserver(refresh).observe(stage);
  refresh();
  stage.addEventListener("pointermove", (e) => {
    if (!heroRect || heroRect.width < 1) return;
    const lx = e.clientX - heroRect.left, ly = e.clientY - heroRect.top;
    const nx = (lx / heroRect.width - 0.5) * 2, ny = (ly / heroRect.height - 0.5) * 2;
    fx.setCursor(lx, ly);
    optics.setCursor(nx, ny);
    bgCurr.style.transform = `translate3d(${(-nx * 9).toFixed(1)}px, ${(-ny * 5).toFixed(1)}px, 0) scale(1.03)`;
    wmEl.style.transform = `translate3d(${(-nx * 18).toFixed(1)}px, calc(-50% + ${(-ny * 8).toFixed(1)}px), 0)`;
    bottleHit.style.transform = `translate3d(${(nx * 10).toFixed(1)}px, ${(ny * 5).toFixed(1)}px, 0)`;
  }, { passive: true });
  stage.addEventListener("pointerleave", () => {
    fx.setCursor(-9999, -9999);
    optics.setCursor(-0.34, -0.38);
    bgCurr.style.transform = "translate3d(0, 0, 0) scale(1.03)";
    wmEl.style.transform = "translate3d(0, -50%, 0)";
    bottleHit.style.transform = "translate3d(0, 0, 0)";
  });
}

let swipeX = 0;
stage.addEventListener("pointerdown", (e) => { swipeX = e.clientX; });
stage.addEventListener("pointerup", (e) => {
  const dx = e.clientX - swipeX;
  if (Math.abs(dx) > 58) goWorld(active + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") bagDrawer.hidden = true;
  else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    const d = (e.key === "ArrowRight" ? 1 : -1) * (lang === "ar" ? -1 : 1);
    goWorld(active + d, d);
  }
});
stage.addEventListener("wheel", (e) => {
  if (Math.abs(e.deltaX) > 36 && Date.now() - wheelLock > 720) { wheelLock = Date.now(); goWorld(active + (e.deltaX > 0 ? 1 : -1), e.deltaX > 0 ? 1 : -1); }
}, { passive: true });
window.addEventListener("scroll", () => { document.body.dataset.scrolled = String(window.scrollY > 40); }, { passive: true });

applyChrome(lang, I18N[lang], AURA_WORLDS, active, vol, catFilter, matchState, bag, giftWrap);
mountWorldImmediate(0);
syncMatcher();
