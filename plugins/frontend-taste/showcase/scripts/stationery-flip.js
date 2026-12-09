const SPREADS = [
  {
    chapter: "I · Alpine Field Notes",
    title: "Obersee Morning Light",
    leftImg: "assets/journal/spread-01.jpg",
    rightImg: "assets/journal/spread-02.jpg",
    note: "Cold air over clear basin water. Printed on 170 gsm matte cotton spread with center Smyth-sewn gutter.",
    caption: "Plate 01 · 35mm Archival Print",
  },
  {
    chapter: "II · Coastal Monograph",
    title: "Cliffs & Salt Exposure",
    leftImg: "assets/journal/spread-03.jpg",
    rightImg: "assets/journal/spread-04.jpg",
    note: "Drag the lower-right page corner to invoke exact Sutherland-Hodgman polygon clipping and 2D Householder flap reflection.",
    caption: "Plate 02 · Taped Contact Sheet",
  },
  {
    chapter: "III · Architectural Study",
    title: "Daylight Shadow Geometry",
    leftImg: "assets/journal/spread-05.jpg",
    rightImg: "assets/journal/spread-06.jpg",
    note: "Measured single-key-light tonal gradients reproduced without artificial radial glow or digital bloom.",
    caption: "Plate 03 · Studio Folio",
  },
  {
    chapter: "IV · Press Proof Sheet",
    title: "Ink Density & Paper Fiber",
    leftImg: "assets/journal/spread-07.jpg",
    rightImg: "assets/journal/spread-08.jpg",
    note: "Final lithograph sign-off plate paired with archival cobalt fountain pen inspection notes.",
    caption: "Plate 04 · Press Sign-Off",
  },
];

