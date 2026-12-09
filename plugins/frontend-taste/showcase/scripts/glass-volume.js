import { svgMarkup } from "./icon-loader.js";

export function bindGlassVolume(card, audio) {
  const row = card.querySelector("#p-vol-row");
  const muteBtn = card.querySelector("#p-mute");
  const slider = card.querySelector("#p-vol");
  const track = card.querySelector("#p-vol-track");
  const fill = card.querySelector("#p-vol-fill");
  const thumb = card.querySelector("#p-vol-thumb");
  const pctEl = card.querySelector("#p-vol-pct");
  if (!row || !slider) return { setIcons() {}, sync() {} };

  let uiVol = 0.8;
  let lastVol = 0.8;
  let dragging = false;
  let pointerId = null;
  let rect = null;
  let iconsMounted = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function applyAudio() {
    audio.volume = Math.max(0, Math.min(1, Math.pow(uiVol, 1.45)));
  }

  function paint(effective) {
    const pct = Math.round(effective * 100);
    const pctStr = `${(effective * 100).toFixed(1)}%`;
    fill.style.width = pctStr;
    thumb.style.left = pctStr;
    if (pctEl) pctEl.textContent = `${pct}%`;
    slider.setAttribute("aria-valuenow", String(pct));
    slider.setAttribute("aria-valuetext", pct === 0 ? "Muted" : `${pct}%`);
    const level = pct === 0 ? "off" : pct <= 25 ? "quiet" : pct <= 65 ? "low" : "high";
    const iconScale = pct === 0 ? 0.94 : 0.88 + effective * 0.24;
    muteBtn.dataset.level = level;
    muteBtn.dataset.muted = String(pct === 0);
    muteBtn.style.setProperty("--vol-scale", iconScale.toFixed(3));
    muteBtn.setAttribute("aria-pressed", String(pct === 0));
    muteBtn.setAttribute("aria-label", pct === 0 ? "Unmute audio" : "Mute audio");
  }

  function sync() {
    paint(audio.muted ? 0 : uiVol);
  }

  function setVolume(next) {
    const clamped = Math.max(0, Math.min(1, next));
    uiVol = clamped;
    if (clamped > 0.01) {
      lastVol = clamped;
      audio.muted = false;
    } else {
      audio.muted = true;
    }
    applyAudio();
    sync();
  }

  function resetElastic() {
    track.style.transform = "";
    track.style.transformOrigin = "";
    muteBtn.dataset.bump = "false";
  }

  function applyPointer(clientX) {
    if (!rect) return;
    const raw = (clientX - rect.left) / Math.max(1, rect.width);
    setVolume(raw);
    if (reduced) return;
    if (raw < 0) {
      const stretch = Math.min(0.045, Math.abs(raw) * 0.14);
      track.style.transformOrigin = "right center";
      track.style.transform = `scaleX(${(1 + stretch).toFixed(4)}) scaleY(${(1 - stretch * 1.4).toFixed(4)})`;
      muteBtn.dataset.bump = "true";
    } else if (raw > 1) {
      const stretch = Math.min(0.045, (raw - 1) * 0.14);
      track.style.transformOrigin = "left center";
      track.style.transform = `scaleX(${(1 + stretch).toFixed(4)}) scaleY(${(1 - stretch * 1.4).toFixed(4)})`;
      muteBtn.dataset.bump = "false";
    } else {
      resetElastic();
    }
  }

  muteBtn.addEventListener("click", () => {
    if (audio.muted || uiVol <= 0.01) {
      audio.muted = false;
      uiVol = Math.max(0.15, lastVol || 0.8);
      applyAudio();
    } else {
      lastVol = uiVol;
      audio.muted = true;
    }
    sync();
  });

  slider.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    pointerId = e.pointerId;
    dragging = true;
    slider.dataset.dragging = "true";
    rect = slider.getBoundingClientRect();
    try { slider.setPointerCapture(e.pointerId); } catch {}
    applyPointer(e.clientX);
    e.preventDefault();
  });

  slider.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    applyPointer(e.clientX);
  });

  const endDrag = (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    try { if (slider.hasPointerCapture(e.pointerId)) slider.releasePointerCapture(e.pointerId); } catch {}
    dragging = false;
    pointerId = null;
    slider.dataset.dragging = "false";
    resetElastic();
  };

  slider.addEventListener("pointerup", endDrag);
  slider.addEventListener("pointercancel", endDrag);

  row.addEventListener("wheel", (e) => {
    e.preventDefault();
    const base = audio.muted ? 0 : uiVol;
    setVolume(base + (e.deltaY < 0 ? 0.05 : -0.05));
  }, { passive: false });

  slider.addEventListener("keydown", (e) => {
    const base = audio.muted ? 0 : uiVol;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); setVolume(base + 0.05); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); setVolume(base - 0.05); }
    else if (e.key === "PageUp") { e.preventDefault(); setVolume(base + 0.15); }
    else if (e.key === "PageDown") { e.preventDefault(); setVolume(base - 0.15); }
    else if (e.key === "Home") { e.preventDefault(); setVolume(0); }
    else if (e.key === "End") { e.preventDefault(); setVolume(1); }
    else if (e.key === "m" || e.key === "M") { e.preventDefault(); muteBtn.click(); }
  });

  applyAudio();
  sync();

  return {
    setIcons(icons) {
      if (iconsMounted || !icons?.volOn) return;
      iconsMounted = true;
      muteBtn.innerHTML = `
        <span class="gw-morph-layer gw-vol-ico-high">${svgMarkup(icons.volOn, 16, "gw-media-svg")}</span>
        <span class="gw-morph-layer gw-vol-ico-low">${svgMarkup(icons.volLow || icons.volOn, 16, "gw-media-svg")}</span>
        <span class="gw-morph-layer gw-vol-ico-quiet">${svgMarkup(icons.volNone || icons.volLow, 16, "gw-media-svg")}</span>
        <span class="gw-morph-layer gw-vol-ico-off">${svgMarkup(icons.volOff, 16, "gw-media-svg")}</span>
      `;
    },
    sync,
  };
}
