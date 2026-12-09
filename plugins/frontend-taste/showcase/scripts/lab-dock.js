import { loadShowcaseIcons, svgMarkup } from "./icon-loader.js";
import { mountIconLab, mountRtlLab } from "./craft-lab.js";

const DOCK_LINKS = [
  { id: "hero", href: "#hero", label: "Optics" },
  { id: "glass-suite", href: "#glass-suite", label: "Glass" },
  { id: "stationery", href: "#stationery", label: "Books" },
  { id: "archive", href: "#archive", label: "Folders" },
  { id: "rail", href: "#rail", label: "Rail" },
  { id: "checkout", href: "#checkout", label: "Checkout" },
  { id: "systems", href: "#systems", label: "Auth" },
  { id: "craft-lab", href: "#craft-lab", label: "RTL Lab" },
];

export function mountLabAndDock(iconRoot, rtlRoot, dockRoot) {
  if (iconRoot) mountIconLab(iconRoot);
  if (rtlRoot) mountRtlLab(rtlRoot);
  if (dockRoot) mountDock(dockRoot);
}

function rubberBand(val, min, max, limit = 14) {
  if (val < min) return min - limit * (1 - Math.exp((val - min) / (limit * 2)));
  if (val > max) return max + limit * (1 - Math.exp((max - val) / (limit * 2)));
  return val;
}

