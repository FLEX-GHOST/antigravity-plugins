export function openRailModal(root, item, index, total, getSourceRect, onClose) {
  if (!root) return;
  let angle = 0;
  let target = 0;
  let vel = 0;
  let raf = 0;
  let last = 0;
  let dragging = false;
  let startX = 0;
  let startAngle = 0;
  let side = "front";

  const overlay = document.createElement("div");
  overlay.className = "rail-modal-backdrop";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "rm-title");
  overlay.innerHTML = `
    <button type="button" class="icon-btn rail-modal-close" aria-label="Close garment inspector">Close ×</button>
    <div class="rail-modal-grid">
      <div class="rail-spin-stage">
        <div class="rail-suspend-rod" aria-hidden="true"></div>
        <div class="rail-spin-body">
          <div class="rail-spin-face"><img src="${item.img}" alt="${item.name}" class="rail-img" width="645" height="1000" draggable="false" /></div>
          <div class="rail-spin-face rail-spin-back"><img src="${item.backImg || item.img}" alt="" class="rail-img" width="645" height="1000" draggable="false" /></div>
        </div>
      </div>
      <div>
        <p class="section-index">${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")} · ${item.tag}</p>
        <h3 id="rm-title">${item.name}</h3>
        <p class="section-sub">${item.fabric}</p>
        <ul class="rail-modal-specs">${(item.specs || []).map((s) => `<li>${s}</li>`).join("")}</ul>
        <div class="segmented" role="radiogroup" aria-label="Spin angle">
          <button type="button" class="seg-btn" data-side="front" role="radio" aria-checked="true">Front</button>
          <button type="button" class="seg-btn" data-side="back" role="radio" aria-checked="false">Back (360° Drag)</button>
        </div>
      </div>
    </div>
  `;

  root.innerHTML = "";
  root.append(overlay);

  const stage = overlay.querySelector(".rail-spin-stage");
  const body = overlay.querySelector(".rail-spin-body");
  const closeBtn = overlay.querySelector(".rail-modal-close");
  const frontBtn = overlay.querySelector('[data-side="front"]');
  const backBtn = overlay.querySelector('[data-side="back"]');
  closeBtn.focus({ preventScroll: true });

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const srcRect = getSourceRect?.();
  if (!reduced && srcRect && srcRect.width > 0) {
    const dst = stage.getBoundingClientRect();
    const scale = srcRect.height / dst.height;
    const dx = srcRect.left + srcRect.width / 2 - (dst.left + dst.width / 2);
    const dy = srcRect.top - dst.top;
    stage.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${scale})` },
      { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 44}px) scale(${(scale + 1) / 2}) rotate(${dx > 0 ? -2.5 : 2.5}deg)`, offset: 0.5 },
      { transform: "none" },
    ], { duration: 560, easing: "cubic-bezier(0.22, 0.85, 0.3, 1)" });
  }

  function tick(now) {
    const dt = last ? Math.min(0.032, (now - last) / 1000) : 1 / 60;
    last = now;
    const acc = -90 * (angle - target) - 2 * Math.sqrt(90) * 0.82 * vel;
    vel += acc * dt;
    angle += vel * dt;
    body.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
    if (Math.abs(angle - target) < 0.08 && Math.abs(vel) < 0.08) {
      angle = target;
      body.style.transform = `rotateY(${angle}deg)`;
      raf = 0;
      last = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function snapTo(nextSide) {
    side = nextSide;
    frontBtn.setAttribute("aria-checked", String(side === "front"));
    backBtn.setAttribute("aria-checked", String(side === "back"));
    const base = Math.round(angle / 360) * 360;
    target = base + (side === "back" ? 180 : 0);
    if (reduced) {
      angle = target;
      body.style.transform = `rotateY(${angle}deg)`;
      return;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  stage.addEventListener("pointerdown", (e) => {
    dragging = true;
    startX = e.clientX;
    startAngle = angle;
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    angle = startAngle + (e.clientX - startX) * 0.5;
    body.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
  });
  stage.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    const norm = ((angle % 360) + 360) % 360;
    snapTo(norm > 90 && norm < 270 ? "back" : "front");
  });

  frontBtn.addEventListener("click", () => snapTo("front"));
  backBtn.addEventListener("click", () => snapTo("back"));

  function close() {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKey);
    root.innerHTML = "";
    onClose?.();
  }

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") snapTo(side === "front" ? "back" : "front");
  }

  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  window.addEventListener("keydown", onKey);
}
