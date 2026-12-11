export const MORPH_SHAPES = [
  { name: "Star", d: "M 50 10 L 61 36 L 89 38 L 67 57 L 74 86 L 50 70 L 26 86 L 33 57 L 11 38 L 39 36 Z" },
  { name: "Gem", d: "M 50 10 L 82 28 L 88 50 L 72 82 L 50 90 L 28 82 L 12 50 L 18 28 L 34 14 L 42 12 Z" },
  { name: "Shield", d: "M 50 10 L 82 22 L 82 52 L 74 70 L 50 88 L 26 70 L 18 52 L 18 22 L 34 16 L 42 13 Z" },
];

function parsePoints(d) {
  return d.replace(/[MLZ]/g, " ").trim().split(/\s+/).map(Number);
}

function buildD(nums) {
  let out = `M ${nums[0].toFixed(1)} ${nums[1].toFixed(1)}`;
  for (let i = 2; i < nums.length; i += 2) {
    out += ` L ${nums[i].toFixed(1)} ${nums[i + 1].toFixed(1)}`;
  }
  return `${out} Z`;
}

export function mountMorphController(root) {
  const morphPath = root.querySelector("#ul-morph-path");
  let shapeIdx = 0;
  let morphRaf = 0;

  function morphTo(targetIdx) {
    if (targetIdx === shapeIdx || !morphPath) return;
    if (morphRaf) cancelAnimationFrame(morphRaf);
    const fromNums = parsePoints(morphPath.getAttribute("d"));
    const toNums = parsePoints(MORPH_SHAPES[targetIdx].d);
    shapeIdx = targetIdx;
    const start = performance.now();
    const stepMorph = (now) => {
      const p = Math.min(1, (now - start) / 420);
      const ease = 1 - Math.pow(1 - p, 3);
      morphPath.setAttribute("d", buildD(fromNums.map((v, i) => v + (toNums[i] - v) * ease)));
      if (p < 1) morphRaf = requestAnimationFrame(stepMorph);
    };
    morphRaf = requestAnimationFrame(stepMorph);
  }

  root.querySelectorAll("[data-morph-idx]").forEach((b) => {
    b.addEventListener("click", () => morphTo(Number(b.dataset.morphIdx)));
  });
}

export function mountWebGIWatch(container) {
  if (!container) return;
  const fx = { reflection: true, bloom: true, anisotropy: true, shadow: true };
  let watchVisible = false;
  let watchTimer = 0;

  container.innerHTML = `
    <div class="ul-head-row">
      <h3>Threepipe + WebGI Free Forever</h3>
      <span class="bento-tag">WatchHandsPlugin</span>
    </div>
    <div class="webgi-stage">
      <svg id="ul-webgi-watch" class="webgi-watch" data-bloom="true" viewBox="0 0 160 160" aria-label="Studio timepiece post-processing specimen">
        <defs>
          <linearGradient id="wg-case" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="oklch(0.84 0.04 80)" />
            <stop offset="50%" stop-color="oklch(0.52 0.04 75)" />
            <stop offset="100%" stop-color="oklch(0.32 0.02 70)" />
          </linearGradient>
        </defs>
        <ellipse id="wg-shadow" cx="80" cy="146" rx="44" ry="8" fill="oklch(0 0 0 / 0.55)" />
        <circle cx="80" cy="76" r="58" fill="url(#wg-case)" />
        <circle cx="80" cy="76" r="49" fill="oklch(0.2 0.015 255)" stroke="oklch(0.75 0.04 75 / 0.45)" stroke-width="1.5" />
        <path id="wg-aniso" d="M 80 28 L 96 76 L 80 124 L 64 76 Z" fill="oklch(1 0 0 / 0.08)" />
        <path id="wg-refl" d="M 38 56 C 58 34, 96 30, 120 46 L 44 102 C 34 86, 32 70, 38 56 Z" fill="oklch(1 0 0 / 0.14)" />
        <circle cx="80" cy="76" r="42" fill="none" stroke="oklch(0.88 0.04 82 / 0.35)" stroke-dasharray="2 8" stroke-width="2" />
        <line id="wg-hr" x1="80" y1="76" x2="80" y2="52" stroke="oklch(0.95 0.02 80)" stroke-width="4" stroke-linecap="round" />
        <line id="wg-min" x1="80" y1="76" x2="104" y2="62" stroke="oklch(0.9 0.02 80)" stroke-width="2.6" stroke-linecap="round" />
        <line id="wg-sec" x1="80" y1="84" x2="80" y2="36" stroke="oklch(0.74 0.16 55)" stroke-width="1.6" stroke-linecap="round" />
        <circle cx="80" cy="76" r="4" fill="oklch(0.78 0.16 62)" />
      </svg>
      <div class="webgi-chips">
        <button type="button" class="ul-btn" data-fx="reflection" aria-pressed="true">SSReflection</button>
        <button type="button" class="ul-btn" data-fx="bloom" aria-pressed="true">HDR Bloom</button>
        <button type="button" class="ul-btn" data-fx="anisotropy" aria-pressed="true">Anisotropy</button>
        <button type="button" class="ul-btn" data-fx="shadow" aria-pressed="true">Soft Shadow</button>
      </div>
      <code id="ul-vjson" class="webgi-vjson"></code>
    </div>
  `;

  const watchSvg = container.querySelector("#ul-webgi-watch");
  const vjsonEl = container.querySelector("#ul-vjson");

  function syncWebGI() {
    watchSvg.dataset.bloom = String(fx.bloom);
    container.querySelector("#wg-refl").style.opacity = fx.reflection ? "1" : "0";
    container.querySelector("#wg-aniso").style.opacity = fx.anisotropy ? "1" : "0";
    container.querySelector("#wg-shadow").style.opacity = fx.shadow ? "1" : "0";
    vjsonEl.textContent = JSON.stringify({ SSReflection: fx.reflection, HDRBloom: fx.bloom, Anisotropy: fx.anisotropy, SoftShadow: fx.shadow });
  }

  function tickWatch() {
    if (!watchVisible || document.hidden) return;
    const now = new Date();
    const secDeg = now.getSeconds() * 6 + now.getMilliseconds() * 0.006;
    const minDeg = now.getMinutes() * 6 + now.getSeconds() * 0.1;
    const hrDeg = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;
    container.querySelector("#wg-sec")?.setAttribute("transform", `rotate(${secDeg.toFixed(1)} 80 76)`);
    container.querySelector("#wg-min")?.setAttribute("transform", `rotate(${minDeg.toFixed(1)} 80 76)`);
    container.querySelector("#wg-hr")?.setAttribute("transform", `rotate(${hrDeg.toFixed(1)} 80 76)`);
  }

  function syncWatchTimer() {
    window.clearInterval(watchTimer);
    watchTimer = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (watchVisible && !document.hidden && !reduced) {
      tickWatch();
      watchTimer = window.setInterval(tickWatch, 125);
    }
  }

  container.querySelectorAll("[data-fx]").forEach((b) => {
    b.addEventListener("click", () => {
      const key = b.dataset.fx;
      fx[key] = !fx[key];
      b.setAttribute("aria-pressed", String(fx[key]));
      syncWebGI();
    });
  });

  new IntersectionObserver(([entry]) => {
    watchVisible = Boolean(entry?.isIntersecting);
    syncWatchTimer();
  }).observe(watchSvg);
  document.addEventListener("visibilitychange", syncWatchTimer);

  syncWebGI();
  tickWatch();
}