function mountDock(dock) {
  const rowHtml = DOCK_LINKS.map((item, idx) => `
    <span class="dock-item" role="tab" aria-selected="${idx === 0}" data-id="${item.id}">
      <span class="dock-ico-slot" data-ico="${item.id}"></span>
      <span>${item.label}</span>
    </span>
  `).join("");

  dock.setAttribute("role", "tablist");
  dock.setAttribute("tabindex", "0");
  dock.innerHTML = `
    <span class="dock-shell" aria-hidden="true"></span>
    <div class="dock-row-base">${rowHtml}</div>
    <div class="dock-lens-box" aria-hidden="true">
      <div class="dock-pill-idle"></div>
      <div class="dock-row-lens">${rowHtml}</div>
      <div class="dock-lens-glass"><span class="dock-lens-rim"></span></div>
    </div>
  `;

  loadShowcaseIcons().then(({ nav }) => {
    dock.querySelectorAll(".dock-ico-slot").forEach((slot) => {
      const ic = nav?.[slot.dataset.ico];
      if (ic) slot.innerHTML = svgMarkup(ic, 19, "dock-nav-svg");
    });
  });

  const baseRow = dock.querySelector(".dock-row-base");
  const lensBox = dock.querySelector(".dock-lens-box");
  const idlePill = dock.querySelector(".dock-pill-idle");
  const lensRow = dock.querySelector(".dock-row-lens");
  const lensGlass = dock.querySelector(".dock-lens-glass");
  const tabs = Array.from(baseRow.querySelectorAll(".dock-item"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAD = 5;
  const s = { x: 0, targetX: 0, vx: 0, lift: 0, targetLift: 0, vLift: 0, dragging: false, w: 0, h: 60, slot: 80, active: 0, init: false };
  const drag = { downX: 0, downT: 0, didDrag: false, startX: 0 };
  let raf = 0;
  let lastT = 0;
  let liftTimer = 0;
  let scrollLockUntil = 0;

  const slotCenter = (i) => PAD + (i + 0.5) * s.slot;
  const nearestIdx = (px) => Math.max(0, Math.min(DOCK_LINKS.length - 1, Math.round((px - PAD) / Math.max(1, s.slot) - 0.5)));

  function paint(x, vx, lift) {
    if (!s.w) return;
    const sp = Math.min(1, Math.abs(vx) / 1400);
    const sx = reduced ? 1 : 1 + sp * 0.16;
    const sy = reduced ? 1 : 1 - sp * 0.1;
    const baseW = Math.max(44, s.slot - 4);
    const liftW = Math.min(s.slot * 1.12, baseW + 14);
    const baseH = Math.max(42, s.h - 10);
    const liftH = s.h + 4;
    const lw = Math.max(baseW, (baseW + (liftW - baseW) * lift) * sx);
    const lh = Math.max(baseH, (baseH + (liftH - baseH) * lift) * sy);
    const lx = x - lw * 0.5;
    const ly = s.h * 0.5 - lh * 0.5;
    lensBox.style.opacity = "1";
    lensBox.style.width = `${lw.toFixed(2)}px`;
    lensBox.style.height = `${lh.toFixed(2)}px`;
    lensBox.style.transform = `translate3d(${lx.toFixed(2)}px, ${ly.toFixed(2)}px, 0)`;
    idlePill.style.opacity = String(Math.max(0, 1 - lift * 1.9).toFixed(3));
    lensGlass.style.opacity = String(Math.min(1, lift * 1.25).toFixed(3));
    const zoom = reduced ? 1 : 1 + 0.16 * lift;
    const ox = lw * 0.5 - x * zoom;
    const oy = lh * 0.5 - s.h * 0.5 * zoom;
    lensRow.style.width = `${s.w.toFixed(2)}px`;
    lensRow.style.height = `${s.h.toFixed(2)}px`;
    lensRow.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0) scale(${zoom.toFixed(4)})`;
    const r = Math.max(0, Math.min(lw, lh) * 0.5 - 0.05);
    const x1 = lx + r;
    const x2 = Math.max(x1, lx + lw - r);
    baseRow.style.clipPath = `path(evenodd, "M -80 -80 H ${(s.w + 80).toFixed(1)} V ${(s.h + 80).toFixed(1)} H -80 Z M ${x1.toFixed(2)} ${ly.toFixed(2)} H ${x2.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${x2.toFixed(2)} ${(ly + lh).toFixed(2)} H ${x1.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${x1.toFixed(2)} ${ly.toFixed(2)} Z")`;
  }

  function step(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    const kx = s.dragging ? 540 : 280;
    const dx = s.dragging ? 31 : 20.5;
    s.vx += ((s.targetX - s.x) * kx - s.vx * dx) * dt;
    s.x += s.vx * dt;
    const kl = s.targetLift > s.lift ? 420 : 280;
    const dl = s.targetLift > s.lift ? 23 : 22;
    s.vLift += ((s.targetLift - s.lift) * kl - s.vLift * dl) * dt;
    s.lift = Math.max(0, s.lift + s.vLift * dt);
    paint(s.x, s.vx, s.lift);
    if (!s.dragging && Math.abs(s.targetX - s.x) < 0.08 && Math.abs(s.vx) < 0.35 && Math.abs(s.targetLift - s.lift) < 0.003 && Math.abs(s.vLift) < 0.02) {
      s.x = s.targetX; s.vx = 0; s.lift = s.targetLift; s.vLift = 0;
      paint(s.x, 0, s.lift);
      return;
    }
    raf = requestAnimationFrame(step);
  }

  function kick() {
    if (!raf && !document.hidden) { lastT = performance.now(); raf = requestAnimationFrame(step); }
  }

  function commitTab(idx, pulse, shouldScroll) {
    const next = Math.max(0, Math.min(DOCK_LINKS.length - 1, idx));
    s.active = next;
    s.targetX = slotCenter(next);
    tabs.forEach((t, i) => t.setAttribute("aria-selected", String(i === next)));
    if (pulse) {
      s.targetLift = 1;
      window.clearTimeout(liftTimer);
      liftTimer = window.setTimeout(() => { if (!s.dragging) { s.targetLift = 0; kick(); } }, 210);
    }
    if (shouldScroll) {
      scrollLockUntil = performance.now() + 1100;
      const targetId = DOCK_LINKS[next].id;
      window.dispatchEvent(new CustomEvent("kova-nav-jump", { detail: targetId }));
      document.getElementById(targetId)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
    kick();
  }

  function syncLayout() {
    const r = dock.getBoundingClientRect();
    if (!r.width) return;
    s.w = r.width; s.h = r.height || 60; s.slot = Math.max(24, s.w - PAD * 2) / DOCK_LINKS.length;
    const cx = slotCenter(s.active);
    if (!s.init) { s.x = cx; s.targetX = cx; s.init = true; paint(cx, 0, s.lift); }
    else if (!s.dragging) { s.targetX = cx; kick(); }
  }

  dock.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    try { dock.setPointerCapture(e.pointerId); } catch {}
    window.clearTimeout(liftTimer);
    const r = dock.getBoundingClientRect();
    s.w = r.width; s.h = r.height || 60; s.slot = Math.max(24, s.w - PAD * 2) / DOCK_LINKS.length;
    const hit = nearestIdx(e.clientX - r.left);
    const cx = slotCenter(hit);
    s.dragging = true; s.targetLift = 1; s.targetX = cx;
    drag.downX = e.clientX; drag.downT = performance.now(); drag.didDrag = false; drag.startX = cx;
    kick();
  });

  dock.addEventListener("pointermove", (e) => {
    if (!s.dragging) return;
    const dx = e.clientX - drag.downX;
    if (!drag.didDrag) { if (Math.abs(dx) <= 3) return; drag.didDrag = true; }
    s.targetX = rubberBand(drag.startX + dx, slotCenter(0), slotCenter(DOCK_LINKS.length - 1), 14);
    kick();
  });

  const endPointer = (e) => {
    if (!s.dragging) return;
    try { if (dock.hasPointerCapture(e.pointerId)) dock.releasePointerCapture(e.pointerId); } catch {}
    s.dragging = false;
    const tap = !drag.didDrag && performance.now() - drag.downT < 240;
    const proj = drag.didDrag ? s.targetX + s.vx * 0.03 : s.targetX;
    const idx = nearestIdx(proj);
    if (!tap) s.targetLift = 0;
    commitTab(idx, tap, true);
  };

  dock.addEventListener("pointerup", endPointer);
  dock.addEventListener("pointercancel", endPointer);
  dock.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); commitTab((s.active + 1) % DOCK_LINKS.length, true, true); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); commitTab((s.active - 1 + DOCK_LINKS.length) % DOCK_LINKS.length, true, true); }
  });

  window.addEventListener("kova-nav-jump", (e) => {
    const idx = DOCK_LINKS.findIndex((d) => d.id === e.detail);
    if (idx < 0) return;
    scrollLockUntil = performance.now() + 1100;
    if (idx !== s.active) commitTab(idx, false, false);
  });

  window.addEventListener("kova-section-change", (e) => {
    if (s.dragging || performance.now() < scrollLockUntil) return;
    const idx = DOCK_LINKS.findIndex((d) => d.id === e.detail);
    if (idx >= 0 && idx !== s.active) commitTab(idx, false, false);
  });

  new ResizeObserver(syncLayout).observe(dock);
  syncLayout();
}
