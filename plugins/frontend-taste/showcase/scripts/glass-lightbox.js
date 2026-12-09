import { svgMarkup } from "./icon-loader.js";

export function openCoverLightbox(icons, triggerEl) {
  let lb = document.getElementById("gw-art-lightbox");
  if (!lb) {
    lb = document.createElement("div");
    lb.id = "gw-art-lightbox";
    lb.className = "gw-lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "غلاف أنساك — سيد فاقد الموسوي");
    lb.innerHTML = `
      <div class="gw-lb-backdrop" id="gw-lb-bg" aria-hidden="true"></div>
      <figure class="gw-lb-figure" id="gw-lb-figure">
        <div class="gw-lb-frame" id="gw-lb-frame">
          <img class="gw-lb-img" id="gw-lb-img" src="assets/media/sayed-faqed-cover.jpg" alt="سيد فاقد الموسوي — أنساك" draggable="false" />
        </div>
        <figcaption class="gw-lb-hud" dir="rtl" lang="ar">
          <div class="gw-lb-meta">
            <strong>أنساك</strong>
            <span>سيد فاقد الموسوي</span>
          </div>
          <span class="gw-lb-sep" aria-hidden="true"></span>
          <div class="gw-lb-tools">
            <button type="button" class="gw-hud-btn" id="gw-lb-zoom" aria-pressed="false" aria-label="تكبير أو تصغير الصورة" title="تكبير"></button>
            <a class="gw-hud-btn" id="gw-lb-dl" href="assets/media/sayed-faqed-cover.jpg" download="sayed-faqed-ansak.jpg" aria-label="تحميل الصورة" title="تحميل"></a>
            <span class="gw-lb-sep" aria-hidden="true"></span>
            <button type="button" class="gw-hud-btn gw-hud-close" id="gw-lb-close" aria-label="إغلاق المعاينة" title="إغلاق (Esc)"></button>
          </div>
        </figcaption>
      </figure>
    `;
    document.body.appendChild(lb);

    const img = lb.querySelector("#gw-lb-img");
    const zoomBtn = lb.querySelector("#gw-lb-zoom");
    const closeBtn = lb.querySelector("#gw-lb-close");
    const dlBtn = lb.querySelector("#gw-lb-dl");
    let zoomed = false;

    const setZoom = (next) => {
      zoomed = next;
      img.dataset.zoomed = String(zoomed);
      zoomBtn.setAttribute("aria-pressed", String(zoomed));
      const ic = zoomed ? icons.zoomOut : icons.zoomIn;
      if (ic) zoomBtn.innerHTML = svgMarkup(ic, 18, "gw-stroke-ico");
    };

    const close = () => {
      lb.dataset.open = "false";
      setZoom(false);
      lb._returnFocus?.focus?.();
    };

    if (icons.close) closeBtn.innerHTML = svgMarkup(icons.close, 18, "gw-stroke-ico");
    if (icons.download) dlBtn.innerHTML = svgMarkup(icons.download, 18, "gw-stroke-ico");
    setZoom(false);

    closeBtn.addEventListener("click", close);
    zoomBtn.addEventListener("click", () => setZoom(!zoomed));
    img.addEventListener("dblclick", () => setZoom(!zoomed));
    lb.querySelector("#gw-lb-bg").addEventListener("click", close);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && lb.dataset.open === "true") close(); });
  }
  lb._returnFocus = triggerEl;
  lb.dataset.open = "true";
  lb.querySelector("#gw-lb-close")?.focus();
}
