import { ASSEMBLY_STEPS, ROLL_OPTIONS, SUSHI_DISHES } from "./sushi-data.js";
import { SWEEP_TINTS, burstIngredientArc, createSushiAmbient, triggerSoySweep } from "./sushi-fx.js";

const N = SUSHI_DISHES.length;
const STEP_ANGLE = (Math.PI * 2) / N;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ambient = createSushiAmbient(document.getElementById("sv-ambient"), document.getElementById("conveyor"));
const sweepCanvas = document.getElementById("sv-sweep");
let angle = Math.PI / 2, targetAngle = Math.PI / 2, vel = 0, activeIdx = 0, raf = 0, lastT = 0;
let dragging = false, dragX = 0, stageW = 900, stageH = 390, liftTimer = 0, manualScrub = false;
const $ = (id) => document.getElementById(id);
const stage = $("sv-stage"), platesWrap = $("sv-plates"), chopsticks = $("sv-chopsticks");
const kickerEl = $("sv-kicker"), titleEl = $("sv-title"), descEl = $("sv-desc");
const ingsEl = $("sv-ings"), counterEl = $("sv-counter"), dishGrid = $("sv-dish-grid");

const plateEls = SUSHI_DISHES.map((d, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sv-plate";
  btn.setAttribute("aria-label", `Select ${d.name}`);
  btn.innerHTML = `<img src="${d.img}" alt="${d.name}" width="720" height="720" decoding="async" draggable="false" />`;
  btn.addEventListener("click", () => selectIndex(i));
  platesWrap.append(btn);
  return btn;
});

function syncDishCopy(i) {
  const d = SUSHI_DISHES[i];
  document.body.dataset.dish = d.id;
  ambient.setAccent(SWEEP_TINTS[i % SWEEP_TINTS.length]);
  kickerEl.textContent = `WORLD ${d.num} / 0${N} · EVERY BITE. A DIFFERENT WORLD.`;
  titleEl.textContent = d.name;
  descEl.textContent = d.desc;
  counterEl.textContent = `${d.num} / 0${N}`;
  ingsEl.innerHTML = d.ingredients.map((x) => `<span class="sv-ing-chip">${x}</span>`).join("");
  plateEls.forEach((el, k) => { el.dataset.active = String(k === i); });
}

