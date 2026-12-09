import { svgMarkup } from "./icon-loader.js";
import { openCoverLightbox } from "./glass-lightbox.js";

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function bindGlassPlayer(card) {
  const audio = card.querySelector("#gw-audio");
  const artBtn = card.querySelector("#p-art-btn");
  const expandSlot = card.querySelector("#p-expand-ico");
  const scrub = card.querySelector("#p-scrub");
  const bufEl = card.querySelector("#p-buf");
  const hoverEl = card.querySelector("#p-hover-fill");
  const fillEl = card.querySelector("#p-fill");
  const thumbEl = card.querySelector("#p-thumb");
  const tipEl = card.querySelector("#p-tip");
  const curEl = card.querySelector("#p-cur");
  const remEl = card.querySelector("#p-rem");
  const prevBtn = card.querySelector("#p-prev");
  const playBtn = card.querySelector("#p-play");
  const nextBtn = card.querySelector("#p-next");
  const muteBtn = card.querySelector("#p-mute");

  let icons = {};
  let iconsMounted = false;
  let scrubbing = false;
  let scrubId = null;
  let scrubRect = null;
  let scrubRatio = 0;
  let seekGuardUntil = 0;
  let playRaf = 0;

  const getDur = () => (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 252);

  function mountIconsOnce() {
    if (iconsMounted || !icons.play) return;
    iconsMounted = true;
    prevBtn.innerHTML = `<span class="gw-ctl-ico">${svgMarkup(icons.rewind, 18, "gw-media-svg")}</span><span class="gw-nudge-badge" aria-hidden="true">-15s</span>`;
    nextBtn.innerHTML = `<span class="gw-ctl-ico">${svgMarkup(icons.forward, 18, "gw-media-svg")}</span><span class="gw-nudge-badge" aria-hidden="true">+15s</span>`;
    playBtn.innerHTML = `
      <span class="gw-tap-halo" aria-hidden="true"></span>
      <span class="gw-morph-layer gw-morph-play">${svgMarkup(icons.play, 20, "gw-media-svg")}</span>
      <span class="gw-morph-layer gw-morph-pause">${svgMarkup(icons.pause, 21, "gw-media-svg")}</span>
    `;
    muteBtn.innerHTML = `
      <span class="gw-morph-layer gw-morph-vol-on">${svgMarkup(icons.volOn, 16, "gw-media-svg")}</span>
      <span class="gw-morph-layer gw-morph-vol-off">${svgMarkup(icons.volOff, 16, "gw-media-svg")}</span>
    `;
    if (expandSlot && icons.expand) expandSlot.innerHTML = svgMarkup(icons.expand, 14, "gw-stroke-ico");
  }

  function pulseBtn(btn, attr) {
    btn.dataset[attr] = "false";
    void btn.offsetWidth;
    btn.dataset[attr] = "true";
    window.setTimeout(() => { btn.dataset[attr] = "false"; }, 340);
  }

  function paintProgress(ratio) {
    const c = Math.max(0, Math.min(1, ratio));
    const pct = (c * 100).toFixed(2);
    fillEl.style.width = `${pct}%`;
    thumbEl.style.left = `${pct}%`;
    scrub.setAttribute("aria-valuenow", String(Math.round(c * 100)));
    const dur = getDur();
    const cur = c * dur;
    curEl.textContent = fmtTime(cur);
    remEl.textContent = `-${fmtTime(Math.max(0, dur - cur))}`;
    if (audio.buffered.length) {
      const bEnd = audio.buffered.end(audio.buffered.length - 1);
      bufEl.style.width = `${Math.min(100, (bEnd / dur) * 100).toFixed(1)}%`;
    }
  }

  function syncUI() {
    const isPlaying = !audio.paused;
    card.dataset.playing = String(isPlaying);
    playBtn.setAttribute("aria-pressed", String(isPlaying));
    playBtn.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    muteBtn.dataset.muted = String(audio.muted);
    muteBtn.setAttribute("aria-pressed", String(audio.muted));
    if (!scrubbing && performance.now() >= seekGuardUntil) {
      paintProgress((audio.currentTime || 0) / getDur());
    }
  }

  function stepSmooth() {
    playRaf = 0;
    if (document.hidden || audio.paused) return;
    if (!scrubbing && performance.now() >= seekGuardUntil) {
      paintProgress((audio.currentTime || 0) / getDur());
    }
    playRaf = window.requestAnimationFrame(stepSmooth);
  }

  function kickSmooth() {
    if (!playRaf && !audio.paused && !document.hidden) playRaf = window.requestAnimationFrame(stepSmooth);
  }

  function commitSeek(targetSec) {
    const dur = getDur();
    const clamped = Math.max(0, Math.min(dur - 0.05, targetSec));
    seekGuardUntil = performance.now() + 260;
    audio.currentTime = clamped;
    paintProgress(clamped / dur);
  }

  function hoverRatioAt(clientX, rect) {
    const r = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    hoverEl.style.width = `${(r * 100).toFixed(1)}%`;
    tipEl.style.left = `${(r * 100).toFixed(1)}%`;
    tipEl.textContent = fmtTime(r * getDur());
    return r;
  }

  artBtn.addEventListener("click", () => openCoverLightbox(icons, artBtn));
  playBtn.addEventListener("click", () => {
    pulseBtn(playBtn, "halo");
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
    syncUI();
  });
  prevBtn.addEventListener("click", () => { pulseBtn(prevBtn, "nudge"); commitSeek((audio.currentTime || 0) - 15); });
  nextBtn.addEventListener("click", () => { pulseBtn(nextBtn, "nudge"); commitSeek((audio.currentTime || 0) + 15); });
  muteBtn.addEventListener("click", () => { audio.muted = !audio.muted; syncUI(); });

  scrub.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    scrubId = e.pointerId;
    try { scrub.setPointerCapture(e.pointerId); } catch {}
    scrubbing = true;
    scrub.dataset.scrubbing = "true";
    scrubRect = scrub.getBoundingClientRect();
    scrubRatio = hoverRatioAt(e.clientX, scrubRect);
    paintProgress(scrubRatio);
    e.preventDefault();
  });

  scrub.addEventListener("pointermove", (e) => {
    const rect = scrubbing && scrubRect ? scrubRect : scrub.getBoundingClientRect();
    const r = hoverRatioAt(e.clientX, rect);
    if (scrubbing && e.pointerId === scrubId) {
      scrubRatio = r;
      paintProgress(scrubRatio);
    }
  });

  scrub.addEventListener("pointerup", (e) => {
    if (!scrubbing || e.pointerId !== scrubId) return;
    try { if (scrub.hasPointerCapture(e.pointerId)) scrub.releasePointerCapture(e.pointerId); } catch {}
    scrubbing = false;
    scrubId = null;
    scrub.dataset.scrubbing = "false";
    commitSeek(scrubRatio * getDur());
  });

  scrub.addEventListener("pointercancel", (e) => {
    if (!scrubbing || e.pointerId !== scrubId) return;
    try { if (scrub.hasPointerCapture(e.pointerId)) scrub.releasePointerCapture(e.pointerId); } catch {}
    scrubbing = false;
    scrubId = null;
    scrub.dataset.scrubbing = "false";
    syncUI();
  });

  scrub.addEventListener("keydown", (e) => {
    const d = getDur();
    if (e.key === "ArrowRight") { e.preventDefault(); commitSeek((audio.currentTime || 0) + 5); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); commitSeek((audio.currentTime || 0) - 5); }
    else if (e.key === "Home") { e.preventDefault(); commitSeek(0); }
    else if (e.key === "End") { e.preventDefault(); commitSeek(Math.max(0, d - 1)); }
    else if (e.key === " ") { e.preventDefault(); playBtn.click(); }
  });

  audio.addEventListener("play", () => { syncUI(); kickSmooth(); });
  audio.addEventListener("pause", syncUI);
  audio.addEventListener("loadedmetadata", syncUI);
  audio.addEventListener("progress", syncUI);
  audio.addEventListener("timeupdate", syncUI);
  audio.addEventListener("ended", () => { commitSeek(0); syncUI(); });

  syncUI();
  return {
    setIcons(next) { icons = next || {}; mountIconsOnce(); },
  };
}
