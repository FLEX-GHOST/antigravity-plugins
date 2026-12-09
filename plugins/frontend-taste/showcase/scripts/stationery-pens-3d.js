const IRAQ_PENS = [
  { id: "deli-blue", brand: "Deli", model: "Delight G118-12C Gel", tip: "0.5mm Needle", pack: "12 Colors Acrylic", ink: "oklch(0.47 0.21 258)", cap: "oklch(0.55 0.2 256)", body: "oklch(0.95 0.01 240)", label: "oklch(0.28 0.08 258)", width: 2.4, alpha: 0.96 },
  { id: "deli-red", brand: "Deli", model: "Delight G118 Crimson", tip: "0.5mm Needle", pack: "12 Colors Acrylic", ink: "oklch(0.54 0.23 25)", cap: "oklch(0.6 0.22 25)", body: "oklch(0.96 0.01 25)", label: "oklch(0.35 0.12 25)", width: 2.4, alpha: 0.96 },
  { id: "xiangda-coral", brand: "Xiangda", model: "No.508 Dual-Tip Brush", tip: "Brush + 0.4mm", pack: "12 Colors Carry Case", ink: "oklch(0.65 0.21 356)", cap: "oklch(0.7 0.2 356)", body: "oklch(0.98 0.004 90)", label: "oklch(0.32 0.1 356)", width: 7.5, alpha: 0.72 },
  { id: "xiangda-sky", brand: "Xiangda", model: "No.508 Dual-Tip Aqua", tip: "Brush + 0.4mm", pack: "12 Colors Carry Case", ink: "oklch(0.66 0.16 222)", cap: "oklch(0.72 0.15 222)", body: "oklch(0.98 0.004 90)", label: "oklch(0.32 0.09 222)", width: 7.5, alpha: 0.72 },
  { id: "uniball-eye", brand: "Uni-ball", model: "Eye Micro UB-157", tip: "0.7mm Liquid", pack: "Baghdad Office Box", ink: "oklch(0.32 0.14 262)", cap: "oklch(0.36 0.14 262)", body: "oklch(0.84 0.01 250)", label: "oklch(0.2 0.04 260)", width: 3.1, alpha: 0.98 },
  { id: "uniball-signo", brand: "Uni-ball", model: "Signo UM-151 Archival", tip: "0.38mm Micro", pack: "Precision Single", ink: "oklch(0.18 0.01 260)", cap: "oklch(0.24 0.02 260)", body: "oklch(0.93 0.006 250)", label: "oklch(0.2 0.01 260)", width: 1.6, alpha: 0.98 },
  { id: "staedtler", brand: "Staedtler", model: "Triplus Fineliner 334", tip: "0.3mm Metal-Clad", pack: "German Drafting Set", ink: "oklch(0.48 0.15 158)", cap: "oklch(0.52 0.16 158)", body: "oklch(0.84 0.01 240)", label: "oklch(0.22 0.04 160)", width: 1.8, alpha: 0.96 },
  { id: "pilot-g2", brand: "Pilot", model: "G-2 Retractable Gel", tip: "0.7mm Smooth", pack: "Executive Pack", ink: "oklch(0.45 0.21 296)", cap: "oklch(0.5 0.21 296)", body: "oklch(0.32 0.03 285)", label: "oklch(0.95 0.01 90)", width: 3.2, alpha: 0.95 },
  { id: "stabilo", brand: "Stabilo", model: "Boss Pastel Chisel", tip: "4.0mm Chisel", pack: "Study Highlighter", ink: "oklch(0.84 0.17 88)", cap: "oklch(0.22 0.01 250)", body: "oklch(0.88 0.15 88)", label: "oklch(0.22 0.02 65)", width: 13, alpha: 0.44 },
  { id: "faber", brand: "Faber-Castell", model: "Grip 2011 Matte", tip: "0.7mm Ballpoint", pack: "Ergonomic Edition", ink: "oklch(0.48 0.16 55)", cap: "oklch(0.44 0.12 55)", body: "oklch(0.54 0.13 55)", label: "oklch(0.96 0.01 85)", width: 2.8, alpha: 0.94 },
];

function clickAudio() {
  let ctx = null;
  return () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      if (ctx.state === "suspended") ctx.resume();
      const t = ctx.currentTime + 0.004;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1400, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.035);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.045);
    } catch {}
  };
}

