const PRESETS = {
  clear: { blur: 8, opacity: 0.16, sat: 1.75, edge: 0.95 },
  frosted: { blur: 14, opacity: 0.44, sat: 1.5, edge: 0.8 },
  solid: { blur: 0, opacity: 0.9, sat: 1.1, edge: 0.4 },
};

const SWATCHES = [
  { id: "neutral", label: "Studio Neutral", sw: "oklch(0.92 0.01 240)", tint: "oklch(0.985 0.005 240)", accent: "oklch(0.485 0.291 264)" },
  { id: "cobalt", label: "Cobalt Ice", sw: "oklch(0.58 0.18 250)", tint: "oklch(0.68 0.12 248)", accent: "oklch(0.54 0.22 252)" },
  { id: "emerald", label: "Sage Emerald", sw: "oklch(0.56 0.14 162)", tint: "oklch(0.74 0.09 162)", accent: "oklch(0.46 0.16 162)" },
  { id: "coral", label: "Amber Coral", sw: "oklch(0.66 0.16 42)", tint: "oklch(0.84 0.09 55)", accent: "oklch(0.58 0.18 38)" },
  { id: "orchid", label: "Dusk Iris", sw: "oklch(0.58 0.16 305)", tint: "oklch(0.75 0.1 302)", accent: "oklch(0.55 0.2 304)" },
];

const SERIES = {
  "7D": { val: "$8,940.20", delta: "+11.4%", pts: "0,88 55,72 110,78 165,48 220,54 275,26 330,18", cards: ["$124.20", "142", "99.4%"] },
  "30D": { val: "$28,430.60", delta: "+14.2%", pts: "0,92 55,66 110,74 165,44 220,52 275,24 330,12", cards: ["$412.80", "518", "99.8%"] },
  YTD: { val: "$342,190.00", delta: "+28.6%", pts: "0,96 55,80 110,62 165,58 220,34 275,28 330,8", cards: ["$2,840.00", "4,190", "99.9%"] },
};

