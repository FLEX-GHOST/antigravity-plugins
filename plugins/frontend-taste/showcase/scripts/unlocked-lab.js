import { ISLAND_STATES, BENTO_ITEMS, ECOSYSTEM_ITEMS } from "./unlocked-data.js";
import { MORPH_SHAPES, mountMorphController, mountWebGIWatch } from "./unlocked-webgi.js";

export function mountUnlockedLab(root) {
  if (!root) return;
  const SPANS = ["wide", "tall", "std", "std", "wide", "std"];
  const applyBentoSpans = (list) => list.map((b, i) => ({ ...b, span: SPANS[i] || "std" }));
  let islandIdx = 0;
  let drawerOpen = false;
  let ecoFilter = "all";
  let bentoOrder = applyBentoSpans(BENTO_ITEMS);

  root.className = "unlocked-deck";
  root.innerHTML = `
    <article class="panel-card">
      <div class="island-bar">
        <button id="ul-island-btn" type="button" class="island-pill" data-open="false" aria-expanded="false">
          <span class="island-dot" aria-hidden="true"></span>
          <span class="island-copy">
            <strong id="ul-island-title">${ISLAND_STATES[0].title}</strong>
            <span id="ul-island-meta">${ISLAND_STATES[0].meta}</span>
          </span>
          <span id="ul-island-badge" class="island-badge">${ISLAND_STATES[0].badge}</span>
        </button>
        <div class="island-tabs" role="group" aria-label="Dynamic Island state switcher">
          ${ISLAND_STATES.map((s, i) => `<button type="button" class="ul-btn" data-island-idx="${i}">${s.badge}</button>`).join("")}
          <button id="ul-drawer-toggle" type="button" class="ul-btn" aria-expanded="false">Family Drawer</button>
        </div>
      </div>
      <div id="ul-drawer" class="island-drawer" data-open="false">
        <div class="island-drawer-inner">
          <div class="island-tray">
            <div class="tray-chip"><strong>Cult UI · 58 Pro MIT</strong><span>Dynamic Island, Device Mockups, Kanban</span></div>
            <div class="tray-chip"><strong>Nuxt UI v4 · 125+ MIT</strong><span>Merged Pro + 12 Templates + Figma</span></div>
            <div class="tray-chip"><strong>Tremor + Hampton + Oxbow</strong><span>300 KPI + 200 React + 427 Alpine MIT</span></div>
          </div>
        </div>
      </div>
    </article>

    <div class="ul-top-grid">
      <article class="panel-card">
        <div class="ul-head-row">
          <h3>Packery v3 (MIT) + FLIP Bento</h3>
          <button id="ul-pack-shuffle" type="button" class="ul-btn">Shuffle &amp; Pack</button>
        </div>
        <div id="ul-bento" class="bento-pack"></div>
      </article>

      <article class="panel-card">
        <div class="ul-head-row">
          <h3>GSAP 3.13 SplitText + MorphSVG + Tiptap MIT</h3>
          <button id="ul-replay-split" type="button" class="ul-btn">Replay Reveal</button>
        </div>
        <div id="ul-split-stage" class="split-stage" data-anim="ready">
          <p class="split-headline" id="ul-split-head"></p>
        </div>
        <div class="morph-row">
          <div class="morph-box">
            <svg width="56" height="56" viewBox="0 0 100 100" fill="none" aria-hidden="true">
              <path id="ul-morph-path" d="${MORPH_SHAPES[0].d}" fill="color-mix(in oklch, var(--primary) 18%, transparent)" stroke="currentColor" stroke-width="4" stroke-linejoin="round" />
            </svg>
          </div>
          <div>
            <p class="bento-note" style="margin:0 0 .5rem;">Free Club GSAP SVG morph &amp; word-mask cascade (npm i gsap)</p>
            <div style="display:flex;gap:.4rem;flex-wrap:wrap;">
              ${MORPH_SHAPES.map((s, i) => `<button type="button" class="ul-btn" data-morph-idx="${i}">${s.name}</button>`).join("")}
            </div>
          </div>
        </div>
        <div class="tiptap-bar">
          <span class="bento-tag">Tiptap v3 MIT:</span>
          <span class="bento-tag">DragHandle</span>
          <span class="bento-tag">Mathematics</span>
          <span class="bento-tag">TableOfContents</span>
          <span class="bento-tag">FileHandler</span>
        </div>
        <details class="tiptap-detail" open>
          <summary>Details &amp; Math Extension (MIT since Jun 2025)</summary>
          <span>Inline formula <bdi>L = 0.2126R + 0.7152G + 0.0722B</bdi> · Cloud &amp; AI stay paid.</span>
        </details>
      </article>
    </div>

    <div class="ul-bottom-grid">
      <article id="ul-webgi-panel" class="panel-card"></article>
      <article class="panel-card">
        <div class="ul-head-row">
          <h3>Exa-Verified License Matrix &amp; Traps (2024–2026)</h3>
          <div class="segmented" role="group" aria-label="Filter unlocked ecosystems">
            <button type="button" class="seg-btn" data-eco-cat="all" aria-pressed="true">All</button>
            <button type="button" class="seg-btn" data-eco-cat="3d" aria-pressed="false">3D/AR</button>
            <button type="button" class="seg-btn" data-eco-cat="motion" aria-pressed="false">Motion</button>
            <button type="button" class="seg-btn" data-eco-cat="ui" aria-pressed="false">UI/Edit</button>
            <button type="button" class="seg-btn" data-eco-cat="traps" aria-pressed="false">Traps</button>
          </div>
        </div>
        <div id="ul-eco-list" class="eco-list"></div>
      </article>
    </div>
  `;

  const bentoGrid = root.querySelector("#ul-bento");
  const islandBtn = root.querySelector("#ul-island-btn");
  const drawerEl = root.querySelector("#ul-drawer");
  const drawerBtn = root.querySelector("#ul-drawer-toggle");
  const splitStage = root.querySelector("#ul-split-stage");
  const splitHead = root.querySelector("#ul-split-head");
  const ecoListEl = root.querySelector("#ul-eco-list");

  const words = ["Free", "Club", "GSAP", "SplitText", "without", "paywalls."];
  splitHead.innerHTML = words.map((w, i) => `<span class="split-mask"><span class="split-word" style="transition-delay:${i * 42}ms">${w}</span></span>`).join("");

  function renderBento(animate = false) {
    const prev = new Map();
    if (animate) {
      bentoGrid.querySelectorAll(".bento-tile").forEach((el) => prev.set(el.dataset.id, el.getBoundingClientRect()));
    }
    bentoGrid.innerHTML = bentoOrder.map((it) => `
      <button type="button" class="bento-tile" data-id="${it.id}" data-span="${it.span}">
        <span class="bento-tag">${it.tag}</span>
        <strong>${it.title}</strong>
        <span class="bento-note">${it.note}</span>
      </button>
    `).join("");
    bentoGrid.querySelectorAll(".bento-tile").forEach((el) => {
      el.addEventListener("click", () => {
        const hit = bentoOrder.findIndex((b) => b.id === el.dataset.id);
        if (hit > 0) {
          const [picked] = bentoOrder.splice(hit, 1);
          bentoOrder.unshift(picked);
          bentoOrder = applyBentoSpans(bentoOrder);
          renderBento(true);
        }
      });
      if (animate && prev.has(el.dataset.id)) {
        const oldR = prev.get(el.dataset.id);
        const newR = el.getBoundingClientRect();
        const dx = oldR.left - newR.left;
        const dy = oldR.top - newR.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.animate([{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: "translate3d(0, 0, 0)" }], {
            duration: 360,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          });
        }
      }
    });
  }

  function renderEcoList() {
    const rows = ecoFilter === "all" ? ECOSYSTEM_ITEMS : ECOSYSTEM_ITEMS.filter((it) => it.cat === ecoFilter);
    ecoListEl.innerHTML = rows.map((r) => `
      <div class="eco-row" data-trap="${r.cat === "traps"}">
        <div class="eco-top">
          <strong>${r.name}</strong>
          <span class="eco-meta">${r.date} · ${r.license}</span>
        </div>
        <p class="eco-desc"><b><bdi>${r.pkg}</bdi></b> — ${r.detail}</p>
      </div>
    `).join("");
  }

  function setIsland(idx) {
    islandIdx = idx % ISLAND_STATES.length;
    const st = ISLAND_STATES[islandIdx];
    root.querySelector("#ul-island-title").textContent = st.title;
    root.querySelector("#ul-island-meta").textContent = st.meta;
    root.querySelector("#ul-island-badge").textContent = st.badge;
  }

  islandBtn.addEventListener("click", () => setIsland(islandIdx + 1));
  root.querySelectorAll("[data-island-idx]").forEach((b) => b.addEventListener("click", () => setIsland(Number(b.dataset.islandIdx))));
  drawerBtn.addEventListener("click", () => {
    drawerOpen = !drawerOpen;
    drawerEl.dataset.open = String(drawerOpen);
    islandBtn.dataset.open = String(drawerOpen);
    islandBtn.setAttribute("aria-expanded", String(drawerOpen));
    drawerBtn.setAttribute("aria-expanded", String(drawerOpen));
  });
  root.querySelector("#ul-pack-shuffle").addEventListener("click", () => {
    bentoOrder.push(bentoOrder.shift());
    bentoOrder = applyBentoSpans(bentoOrder);
    renderBento(true);
  });
  root.querySelector("#ul-replay-split").addEventListener("click", () => {
    splitStage.dataset.anim = "in";
    requestAnimationFrame(() => requestAnimationFrame(() => { splitStage.dataset.anim = "ready"; }));
  });
  root.querySelectorAll("[data-eco-cat]").forEach((b) => b.addEventListener("click", () => {
    ecoFilter = b.dataset.ecoCat;
    root.querySelectorAll("[data-eco-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderEcoList();
  }));

  mountMorphController(root);
  mountWebGIWatch(root.querySelector("#ul-webgi-panel"));
  renderBento(false);
  renderEcoList();
}
