const gauss = (x, mu, sig) => Math.exp(-((x - mu) * (x - mu)) / (2 * sig * sig));

export function mountWearAndMagnet({ rangeEl, stagesEl, phaseEl, gridEl, btnSelectors, reduced, getState }) {
  function syncWear(world, lang, dict) {
    if (!rangeEl || !gridEl) return;
    const pct = Number(rangeEl.value);
    const py = world[lang].pyramid;
    const cards = Array.from(gridEl.querySelectorAll(".aura-note-card"));
    const weights = [Math.max(0.22, gauss(pct, 14, 24)), Math.max(0.26, gauss(pct, 52, 24)), Math.max(0.28, gauss(pct, 88, 25))];
    const peakIdx = pct < 34 ? 0 : pct < 70 ? 1 : 2;
    cards.forEach((card, i) => {
      card.dataset.lit = i === peakIdx ? "true" : "false";
      const bar = card.querySelector(".aura-bar i");
      if (bar && py[i]) bar.style.transform = `scaleX(${Math.min(1, (py[i].pct / 100) * (0.38 + 0.62 * weights[i])).toFixed(3)})`;
    });
    if (phaseEl) phaseEl.textContent = dict.wearPhase(pct, py);
    if (stagesEl) Array.from(stagesEl.querySelectorAll("[data-wear-pct]")).forEach((b, k) => b.setAttribute("aria-pressed", String(k === peakIdx)));
  }

  if (rangeEl) rangeEl.addEventListener("input", () => { const s = getState(); syncWear(s.world, s.lang, s.dict); });
  if (stagesEl) stagesEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-wear-pct]");
    if (!b || !rangeEl) return;
    rangeEl.value = b.dataset.wearPct;
    const s = getState();
    syncWear(s.world, s.lang, s.dict);
  });

  if (!reduced && window.matchMedia("(pointer: fine)").matches) {
    btnSelectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((btn) => {
        btn.addEventListener("pointermove", (e) => {
          const r = btn.getBoundingClientRect();
          const dx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 7;
          const dy = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 4;
          btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
        btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
      });
    });
  }

  return { syncWear };
}
