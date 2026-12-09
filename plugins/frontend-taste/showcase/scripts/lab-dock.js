import { loadShowcaseIcons, svgMarkup } from "./icon-loader.js";

const DOCK_LINKS = [
  { id: "hero", href: "#hero", label: "Optics" },
  { id: "glass-suite", href: "#glass-suite", label: "Suite" },
  { id: "stationery", href: "#stationery", label: "Books" },
  { id: "archive", href: "#archive", label: "Folders" },
  { id: "rail", href: "#rail", label: "Rail" },
  { id: "checkout", href: "#checkout", label: "Checkout" },
  { id: "systems", href: "#systems", label: "FanDeck" },
  { id: "craft-lab", href: "#craft-lab", label: "RTL Lab" },
];

export function mountLabAndDock(iconRoot, rtlRoot, dockRoot) {
  if (iconRoot) mountIconLab(iconRoot);
  if (rtlRoot) mountRtlLab(rtlRoot);
  if (dockRoot) mountDock(dockRoot);
}

function mountIconLab(root) {
  let pack = "solar";
  let packs = { lucideLab: [], solarLab: [] };
  root.innerHTML = `
    <div class="stroke-bar">
      <div class="segmented" role="group" aria-label="Icon family">
        <button type="button" class="seg-btn" data-ic-pack="solar" aria-pressed="true">Solar Duotone</button>
        <button type="button" class="seg-btn" data-ic-pack="lucide" aria-pressed="false">Lucide Stroke</button>
      </div>
      <label class="sr-only" for="icon-stroke-range">Stroke width</label>
      <input id="icon-stroke-range" type="range" min="1.2" max="2.5" step="0.05" value="1.75" />
      <span id="icon-stroke-val">1.75px</span>
    </div>
    <div class="icon-grid" id="icon-vault-grid"></div>
  `;
  const range = root.querySelector("#icon-stroke-range");
  const val = root.querySelector("#icon-stroke-val");
  const grid = root.querySelector("#icon-vault-grid");

  function renderGrid() {
    const list = pack === "solar" ? packs.solarLab : packs.lucideLab;
    grid.dataset.pack = pack;
    grid.innerHTML = list.map((ic) => `
      <button type="button" class="icon-tile" aria-label="${ic.label} (${ic.id})">
        ${svgMarkup(ic, 24, pack === "solar" ? "icon-duotone" : "icon-stroke-svg")}
        <span>${ic.label}</span>
      </button>
    `).join("");
  }

  root.querySelectorAll("[data-ic-pack]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pack = btn.dataset.icPack;
      root.querySelectorAll("[data-ic-pack]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      renderGrid();
    });
  });

  range.addEventListener("input", () => {
    root.style.setProperty("--icon-stroke", range.value);
    grid.style.setProperty("--icon-stroke", range.value);
    val.textContent = `${Number(range.value).toFixed(2)}px`;
  });

  loadShowcaseIcons().then((data) => {
    packs = data;
    renderGrid();
  });
}

function mountRtlLab(root) {
  root.innerHTML = `
    <div class="rtl-card" dir="rtl" lang="ar">
      <div class="rtl-head">
        <h3 class="rtl-title">نظام التصميم المتكامل بدون طيف AI</h3>
        <span class="rtl-badge">RTL أصلاني</span>
      </div>
      <p class="rtl-body">
        تُضبط النصوص العربية تلقائياً بقيمة <bdi>letter-spacing: 0</bdi> للحفاظ على اتصال الحروف والخط الكوفي الحديث، مع تباعد أسطر مريح <bdi>1.75</bdi> وخصائص منطقية <bdi>border-inline-start</bdi>.
      </p>
      <div class="rtl-rows">
        <div class="rtl-row"><span>ثيمات الألوان المعايرة</span><bdi>47 OKLCH</bdi></div>
        <div class="rtl-row"><span>خزنة الأيقونات الحقيقية (8 مكتبات)</span><bdi>1,556 SVGs</bdi></div>
        <div class="rtl-row"><span>فحص جودة الواجهات الآلي</span><bdi>27 Rules · 0 Errors</bdi></div>
      </div>
    </div>
  `;
}