export function mountPenCase3D(root) {
  let activeId = IRAQ_PENS[0].id;
  const playClick = clickAudio();

  root.innerHTML = `
    <article class="st-card">
      <div class="st-card-head">
        <div>
          <h3 class="st-card-title">Interactive 3D Iraqi Stationery Pen Case</h3>
          <p class="st-card-meta">Deli Delight · Xiangda No.508 · Uni-ball · Staedtler · Pilot · Stabilo · Faber-Castell</p>
        </div>
        <span class="st-card-meta" id="pen3d-counter">01 / 10</span>
      </div>
      <div class="acrylic-case" tabindex="0" aria-label="3D pull-out stationery pen rack">
        <div class="pen-rack-row" id="pen-rack-row"></div>
        <div class="acrylic-front-lip" aria-hidden="true"></div>
      </div>
    </article>

    <article class="st-card pen-test-pad">
      <div>
        <div class="st-card-head" style="margin-bottom:.75rem;">
          <div>
            <h3 class="st-card-title" id="pen3d-title">Deli Delight G118-12C Gel</h3>
            <p class="st-card-meta" id="pen3d-sub">Click any pen in the acrylic case to unsheathe its cap &amp; test ink</p>
          </div>
          <div style="display:flex;gap:.35rem;">
            <button type="button" id="pen3d-demo" class="st-chip" aria-pressed="true">Test Stroke</button>
            <button type="button" id="pen3d-clear" class="st-chip">Clear</button>
          </div>
        </div>
        <div class="pen-spec-grid">
          <div class="pen-spec-pill"><span>Brand</span><strong id="ps-brand">Deli</strong></div>
          <div class="pen-spec-pill"><span>Tip Geometry</span><strong id="ps-tip">0.5mm Needle</strong></div>
          <div class="pen-spec-pill"><span>Iraq Market Pack</span><strong id="ps-pack">12 Colors Acrylic</strong></div>
        </div>
      </div>
      <div class="pen-canvas-wrap">
        <canvas id="pen-test-canvas" class="pen-test-canvas" width="520" height="158" aria-label="Interactive pen ink test sheet"></canvas>
      </div>
      <div class="st-product-foot">
        <span class="st-card-meta">Draw directly on the cotton test strip above</span>
        <button type="button" id="pen3d-bag" class="st-chip">Select Pen</button>
      </div>
    </article>
  `;

  const row = root.querySelector("#pen-rack-row");
  const counter = root.querySelector("#pen3d-counter");
  const titleEl = root.querySelector("#pen3d-title");
  const brandEl = root.querySelector("#ps-brand");
  const tipEl = root.querySelector("#ps-tip");
  const packEl = root.querySelector("#ps-pack");
  const bagBtn = root.querySelector("#pen3d-bag");
  const canvas = root.querySelector("#pen-test-canvas");
  const ctx = canvas.getContext("2d");

  row.innerHTML = IRAQ_PENS.map((p) => `
    <button type="button" class="pen3d" data-id="${p.id}" aria-pressed="false" aria-label="${p.brand} ${p.model}" style="--pen-cap:${p.cap};--pen-body:${p.body};--pen-ink:${p.ink};--pen-label:${p.label};">
      <span class="pen3d-cap"><span class="pen3d-clip" aria-hidden="true"></span></span>
      <span class="pen3d-tip" aria-hidden="true"></span>
      <span class="pen3d-barrel"><span class="pen3d-brand-txt">${p.brand}</span></span>
    </button>
  `).join("");

  const btns = Array.from(row.querySelectorAll(".pen3d"));
  let current = IRAQ_PENS[0];

  function drawDemoStroke(pen) {
    ctx.save();
    ctx.lineCap = pen.width >= 10 ? "butt" : "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = pen.width;
    ctx.globalAlpha = pen.alpha;
    ctx.strokeStyle = pen.ink;
    const y = 34 + (IRAQ_PENS.indexOf(pen) % 4) * 30;
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.bezierCurveTo(130, y - 24, 210, y + 26, 310, y - 8);
    ctx.bezierCurveTo(380, y - 22, 430, y + 16, 480, y - 4);
    ctx.stroke();
    ctx.restore();
  }

  function selectPen(id, silent = false) {
    const idx = IRAQ_PENS.findIndex((p) => p.id === id);
    if (idx < 0) return;
    activeId = id;
    current = IRAQ_PENS[idx];
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === id)));
    counter.textContent = `${String(idx + 1).padStart(2, "0")} / ${IRAQ_PENS.length}`;
    titleEl.textContent = `${current.brand} ${current.model}`;
    brandEl.textContent = current.brand;
    tipEl.textContent = current.tip;
    packEl.textContent = current.pack;
    bagBtn.setAttribute("aria-pressed", "false");
    bagBtn.textContent = "Add Pack";
    if (!silent) playClick();
    drawDemoStroke(current);
  }

  let drawing = false;
  let cRect = null;
  const pt = (e) => ({ x: ((e.clientX - cRect.left) / cRect.width) * canvas.width, y: ((e.clientY - cRect.top) / cRect.height) * canvas.height });

  canvas.addEventListener("pointerdown", (e) => {
    cRect = canvas.getBoundingClientRect();
    drawing = true;
    const p = pt(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineCap = current.width >= 10 ? "butt" : "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = current.width;
    ctx.globalAlpha = current.alpha;
    ctx.strokeStyle = current.ink;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing || !cRect) return;
    const p = pt(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  });
  window.addEventListener("pointerup", () => { drawing = false; });

  btns.forEach((b) => b.addEventListener("click", () => selectPen(b.dataset.id, false)));
  root.querySelector(".acrylic-case").addEventListener("keydown", (e) => {
    const idx = IRAQ_PENS.findIndex((p) => p.id === activeId);
    if (e.key === "ArrowRight") { e.preventDefault(); selectPen(IRAQ_PENS[(idx + 1) % IRAQ_PENS.length].id, false); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); selectPen(IRAQ_PENS[(idx - 1 + IRAQ_PENS.length) % IRAQ_PENS.length].id, false); }
  });
  root.querySelector("#pen3d-demo").addEventListener("click", () => drawDemoStroke(current));
  root.querySelector("#pen3d-clear").addEventListener("click", () => ctx.clearRect(0, 0, canvas.width, canvas.height));
  bagBtn.addEventListener("click", () => { bagBtn.setAttribute("aria-pressed", "true"); bagBtn.textContent = "Added"; });

  selectPen(activeId, true);
}
