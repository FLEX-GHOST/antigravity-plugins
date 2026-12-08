import { GARMENTS } from "./garments-data.js";
import { createGarmentNode, createRailChrome } from "./rail-dom.js";
import { createRailMediaLoader } from "./rail-media.js";
import { openRailModal } from "./rail-modal.js";
import { ASPECT, REST_TURN, clamp, computeRailTargets, createRailSim, footprint, stepRailPhysics } from "./rail-physics.js";
import { isScrolling, onScrollEnd } from "./scroll-guard.js";

export function mountRail(root, modalRoot) {
  if (!root) return;
  const count = GARMENTS.length;
  const sideWidths = GARMENTS.map((g) => g.sideWidth || 0.26);
  const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = rm.matches;
  rm.addEventListener("change", () => { reduced = rm.matches; });

  const { stage, rodWrap, capTitle, capDesc, ctaBtn } = createRailChrome(root);
  const sim = createRailSim(count);
  let stageW = 960;
  let itemH = 340;
  let carousel = false;
  let active = null;
  let focused = 4;
  let visible = false;
  let waved = false;
  let stageLeft = 0;
  let ptr = { id: -1, idx: -1, x: 0, y: 0, moved: false, lastX: 0, lastT: 0, v: 0 };

  const nodes = GARMENTS.map((item, idx) => {
    const node = createGarmentNode(item, idx, stage);
    node.btn.addEventListener("focus", () => { media.ensureSide(); media.ensureFront(); focused = idx; setActive(idx); });
    node.btn.addEventListener("click", (e) => {
      if (ptr.moved) return;
      if (e.pointerType === "touch" && active !== idx) { setActive(idx); return; }
      inspectIndex(idx);
    });
    return node;
  });
  const media = createRailMediaLoader(nodes);

  function inspectIndex(idx) {
    media.ensureSide();
    media.ensureFront();
    const item = GARMENTS[idx];
    const n = nodes[idx];
    openRailModal(modalRoot, item, idx, count, () => n.turn.getBoundingClientRect(), () => {
      n.btn.focus({ preventScroll: true });
      impulse(idx, (idx % 2 ? 1 : -1) * 40);
    });
  }

  ctaBtn.addEventListener("click", () => inspectIndex(active ?? focused));

  const prevDom = Array.from({ length: count }, () => ({ foot: -1, x: NaN, z: "", swing: NaN, turn: NaN, opT: NaN, opS: NaN, sideY: NaN, drape: NaN, sh: NaN, tag: NaN }));

  function applyDom(i) {
    const n = nodes[i];
    const p = prevDom[i];
    const tr = sim.turn[i];
    const foot = Math.max(44, footprint(itemH, tr, sideWidths[i]) - 2);
    const g = clamp(1 - tr / REST_TURN, 0, 1);
    const xVal = sim.x[i] - foot / 2;
    const zVal = active === i ? "30" : String(10 + i);
    const opT = clamp((g - 0.42) / 0.16, 0, 1);
    const opS = clamp((0.58 - g) / 0.16, 0, 1);
    const sideY = Math.min(1, g * 2) * -82;
    const drape = clamp(-sim.vswing[i] * 0.016, -5, 5);
    const sh = 0.32 + 0.68 * g;
    const tagDeg = -12 + sim.tag[i];
    if (Math.abs(foot - p.foot) > 0.6) { n.btn.style.width = `${foot.toFixed(1)}px`; p.foot = foot; }
    if (!(Math.abs(xVal - p.x) < 0.05)) { n.btn.style.transform = `translate3d(${xVal.toFixed(2)}px,0,0)`; p.x = xVal; }
    if (zVal !== p.z) { n.btn.style.zIndex = zVal; p.z = zVal; }
    if (!(Math.abs(sim.swing[i] - p.swing) < 0.05)) { n.swing.style.transform = `rotate(${sim.swing[i].toFixed(2)}deg)`; p.swing = sim.swing[i]; }
    if (!(Math.abs(tr - p.turn) < 0.08)) { n.turn.style.transform = `perspective(1100px) rotateY(${tr.toFixed(2)}deg)`; p.turn = tr; }
    if (!(Math.abs(opT - p.opT) < 0.01)) { n.turn.style.opacity = opT.toFixed(3); p.opT = opT; }
    if (!(Math.abs(opS - p.opS) < 0.01)) { n.side.style.opacity = opS.toFixed(3); p.opS = opS; }
    if (!(Math.abs(sideY - p.sideY) < 0.08)) { n.side.style.transform = `perspective(1100px) rotateY(${sideY.toFixed(2)}deg)`; p.sideY = sideY; }
    if (!(Math.abs(drape - p.drape) < 0.08)) { n.drape.style.setProperty("--drape", `${drape.toFixed(2)}deg`); p.drape = drape; }
    if (!(Math.abs(sh - p.sh) < 0.01)) { n.wallShadow.style.transform = `translate3d(10px,14px,0) scaleX(${sh.toFixed(3)})`; p.sh = sh; }
    if (!(Math.abs(tagDeg - p.tag) < 0.05)) { n.tag.style.transform = `rotate(${tagDeg.toFixed(2)}deg)`; p.tag = tagDeg; }
  }

  function stop() {
    if (sim.raf) cancelAnimationFrame(sim.raf);
    sim.raf = 0;
    sim.last = 0;
  }

  function step(now) {
    sim.raf = 0;
    if (!visible || document.hidden) { sim.last = 0; return; }
    const moving = stepRailPhysics(sim, sideWidths, stageW, itemH, carousel, now);
    for (let i = 0; i < count; i += 1) applyDom(i);
    if (moving || sim.drag >= 0 || now < sim.free) sim.raf = requestAnimationFrame(step);
    else sim.last = 0;
  }

  function wake() {
    if (reduced) {
      for (let i = 0; i < count; i += 1) { sim.x[i] = sim.tx[i]; sim.turn[i] = sim.tturn[i]; applyDom(i); }
      return;
    }
    if (!sim.raf && visible && !document.hidden) sim.raf = requestAnimationFrame(step);
  }

  function impulse(idx, vel) {
    if (idx >= 0 && idx < count && !reduced) { sim.vswing[idx] += vel; wake(); }
  }

  function setActive(next) {
    if (active === next) return;
    if (next !== null) { media.ensureSide(); media.ensureFront(); impulse(next - 1, -28); impulse(next + 1, 28); focused = next; }
    active = next;
    const focusIdx = carousel ? (active ?? focused) : active;
    const targets = computeRailTargets(sideWidths, stageW, itemH, focusIdx, carousel);
    for (let i = 0; i < count; i += 1) {
      sim.tx[i] = targets[i];
      sim.tturn[i] = i === focusIdx ? 0 : REST_TURN;
    }
    const item = active === null ? null : GARMENTS[active];
    capTitle.textContent = item ? `${item.name} — ${item.tag}` : "Brush along the rail, slide a hanger, lift a piece to inspect in 360°.";
    capDesc.textContent = item ? item.fabric : "";
    wake();
  }

  function layout(snap = false) {
    stageW = Math.max(320, stage.clientWidth);
    stageLeft = stage.getBoundingClientRect().left;
    carousel = stageW < 640;
    itemH = Math.round(carousel ? clamp(stageW * 0.86, 250, 340) : clamp((stageW - 36) / 3.05, 250, 370));
    const rodY = 24;
    const w = Math.round(itemH * ASPECT);
    stage.style.height = `${Math.round(itemH * 0.90) + 34}px`;
    rodWrap.style.top = `${rodY}px`;
    rodWrap.style.height = "10px";
    nodes.forEach((n) => {
      n.btn.style.top = `${rodY - 2}px`;
      n.btn.style.height = `${itemH}px`;
      n.swing.style.width = `${w}px`;
      n.swing.style.marginLeft = `${-Math.round(w / 2)}px`;
      n.tag.style.top = `${Math.round(itemH * 0.11)}px`;
    });
    const focusIdx = carousel ? (active ?? focused) : active;
    const targets = computeRailTargets(sideWidths, stageW, itemH, focusIdx, carousel);
    for (let i = 0; i < count; i += 1) {
      sim.tx[i] = targets[i];
      if (snap) { sim.x[i] = targets[i]; sim.turn[i] = i === focusIdx ? 0 : REST_TURN; applyDom(i); }
    }
    wake();
  }

  function nearestIndex(clientX) {
    const lx = clientX - stageLeft;
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < count; i += 1) {
      const half = footprint(itemH, sim.turn[i], sideWidths[i]) / 2 + 8;
      const d = Math.abs(lx - sim.x[i]);
      if (d < half && d < bestDist) { best = i; bestDist = d; }
    }
    return best;
  }

  stage.addEventListener("pointerenter", () => { stageLeft = stage.getBoundingClientRect().left; media.ensureSide(); media.ensureFront(); });
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    stageLeft = stage.getBoundingClientRect().left;
    ptr = { id: e.pointerId, idx: nearestIndex(e.clientX) ?? -1, x: e.clientX, y: e.clientY, moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 };
  });

  stage.addEventListener("pointermove", (e) => {
    if (ptr.id === e.pointerId) {
      const dx = e.clientX - ptr.x;
      const now = performance.now();
      if (!ptr.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - ptr.y) && ptr.idx >= 0) {
        ptr.moved = true;
        stage.setPointerCapture(e.pointerId);
        sim.drag = ptr.idx;
        sim.grab = e.clientX - stageLeft - sim.x[ptr.idx];
      }
      if (ptr.moved && sim.drag >= 0) {
        const v = (e.clientX - ptr.lastX) / Math.max(1, now - ptr.lastT);
        ptr.v = ptr.v * 0.6 + v * 0.4;
        ptr.lastX = e.clientX;
        ptr.lastT = now;
        sim.x[sim.drag] = e.clientX - stageLeft - sim.grab;
        sim.vx[sim.drag] = ptr.v * 1000;
        sim.free = now + 700;
        wake();
      }
      return;
    }
    if (e.pointerType !== "mouse" || carousel) return;
    if (!stageLeft) stageLeft = stage.getBoundingClientRect().left;
    const hit = nearestIndex(e.clientX);
    if (active !== null && hit !== active) {
      const lx = e.clientX - stageLeft;
      if (Math.abs(lx - sim.x[active]) < footprint(itemH, 0, sideWidths[active]) / 2 + 10) return;
    }
    if (hit !== null) setActive(hit);
  });

  const endPtr = (e) => {
    if (ptr.id !== e.pointerId) return;
    if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    ptr.id = -1;
    if (sim.drag >= 0) { sim.drag = -1; sim.free = performance.now() + 650; wake(); }
    window.setTimeout(() => { ptr.moved = false; }, 0);
  };
  stage.addEventListener("pointerup", endPtr);
  stage.addEventListener("pointercancel", endPtr);
  stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && ptr.id < 0 && !carousel) setActive(null); });

  stage.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const cur = active ?? focused;
    const next = e.key === "Home" ? 0 : e.key === "End" ? count - 1 : clamp(cur + (e.key === "ArrowRight" ? 1 : -1), 0, count - 1);
    nodes[focused].btn.tabIndex = -1;
    focused = next;
    nodes[focused].btn.tabIndex = 0;
    nodes[focused].btn.focus({ preventScroll: true });
    setActive(next);
  });

  function triggerEntryWave() {
    if (!visible || waved || reduced || isScrolling()) return;
    waved = true;
    for (let i = 0; i < count; i += 1) window.setTimeout(() => impulse(i, 40 - i * 3), 60 + i * 44);
  }

  new ResizeObserver(() => requestAnimationFrame(() => layout(false))).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    if (visible) {
      media.ensureSide();
      if (!isScrolling()) triggerEntryWave();
      wake();
    } else stop();
  }).observe(stage);
  onScrollEnd(() => { if (visible && !document.hidden) { triggerEntryWave(); wake(); } });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : wake()));

  layout(true);
}
