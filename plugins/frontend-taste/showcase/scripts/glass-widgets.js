const CITIES = [
  { name: "Baghdad", c: 24, desc: "Clear Optics · 24°/12°", time: "17:32", hours: [24, 23, 21, 19, 17, 15] },
  { name: "Zurich", c: 11, desc: "Alpine Frost · 11°/3°", time: "15:32", hours: [11, 10, 9, 7, 5, 4] },
];

const TRACKS = [
  { title: "Night Drive", artist: "KOVA Synth Trio", dur: 198 },
  { title: "Specular Study 04", artist: "Studio Ensemble", dur: 226 },
  { title: "Nocturne in Glass", artist: "Atelier Strings", dur: 174 },
];

function fmtTime(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function mountGlassWidgets(root) {
  if (!root) return;
  let cityIdx = 0;
  let fahrenheit = false;
  let trackIdx = 0;
  let playing = false;
  let progress = 0.34;
  let calDate = new Date();
  let viewYear = calDate.getFullYear();
  let viewMonth = calDate.getMonth();
  let timer = 0;
  let visible = true;

  root.innerHTML = `
    <article class="kg-card gw-widget gw-weather" aria-label="Liquid weather card">
      <div class="gw-weather-top">
        <div>
          <div id="w-temp" class="gw-temp-now">+24°C</div>
          <div id="w-desc" class="gw-track-artist">Baghdad · Clear Optics · 24°/12°</div>
        </div>
        <div class="gw-cal-nav">
          <button id="w-city-btn" type="button" class="gw-city-btn" aria-label="Switch city">Baghdad · 17:32</button>
          <button id="w-unit-btn" type="button" class="gw-city-btn" aria-label="Toggle Celsius or Fahrenheit">°C</button>
        </div>
      </div>
      <div id="w-hourly" class="gw-hourly"></div>
    </article>

    <article id="gw-player-card" class="kg-card gw-widget gw-player" data-playing="false" aria-label="Glass music player">
      <div class="gw-player-head">
        <div class="gw-art" aria-hidden="true"></div>
        <div>
          <div id="p-title" class="gw-track-title">Night Drive</div>
          <div id="p-artist" class="gw-track-artist">KOVA Synth Trio</div>
        </div>
      </div>
      <div>
        <div id="p-scrub" class="gw-scrub" role="slider" tabindex="0" aria-label="Track seek position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="34">
          <div class="gw-scrub-track"><div id="p-fill" class="gw-scrub-fill" style="width:34%"></div></div>
        </div>
        <div class="gw-player-times"><span id="p-cur">1:07</span><span id="p-rem">-2:11</span></div>
      </div>
      <div class="gw-transport">
        <button id="p-prev" type="button" class="gw-play-btn" aria-label="Previous track">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 20L9 12l10-8v16zM5 19V5h2v14H5z"/></svg>
        </button>
        <button id="p-play" type="button" class="gw-play-btn" aria-label="Play audio">
          <svg id="p-play-ico" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>
        </button>
        <button id="p-next" type="button" class="gw-play-btn" aria-label="Next track">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4l10 8-10 8V4zm12 1h2v14h-2V5z"/></svg>
        </button>
      </div>
    </article>

    <article class="kg-card gw-widget gw-cal" aria-label="Opaline glass calendar">
      <div class="gw-cal-head">
        <span id="c-month"></span>
        <div class="gw-cal-nav">
          <button id="c-prev" type="button" class="gw-cal-btn" aria-label="Previous month">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <button id="c-next" type="button" class="gw-cal-btn" aria-label="Next month">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </div>
      </div>
      <div class="gw-cal-week" aria-hidden="true"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
      <div id="c-grid" class="gw-cal-grid" role="grid" aria-label="Select date"></div>
    </article>

    <div class="kg-card gw-toggle-row">
      <div>
        <div class="gw-track-title">Drag Liquid Theme Toggle</div>
        <div id="tg-status" class="gw-track-artist">Light Studio · Drag or click switch</div>
      </div>
      <button id="tg-switch" type="button" class="tg-switch" role="switch" aria-checked="false" aria-label="Toggle studio dark mode">
        <span class="tg-thumb" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2m10-10h-2M4 12H2"/></svg>
        </span>
      </button>
    </div>
  `;

  function toUnit(c) { return fahrenheit ? Math.round((c * 9) / 5 + 32) : c; }

  function renderWeather() {
    const city = CITIES[cityIdx];
    const sym = fahrenheit ? "°F" : "°C";
    root.querySelector("#w-temp").textContent = `${toUnit(city.c) > 0 ? "+" : ""}${toUnit(city.c)}${sym}`;
    root.querySelector("#w-desc").textContent = `${city.name} · ${city.desc}`;
    root.querySelector("#w-city-btn").textContent = `${city.name} · ${city.time}`;
    root.querySelector("#w-unit-btn").textContent = sym;
    const labels = ["16:00", "17:00", "18:00", "19:00", "20:00", "21:00"];
    root.querySelector("#w-hourly").innerHTML = city.hours.map((t, i) => `
      <div class="gw-hour-cell"><span>${labels[i]}</span><strong>${toUnit(t)}°</strong></div>
    `).join("");
  }

  function renderPlayer() {
    const tr = TRACKS[trackIdx];
    const card = root.querySelector("#gw-player-card");
    card.dataset.playing = String(playing);
    root.querySelector("#p-title").textContent = tr.title;
    root.querySelector("#p-artist").textContent = tr.artist;
    root.querySelector("#p-fill").style.width = `${(progress * 100).toFixed(1)}%`;
    root.querySelector("#p-cur").textContent = fmtTime(progress * tr.dur);
    root.querySelector("#p-rem").textContent = `-${fmtTime((1 - progress) * tr.dur)}`;
    root.querySelector("#p-scrub").setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    root.querySelector("#p-play").setAttribute("aria-label", playing ? "Pause audio" : "Play audio");
    root.querySelector("#p-play-ico").innerHTML = playing
      ? `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`
      : `<polygon points="6 4 20 12 6 20 6 4"/>`;
  }

  function syncPlayerTimer() {
    if (timer) { clearInterval(timer); timer = 0; }
    if (playing && visible && !document.hidden) {
      timer = window.setInterval(() => {
        progress = progress >= 1 ? 0 : progress + 0.25 / TRACKS[trackIdx].dur;
        renderPlayer();
      }, 250);
    }
  }

  function renderCalendar() {
    const first = new Date(viewYear, viewMonth, 1);
    root.querySelector("#c-month").textContent = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(first);
    const start = new Date(viewYear, viewMonth, 1 - first.getDay());
    const now = new Date();
    const grid = root.querySelector("#c-grid");
    grid.innerHTML = Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + idx);
      const muted = d.getMonth() !== viewMonth;
      const sel = d.toDateString() === calDate.toDateString();
      const today = d.toDateString() === now.toDateString();
      return `<button type="button" role="gridcell" class="gw-cal-day" data-ts="${d.getTime()}" data-muted="${muted}" data-today="${today}" aria-selected="${sel}" aria-label="${d.toDateString()}">${d.getDate()}</button>`;
    }).join("");
  }

  root.querySelector("#w-city-btn").addEventListener("click", () => { cityIdx = (cityIdx + 1) % CITIES.length; renderWeather(); });
  root.querySelector("#w-unit-btn").addEventListener("click", () => { fahrenheit = !fahrenheit; renderWeather(); });

  root.querySelector("#p-play").addEventListener("click", () => { playing = !playing; renderPlayer(); syncPlayerTimer(); });
  root.querySelector("#p-prev").addEventListener("click", () => { trackIdx = (trackIdx - 1 + TRACKS.length) % TRACKS.length; progress = 0; renderPlayer(); });
  root.querySelector("#p-next").addEventListener("click", () => { trackIdx = (trackIdx + 1) % TRACKS.length; progress = 0; renderPlayer(); });

  const scrub = root.querySelector("#p-scrub");
  const setScrub = (x) => {
    const r = scrub.getBoundingClientRect();
    progress = Math.min(1, Math.max(0, (x - r.left) / Math.max(1, r.width)));
    renderPlayer();
  };
  scrub.addEventListener("pointerdown", (e) => { scrub.setPointerCapture(e.pointerId); setScrub(e.clientX); });
  scrub.addEventListener("pointermove", (e) => { if (e.buttons === 1) setScrub(e.clientX); });
  scrub.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { progress = Math.min(1, progress + 0.05); renderPlayer(); }
    if (e.key === "ArrowLeft") { progress = Math.max(0, progress - 0.05); renderPlayer(); }
  });

  root.querySelector("#c-prev").addEventListener("click", () => { viewMonth -= 1; if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; } renderCalendar(); });
  root.querySelector("#c-next").addEventListener("click", () => { viewMonth += 1; if (viewMonth > 11) { viewMonth = 0; viewYear += 1; } renderCalendar(); });
  root.querySelector("#c-grid").addEventListener("click", (e) => {
    const cell = e.target.closest(".gw-cal-day");
    if (!cell) return;
    calDate = new Date(Number(cell.dataset.ts));
    viewYear = calDate.getFullYear();
    viewMonth = calDate.getMonth();
    renderCalendar();
  });
  root.querySelector("#c-grid").addEventListener("keydown", (e) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!delta) return;
    e.preventDefault();
    calDate = new Date(calDate.getFullYear(), calDate.getMonth(), calDate.getDate() + delta);
    viewYear = calDate.getFullYear();
    viewMonth = calDate.getMonth();
    renderCalendar();
    root.querySelector(`#c-grid [data-ts="${calDate.getTime()}"]`)?.focus();
  });

  const sw = root.querySelector("#tg-switch");
  const thumb = sw.querySelector(".tg-thumb");
  const syncSwitch = () => {
    const dark = document.documentElement.classList.contains("dark");
    sw.setAttribute("aria-checked", String(dark));
    thumb.style.transform = "";
    root.querySelector("#tg-status").textContent = dark ? "Dark Obsidian · Drag or click switch" : "Light Studio · Drag or click switch";
  };
  let dragRatio = null;
  let moved = false;
  sw.addEventListener("pointerdown", (e) => {
    sw.setPointerCapture(e.pointerId);
    sw.dataset.dragging = "true";
    moved = false;
  });
  sw.addEventListener("pointermove", (e) => {
    if (sw.dataset.dragging !== "true") return;
    moved = true;
    const r = sw.getBoundingClientRect();
    dragRatio = Math.min(1, Math.max(0, (e.clientX - r.left - 22) / 38));
    thumb.style.transform = `translate3d(${(dragRatio * 38).toFixed(1)}px, 0, 0) scale(1.18, 1.24)`;
  });
  sw.addEventListener("pointerup", () => {
    if (sw.dataset.dragging !== "true") return;
    sw.dataset.dragging = "false";
    const wantsDark = moved && dragRatio !== null ? dragRatio >= 0.5 : !document.documentElement.classList.contains("dark");
    dragRatio = null;
    thumb.style.transform = "";
    document.documentElement.classList.toggle("dark", wantsDark);
    document.getElementById("mode-toggle")?.dispatchEvent(new Event("sync-external"));
    window.dispatchEvent(new CustomEvent("kova-external-dark", { detail: wantsDark }));
    syncSwitch();
  });

  window.addEventListener("kova-theme-change", syncSwitch);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); syncPlayerTimer(); }).observe(root);
  }
  document.addEventListener("visibilitychange", syncPlayerTimer);

  renderWeather();
  renderPlayer();
  renderCalendar();
  syncSwitch();
}
