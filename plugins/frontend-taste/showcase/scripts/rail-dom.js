import { getRemainingStock, getSizeSpec } from "./garment-sizing.js";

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
        <div class="rail-d-head-row">
          <h3 class="rail-d-title"></h3>
          <span class="rail-d-price"></span>
        </div>
        <p class="rail-d-sub"></p>
        <p class="rail-d-fabric"></p>
        <div class="rail-d-row">
          <span class="rail-d-lbl">Garment view (drag to spin)</span>
          <div class="rail-seg" role="group" aria-label="Garment spin angle">
            <button type="button" class="rail-seg-btn rail-side-front" aria-pressed="true">Front</button>
            <button type="button" class="rail-seg-btn rail-side-back" aria-pressed="false">Back</button>
          </div>
        </div>
        <div>
          <div class="rail-size-head">
            <span class="rail-d-lbl">Select size (live silhouette)</span>
            <span class="rail-stock-pill"></span>
          </div>
          <div class="rail-sizes" role="radiogroup" aria-label="Size selection"></div>
        </div>
        <div class="rail-meas-box">
          <div class="rail-meas-top">
            <span class="rail-fit-guide"></span>
            <div class="rail-seg rail-unit-seg" role="group" aria-label="Measurement unit">
              <button type="button" class="rail-seg-btn rail-unit-btn" data-unit="cm" aria-pressed="true">cm</button>
              <button type="button" class="rail-seg-btn rail-unit-btn" data-unit="in" aria-pressed="false">in</button>
            </div>
          </div>
          <div class="rail-meas-grid"></div>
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
      <span class="rail-hint">Drag to explore · Hover to inspect back · Click any piece for real XS–XL fit & showroom morph</span>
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
  const sideMarkup = g.sideImg
    ? `<img class="rail-side-view" src="${g.sideImg}" alt="" width="645" height="1000" decoding="async" draggable="false" aria-hidden="true" />`
    : "";
  el.innerHTML = `
    <div class="rail-sway">
      <button type="button" class="rail-garment-btn" aria-label="Inspect ${g.name}, ${g.tag}">
        ${sideMarkup}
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
  const front = el.querySelector(".rail-front");
  const back = el.querySelector(".rail-back");
  const side = el.querySelector(".rail-side-view");
  btn.addEventListener("click", () => onSelect(idx));
  track.append(el);
  return { el, sway, btn, flipper, front, back, side, data: g, baseLeft: 0 };
}

export function renderDetailView(detail, wm, g, total, selectedSize, unit, bag) {
  detail.querySelector(".rail-d-kicker").textContent = `${g.num} / ${String(total).padStart(2, "0")} · ${g.cat}`;
  detail.querySelector(".rail-d-title").textContent = g.name;
  detail.querySelector(".rail-d-sub").textContent = g.subtitle;
  detail.querySelector(".rail-d-price").textContent = g.tag;
  detail.querySelector(".rail-d-fabric").textContent = g.fabric;
  wm.textContent = g.watermark;
  detail.querySelector(".rail-d-msg").textContent = "";
  updateSizeSpecUI(detail, g, selectedSize, unit, bag);
}

export function updateSizeSpecUI(detail, g, selectedSize, unit, bag) {
  const spec = getSizeSpec(g.id, selectedSize, unit);
  const left = getRemainingStock(g.id, selectedSize, bag);

  detail.querySelector(".rail-sizes").innerHTML = g.sizes.map((s) => {
    const rem = getRemainingStock(g.id, s, bag);
    return `<button type="button" class="rail-size" role="radio" aria-checked="${s === selectedSize}" data-sz="${s}" data-low="${rem <= 2}">${s}</button>`;
  }).join("");

  detail.querySelector(".rail-stock-pill").textContent = left > 2
    ? `${left} in stock (${selectedSize})`
    : left > 0 ? `Only ${left} left (${selectedSize})` : `Max in bag (${selectedSize})`;

  detail.querySelector(".rail-fit-guide").textContent = `${spec.fit} · ${spec.height} · ${spec.weight}`;
  detail.querySelector(".rail-meas-grid").innerHTML = `
    <div class="rail-meas-cell"><span>Chest</span><strong>${spec.chest}</strong></div>
    <div class="rail-meas-cell"><span>Length</span><strong>${spec.length}</strong></div>
    <div class="rail-meas-cell"><span>Shoulder</span><strong>${spec.shoulder}</strong></div>
    <div class="rail-meas-cell"><span>Sleeve</span><strong>${spec.sleeve}</strong></div>
  `;

  detail.querySelectorAll(".rail-unit-btn").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.unit === unit));
  });

  const addBtn = detail.querySelector(".rail-d-add");
  addBtn.disabled = left <= 0;
  addBtn.textContent = left > 0 ? `Add Size ${selectedSize} to Bag — ${g.tag}` : `All ${selectedSize} Stock in Bag`;
}

export function resetNodeSpin(n) {
  delete n.flipper.dataset.spin;
  n.flipper.style.transform = "";
  n.front.style.opacity = "";
  n.front.style.visibility = "";
  n.back.style.opacity = "";
  n.back.style.visibility = "";
  if (n.side) { n.side.style.opacity = "0"; n.side.style.visibility = "hidden"; n.side.style.transform = ""; }
}

export function renderNodeAngle(n, deg) {
  const rad = (deg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const absCos = Math.abs(cosA);
  const isBack = cosA < 0;

  if (n.side) {
    const faceOp = Math.max(0, Math.min(1, (absCos - 0.14) / 0.3));
    const sideOp = Math.max(0, Math.min(1, 1 - (absCos - 0.08) / 0.36));
    n.flipper.style.transform = `rotateY(${deg.toFixed(2)}deg)`;
    n.front.style.opacity = isBack ? "0" : faceOp.toFixed(3);
    n.back.style.opacity = isBack ? faceOp.toFixed(3) : "0";
    n.front.style.visibility = !isBack && faceOp > 0.01 ? "visible" : "hidden";
    n.back.style.visibility = isBack && faceOp > 0.01 ? "visible" : "hidden";
    n.side.style.opacity = sideOp.toFixed(3);
    n.side.style.visibility = sideOp > 0.01 ? "visible" : "hidden";
    const sDir = sinA >= 0 ? 1 : -1;
    n.side.style.transform = `scaleX(${(sDir * (0.86 + 0.14 * Math.abs(sinA))).toFixed(3)})`;
    return;
  }

  const tiltDeg = (Math.acos(Math.max(0.24, absCos)) * 180) / Math.PI;
  const sDir = sinA >= 0 ? 1 : -1;
  const visDeg = isBack ? 180 - sDir * tiltDeg : sDir * tiltDeg;
  n.flipper.style.transform = `rotateY(${visDeg.toFixed(2)}deg)`;
  n.front.style.opacity = isBack ? "0" : "1";
  n.back.style.opacity = isBack ? "1" : "0";
  n.front.style.visibility = isBack ? "hidden" : "visible";
  n.back.style.visibility = isBack ? "visible" : "hidden";
}

export function renderBagView(bagBtn, bagDrawer, bag) {
  const count = bag.reduce((s, x) => s + x.qty, 0);
  bagBtn.textContent = `Bag (${count})`;
  bagDrawer.querySelector(".rail-bag-total").textContent = `$${bag.reduce((s, x) => s + x.price * x.qty, 0)}`;
  bagDrawer.querySelector(".rail-bag-list").innerHTML = bag.length
    ? bag.map((x, i) => `
        <div class="rail-bag-row">
          <img src="${x.img}" alt="${x.name}" width="34" height="50" />
          <div class="rail-bag-info">
            <strong>${x.name}</strong>
            <span>Size ${x.size} · $${x.price * x.qty}</span>
          </div>
          <div class="rail-qty-ctl">
            <button type="button" class="rail-qty-btn" data-dec="${i}" aria-label="Decrease ${x.name} ${x.size}">−</button>
            <span class="rail-qty-num">${x.qty}</span>
            <button type="button" class="rail-qty-btn" data-inc="${i}" aria-label="Increase ${x.name} ${x.size}">+</button>
          </div>
        </div>
      `).join("")
    : `<p class="rail-bag-empty">Your showroom bag is empty. Select a piece and size XS–XL to begin.</p>`;
}
