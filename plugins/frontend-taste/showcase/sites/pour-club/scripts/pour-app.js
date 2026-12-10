import { POUR_BUILDER, POUR_DRINKS } from "./pour-data.js";
import { createPourAmbientFX, triggerLiquidSplash } from "./pour-fx.js";

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

let active = 0;
let busy = false;
let heroRect = null;
const custom = { base: "matcha", milk: "oat", ice: "full", sweet: "25" };

const stage = $("pc-stage");
const wmEl = $("pc-wm");
const cupWrap = $("pc-cup-wrap");
const cupImg = $("pc-cup-img");
const copyEl = $("pc-copy");
const splashCanvas = $("pc-splash-canvas");
const fx = createPourAmbientFX($("pc-fx-canvas"), stage);

function renderDrink(idx, animate) {
  const d = POUR_DRINKS[idx];
  document.body.dataset.drink = d.id;
  fx.setKind(d.particle);

  wmEl.textContent = d.watermark;
  cupImg.src = d.img;
  cupImg.alt = `${d.name} iced drink`;
  $("pc-col-lbl").textContent = d.collection;
  $("pc-title").textContent = d.name;
  $("pc-tagline").textContent = d.tagline;
  $("pc-desc").textContent = d.desc;
  $("pc-tags").innerHTML = d.tags.map((t) => `<span>${t}</span>`).join("");
  $("pc-num-big").textContent = d.num;
  $("pc-num-tot").textContent = `/ 0${POUR_DRINKS.length}`;

  if (animate && !REDUCED) {
    cupWrap.animate([
      { transform: "translate3d(0, 48px, 0) scale(0.84) rotate(-6deg)", opacity: 0 },
      { transform: "translate3d(0, -6px, 0) scale(1.03) rotate(1.5deg)", opacity: 1, offset: 0.72 },
      { transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)", opacity: 1 },
    ], { duration: 640, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    wmEl.animate([
      { transform: "translate3d(0, -42%, 0) scale(0.94)", opacity: 0.2 },
      { transform: "translate3d(0, -50%, 0) scale(1)", opacity: 1 },
    ], { duration: 540, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    copyEl.animate([
      { transform: "translate3d(0, 20px, 0)", opacity: 0 },
      { transform: "translate3d(0, 0, 0)", opacity: 1 },
    ], { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }
}

function goDrink(nextIdx) {
  const n = POUR_DRINKS.length;
  const target = ((nextIdx % n) + n) % n;
  if (target === active || busy) return;
  busy = true;
  const d = POUR_DRINKS[target];
  triggerLiquidSplash(splashCanvas, d.splash, () => {
    active = target;
    renderDrink(active, true);
  });
  setTimeout(() => { busy = false; }, REDUCED ? 80 : 690);
}

$("pc-prev")?.addEventListener("click", () => goDrink(active - 1));
$("pc-next")?.addEventListener("click", () => goDrink(active + 1));

function buildRow(containerId, group) {
  const box = $(containerId);
  const subset = POUR_DRINKS.filter((d) => d.group === group);
  box.innerHTML = subset.map((d) => {
    const globalIdx = POUR_DRINKS.indexOf(d);
    return `
      <article class="pc-card" data-tone="${d.id}">
        <div class="pc-card-visual">
          <span class="pc-card-wm" aria-hidden="true">${d.watermark}</span>
          <img src="${d.img}" alt="${d.name}" width="840" height="1120" loading="lazy" decoding="async" />
        </div>
        <div class="pc-card-body">
          <span class="pc-card-num">${d.num} · ${d.price}</span>
          <h3>${d.name}</h3>
          <p>${d.desc}</p>
          <button type="button" class="pc-card-btn" data-pick="${globalIdx}">Explore Drink</button>
        </div>
      </article>
    `;
  }).join("");
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    goDrink(Number(b.dataset.pick));
    stage.scrollIntoView({ behavior: "smooth" });
  });
}

buildRow("pc-matcha-grid", "matcha");
buildRow("pc-coffee-grid", "coffee");

function syncBuilder() {
  const b = POUR_BUILDER.base.find((x) => x.id === custom.base);
  const m = POUR_BUILDER.milk.find((x) => x.id === custom.milk);
  const ic = POUR_BUILDER.ice.find((x) => x.id === custom.ice);
  const baseLayer = $("cup-base");
  const milkLayer = $("cup-milk");
  baseLayer.style.height = `${ic.baseH}%`;
  baseLayer.style.backgroundColor = b.color;
  milkLayer.style.height = `${ic.milkH}%`;
  milkLayer.style.backgroundColor = m.color;
  $("cup-ice").style.opacity = String(ic.op);
  $("b-title").textContent = `${m.label} ${b.label}`;
  $("b-summary").textContent = `${ic.label} · ${custom.sweet}% sweetness · ${b.mg} mg caffeine`;
}

function wireBuilder(id, key) {
  const box = $(id);
  box.innerHTML = POUR_BUILDER[key].map((o) =>
    `<button type="button" class="pc-pill" role="radio" aria-checked="${o.id === custom[key]}" data-val="${o.id}">${o.label}</button>`
  ).join("");
  box.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-val]");
    if (!btn) return;
    custom[key] = btn.dataset.val;
    box.querySelectorAll(".pc-pill").forEach((p) => p.setAttribute("aria-checked", String(p === btn)));
    syncBuilder();
    if (!REDUCED) {
      const stream = $("cup-stream");
      const b = POUR_BUILDER.base.find((x) => x.id === custom.base);
      stream.style.backgroundColor = b.color;
      stream.animate([
        { transform: "scaleY(0)", opacity: 0.9 },
        { transform: "scaleY(1)", opacity: 1, offset: 0.45 },
        { transform: "scaleY(0)", opacity: 0 },
      ], { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
  });
}

wireBuilder("b-base", "base");
wireBuilder("b-milk", "milk");
wireBuilder("b-ice", "ice");
wireBuilder("b-sweet", "sweet");

$("b-order-btn")?.addEventListener("click", () => {
  $("b-confirm").textContent = `Queued at bar: ${$("b-title").textContent} (${custom.sweet}% sweet).`;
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
    wmEl.style.transform = `translate3d(${(-nx * 18).toFixed(1)}px, calc(-50% + ${(-ny * 10).toFixed(1)}px), 0)`;
    cupImg.style.transform = `translate3d(${(nx * 12).toFixed(1)}px, ${(ny * 8).toFixed(1)}px, 0) rotate(${(nx * 2.4).toFixed(2)}deg)`;
  }, { passive: true });
  stage.addEventListener("pointerleave", () => {
    fx.setPointer(0, 0);
    wmEl.style.transform = "translate3d(0, -50%, 0)";
    cupImg.style.transform = "translate3d(0, 0, 0) rotate(0deg)";
  });
}

let swipeX = 0;
stage.addEventListener("pointerdown", (e) => { swipeX = e.clientX; });
stage.addEventListener("pointerup", (e) => {
  const dx = e.clientX - swipeX;
  if (Math.abs(dx) > 58) goDrink(active + (dx < 0 ? 1 : -1));
});

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") goDrink(active + 1);
  else if (e.key === "ArrowLeft") goDrink(active - 1);
});

window.addEventListener("scroll", () => {
  document.body.dataset.scrolled = String(window.scrollY > 40);
}, { passive: true });

renderDrink(0, false);
syncBuilder();
