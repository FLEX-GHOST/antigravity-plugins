import { svgMarkup } from "./icon-loader.js";

export function bindGlassThemeToggle(btn, statusEl) {
  let dark = document.documentElement.classList.contains("dark");
  let dragging = false;
  let moved = false;
  let dragP = null;
  let trackRect = null;

  const thumb = btn.querySelector(".tg-thumb");
  const trackSun = btn.querySelector(".tg-track-sun");
  const trackMoon = btn.querySelector(".tg-track-moon");
  const thumbSun = btn.querySelector(".tg-thumb-sun");
  const thumbMoon = btn.querySelector(".tg-thumb-moon");

  function render(p) {
    const isDarkPos = p > 0.5;
    btn.dataset.dragging = String(dragging);
    btn.dataset.dark = String(isDarkPos);
    btn.setAttribute("aria-checked", String(dark));
    btn.style.setProperty("--tg-p", p.toFixed(3));
    const tx = p * 38;
    const sx = dragging ? 1.2 : 1;
    const sy = dragging ? 1.24 : 1;
    thumb.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0) scale(${sx}, ${sy})`;
    thumbSun.style.opacity = isDarkPos ? "0" : "1";
    thumbSun.style.transform = `rotate(${(p * 90).toFixed(1)}deg) scale(${isDarkPos ? 0.5 : 1})`;
    thumbMoon.style.opacity = isDarkPos ? "1" : "0";
    thumbMoon.style.transform = `rotate(${((p - 1) * 90).toFixed(1)}deg) scale(${isDarkPos ? 1 : 0.5})`;
    trackSun.style.opacity = isDarkPos ? "0.62" : "0";
    trackMoon.style.opacity = isDarkPos ? "0" : "0.68";
    if (statusEl) statusEl.textContent = dark ? "Dark Obsidian · Drag or click glass switch" : "Light Daylight · Drag or click glass switch";
  }

  function applyTheme(nextDark) {
    dark = Boolean(nextDark);
    document.documentElement.classList.toggle("dark", dark);
    window.dispatchEvent(new CustomEvent("kova-external-dark"));
    render(dark ? 1 : 0);
  }

  btn.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    try { btn.setPointerCapture(e.pointerId); } catch {}
    trackRect = btn.getBoundingClientRect();
    dragging = true;
    moved = false;
    dragP = dark ? 1 : 0;
    render(dragP);
  });

  btn.addEventListener("pointermove", (e) => {
    if (!dragging || !trackRect) return;
    moved = true;
    const usable = Math.max(1, trackRect.width - 50);
    dragP = Math.max(0, Math.min(1, (e.clientX - trackRect.left - 25) / usable));
    render(dragP);
  });

  const end = (e) => {
    if (!dragging) return;
    try { if (btn.hasPointerCapture(e.pointerId)) btn.releasePointerCapture(e.pointerId); } catch {}
    const nextDark = moved && dragP !== null ? dragP >= 0.5 : !dark;
    dragging = false;
    dragP = null;
    applyTheme(nextDark);
  };

  btn.addEventListener("pointerup", end);
  btn.addEventListener("pointercancel", end);
  btn.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); applyTheme(!dark); }
  });

  window.addEventListener("kova-theme-change", (e) => {
    dark = Boolean(e.detail?.isDark);
    if (!dragging) render(dark ? 1 : 0);
  });

  render(dark ? 1 : 0);
  return {
    setIcons(media) {
      if (media?.sun) {
        trackSun.innerHTML = svgMarkup(media.sun, 14, "gw-stroke-ico");
        thumbSun.innerHTML = svgMarkup(media.sun, 16, "gw-stroke-ico");
      }
      if (media?.moon) {
        trackMoon.innerHTML = svgMarkup(media.moon, 14, "gw-stroke-ico");
        thumbMoon.innerHTML = svgMarkup(media.moon, 15, "gw-stroke-ico");
      }
    },
  };
}