function clipHalfPlane(poly, mid, n, flip) {
  const out = [];
  const side = (pt) => ((pt.x - mid.x) * n.x + (pt.y - mid.y) * n.y) * (flip ? -1 : 1);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = side(a);
    const db = side(b);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

export function mountFlipBook(root) {
  let spreadIdx = 0;
  root.innerHTML = `
    <div class="st-card-head">
      <div>
        <h3 class="st-card-title">REA Photographic Page-Flip Book</h3>
        <p class="st-card-meta">Drag right corner or step · Real editorial photography + Householder curl</p>
      </div>
      <span class="st-card-meta" id="flip-counter">Spread 1 / 4</span>
    </div>
    <div class="flip-wrap" id="flip-wrap">
      <div class="flip-page flip-page-left" id="flip-left"></div>
      <div class="flip-page" id="flip-right"></div>
      <div class="flip-spine-shadow" aria-hidden="true"></div>
      <div class="flip-flap" id="flip-flap" aria-hidden="true"></div>
    </div>
    <div class="flip-controls">
      <button type="button" id="flip-prev" class="btn-secondary">Prev Spread</button>
      <span class="st-card-meta" id="flip-drag-hint">Drag lower-right corner</span>
      <button type="button" id="flip-next" class="btn-secondary">Next Spread</button>
    </div>
  `;

  const flipWrap = root.querySelector("#flip-wrap");
  const flipLeft = root.querySelector("#flip-left");
  const flipRight = root.querySelector("#flip-right");
  const flipFlap = root.querySelector("#flip-flap");
  const flipCounter = root.querySelector("#flip-counter");
  const flipHint = root.querySelector("#flip-drag-hint");

  function renderSpread() {
    const s = SPREADS[spreadIdx];
    flipCounter.textContent = `Spread ${spreadIdx + 1} / ${SPREADS.length}`;
    flipLeft.innerHTML = `
      <div>
        <span class="st-card-meta">${s.chapter}</span>
        <h4 style="margin-top:.2rem;font-size:.96rem;font-weight:700;">${s.title}</h4>
      </div>
      <div class="flip-photo-frame"><img src="${s.leftImg}" alt="${s.title}" loading="lazy" /></div>
      <span class="st-card-meta">p. ${spreadIdx * 2 + 11}</span>
    `;
    flipRight.innerHTML = `
      <div class="flip-polaroid">
        <img src="${s.rightImg}" alt="${s.caption}" loading="lazy" />
        <div class="flip-cap">${s.caption}</div>
      </div>
      <p style="font-size:.8rem;line-height:1.55;">${s.note}</p>
      <span class="st-card-meta" style="align-self:flex-end;">p. ${spreadIdx * 2 + 12}</span>
    `;
  }

  let wrapRect = null;
  let dragging = false;
  let curlTimer = 0;

  function applyCurl(px, py) {
    if (!wrapRect || document.hidden) return;
    const hw = Math.max(120, wrapRect.width * 0.5);
    const hh = Math.max(140, wrapRect.height);
    let dx = px - hw - hw;
    let dy = py - hh;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) { resetCurl(); return; }
    const maxD = hw * 1.9;
    if (dist > maxD) { dx = (dx / dist) * maxD; dy = (dy / dist) * maxD; }
    const nx = dx / Math.hypot(dx, dy);
    const ny = dy / Math.hypot(dx, dy);
    const mid = { x: hw + dx * 0.5, y: hh + dy * 0.5 };
    const box = [{ x: 0, y: 0 }, { x: hw, y: 0 }, { x: hw, y: hh }, { x: 0, y: hh }];
    const front = clipHalfPlane(box, mid, { x: nx, y: ny }, false);
    const flap = clipHalfPlane(box, mid, { x: nx, y: ny }, true);
    flipRight.style.clipPath = `polygon(${front.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(",")})`;
    const d = 2 * (mid.x * nx + mid.y * ny);
    const a = 1 - 2 * nx * nx;
    const b = -2 * nx * ny;
    const c = 1 - 2 * ny * ny;
    flipFlap.style.opacity = "1";
    flipFlap.style.clipPath = `polygon(${flap.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(",")})`;
    flipFlap.style.transform = `matrix(${a.toFixed(3)},${b.toFixed(3)},${b.toFixed(3)},${c.toFixed(3)},${(d * nx).toFixed(1)},${(d * ny).toFixed(1)})`;
    flipHint.textContent = `Fold ${(Math.min(1, dist / (hw * 1.5)) * 100).toFixed(0)}%`;
  }

  function resetCurl() {
    flipRight.style.clipPath = "";
    flipFlap.style.opacity = "0";
    flipFlap.style.transform = "";
    flipHint.textContent = "Drag lower-right corner";
  }

  flipWrap.addEventListener("pointerdown", (e) => {
    wrapRect = flipWrap.getBoundingClientRect();
    if (e.clientX - wrapRect.left < wrapRect.width * 0.45) return;
    dragging = true;
    applyCurl(e.clientX - wrapRect.left, e.clientY - wrapRect.top);
  });
  flipWrap.addEventListener("pointermove", (e) => {
    if (dragging && wrapRect) applyCurl(e.clientX - wrapRect.left, e.clientY - wrapRect.top);
  });
  window.addEventListener("pointerup", (e) => {
    if (!dragging || !wrapRect) return;
    const dx = wrapRect.left + wrapRect.width - e.clientX;
    dragging = false;
    resetCurl();
    if (dx > wrapRect.width * 0.34) { spreadIdx = (spreadIdx + 1) % SPREADS.length; renderSpread(); }
  });

  function triggerTurn(dir) {
    wrapRect = flipWrap.getBoundingClientRect();
    if (!wrapRect.width) return;
    let p = 0.08;
    window.clearInterval(curlTimer);
    curlTimer = window.setInterval(() => {
      if (document.hidden) return;
      p += 0.14;
      if (p >= 1) {
        window.clearInterval(curlTimer);
        resetCurl();
        spreadIdx = (spreadIdx + dir + SPREADS.length) % SPREADS.length;
        renderSpread();
        return;
      }
      applyCurl(wrapRect.width * (1 - p * 0.85), wrapRect.height * (1 - p * 0.32));
    }, 18);
  }

  root.querySelector("#flip-prev").addEventListener("click", () => triggerTurn(-1));
  root.querySelector("#flip-next").addEventListener("click", () => triggerTurn(1));
  renderSpread();
  return (idx) => { spreadIdx = Math.abs(idx) % SPREADS.length; renderSpread(); };
}
