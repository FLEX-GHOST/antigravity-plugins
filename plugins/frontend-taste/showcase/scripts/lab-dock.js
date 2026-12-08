const ICONS = [
  { name: "Layers", body: `<path pathLength="1" d="M12 2 2 7l10 5 10-5-10-5Z"/><path pathLength="1" d="m2 17 10 5 10-5"/><path pathLength="1" d="m2 12 10 5 10-5"/>` },
  { name: "Compass", body: `<circle pathLength="1" cx="12" cy="12" r="9"/><path pathLength="1" d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3 6.3-2.1Z"/>` },
  { name: "Shield", body: `<path pathLength="1" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path pathLength="1" d="m9 12 2 2 4-4"/>` },
  { name: "Sliders", body: `<path pathLength="1" d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>` },
  { name: "Folder", body: `<path pathLength="1" d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/>` },
  { name: "Lock", body: `<rect pathLength="1" x="5" y="11" width="14" height="10" rx="2"/><path pathLength="1" d="M8 11V7a4 4 0 0 1 8 0v4"/>` },
  { name: "Card", body: `<rect pathLength="1" x="2" y="5" width="20" height="14" rx="2"/><path pathLength="1" d="M2 10h20"/>` },
  { name: "Spark", body: `<path pathLength="1" d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z"/>` },
];

const DOCK_LINKS = [
  { href: "#hero", label: "Optics", icon: `<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/>` },
  { href: "#archive", label: "Folders", icon: `<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/>` },
  { href: "#rail", label: "Rail", icon: `<path d="M3 7h18M12 7v3l7 5H5l7-5"/>` },
  { href: "#checkout", label: "Checkout", icon: `<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>` },
  { href: "#systems", label: "FanDeck", icon: `<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 8h6"/>` },
  { href: "#craft-lab", label: "RTL Lab", icon: `<path d="M4 6h16M4 12h12M4 18h8"/>` },
];

export function mountLabAndDock(iconRoot, rtlRoot, dockRoot) {
  if (iconRoot) mountIconLab(iconRoot);
  if (rtlRoot) mountRtlLab(rtlRoot);
  if (dockRoot) mountDock(dockRoot);
}

function mountIconLab(root) {
  root.innerHTML = `
    <div class="stroke-bar">
      <label for="icon-stroke-range">Stroke width</label>
      <input id="icon-stroke-range" type="range" min="1.2" max="2.5" step="0.05" value="1.75" />
      <span id="icon-stroke-val">1.75px</span>
    </div>
    <div class="icon-grid">
      ${ICONS.map((ic) => `<button type="button" class="icon-tile" aria-label="${ic.name} icon"><svg viewBox="0 0 24 24" aria-hidden="true">${ic.body}</svg><span>${ic.name}</span></button>`).join("")}
    </div>
  `;
  const range = root.querySelector("#icon-stroke-range");
  const val = root.querySelector("#icon-stroke-val");
  const grid = root.querySelector(".icon-grid");
  range.addEventListener("input", () => {
    root.style.setProperty("--icon-stroke", range.value);
    grid.style.setProperty("--icon-stroke", range.value);
    val.textContent = `${Number(range.value).toFixed(2)}px`;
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
        <div class="rtl-row"><span>مدقق الواجهات الآلي</span><bdi>22 Rules · 0 Findings</bdi></div>
        <div class="rtl-row"><span>تباين النصوص الزجاجية</span><bdi>WCAG 4.5:1</bdi></div>
      </div>
    </div>
  `;
}

function mountDock(dock) {
  dock.innerHTML = DOCK_LINKS.map((item) => `
    <a class="dock-item" href="${item.href}" aria-label="Jump to ${item.label}">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${item.icon}</svg>
      <span>${item.label}</span>
    </a>
  `).join("");

  const items = Array.from(dock.querySelectorAll(".dock-item"));
  let centers = [];
  let dockRaf = 0;
  let lastX = 0;

  function measureDock() {
    centers = items.map((el) => {
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2;
    });
  }

  function applyDock() {
    dockRaf = 0;
    items.forEach((el, idx) => {
      const d = lastX - (centers[idx] ?? lastX);
      const scale = 1 + 0.24 * Math.exp(-(d * d) / 4800);
      el.style.setProperty("--dock-s", scale.toFixed(3));
    });
  }

  new ResizeObserver(() => requestAnimationFrame(measureDock)).observe(dock);
  dock.addEventListener("pointerenter", measureDock);
  dock.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    if (!centers.length) measureDock();
    lastX = e.clientX;
    if (!dockRaf) dockRaf = requestAnimationFrame(applyDock);
  });
  dock.addEventListener("pointerleave", () => {
    if (dockRaf) { cancelAnimationFrame(dockRaf); dockRaf = 0; }
    items.forEach((el) => el.style.setProperty("--dock-s", "1"));
  });
}
