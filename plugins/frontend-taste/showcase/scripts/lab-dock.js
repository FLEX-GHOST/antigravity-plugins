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
  { id: "unlocked-lab", href: "#unlocked-lab", label: "Unlocks" },
];

export function mountLabAndDock(iconRoot, rtlRoot, dockRoot) {
  if (iconRoot) mountIconLab(iconRoot);
  if (rtlRoot) mountRtlLab(rtlRoot);
  if (dockRoot) mountDock(dockRoot);
}

function rubberBand(val, min, max, limit = 12) {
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
    <div class="dock-lens-box" aria-hidden="true">
      <div class="dock-pill-idle"></div>
      <div class="dock-lens-glass"><span class="dock-lens-rim"></span></div>
    </div>
    <div class="dock-row-base">${rowHtml}</div>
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
  const lensGlass = dock.querySelector(".dock-lens-glass");
  const tabs = Array.from(baseRow.querySelectorAll(".dock-item"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAD = 5;
  const s = { x: 0, targetX: 0, vx: 0, lift: 0, targetLift: 0, vLift: 0, dragging: false, w: 0, h: 60, slot: 80, pillW: 76, pillH: 50, active: 0, preview: 0, init: false };
  const drag = { downX: 0, didDrag: false, startX: 0, pointerId: null };
  let raf = 0;
  let lastT = 0;
  let liftTimer = 0;
  let scrollLocked = false;
  let lockAbort = null;
  let lockTimer = 0;

  const slotCenter = (i) => PAD + (i + 0.5) * s.slot;
  const nearestIdx = (px) => Math.max(0, Math.min(DOCK_LINKS.length - 1, Math.round((px - PAD) / Math.max(1, s.slot) - 0.5)));

  function paint(x, vx, lift) {
    if (!s.w) return;
    const sp = Math.min(1, Math.abs(vx) / 1600);
    const sx = reduced ? 1 : (1 + lift * 0.08) * (1 + sp * 0.14);
    const sy = reduced ? 1 : (1 + lift * 0.1) * (1 - sp * 0.07);
    const lx = x - s.pillW * 0.5;
    const ly = (s.h - s.pillH) * 0.5;
    lensBox.style.opacity = "1";
    lensBox.style.transform = `translate3d(${lx.toFixed(2)}px, ${ly.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    idlePill.style.opacity = (1 - lift * 0.85).toFixed(3);
    lensGlass.style.opacity = Math.min(1, lift * 1.15).toFixed(3);
  }

  function highlightTab(idx) {
    if (idx === s.preview && s.init) return;
    s.preview = idx;
    tabs.forEach((t, i) => t.setAttribute("aria-selected", String(i === idx)));
  }

  function step(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    const sub = 4;
    const h = dt / sub;
    const kx = s.dragging ? 420 : 250;
    const dx = s.dragging ? 40 : 31;
    const kl = 300;
    const dl = 34;
    for (let i = 0; i < sub; i++) {
      s.vx += ((s.targetX - s.x) * kx - s.vx * dx) * h;
      s.x += s.vx * h;
      s.vLift += ((s.targetLift - s.lift) * kl - s.vLift * dl) * h;
      s.lift = Math.max(0, Math.min(1.15, s.lift + s.vLift * h));
    }
    paint(s.x, s.vx, s.lift);
    if (!s.dragging && Math.abs(s.targetX - s.x) < 0.06 && Math.abs(s.vx) < 0.25 && Math.abs(s.targetLift - s.lift) < 0.002 && Math.abs(s.vLift) < 0.015) {
      s.x = s.targetX; s.vx = 0; s.lift = s.targetLift; s.vLift = 0;
      paint(s.x, 0, s.lift);
      return;
    }
    raf = requestAnimationFrame(step);
  }

  function kick() {
    if (!raf && !document.hidden) { lastT = performance.now(); raf = requestAnimationFrame(step); }
  }

  function lockScroll() {
    if (lockAbort) lockAbort.abort();
    window.clearTimeout(lockTimer);
    scrollLocked = true;
    lockAbort = new AbortController();
    const { signal } = lockAbort;
    const release = () => {
      if (!scrollLocked) return;
      scrollLocked = false;
      window.clearTimeout(lockTimer);
      lockAbort?.abort();
      lockAbort = null;
    };
    if ("onscrollend" in window) window.addEventListener("scrollend", release, { once: true, signal });
    window.addEventListener("wheel", release, { once: true, passive: true, signal });
    window.addEventListener("touchstart", release, { once: true, passive: true, signal });
    lockTimer = window.setTimeout(release, 2200);
  }

  function commitTab(idx, pulse, shouldScroll) {
    const next = Math.max(0, Math.min(DOCK_LINKS.length - 1, idx));
    s.active = next;
    s.targetX = slotCenter(next);
    highlightTab(next);
    if (pulse && !reduced) {
      s.targetLift = 1;
      window.clearTimeout(liftTimer);
      liftTimer = window.setTimeout(() => { if (!s.dragging) { s.targetLift = 0; kick(); } }, 240);
    } else if (!s.dragging) {
      s.targetLift = 0;
    }
    if (shouldScroll) {
      lockScroll();
      const targetId = DOCK_LINKS[next].id;
      window.dispatchEvent(new CustomEvent("kova-nav-jump", { detail: targetId }));
      document.getElementById(targetId)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      if (history.replaceState) history.replaceState(null, "", `#${targetId}`);
    }
    if (reduced) { s.x = s.targetX; s.vx = 0; s.lift = 0; paint(s.x, 0, 0); return; }
    kick();
  }

  function syncLayout() {
    const r = dock.getBoundingClientRect();
    if (!r.width) return;
    s.w = r.width;
    s.h = r.height || 60;
    s.slot = Math.max(24, s.w - PAD * 2) / DOCK_LINKS.length;
    s.pillW = Math.max(44, s.slot - 4);
    s.pillH = Math.max(42, s.h - 10);
    lensBox.style.width = `${s.pillW.toFixed(2)}px`;
    lensBox.style.height = `${s.pillH.toFixed(2)}px`;
    const cx = slotCenter(s.active);
    if (!s.init) {
      s.x = cx; s.targetX = cx; s.init = true;
      highlightTab(s.active);
      paint(cx, 0, s.lift);
    } else if (!s.dragging) {
      s.x = cx; s.targetX = cx; s.vx = 0;
      paint(cx, 0, s.lift);
    }
  }

  dock.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    drag.pointerId = e.pointerId;
    try { dock.setPointerCapture(e.pointerId); } catch {}
    window.clearTimeout(liftTimer);
    const r = dock.getBoundingClientRect();
    const hit = nearestIdx(e.clientX - r.left);
    const cx = slotCenter(hit);
    s.dragging = true;
    s.targetLift = 1;
    s.targetX = cx;
    highlightTab(hit);
    drag.downX = e.clientX;
    drag.didDrag = false;
    drag.startX = cx;
    kick();
  });

  dock.addEventListener("pointermove", (e) => {
    if (!s.dragging || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.downX;
    if (!drag.didDrag && Math.abs(dx) <= 4) return;
    drag.didDrag = true;
    const nextX = rubberBand(drag.startX + dx, slotCenter(0), slotCenter(DOCK_LINKS.length - 1), 12);
    s.targetX = nextX;
    highlightTab(nearestIdx(nextX));
    kick();
  });

  const endPointer = (e) => {
    if (!s.dragging || e.pointerId !== drag.pointerId) return;
    try { if (dock.hasPointerCapture(e.pointerId)) dock.releasePointerCapture(e.pointerId); } catch {}
    s.dragging = false;
    drag.pointerId = null;
    const idx = nearestIdx(s.targetX);
    s.targetLift = 0;
    commitTab(idx, !drag.didDrag, true);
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
    lockScroll();
    if (idx !== s.active) commitTab(idx, false, false);
  });

  window.addEventListener("kova-section-change", (e) => {
    if (s.dragging || scrollLocked) return;
    const idx = DOCK_LINKS.findIndex((d) => d.id === e.detail);
    if (idx >= 0 && idx !== s.active) commitTab(idx, false, false);
  });

  new ResizeObserver(syncLayout).observe(dock);
  syncLayout();
}
