export function createRailChrome(root) {
  root.dataset.studio = "light";
  root.dataset.mode = "rack";
  root.innerHTML = `
    <canvas class="rail-curtain" aria-hidden="true"></canvas>
    <div class="rail-studio-bar">
      <div class="rail-bar-left">
        <span class="rail-brand-mark">THEORY</span>
        <div class="rail-filters" role="group" aria-label="Filter garments by category">
          <button type="button" class="rail-filter" data-cat="all" aria-pressed="true">All (10)</button>
          <button type="button" class="rail-filter" data-cat="shirts" aria-pressed="false">Shirts</button>
          <button type="button" class="rail-filter" data-cat="tees" aria-pressed="false">Tees</button>
          <button type="button" class="rail-filter" data-cat="knitwear" aria-pressed="false">Knitwear</button>
        </div>
      </div>
      <div class="rail-bar-right">
        <button type="button" class="rail-tone-btn rail-bag-toggle" aria-expanded="false">Bag (0)</button>
        <button type="button" class="rail-tone-btn rail-theme-toggle" aria-pressed="false">Light studio</button>
      </div>
    </div>

    <div class="rail-stage" role="group" aria-label="Interactive showroom clothing rail">
      <div class="rail-wm" aria-hidden="true">THEORY</div>
      <div class="rail-rod-wrap" aria-hidden="true">
        <div class="rail-rod-shadow"></div>
        <div class="rail-rod-bar"></div>
        <span class="rail-bracket rail-bracket-l"><i></i><i></i></span>
        <span class="rail-bracket rail-bracket-r"><i></i><i></i></span>
      </div>
      <div class="rail-track"></div>

      <aside class="rail-detail" hidden aria-label="Selected garment details">
        <div class="rail-d-top">
          <button type="button" class="rail-back-btn">← Back to Rack</button>
          <div class="rail-d-arrows">
            <button type="button" class="rail-d-arr rail-d-prev" aria-label="Previous piece">‹</button>
            <button type="button" class="rail-d-arr rail-d-next" aria-label="Next piece">›</button>
          </div>
        </div>
        <p class="rail-d-kicker"></p>
        <h3 class="rail-d-title"></h3>
        <p class="rail-d-sub"></p>
        <div class="rail-d-price"></div>
        <p class="rail-d-fabric"></p>
        <ul class="rail-d-specs"></ul>
        <div class="rail-d-row">
          <span class="rail-d-lbl">Garment view (or drag shirt)</span>
          <div class="rail-seg" role="group" aria-label="Garment spin angle">
            <button type="button" class="rail-seg-btn rail-side-front" aria-pressed="true">Front</button>
            <button type="button" class="rail-seg-btn rail-side-back" aria-pressed="false">Back</button>
          </div>
        </div>
        <div>
          <span class="rail-d-lbl">Select size</span>
          <div class="rail-sizes" role="radiogroup" aria-label="Size selection"></div>
        </div>
        <button type="button" class="rail-d-add"></button>
        <p class="rail-d-msg" aria-live="polite"></p>
      </aside>

      <aside class="rail-bag-drawer" hidden aria-label="Showroom shopping bag">
        <div class="rail-bag-head">
          <span>Showroom Bag</span>
          <button type="button" class="rail-bag-close" aria-label="Close bag">×</button>
        </div>
        <div class="rail-bag-list"></div>
        <div class="rail-bag-foot"><span>Subtotal</span><span class="rail-bag-total">$0</span></div>
      </aside>
    </div>

    <div class="rail-foot">
      <span class="rail-hint">Drag to explore · Hover to rotate front/back · Click any garment to transform showroom</span>
      <span class="rail-prog"><i class="rail-prog-fill"></i></span>
    </div>
  `;

  const toneBtn = root.querySelector(".rail-theme-toggle");
  toneBtn.addEventListener("click", () => {
    const next = root.dataset.studio === "light" ? "dark" : "light";
    root.dataset.studio = next;
    toneBtn.textContent = next === "dark" ? "Dark studio" : "Light studio";
    toneBtn.setAttribute("aria-pressed", String(next === "dark"));
  });

  return {
    curtain: root.querySelector(".rail-curtain"),
    filters: root.querySelector(".rail-filters"),
    bagBtn: root.querySelector(".rail-bag-toggle"),
    stage: root.querySelector(".rail-stage"),
    wm: root.querySelector(".rail-wm"),
    track: root.querySelector(".rail-track"),
    detail: root.querySelector(".rail-detail"),
    bagDrawer: root.querySelector(".rail-bag-drawer"),
    progFill: root.querySelector(".rail-prog-fill"),
  };
}

export function createGarmentNode(g, idx, track, onSelect) {
  const el = document.createElement("article");
  el.className = "rail-item";
  el.dataset.idx = String(idx);
  el.innerHTML = `
    <div class="rail-sway">
      <button type="button" class="rail-garment-btn" aria-label="Inspect ${g.name}, ${g.tag}">
        <span class="rail-flipper">
          <img class="rail-face rail-front" src="${g.img}" alt="${g.name} front" width="645" height="1000" decoding="async" draggable="false" />
          <img class="rail-face rail-back" src="${g.backImg}" alt="${g.name} back" width="645" height="1000" decoding="async" draggable="false" />
        </span>
      </button>
      <div class="rail-tag">
        <span class="rail-tag-name">${g.name}</span>
        <span class="rail-tag-price">${g.tag}</span>
      </div>
    </div>
  `;
  const sway = el.querySelector(".rail-sway");
  const btn = el.querySelector(".rail-garment-btn");
  const flipper = el.querySelector(".rail-flipper");
  btn.addEventListener("click", () => onSelect(idx));
  track.append(el);
  return { el, sway, btn, flipper, data: g, baseLeft: 0 };
}

export function renderDetailView(detail, wm, g, total, selectedSize) {
  detail.querySelector(".rail-d-kicker").textContent = `${g.num} / ${String(total).padStart(2, "0")} · ${g.cat}`;
  detail.querySelector(".rail-d-title").textContent = g.name;
  detail.querySelector(".rail-d-sub").textContent = g.subtitle;
  detail.querySelector(".rail-d-price").textContent = g.tag;
  detail.querySelector(".rail-d-fabric").textContent = g.fabric;
  detail.querySelector(".rail-d-specs").innerHTML = g.specs.map((s) => `<li>${s}</li>`).join("");
  detail.querySelector(".rail-sizes").innerHTML = g.sizes.map((s) =>
    `<button type="button" class="rail-size" role="radio" aria-checked="${s === selectedSize}" data-sz="${s}">${s}</button>`
  ).join("");
  detail.querySelector(".rail-d-add").textContent = `Add to Bag — ${g.tag}`;
  detail.querySelector(".rail-d-msg").textContent = "";
  wm.textContent = g.watermark;
}

export function renderBagView(bagBtn, bagDrawer, bag) {
  bagBtn.textContent = `Bag (${bag.length})`;
  bagDrawer.querySelector(".rail-bag-total").textContent = `$${bag.reduce((s, x) => s + x.price, 0)}`;
  bagDrawer.querySelector(".rail-bag-list").innerHTML = bag.length
    ? bag.map((x, i) => `<div class="rail-bag-row"><img src="${x.img}" alt="${x.name}" width="40" height="62" /><div><strong>${x.name}</strong><span>Size ${x.size} · ${x.tag}</span></div><button type="button" class="rail-bag-rm" data-rm="${i}" aria-label="Remove ${x.name}">×</button></div>`).join("")
    : `<p class="rail-bag-empty">Your showroom bag is empty. Click any garment on the rail to begin.</p>`;
}
