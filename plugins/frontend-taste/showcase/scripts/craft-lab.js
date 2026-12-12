import { loadShowcaseIcons, svgMarkup } from "./icon-loader.js";

export function mountIconLab(root) {
  let pack = "lucide";
  let packs = { lucideLab: [], phosphorLab: [], tablerLab: [], hugeLab: [] };
  root.innerHTML = `
    <div class="stroke-bar">
      <div class="segmented" role="group" aria-label="Icon family">
        <button type="button" class="seg-btn" data-ic-pack="lucide" aria-pressed="true">Lucide</button>
        <button type="button" class="seg-btn" data-ic-pack="phosphor" aria-pressed="false">Phosphor</button>
        <button type="button" class="seg-btn" data-ic-pack="tabler" aria-pressed="false">Tabler</button>
        <button type="button" class="seg-btn" data-ic-pack="huge" aria-pressed="false">Hugeicons</button>
      </div>
      <div class="stroke-ctrl">
        <label class="sr-only" for="icon-stroke-range">Stroke width</label>
        <input id="icon-stroke-range" type="range" min="1.2" max="2.4" step="0.05" value="1.75" />
        <span id="icon-stroke-val" class="stroke-val">1.75px</span>
      </div>
    </div>
    <div class="icon-grid" id="icon-vault-grid"></div>
  `;
  const range = root.querySelector("#icon-stroke-range");
  const val = root.querySelector("#icon-stroke-val");
  const grid = root.querySelector("#icon-vault-grid");

  function triggerDraw(tile) {
    if (tile.dataset.drawing === "true") return;
    tile.dataset.drawing = "true";
    window.setTimeout(() => { tile.dataset.drawing = "false"; }, 1180);
  }

  function renderGrid() {
    const map = { lucide: packs.lucideLab, phosphor: packs.phosphorLab, tabler: packs.tablerLab, huge: packs.hugeLab };
    const list = map[pack] || [];
    const isStroke = pack !== "phosphor";
    grid.innerHTML = list.map((ic) => `
      <button type="button" class="icon-tile" data-drawing="false" aria-label="${ic.label} (${ic.id})">
        ${svgMarkup(ic, 23, isStroke ? "icon-stroke-svg" : "icon-duotone")}
        <span>${ic.label}</span>
      </button>
    `).join("");
    grid.querySelectorAll(".icon-tile").forEach((tile) => {
      tile.addEventListener("pointerenter", () => triggerDraw(tile));
      tile.addEventListener("click", () => { tile.dataset.drawing = "false"; requestAnimationFrame(() => triggerDraw(tile)); });
    });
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

  loadShowcaseIcons().then((data) => { packs = data; renderGrid(); });
}

export function mountRtlLab(root) {
  root.innerHTML = `
    <div class="rtl-card" dir="rtl" lang="ar">
      <div class="rtl-head">
        <h3 class="rtl-title">نظام التصميم المتكامل بدون طيف AI</h3>
        <span class="rtl-badge">RTL أصلاني</span>
      </div>
      <p class="rtl-body">
        تُضبط النصوص العربية تلقائياً بقيمة <bdi>letter-spacing: 0</bdi> للحفاظ على اتصال الحروف، مع تباعد أسطر مريح <bdi>1.75</bdi> وخصائص منطقية <bdi>border-inline-start</bdi>.
      </p>
      <div class="rtl-rows">
        <div class="rtl-row"><span>ثيمات الألوان المعايرة</span><bdi>47 OKLCH</bdi></div>
        <div class="rtl-row"><span>خزنة الأيقونات الحقيقية (8 مكتبات)</span><bdi>1,564 SVGs</bdi></div>
        <div class="rtl-row"><span>فحص جودة الواجهات الآلي</span><bdi>27 Rules · 0 Errors</bdi></div>
      </div>
    </div>
  `;
}
