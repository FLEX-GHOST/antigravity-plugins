import { AURA_FRAGRANCES, AURA_INTENSITIES, AURA_MOODS } from "./aura-data.js";
import { createAuraAtmosphere, triggerAuraVeil } from "./aura-fx.js";

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

let active = 0;
let sizeMl = 100;
let bagCount = 0;
let busy = false;
let wheelLock = 0;
let heroRect = null;
const matchState = { mood: "velvet", intensity: "extrait" };

const stage = $("aura-stage");
const wideBg = $("aura-wide-bg");
const fgBottle = $("aura-fg-bottle");
const wmEl = $("aura-wm");
const copyBox = $("aura-copy");
const rightHud = $("aura-right-hud");
const veilCanvas = $("aura-veil-canvas");
const fx = createAuraAtmosphere($("aura-fx-canvas"), stage);

function renderWorld(idx, animate) {
  const f = AURA_FRAGRANCES[idx];
  document.body.dataset.world = f.id;
  fx.setKind(f.fxKind);

  wideBg.src = f.wideImg;
  wideBg.alt = `${f.name} atmospheric scene`;
  fgBottle.src = f.fgImg;
  fgBottle.alt = `AURA ${f.name} luxury perfume flacon`;
  wmEl.textContent = f.watermark;

  $("aura-kicker").textContent = `FRAGRANCE ${f.index} · ${f.family}`;
  $("aura-title").textContent = f.name;
  $("aura-poetic").textContent = f.poetic;
  $("aura-desc").textContent = f.desc;
  $("aura-note-tags").innerHTML = f.notes.map((n) => `<span>${n}</span>`).join("");
  $("aura-hud-conc").textContent = f.conc;
  $("aura-price").textContent = f.prices[sizeMl];
  $("aura-counter").textContent = `${f.index} / 0${AURA_FRAGRANCES.length}`;

  $("aura-hud-notes").innerHTML = f.pyramid.map((n) => `
    <div class="aura-hud-note">
      <div class="aura-hud-note-top"><span>${n.tier}</span><strong>${n.title}</strong></div>
      <div class="aura-bar"><i style="transform:scaleX(${(n.pct / 100).toFixed(2)})"></i></div>
    </div>
  `).join("");

  $("aura-pyramid-grid").innerHTML = f.pyramid.map((n) => `
    <article class="aura-note-card">
      <div class="aura-note-top"><span>${n.tier} Accord</span><span>${n.time}</span></div>
      <h3>${n.title}</h3>
      <p>${n.detail}</p>
      <div class="aura-bar"><i style="transform:scaleX(${(n.pct / 100).toFixed(2)})"></i></div>
    </article>
  `).join("");

  document.querySelectorAll(".aura-dot").forEach((b, k) => {
    b.setAttribute("aria-selected", String(k === idx));
  });

  if (animate && !REDUCED) {
    wideBg.animate([
      { transform: "scale(1.07)" },
      { transform: "scale(1.01)" },
    ], { duration: 720, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    fgBottle.animate([
      { transform: "translate3d(0, 26px, 0) scale(0.92)", opacity: 0.25 },
      { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
    ], { duration: 640, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    copyBox.animate([
      { transform: "translate3d(0, 20px, 0)", opacity: 0 },
      { transform: "translate3d(0, 0, 0)", opacity: 1 },
    ], { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    rightHud.animate([
      { transform: "translate3d(0, 16px, 0)", opacity: 0 },
      { transform: "translate3d(0, 0, 0)", opacity: 1 },
    ], { duration: 540, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }
}

function goWorld(nextIdx) {
  const n = AURA_FRAGRANCES.length;
  const target = ((nextIdx % n) + n) % n;
  if (target === active || busy) return;
  busy = true;
  const f = AURA_FRAGRANCES[target];
  triggerAuraVeil(veilCanvas, f.veil, () => {
    active = target;
    renderWorld(active, true);
  });
  setTimeout(() => { busy = false; }, REDUCED ? 80 : 660);
}

const dotsWrap = $("aura-dots");
dotsWrap.innerHTML = AURA_FRAGRANCES.map((f, i) =>
  `<button type="button" class="aura-dot" role="tab" aria-selected="${i === 0}" aria-label="${f.name}" data-idx="${i}"><span></span></button>`
).join("");
dotsWrap.addEventListener("click", (e) => {
  const b = e.target.closest("[data-idx]");
  if (b) goWorld(Number(b.dataset.idx));
});

$("aura-prev")?.addEventListener("click", () => goWorld(active - 1));
$("aura-next")?.addEventListener("click", () => goWorld(active + 1));

document.querySelectorAll(".aura-size-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    sizeMl = Number(btn.dataset.ml);
    document.querySelectorAll(".aura-size-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    $("aura-price").textContent = AURA_FRAGRANCES[active].prices[sizeMl];
  });
});

$("aura-add-btn")?.addEventListener("click", () => {
  bagCount += 1;
  const f = AURA_FRAGRANCES[active];
  $("aura-bag-btn").textContent = `BAG (${bagCount})`;
  $("aura-toast").textContent = `Added ${f.name} ${sizeMl}ml (${f.prices[sizeMl]})`;
});

const gallery = $("aura-gallery-grid");
gallery.innerHTML = AURA_FRAGRANCES.map((f, i) => `
  <button type="button" class="aura-gal-card" data-world-idx="${i}">
    <img src="${f.cardImg}" alt="AURA ${f.name}" width="840" height="1120" loading="lazy" decoding="async" />
    <div class="aura-gal-meta">
      <span class="aura-gal-fam">${f.index} · ${f.family}</span>
      <strong>${f.name}</strong>
      <p>${f.poetic}</p>
      <span class="aura-gal-price">${f.prices[100]} · 100ml</span>
    </div>
  </button>
`).join("");
gallery.addEventListener("click", (e) => {
  const c = e.target.closest("[data-world-idx]");
  if (!c) return;
  goWorld(Number(c.dataset.worldIdx));
  stage.scrollIntoView({ behavior: "smooth" });
});

function syncMatcher() {
  const hit = AURA_FRAGRANCES.find((f) => f.mood === matchState.mood && f.intensity === matchState.intensity)
    || AURA_FRAGRANCES.find((f) => f.mood === matchState.mood)
    || AURA_FRAGRANCES[0];
  $("aura-match-name").textContent = hit.name;
  $("aura-match-desc").textContent = `${hit.conc} — ${hit.desc}`;
  $("aura-match-go").dataset.idx = String(AURA_FRAGRANCES.indexOf(hit));
}

function wirePills(id, items, key) {
  const box = $(id);
  box.innerHTML = items.map((x) =>
    `<button type="button" class="aura-pill" role="radio" aria-checked="${x.id === matchState[key]}" data-val="${x.id}">${x.label}</button>`
  ).join("");
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-val]");
    if (!b) return;
    matchState[key] = b.dataset.val;
    box.querySelectorAll(".aura-pill").forEach((p) => p.setAttribute("aria-checked", String(p === b)));
    syncMatcher();
  });
}

wirePills("aura-moods", AURA_MOODS, "mood");
wirePills("aura-intensities", AURA_INTENSITIES, "intensity");
$("aura-match-go")?.addEventListener("click", (e) => {
  goWorld(Number(e.currentTarget.dataset.idx || 0));
  stage.scrollIntoView({ behavior: "smooth" });
});

if (!REDUCED) {
  const refreshRect = () => { heroRect = stage.getBoundingClientRect(); };
  new ResizeObserver(refreshRect).observe(stage);
  refreshRect();
  stage.addEventListener("pointermove", (e) => {
    if (!heroRect || heroRect.width < 1) return;
    const nx = ((e.clientX - heroRect.left) / heroRect.width - 0.5) * 2;
    const ny = ((e.clientY - heroRect.top) / heroRect.height - 0.5) * 2;
    fx.setPointer(nx, ny);
    wideBg.style.transform = `translate3d(${(-nx * 10).toFixed(1)}px, ${(-ny * 6).toFixed(1)}px, 0) scale(1.035)`;
    wmEl.style.transform = `translate3d(${(-nx * 20).toFixed(1)}px, ${(-ny * 10).toFixed(1)}px, 0)`;
    fgBottle.style.transform = `translate3d(${(nx * 11).toFixed(1)}px, ${(ny * 7).toFixed(1)}px, 0)`;
  }, { passive: true });
  stage.addEventListener("pointerleave", () => {
    fx.setPointer(0, 0);
    wideBg.style.transform = "translate3d(0, 0, 0) scale(1.02)";
    wmEl.style.transform = "translate3d(0, 0, 0)";
    fgBottle.style.transform = "translate3d(0, 0, 0)";
  });
}

let swipeX = 0;
stage.addEventListener("pointerdown", (e) => { swipeX = e.clientX; });
stage.addEventListener("pointerup", (e) => {
  const dx = e.clientX - swipeX;
  if (Math.abs(dx) > 58) goWorld(active + (dx < 0 ? 1 : -1));
});

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") goWorld(active + 1);
  else if (e.key === "ArrowLeft") goWorld(active - 1);
});

stage.addEventListener("wheel", (e) => {
  if (Math.abs(e.deltaX) > 36 && Date.now() - wheelLock > 720) {
    wheelLock = Date.now();
    goWorld(active + (e.deltaX > 0 ? 1 : -1));
  }
}, { passive: true });

window.addEventListener("scroll", () => {
  document.body.dataset.scrolled = String(window.scrollY > 40);
}, { passive: true });

renderWorld(0, false);
syncMatcher();
