import { GARMENTS } from "./garments-data.js";
import { getRemainingStock, getSizeSpec } from "./garment-sizing.js";
import { createGarmentNode, createRailChrome, renderBagView, renderDetailView, renderNodeAngle, resetNodeSpin, updateSizeSpecUI } from "./rail-dom.js";
import { bindRailGestures, createRailEngine, createSpinSpring, triggerRailCurtain } from "./rail-physics.js";

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mountRail(root) {
  if (!root) return;
  const { curtain, filters, bagBtn, stage, wm, track, detail, bagDrawer, progFill } = createRailChrome(root);

  let mode = "rack", activeCat = "all", list = [...GARMENTS], activeIdx = 0;
  let detailSide = "front", selectedSize = "M", unit = "cm", busy = false;
  let stageW = 1100, slotW = 240, slotH = 360, bag = [], nodes = [];

  const spinSpring = createSpinSpring((deg) => {
    if (mode === "detail" && nodes[activeIdx]) renderNodeAngle(nodes[activeIdx], deg);
  });

  const engine = createRailEngine((scroll, swing) => {
    if (mode !== "rack") return;
    track.style.transform = `translate3d(${(-scroll).toFixed(2)}px, 0, 0)`;
    const [lo, hi] = engine.getBounds();
    const pct = hi > lo ? (scroll - lo) / (hi - lo) : 0;
    progFill.style.transform = `scaleX(${(0.2 + pct * 0.8).toFixed(3)})`;
    for (let i = 0; i < nodes.length; i += 1) {
      nodes[i].sway.style.transform = `rotate(${((i % 2 === 0 ? 1 : 0.84) * swing).toFixed(2)}deg)`;
    }
  });

  const gestures = bindRailGestures(stage, engine, {
    getMode: () => mode,
    getDeg: () => spinSpring.getAngle(),
    onSpin: (deg) => spinSpring.jump(deg),
    onSnapSide: (side, targetDeg) => setSide(side, targetDeg),
  });

  function buildNodes() {
    track.innerHTML = "";
    nodes = list.map((g, i) => createGarmentNode(g, i, track, (idx) => {
      if (gestures.wasMoved() || busy) return;
      if (mode === "rack") enterDetail(idx);
      else if (mode === "detail" && idx === activeIdx) setSide(detailSide === "front" ? "back" : "front");
    }));
    layout();
  }

  function layout() {
    stageW = Math.max(320, stage.clientWidth);
    const mobile = stageW < 760;
    slotW = mobile ? Math.round(stageW * 0.56) : Math.round(Math.min(272, Math.max(206, stageW * 0.22)));
    slotH = Math.round(slotW * 1.48);
    const gap = mobile ? 14 : 22, step = slotW + gap;
    const padX = Math.max(24, Math.round((stageW - slotW) * 0.14));
    const totalW = padX * 2 + Math.max(0, nodes.length * step - gap);

    nodes.forEach((n, i) => {
      n.baseLeft = padX + i * step;
      n.el.style.width = `${slotW}px`;
      n.el.style.height = `${slotH}px`;
      if (mode === "rack") {
        n.el.style.transform = `translate3d(${n.baseLeft}px, 0, 0) scale(1)`;
        n.el.style.opacity = "1";
        n.el.dataset.role = "rack";
      }
    });
    engine.setBounds(0, Math.max(0, totalW - stageW));
    if (mode === "detail") positionHero();
  }

  function positionHero() {
    const mobile = stageW < 840;
    const scrollNow = engine.getScroll();
    const targetX = mobile ? stageW * 0.5 : stageW * 0.27;
    const heroScale = mobile ? 0.9 : Math.min(1.2, Math.max(1.04, (stageW * 0.23) / slotW));
    const spec = getSizeSpec(list[activeIdx]?.id, selectedSize, unit);
    nodes.forEach((n, i) => {
      n.sway.style.transform = "rotate(0deg)";
      if (i === activeIdx) {
        const dx = scrollNow + targetX - slotW / 2;
        n.el.style.transform = `translate3d(${dx.toFixed(1)}px, 0, 0) scale(${(heroScale * spec.sx).toFixed(3)}, ${(heroScale * spec.sy).toFixed(3)})`;
        n.el.style.opacity = "1";
        n.el.dataset.role = "hero";
      } else {
        const off = n.baseLeft + (i < activeIdx ? -1 : 1) * Math.max(stageW * 0.9, 920);
        n.el.style.transform = `translate3d(${off.toFixed(1)}px, 0, 0) scale(0.86)`;
        n.el.style.opacity = "0";
        n.el.dataset.role = "aside";
      }
    });
  }

  function setSide(next, explicitDeg) {
    detailSide = next;
    const cur = spinSpring.getAngle();
    let target = explicitDeg;
    if (target === undefined) {
      const base = Math.round(cur / 360) * 360;
      target = next === "back" ? base + 180 : base;
    }
    spinSpring.springTo(target);
    detail.querySelector(".rail-side-front").setAttribute("aria-pressed", String(next === "front"));
    detail.querySelector(".rail-side-back").setAttribute("aria-pressed", String(next === "back"));
  }

  function enterDetail(idx) {
    if (busy || !list[idx]) return;
    busy = true;
    const g = list[idx];
    triggerRailCurtain(curtain, root, g.wipe, () => {
      mode = "detail";
      activeIdx = idx;
      root.dataset.mode = "detail";
      root.dataset.piece = g.id;
      detail.hidden = false;
      renderDetailView(detail, wm, g, list.length, selectedSize, unit, bag);
      nodes.forEach(resetNodeSpin);
      nodes[activeIdx].flipper.dataset.spin = "js";
      positionHero();
      detailSide = "front";
      spinSpring.jump(0);
      detail.querySelector(".rail-side-front").setAttribute("aria-pressed", "true");
      detail.querySelector(".rail-side-back").setAttribute("aria-pressed", "false");
      if (!REDUCED) {
        const yOff = stageW < 840 ? "0px" : "-50%";
        detail.animate([
          { transform: `translate3d(24px, ${yOff}, 0)`, opacity: 0 },
          { transform: `translate3d(0, ${yOff}, 0)`, opacity: 1 },
        ], { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
    });
    setTimeout(() => { busy = false; }, REDUCED ? 60 : 500);
  }

  function exitDetail() {
    if (mode !== "detail" || busy) return;
    busy = true;
    spinSpring.stop();
    const pal = root.dataset.studio === "dark" ? ["#1c1d22", "#262830", "#141519"] : ["#efede8", "#e2dfd8", "#f6f5f0"];
    triggerRailCurtain(curtain, root, pal, () => {
      mode = "rack";
      root.dataset.mode = "rack";
      delete root.dataset.piece;
      detail.hidden = true;
      wm.textContent = "THEORY";
      nodes.forEach((n) => { resetNodeSpin(n); n.el.dataset.role = "rack"; });
      layout();
      engine.kick(14);
    });
    setTimeout(() => { busy = false; }, REDUCED ? 60 : 500);
  }

  function syncBagAndDetail() {
    renderBagView(bagBtn, bagDrawer, bag);
    if (mode === "detail" && list[activeIdx]) updateSizeSpecUI(detail, list[activeIdx], selectedSize, unit, bag);
  }

  detail.querySelector(".rail-back-btn").addEventListener("click", exitDetail);
  detail.querySelector(".rail-d-prev").addEventListener("click", () => enterDetail((activeIdx - 1 + list.length) % list.length));
  detail.querySelector(".rail-d-next").addEventListener("click", () => enterDetail((activeIdx + 1) % list.length));
  detail.querySelector(".rail-side-front").addEventListener("click", () => setSide("front"));
  detail.querySelector(".rail-side-back").addEventListener("click", () => setSide("back"));
  detail.querySelector(".rail-sizes").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sz]");
    if (!b) return;
    selectedSize = b.dataset.sz;
    updateSizeSpecUI(detail, list[activeIdx], selectedSize, unit, bag);
    positionHero();
  });
  detail.querySelector(".rail-unit-seg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-unit]");
    if (!b) return;
    unit = b.dataset.unit;
    updateSizeSpecUI(detail, list[activeIdx], selectedSize, unit, bag);
  });
  detail.querySelector(".rail-d-add").addEventListener("click", () => {
    const g = list[activeIdx];
    if (getRemainingStock(g.id, selectedSize, bag) <= 0) return;
    const hit = bag.find((it) => it.id === g.id && it.size === selectedSize);
    if (hit) hit.qty += 1;
    else bag.push({ id: g.id, name: g.name, price: g.price, tag: g.tag, size: selectedSize, img: g.img, qty: 1 });
    syncBagAndDetail();
    detail.querySelector(".rail-d-msg").textContent = `Added ${g.name} (${selectedSize}) — ${getSizeSpec(g.id, selectedSize, unit).chest} chest.`;
  });

  bagBtn.addEventListener("click", () => { bagDrawer.hidden = !bagDrawer.hidden; bagBtn.setAttribute("aria-expanded", String(!bagDrawer.hidden)); });
  bagDrawer.querySelector(".rail-bag-close").addEventListener("click", () => { bagDrawer.hidden = true; bagBtn.setAttribute("aria-expanded", "false"); });
  bagDrawer.querySelector(".rail-bag-list").addEventListener("click", (e) => {
    const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]");
    if (inc) { const it = bag[Number(inc.dataset.inc)]; if (it && getRemainingStock(it.id, it.size, bag) > 0) it.qty += 1; syncBagAndDetail(); }
    else if (dec) { const idx = Number(dec.dataset.dec); if (bag[idx].qty > 1) bag[idx].qty -= 1; else bag.splice(idx, 1); syncBagAndDetail(); }
  });
  filters.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    activeCat = b.dataset.cat;
    filters.querySelectorAll(".rail-filter").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    list = activeCat === "all" ? [...GARMENTS] : GARMENTS.filter((g) => g.cat === activeCat);
    if (mode === "detail") { spinSpring.stop(); mode = "rack"; root.dataset.mode = "rack"; delete root.dataset.piece; detail.hidden = true; wm.textContent = "THEORY"; }
    buildNodes();
    engine.scrollTo(0);
    engine.kick(14);
  });
  window.addEventListener("keydown", (e) => {
    if (mode !== "detail") return;
    if (e.key === "Escape") exitDetail();
    else if (e.key === "ArrowRight") enterDetail((activeIdx + 1) % list.length);
    else if (e.key === "ArrowLeft") enterDetail((activeIdx - 1 + list.length) % list.length);
  });

  new ResizeObserver(() => requestAnimationFrame(layout)).observe(stage);
  new IntersectionObserver(([entry]) => engine.setVisible(Boolean(entry?.isIntersecting))).observe(stage);
  buildNodes();
  syncBagAndDetail();
}
