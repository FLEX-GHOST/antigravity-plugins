const STUB_SHAPES = [
  "polygon(0 0,100% 0,100% 62%,96% 38%,91% 78%,86% 44%,80% 92%,74% 50%,69% 70%,63% 36%,57% 88%,50% 46%,44% 76%,38% 40%,31% 96%,25% 52%,19% 72%,12% 38%,6% 84%,0 48%)",
  "polygon(4% 0,100% 0,100% 44%,93% 86%,88% 40%,81% 66%,75% 34%,68% 94%,61% 48%,55% 72%,47% 38%,40% 90%,33% 46%,27% 70%,20% 36%,13% 82%,8% 44%,4% 66%)",
  "polygon(0 0,93% 0,93% 58%,87% 36%,82% 82%,76% 46%,70% 68%,64% 34%,58% 92%,52% 44%,45% 74%,39% 38%,32% 86%,26% 48%,20% 70%,14% 36%,7% 88%,0 52%)",
];

const STICKY_COLORS = ["oklch(0.91 0.14 95)", "oklch(0.86 0.11 350)", "oklch(0.89 0.1 160)", "oklch(0.87 0.08 242)"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const PRODUCTS = [
  { name: "KOVA 14K Fountain Pen", price: "$148", img: "assets/stationery/pen-studio.jpg", alt: "Matte obsidian fountain pen with 14K gold nib", variants: ["EF 0.35", "F 0.5", "M 0.7"] },
  { name: "Archival Cotton Notebook", price: "$38", img: "assets/stationery/notebook-studio.jpg", alt: "Forest green cloth hardcover notebook with brass corner clasp", variants: ["Dot 5mm", "Grid", "Blank"] },
  { name: "Japanese Pastel Highlighters", price: "$28", img: "assets/stationery/highlighters-studio.jpg", alt: "Three Japanese matte white archival chisel highlighters", variants: ["Warm", "Cool", "Mono"] },
];

function buildMonthCells(year, month) {
  const firstDow = new Date(year, month, 1).getDay();
  return Array.from({ length: 42 }, (_, i) => {
    const dt = new Date(year, month, 1 - firstDow + i);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    return { key, day: dt.getDate(), dow: dt.getDay(), inMonth: dt.getMonth() === month };
  });
}

export function mountPadAndCatalog(padHost, catalogHost) {
  let monthOffset = 0;
  let stubIdx = 0;
  const baseYear = 2026;
  const baseMonth = 11;
  let selectedKey = "2026-12-09";
  const notes = {
    "2026-12-09": { text: "Sign 300gsm proof", color: STICKY_COLORS[0] },
    "2026-12-14": { text: "Bind linen batch", color: STICKY_COLORS[2] },
    "2026-12-21": { text: "Ship pen nibs", color: STICKY_COLORS[3] },
  };

  padHost.innerHTML = `
    <div class="st-card-head">
      <div>
        <h3 class="st-card-title">REA Tear-Off Paper Desk Calendar</h3>
        <p class="st-card-meta">Crimped tear stub · 42-day grid · Pinned sticky notes</p>
      </div>
      <div style="display:flex;gap:.4rem;">
        <button type="button" id="pad-tear-btn" class="st-chip">Tear Month</button>
        <button type="button" id="pad-reset-btn" class="st-chip">Restore</button>
      </div>
    </div>
    <div class="toc-shell">
      <aside class="toc-pillar">
        <div>
          <div style="font-size:.68rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.85;" id="toc-month-short">DEC 2026</div>
          <div class="toc-big-num" id="pad-day">09</div>
          <div class="toc-weekday" id="toc-weekday">Wednesday</div>
        </div>
        <div>
          <div style="font-size:.72rem;font-weight:700;opacity:.92;">Pinned notes</div>
          <ul class="toc-pin-list" id="sticky-row"></ul>
        </div>
      </aside>
      <div class="toc-stack">
        <div class="toc-under toc-under-2" aria-hidden="true"></div>
        <div class="toc-under toc-under-1" aria-hidden="true"></div>
        <div class="toc-sheet" id="desk-pad-sheet" data-tearing="false">
          <div class="toc-stub" id="toc-stub" aria-hidden="true"></div>
          <div class="toc-month-bar">
            <span id="toc-month-full">December 2026</span>
            <span class="st-card-meta" id="toc-pin-count">3 pinned</span>
          </div>
          <div class="toc-week-row" aria-hidden="true"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
          <div class="toc-days-grid" id="toc-days-grid"></div>
          <div class="toc-note-row">
            <label class="sr-only" for="sticky-input">Pin note on selected date</label>
            <input id="sticky-input" class="toc-note-input" placeholder="Pin note on selected day..." />
            <button type="button" id="sticky-add-btn" class="st-chip" aria-pressed="true">Pin</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const padSheet = padHost.querySelector("#desk-pad-sheet");
  const stub = padHost.querySelector("#toc-stub");
  const dayEl = padHost.querySelector("#pad-day");
  const weekdayEl = padHost.querySelector("#toc-weekday");
  const monthShort = padHost.querySelector("#toc-month-short");
  const monthFull = padHost.querySelector("#toc-month-full");
  const pinCount = padHost.querySelector("#toc-pin-count");
  const pinList = padHost.querySelector("#sticky-row");
  const grid = padHost.querySelector("#toc-days-grid");
  const stickyInput = padHost.querySelector("#sticky-input");

  function renderCal() {
    const dt = new Date(baseYear, baseMonth + monthOffset, 1);
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const cells = buildMonthCells(y, m);
    if (!cells.some((c) => c.key === selectedKey && c.inMonth)) {
      selectedKey = `${y}-${String(m + 1).padStart(2, "0")}-01`;
    }
    const sel = cells.find((c) => c.key === selectedKey) || cells[7];
    stub.style.clipPath = STUB_SHAPES[stubIdx % STUB_SHAPES.length];
    dayEl.textContent = String(sel.day).padStart(2, "0");
    weekdayEl.textContent = WEEKDAYS[sel.dow];
    monthShort.textContent = `${MONTHS[m].slice(0, 3).toUpperCase()} ${y}`;
    monthFull.textContent = `${MONTHS[m]} ${y}`;
    const prefix = `${y}-${String(m + 1).padStart(2, "0")}-`;
    const mNotes = Object.entries(notes).filter(([k]) => k.startsWith(prefix));
    pinCount.textContent = `${mNotes.length} pinned`;
    pinList.innerHTML = mNotes.length
      ? mNotes.slice(0, 3).map(([k, n]) => `<li class="toc-pin-item"><span class="toc-pin-dot" style="background:${n.color}"></span><strong>${k.slice(8)}</strong><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${n.text}</span></li>`).join("")
      : `<li class="toc-pin-item" style="opacity:.75;">No notes pinned</li>`;
    grid.innerHTML = cells.map((c) => {
      const n = notes[c.key];
      return `<button type="button" class="toc-day-btn" data-key="${c.key}" data-out="${!c.inMonth}" data-noted="${Boolean(n)}" aria-selected="${c.key === selectedKey}" style="${n ? `--note-c:${n.color}` : ""}">${c.day}</button>`;
    }).join("");
    grid.querySelectorAll(".toc-day-btn").forEach((b) => {
      b.addEventListener("click", () => { selectedKey = b.dataset.key; renderCal(); });
    });
  }

  padHost.querySelector("#pad-tear-btn").addEventListener("click", () => {
    padSheet.dataset.tearing = "true";
    window.setTimeout(() => {
      monthOffset += 1;
      stubIdx += 1;
      renderCal();
      padSheet.dataset.tearing = "false";
    }, 250);
  });
  padHost.querySelector("#pad-reset-btn").addEventListener("click", () => {
    monthOffset = 0;
    selectedKey = "2026-12-09";
    renderCal();
  });
  padHost.querySelector("#sticky-add-btn").addEventListener("click", () => {
    const val = stickyInput.value.trim();
    if (!val) return;
    notes[selectedKey] = { text: val, color: STICKY_COLORS[Object.keys(notes).length % STICKY_COLORS.length] };
    stickyInput.value = "";
    renderCal();
  });

  catalogHost.innerHTML = PRODUCTS.map((p, idx) => `
    <article class="st-product">
      <div class="st-product-stage">
        <img class="st-product-img" src="${p.img}" alt="${p.alt}" loading="lazy" />
      </div>
      <div>
        <div class="st-product-foot">
          <strong style="font-size:.94rem;">${p.name}</strong>
          <span class="st-card-meta">${p.price}</span>
        </div>
        <div class="st-variants" style="margin-top:.55rem;" data-prod="${idx}">
          ${p.variants.map((v, vIdx) => `<button type="button" class="st-chip st-var-btn" aria-pressed="${vIdx === 0 ? "true" : "false"}">${v}</button>`).join("")}
        </div>
      </div>
      <div class="st-product-foot">
        <span class="st-card-meta st-stock">Spec: ${p.variants[0]}</span>
        <button type="button" class="st-chip st-add-btn">Add to Desk</button>
      </div>
    </article>
  `).join("");

  catalogHost.querySelectorAll(".st-product").forEach((card) => {
    const spec = card.querySelector(".st-stock");
    card.querySelectorAll(".st-var-btn").forEach((b) => {
      b.addEventListener("click", () => {
        card.querySelectorAll(".st-var-btn").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        spec.textContent = `Spec: ${b.textContent}`;
      });
    });
    const addBtn = card.querySelector(".st-add-btn");
    addBtn.addEventListener("click", () => {
      addBtn.setAttribute("aria-pressed", "true");
      addBtn.textContent = "Added";
    });
  });

  renderCal();
}
