import { GARMENTS } from "./garments-data.js";
import { createGarmentNode, createRailChrome, renderBagView, renderDetailView } from "./rail-dom.js";
import { createRailEngine, triggerRailCurtain } from "./rail-physics.js";

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mountRail(root) {
  if (!root) return;
  const { curtain, filters, bagBtn, stage, wm, track, detail, bagDrawer, progFill } = createRailChrome(root);

  let mode = "rack", activeCat = "all", list = [...GARMENTS], activeIdx = 0;
  let detailSide = "front", selectedSize = "M", busy = false;
  let stageW = 1100, slotW = 240, slotH = 360, bag = [], nodes = [];
  let ptr = { down: false, id: -1, x: 0, lastX: 0, lastT: 0, moved: false };
  let spin = { down: false, id: -1, x: 0, startDeg: 0, deg: 0 };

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

  function buildNodes() {
    track.innerHTML = "";
    nodes = list.map((g, i) => createGarmentNode(g, i, track, (idx) => {
      if (ptr.moved || busy) return;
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
    const gap = mobile ? 14 : 22;
    const step = slotW + gap;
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
    const targetX = mobile ? stageW * 0.5 : stageW * 0.28;
    const heroScale = mobile ? 0.92 : Math.min(1.24, Math.max(1.06, (stageW * 0.24) / slotW));
    nodes.forEach((n, i) => {
      n.sway.style.transform = "rotate(0deg)";
      if (i === activeIdx) {
        const dx = scrollNow + targetX - slotW / 2;
        n.el.style.transform = `translate3d(${dx.toFixed(1)}px, 0, 0) scale(${heroScale.toFixed(3)})`;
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

  function setSide(next) {
    detailSide = next;
    spin.deg = next === "back" ? 180 : 0;
    if (nodes[activeIdx]) nodes[activeIdx].flipper.style.transform = `rotateY(${spin.deg}deg)`;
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
      renderDetailView(detail, wm, g, list.length, selectedSize);
      nodes.forEach((n) => { n.flipper.style.transform = ""; });
      positionHero();
      setSide("front");
      if (!REDUCED) {
        detail.animate([
          { transform: "translate3d(24px, 0, 0)", opacity: 0 },
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
        ], { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
    });
    setTimeout(() => { busy = false; }, REDUCED ? 60 : 500);
  }

  function exitDetail() {
    if (mode !== "detail" || busy) return;
    busy = true;
    const pal = root.dataset.studio === "dark" ? ["#1c1d22", "#262830", "#141519"] : ["#efede8", "#e2dfd8", "#f6f5f0"];
    triggerRailCurtain(curtain, root, pal, () => {
      mode = "rack";
      root.dataset.mode = "rack";
      delete root.dataset.piece;
      detail.hidden = true;
      wm.textContent = "THEORY";
      nodes.forEach((n) => { n.flipper.style.transform = ""; n.el.dataset.role = "rack"; });
      layout();
      engine.kick(14);
    });
    setTimeout(() => { busy = false; }, REDUCED ? 60 : 500);
  }

  const syncBag = () => renderBagView(bagBtn, bagDrawer, bag);

  detail.querySelector(".rail-back-btn").addEventListener("click", exitDetail);
  detail.querySelector(".rail-d-prev").addEventListener("click", () => enterDetail((activeIdx - 1 + list.length) % list.length));
  detail.querySelector(".rail-d-next").addEventListener("click", () => enterDetail((activeIdx + 1) % list.length));
  detail.querySelector(".rail-side-front").addEventListener("click", () => setSide("front"));
  detail.querySelector(".rail-side-back").addEventListener("click", () => setSide("back"));
  detail.querySelector(".rail-sizes").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sz]");
    if (!b) return;
    selectedSize = b.dataset.sz;
    detail.querySelectorAll(".rail-size").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  });
  detail.querySelector(".rail-d-add").addEventListener("click", () => {
    const g = list[activeIdx];
    bag.push({ name: g.name, price: g.price, tag: g.tag, size: selectedSize, img: g.img });
    syncBag();
    detail.querySelector(".rail-d-msg").textContent = `Added ${g.name} (${selectedSize}) to bag.`;
  });

  bagBtn.addEventListener("click", () => {
    bagDrawer.hidden = !bagDrawer.hidden;
    bagBtn.setAttribute("aria-expanded", String(!bagDrawer.hidden));
  });
  bagDrawer.querySelector(".rail-bag-close").addEventListener("click", () => {
    bagDrawer.hidden = true;
    bagBtn.setAttribute("aria-expanded", "false");
  });
  bagDrawer.querySelector(".rail-bag-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm]");
    if (b) { bag.splice(Number(b.dataset.rm), 1); syncBag(); }
  });

  filters.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    activeCat = b.dataset.cat;
    filters.querySelectorAll(".rail-filter").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    list = activeCat === "all" ? [...GARMENTS] : GARMENTS.filter((g) => g.cat === activeCat);
    if (mode === "detail") { mode = "rack"; root.dataset.mode = "rack"; delete root.dataset.piece; detail.hidden = true; wm.textContent = "THEORY"; }
    buildNodes();
    engine.scrollTo(0);
    engine.kick(14);
  });

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".rail-detail, .rail-bag-drawer")) return;
    if (mode === "detail") {
      if (!e.target.closest(".rail-garment-btn")) return;
      spin = { down: true, id: e.pointerId, x: e.clientX, startDeg: spin.deg, deg: spin.deg };
      stage.setPointerCapture(e.pointerId);
      return;
    }
    ptr = { down: true, id: e.pointerId, x: e.clientX, lastX: e.clientX, lastT: performance.now(), moved: false };
  });

  stage.addEventListener("pointermove", (e) => {
    if (spin.down && e.pointerId === spin.id) {
      spin.deg = spin.startDeg + (e.clientX - spin.x) * 0.65;
      if (nodes[activeIdx]) nodes[activeIdx].flipper.style.transform = `rotateY(${spin.deg.toFixed(1)}deg)`;
      return;
    }
    if (!ptr.down || e.pointerId !== ptr.id || mode !== "rack") return;
    const now = performance.now();
    if (!ptr.moved && Math.abs(e.clientX - ptr.x) > 7) {
      ptr.moved = true;
      stage.setPointerCapture(e.pointerId);
      engine.startDrag();
    }
    if (ptr.moved) {
      engine.dragBy(e.clientX - ptr.lastX, (now - ptr.lastT) / 1000);
      ptr.lastX = e.clientX;
      ptr.lastT = now;
    }
  });

  const endPtr = (e) => {
    if (spin.down && e.pointerId === spin.id) {
      spin.down = false;
      if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
      const norm = ((spin.deg % 360) + 360) % 360;
      setSide(norm > 90 && norm < 270 ? "back" : "front");
      return;
    }
    if (!ptr.down || e.pointerId !== ptr.id) return;
    const moved = ptr.moved;
    ptr.down = false;
    if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    if (moved) { engine.endDrag(); setTimeout(() => { ptr.moved = false; }, 40); }
  };

  stage.addEventListener("pointerup", endPtr);
  stage.addEventListener("pointercancel", endPtr);
  window.addEventListener("keydown", (e) => {
    if (mode !== "detail") return;
    if (e.key === "Escape") exitDetail();
    else if (e.key === "ArrowRight") enterDetail((activeIdx + 1) % list.length);
    else if (e.key === "ArrowLeft") enterDetail((activeIdx - 1 + list.length) % list.length);
  });

  new ResizeObserver(() => requestAnimationFrame(layout)).observe(stage);
  new IntersectionObserver(([entry]) => engine.setVisible(Boolean(entry?.isIntersecting))).observe(stage);
  buildNodes();
  syncBag();
}