function layoutPlates() {
  const plateW = stageW < 960 ? 168 : 230;
  const rx = Math.min(400, stageW * 0.37);
  const ry = stageW < 960 ? 64 : 84;
  const cx = stageW / 2 - plateW / 2;
  const cy = stageH * 0.5 - plateW / 2;
  for (let i = 0; i < N; i += 1) {
    const theta = angle - i * STEP_ANGLE;
    const depth = (Math.sin(theta) + 1) / 2;
    const x = cx + Math.cos(theta) * rx;
    const y = cy + Math.sin(theta) * ry;
    const sc = 0.56 + 0.44 * depth;
    const el = plateEls[i];
    el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(3)})`;
    el.style.opacity = (0.45 + 0.55 * depth).toFixed(3);
    el.style.zIndex = String(Math.round(10 + depth * 30));
  }
}

function tick(now) {
  raf = 0;
  if (document.hidden) { lastT = 0; return; }
  const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
  lastT = now;
  if (!dragging) {
    const diff = targetAngle - angle;
    const acc = diff * 54 - vel * 12.5;
    vel += acc * dt;
    angle += vel * dt;
    if (Math.abs(diff) < 0.0015 && Math.abs(vel) < 0.004) {
      angle = targetAngle;
      vel = 0;
      layoutPlates();
      lastT = 0;
      return;
    }
  }
  layoutPlates();
  raf = requestAnimationFrame(tick);
}

function wake() {
  if (reduced) { angle = targetAngle; layoutPlates(); return; }
  if (!raf) raf = requestAnimationFrame(tick);
}

function selectIndex(nextIdx, withSweep = false) {
  const norm = ((nextIdx % N) + N) % N;
  const apply = () => {
    const curTurn = Math.round((targetAngle - Math.PI / 2) / (Math.PI * 2));
    let cand = Math.PI / 2 + norm * STEP_ANGLE + curTurn * Math.PI * 2;
    while (cand - targetAngle > Math.PI) cand -= Math.PI * 2;
    while (cand - targetAngle < -Math.PI) cand += Math.PI * 2;
    targetAngle = cand;
    activeIdx = norm;
    syncDishCopy(activeIdx);
    wake();
  };
  if (withSweep && norm !== activeIdx) triggerSoySweep(sweepCanvas, SWEEP_TINTS[norm], apply);
  else apply();
}

stage.addEventListener("pointerdown", (e) => {
  if (e.target.closest(".sv-plate")) return;
  dragging = true;
  dragX = e.clientX;
  vel = 0;
  stage.setPointerCapture(e.pointerId);
});

stage.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - dragX;
  dragX = e.clientX;
  angle += dx * 0.0065;
  targetAngle = angle;
  layoutPlates();
});

function releaseDrag(e) {
  if (!dragging) return;
  dragging = false;
  if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
  const nearest = Math.round((angle - Math.PI / 2) / STEP_ANGLE);
  targetAngle = Math.PI / 2 + nearest * STEP_ANGLE;
  activeIdx = ((nearest % N) + N) % N;
  syncDishCopy(activeIdx);
  wake();
}

stage.addEventListener("pointerup", releaseDrag);
stage.addEventListener("pointercancel", releaseDrag);

$("sv-prev")?.addEventListener("click", () => selectIndex(activeIdx - 1));
$("sv-next")?.addEventListener("click", () => selectIndex(activeIdx + 1));
$("sv-lift-btn")?.addEventListener("click", () => {
  clearTimeout(liftTimer);
  chopsticks.dataset.lift = "true";
  plateEls[activeIdx]?.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.12)" }, { filter: "brightness(1)" }], { duration: 1100 });
  liftTimer = setTimeout(() => { chopsticks.dataset.lift = "false"; }, 1350);
});

const stepsEl = $("sv-steps"), scrubRange = $("sv-scrub-range"), scrubVal = $("sv-scrub-val");
stepsEl.innerHTML = ASSEMBLY_STEPS.map((t, i) => `<li data-step="${i}">${t}</li>`).join("");
const layerEls = Array.from(document.querySelectorAll(".sv-asm-layer"));
const stepLis = Array.from(stepsEl.querySelectorAll("li"));

function syncAssembly(pct) {
  scrubVal.textContent = `${pct}%`;
  const prog = pct / 100;
  const restY = [0, -34, -52, -78, -98];
  layerEls.forEach((el) => {
    const i = Number(el.dataset.layer);
    const t = Math.max(0, Math.min(1, (prog * 5 - i)));
    const spreadY = restY[i] - (1 - t) * (120 + i * 24);
    el.style.transform = `translate3d(0,${spreadY.toFixed(1)}px,0)`;
    el.style.opacity = (0.28 + 0.72 * t).toFixed(2);
  });
  stepLis.forEach((li, i) => { li.dataset.on = String(prog * 5 >= i + 0.5); });
}

scrubRange.addEventListener("input", () => { manualScrub = true; syncAssembly(Number(scrubRange.value)); });
const asmSec = $("assembly");
window.addEventListener("scroll", () => {
  if (manualScrub || !asmSec || reduced) return;
  const r = asmSec.getBoundingClientRect();
  const vh = window.innerHeight || 800;
  const pct = Math.round(Math.max(0, Math.min(1, (vh * 0.78 - r.top) / (vh * 0.62))) * 100);
  scrubRange.value = String(pct);
  syncAssembly(pct);
}, { passive: true });

const roll = { rice: "white", wrap: "nori", fish: "salmon", sauce: "nikiri" };

function syncRoll() {
  const r = ROLL_OPTIONS.rice.find((x) => x.id === roll.rice);
  const w = ROLL_OPTIONS.wrap.find((x) => x.id === roll.wrap);
  const f = ROLL_OPTIONS.fish.find((x) => x.id === roll.fish);
  const s = ROLL_OPTIONS.sauce.find((x) => x.id === roll.sauce);
  document.getElementById("maki-wrap").style.backgroundColor = w.color;
  document.getElementById("maki-rice").style.backgroundColor = r.color;
  document.getElementById("maki-fish").style.backgroundColor = f.color;
  document.getElementById("maki-sauce").style.backgroundColor = s.color;
  document.getElementById("sv-roll-title").textContent = `${r.label.split(" ")[0]} ${f.label} Maki`;
  document.getElementById("sv-roll-note").textContent = `Wrapped in ${w.label} and finished with ${s.label}.`;
}

["rice", "wrap", "fish", "sauce"].forEach((k) => {
  const box = document.getElementById(`c-${k}`);
  box.innerHTML = ROLL_OPTIONS[k].map((o) => `<button type="button" class="sv-pill" role="radio" aria-checked="${o.id === roll[k]}" data-val="${o.id}">${o.label}</button>`).join("");
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-val]");
    if (!b) return;
    roll[k] = b.dataset.val;
    box.querySelectorAll(".sv-pill").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    const opt = ROLL_OPTIONS[k].find((o) => o.id === roll[k]);
    burstIngredientArc(document.querySelector(".sv-maki-plate"), opt?.color || "#d6a85c");
    syncRoll();
  });
});

document.getElementById("sv-serve-btn")?.addEventListener("click", () => {
  document.getElementById("sv-serve-msg").textContent = `Chef plated: ${document.getElementById("sv-roll-title").textContent} (omakase preview).`;
});

dishGrid.innerHTML = SUSHI_DISHES.map((d, i) => `
  <button type="button" class="sv-dish-card" data-pick="${i}">
    <img src="${d.img}" alt="${d.name}" loading="lazy" decoding="async" />
    <strong>${d.num} · ${d.name}</strong>
    <span>${d.ingredients.join(" · ")}</span>
  </button>
`).join("");

dishGrid.addEventListener("click", (e) => {
  const c = e.target.closest("[data-pick]");
  if (!c) return;
  selectIndex(Number(c.dataset.pick), true);
  document.getElementById("conveyor")?.scrollIntoView({ behavior: "smooth" });
});

new ResizeObserver(() => {
  stageW = Math.max(320, stage.clientWidth);
  stageH = Math.max(280, stage.clientHeight);
  layoutPlates();
}).observe(stage);

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") selectIndex(activeIdx + 1);
  else if (e.key === "ArrowLeft") selectIndex(activeIdx - 1);
});

syncDishCopy(0);
layoutPlates();
syncAssembly(35);
syncRoll();