export function mountGlassWorkbench(root, suiteShell) {
  if (!root || !suiteShell) return;
  let state = { preset: "frosted", swatch: "neutral", blur: 14, opacity: 0.44, sat: 1.5, edge: 0.8, period: "30D" };

  root.innerHTML = `
    <div class="gw-controls-head">
      <div class="segmented" role="group" aria-label="Glass surface preset">
        <button type="button" class="seg-btn" data-preset="clear" aria-pressed="false">Clear</button>
        <button type="button" class="seg-btn" data-preset="frosted" aria-pressed="true">Frosted</button>
        <button type="button" class="seg-btn" data-preset="solid" aria-pressed="false">Solid</button>
      </div>
      <div class="gw-swatches" role="radiogroup" aria-label="Glass optical color tint">
        ${SWATCHES.map((s, idx) => `<button type="button" class="gw-swatch" data-swatch="${s.id}" role="radio" aria-checked="${idx === 0}" aria-label="${s.label}" style="--sw:${s.sw}"></button>`).join("")}
      </div>
    </div>

    <div class="gw-sliders">
      <label class="gw-slider-row">
        <span class="gw-slider-meta"><span>Backdrop Blur</span><span id="kg-val-blur">14px</span></span>
        <input id="kg-in-blur" type="range" min="0" max="18" step="1" value="14" />
      </label>
      <label class="gw-slider-row">
        <span class="gw-slider-meta"><span>Surface Opacity</span><span id="kg-val-op">44%</span></span>
        <input id="kg-in-op" type="range" min="0.14" max="0.92" step="0.02" value="0.44" />
      </label>
      <label class="gw-slider-row">
        <span class="gw-slider-meta"><span>Chromatic Saturation</span><span id="kg-val-sat">1.50×</span></span>
        <input id="kg-in-sat" type="range" min="1.0" max="1.9" step="0.05" value="1.5" />
      </label>
      <label class="gw-slider-row">
        <span class="gw-slider-meta"><span>Specular Edge</span><span id="kg-val-edge">80%</span></span>
        <input id="kg-in-edge" type="range" min="0" max="1" step="0.05" value="0.8" />
      </label>
    </div>

    <div class="gw-metrics">
      <div class="gw-kpi-row">
        <div>
          <span class="section-index">Treasury Flow</span>
          <div id="gw-kpi-val" class="gw-kpi-val">$28,430.60</div>
          <span id="gw-kpi-delta" class="gw-kpi-delta">+14.2% vs last cycle</span>
        </div>
        <div class="segmented" role="group" aria-label="Cashflow period">
          ${Object.keys(SERIES).map((p) => `<button type="button" class="seg-btn" data-period="${p}" aria-pressed="${p === "30D"}">${p}</button>`).join("")}
        </div>
      </div>
      <svg class="gw-chart-svg" viewBox="0 0 330 112" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="gw-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.28" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path id="gw-area-path" fill="url(#gw-area-grad)" d="" />
        <polyline id="gw-line-path" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="" />
      </svg>
      <div class="gw-mini-grid">
        <div class="gw-mini-tile"><span>Avg Order</span><strong id="gw-m-1">$412.80</strong></div>
        <div class="gw-mini-tile"><span>Settlements</span><strong id="gw-m-2">518</strong></div>
        <div class="gw-mini-tile"><span>FPS Budget</span><strong id="gw-m-3">99.8%</strong></div>
      </div>
    </div>
  `;

  const inBlur = root.querySelector("#kg-in-blur");
  const inOp = root.querySelector("#kg-in-op");
  const inSat = root.querySelector("#kg-in-sat");
  const inEdge = root.querySelector("#kg-in-edge");
  const valBlur = root.querySelector("#kg-val-blur");
  const valOp = root.querySelector("#kg-val-op");
  const valSat = root.querySelector("#kg-val-sat");
  const valEdge = root.querySelector("#kg-val-edge");
  const chartSvg = root.querySelector(".gw-chart-svg");
  const areaPath = root.querySelector("#gw-area-path");
  const linePath = root.querySelector("#gw-line-path");
  const kpiVal = root.querySelector("#gw-kpi-val");
  const kpiDelta = root.querySelector("#gw-kpi-delta");
  const m1 = root.querySelector("#gw-m-1");
  const m2 = root.querySelector("#gw-m-2");
  const m3 = root.querySelector("#gw-m-3");

  function applyGlass() {
    const sw = SWATCHES.find((s) => s.id === state.swatch) || SWATCHES[0];
    const dark = document.documentElement.classList.contains("dark");
    const tint = dark && sw.id === "neutral" ? "oklch(0.21 0.008 260)" : sw.tint;
    suiteShell.dataset.tint = sw.id;
    suiteShell.style.setProperty("--kg-blur", `${state.blur}px`);
    suiteShell.style.setProperty("--kg-opacity", String(state.opacity));
    suiteShell.style.setProperty("--kg-sat", String(state.sat));
    suiteShell.style.setProperty("--kg-edge", String(state.edge));
    suiteShell.style.setProperty("--kg-tint", tint);
    suiteShell.style.setProperty("--kg-accent", sw.accent);
    if (chartSvg) chartSvg.style.color = sw.accent;
    inBlur.value = String(state.blur);
    inOp.value = String(state.opacity);
    inSat.value = String(state.sat);
    inEdge.value = String(state.edge);
    valBlur.textContent = `${state.blur}px`;
    valOp.textContent = `${Math.round(state.opacity * 100)}%`;
    valSat.textContent = `${Number(state.sat).toFixed(2)}×`;
    valEdge.textContent = `${Math.round(state.edge * 100)}%`;
    root.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === state.preset)));
    root.querySelectorAll("[data-swatch]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.swatch === state.swatch)));
    window.dispatchEvent(new CustomEvent("kova-glass-style", {
      detail: { preset: state.preset, blur: state.blur, opacity: state.opacity, sat: state.sat, edge: state.edge, tint },
    }));
  }

  function applySeries() {
    const s = SERIES[state.period];
    kpiVal.textContent = s.val;
    kpiDelta.textContent = `${s.delta} vs last cycle`;
    linePath.setAttribute("points", s.pts);
    areaPath.setAttribute("d", `M${s.pts.replace(/ /g, " L")} L330 112 L0 112 Z`);
    m1.textContent = s.cards[0];
    m2.textContent = s.cards[1];
    m3.textContent = s.cards[2];
    root.querySelectorAll("[data-period]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.period === state.period)));
  }

  function applyPreset(name) {
    if (!PRESETS[name]) return;
    state = { ...state, preset: name, ...PRESETS[name] };
    applyGlass();
  }

  root.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => applyPreset(b.dataset.preset)));
  root.querySelectorAll("[data-swatch]").forEach((b) => b.addEventListener("click", () => { state.swatch = b.dataset.swatch; applyGlass(); }));
  root.querySelectorAll("[data-period]").forEach((b) => b.addEventListener("click", () => { state.period = b.dataset.period; applySeries(); }));

  [[inBlur, "blur"], [inOp, "opacity"], [inSat, "sat"], [inEdge, "edge"]].forEach(([el, key]) => {
    el.addEventListener("input", () => {
      state.preset = "custom";
      state[key] = Number(el.value);
      applyGlass();
    });
  });

  window.addEventListener("kova-glass-preset", (e) => applyPreset(e.detail));
  window.addEventListener("kova-theme-change", applyGlass);

  applyGlass();
  applySeries();
}
