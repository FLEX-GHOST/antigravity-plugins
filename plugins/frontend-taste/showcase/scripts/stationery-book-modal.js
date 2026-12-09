import { svgMarkup } from "./icon-loader.js";

export function createBookReaderModal({ deskEl, coverEl, onPrev, onNext, getStatus, getTitle }) {
  let modal = null;
  let stageSlot = null;
  let statusNode = null;
  let titleNode = null;
  let open = false;
  let returnBtn = null;

  function ensureModal(icons) {
    if (modal) return;
    modal = document.createElement("div");
    modal.id = "book-reader-modal";
    modal.className = "book-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "قراءة الرواية بملء الشاشة");
    modal.innerHTML = `
      <div class="book-modal-backdrop" id="bm-bg" aria-hidden="true"></div>
      <div class="book-modal-stack">
        <div class="book-modal-shell">
          <button type="button" class="book-side-btn" id="bm-next" aria-label="الصفحة التالية"></button>
          <div class="book-modal-slot" id="bm-slot"></div>
          <button type="button" class="book-side-btn" id="bm-prev" aria-label="الصفحة السابقة"></button>
        </div>
        <div class="gw-lb-hud book-modal-hud" dir="rtl" lang="ar">
          <div class="gw-lb-meta">
            <strong id="bm-title"></strong>
            <span id="bm-status"></span>
          </div>
          <span class="gw-lb-sep" aria-hidden="true"></span>
          <button type="button" class="gw-hud-btn gw-hud-close" id="bm-close" aria-label="إغلاق وضع القراءة" title="إغلاق (Esc)"></button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    stageSlot = modal.querySelector("#bm-slot");
    statusNode = modal.querySelector("#bm-status");
    titleNode = modal.querySelector("#bm-title");
    const closeBtn = modal.querySelector("#bm-close");
    const prevBtn = modal.querySelector("#bm-prev");
    const nextBtn = modal.querySelector("#bm-next");
    if (icons?.close) closeBtn.innerHTML = svgMarkup(icons.close, 18, "gw-stroke-ico");
    if (icons?.chevLeft) nextBtn.innerHTML = svgMarkup(icons.chevLeft, 22, "gw-stroke-ico");
    if (icons?.chevRight) prevBtn.innerHTML = svgMarkup(icons.chevRight, 22, "gw-stroke-ico");
    closeBtn.addEventListener("click", closeModal);
    modal.querySelector("#bm-bg").addEventListener("click", closeModal);
    prevBtn.addEventListener("click", () => { onPrev(); syncStatus(); });
    nextBtn.addEventListener("click", () => { onNext(); syncStatus(); });
    window.addEventListener("keydown", (e) => {
      if (!open) return;
      if (e.key === "Escape") closeModal();
      else if (e.key === "ArrowLeft") { e.preventDefault(); onNext(); syncStatus(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); onPrev(); syncStatus(); }
    });
  }

  function syncStatus() {
    if (statusNode) statusNode.textContent = getStatus();
    if (titleNode && getTitle) titleNode.textContent = getTitle();
  }

  function openModal(icons, trigger) {
    ensureModal(icons);
    returnBtn = trigger;
    open = true;
    stageSlot.appendChild(coverEl);
    coverEl.dataset.expanded = "true";
    syncStatus();
    modal.dataset.open = "true";
    modal.querySelector("#bm-close")?.focus();
  }

  function closeModal() {
    if (!open || !modal) return;
    open = false;
    modal.dataset.open = "false";
    coverEl.dataset.expanded = "false";
    deskEl.appendChild(coverEl);
    returnBtn?.focus?.();
  }

  return { openModal, closeModal, syncStatus };
}