function mountDock(dock) {
  const rowHtml = (asSpan) => DOCK_LINKS.map((item) => {
    const tag = asSpan ? "span" : "a";
    const attrs = asSpan ? `class="dock-item" data-id="${item.id}"` : `class="dock-item" href="${item.href}" data-id="${item.id}"`;
    return `<${tag} ${attrs}><span class="dock-ico-slot" data-ico="${item.id}"></span><span>${item.label}</span></${tag}>`;
  }).join("");

  dock.innerHTML = `
    <div class="dock-row-base">${rowHtml(false)}</div>
    <div class="dock-lens-box" aria-hidden="true">
      <div class="dock-row-lens">${rowHtml(true)}</div>
      <span class="dock-lens-rim"></span>
    </div>
  `;

  loadShowcaseIcons().then(({ solarNav, lucideNav }) => {
    dock.querySelectorAll(".dock-ico-slot").forEach((slot) => {
      const id = slot.dataset.ico;
      const ic = solarNav[id] || lucideNav[id];
      if (ic) slot.innerHTML = svgMarkup(ic, 20, "dock-duotone-svg");
    });
  });

  const baseRow = dock.querySelector(".dock-row-base");
  const lensBox = dock.querySelector(".dock-lens-box");
  const lensRow = dock.querySelector(".dock-row-lens");
  const phys = { x: 0, targetX: 0, vx: 0, lift: 0, targetLift: 0, vLift: 0, dragging: false, w: 0, h: 58, slot: 84 };
  let raf = 0;
  let lastT = 0;
  let dockRect = null;
  let downX = 0;
  let didDrag = false;

  function applyLens() {
    if (!phys.w) return;
    const speed = Math.abs(phys.vx);
    const sx = 1 + Math.min(0.24, speed / 950) + phys.lift * 0.08;
    const sy = 1 - Math.min(0.14, speed / 1500) + phys.lift * 0.06;
    const lw = Math.min(phys.slot * 1.18, 108) * sx;
    const lh = Math.max(44, phys.h - 8) * sy;
    const lx = Math.max(4, Math.min(phys.w - lw - 4, phys.x - lw * 0.5));
    const ly = (phys.h - lh) * 0.5;
    lensBox.style.width = `${lw.toFixed(1)}px`;
    lensBox.style.height = `${lh.toFixed(1)}px`;
    lensBox.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
    const zoom = 1.07 + phys.lift * 0.04;
    lensRow.style.width = `${phys.w.toFixed(1)}px`;
    lensRow.style.height = `${phys.h.toFixed(1)}px`;
    const ox = -lx * zoom - (lw * (zoom - 1)) * 0.5;
    const oy = -ly * zoom - (lh * (zoom - 1)) * 0.5;
    lensRow.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0) scale(${zoom.toFixed(3)})`;
  }

  function step(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    const k = phys.dragging ? 540 : 280;
    const d = phys.dragging ? 31 : 20.5;
    phys.vx += ((phys.targetX - phys.x) * k - phys.vx * d) * dt;
    phys.x += phys.vx * dt;
    phys.vLift += ((phys.targetLift - phys.lift) * 320 - phys.vLift * 22) * dt;
    phys.lift = Math.max(0, phys.lift + phys.vLift * dt);
    applyLens();
    const moving = Math.abs(phys.targetX - phys.x) > 0.25 || Math.abs(phys.vx) > 0.5 || Math.abs(phys.targetLift - phys.lift) > 0.01;
    if (phys.dragging || moving) raf = requestAnimationFrame(step);
  }

  function kick() {
    if (!raf && !document.hidden) {
      lastT = performance.now();
      raf = requestAnimationFrame(step);
    }
  }

  function selectIdx(idx, pulse = false) {
    const clamped = Math.max(0, Math.min(DOCK_LINKS.length - 1, idx));
    phys.targetX = 6 + (clamped + 0.5) * phys.slot;
    if (pulse) {
      phys.targetLift = 0.85;
      window.setTimeout(() => { phys.targetLift = 0; kick(); }, 180);
    }
    kick();
  }

  function syncDockSize() {
    const r = dock.getBoundingClientRect();
    dockRect = r;
    phys.w = r.width;
    phys.h = r.height || 58;
    phys.slot = Math.max(20, phys.w - 12) / DOCK_LINKS.length;
    if (!phys.x) phys.x = phys.targetX = 6 + 0.5 * phys.slot;
    applyLens();
  }

  new ResizeObserver(syncDockSize).observe(dock);
  baseRow.addEventListener("click", (e) => {
    if (didDrag) { e.preventDefault(); return; }
    const link = e.target.closest(".dock-item");
    if (!link) return;
    const idx = DOCK_LINKS.findIndex((d) => d.id === link.dataset.id);
    if (idx >= 0) selectIdx(idx, true);
  });
  dock.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dockRect = dock.getBoundingClientRect();
    downX = e.clientX;
    didDrag = false;
    phys.dragging = true;
    phys.targetLift = 1;
    kick();
  });
  dock.addEventListener("pointermove", (e) => {
    if (!phys.dragging) return;
    if (Math.abs(e.clientX - downX) > 6) didDrag = true;
    if (didDrag && dockRect) {
      phys.targetX = Math.max(6 + phys.slot * 0.5, Math.min(phys.w - 6 - phys.slot * 0.5, e.clientX - dockRect.left));
    }
  });
  const endDrag = () => {
    if (!phys.dragging) return;
    phys.dragging = false;
    phys.targetLift = 0;
    const idx = Math.round((phys.targetX - 6) / Math.max(1, phys.slot) - 0.5);
    selectIdx(idx, false);
    if (didDrag) {
      document.getElementById(DOCK_LINKS[Math.max(0, Math.min(DOCK_LINKS.length - 1, idx))].id)?.scrollIntoView({ behavior: "smooth" });
    }
  };
  window.addEventListener("pointerup", endDrag);
  dock.addEventListener("pointercancel", endDrag);
  window.addEventListener("kova-section-change", (e) => {
    if (phys.dragging) return;
    const idx = DOCK_LINKS.findIndex((d) => d.id === e.detail);
    if (idx >= 0) selectIdx(idx, false);
  });
  syncDockSize();
}
