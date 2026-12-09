import { loadShowcaseIcons } from "./icon-loader.js";
import { bindLiveWeather, cityClock } from "./glass-weather.js";
import { bindGlassPlayer } from "./glass-player.js";
import { bindGlassThemeToggle } from "./glass-theme-toggle.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOWS = ["S", "M", "T", "W", "T", "F", "S"];

function clockWithSeconds(tz) {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: tz }).format(new Date());
  } catch {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
  }
}

export function mountGlassWidgets(root) {
  if (!root) return;
  const nowInit = new Date();
  let calMode = "weekly";
  let selDate = new Date(nowInit.getFullYear(), nowInit.getMonth(), nowInit.getDate());
  let viewYear = selDate.getFullYear();
  let viewMonth = selDate.getMonth();
  let visible = true;
  const dateKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const calNotes = new Set([dateKey(selDate)]);
  let noteCount = 1;

  root.innerHTML = `
    <article class="gw-dark-glass gw-weather" aria-label="Live weather glass card">
      <div class="gw-weather-top">
        <div>
          <div id="w-temp" class="gw-temp-now">--°C</div>
          <div id="w-desc" class="gw-sub-light">Fetching live Baghdad weather...</div>
        </div>
        <div class="gw-weather-actions">
          <button id="w-city-btn" type="button" class="gw-pill-btn">Baghdad</button>
          <button id="w-geo-btn" type="button" class="gw-pill-btn" title="Use device location">GPS</button>
          <button id="w-unit-btn" type="button" class="gw-pill-btn">°C</button>
        </div>
      </div>
      <div id="w-hourly" class="gw-hourly"></div>
    </article>

    <article class="gw-dark-glass gw-glass-cal" aria-label="Liquid glass calendar">
      <div class="gcal-top">
        <div class="gcal-tabs" role="group" aria-label="Calendar view mode">
          <button type="button" class="gcal-tab" data-cmode="weekly" aria-pressed="true">Weekly</button>
          <button type="button" class="gcal-tab" data-cmode="monthly" aria-pressed="false">Monthly</button>
        </div>
        <div class="gcal-nav">
          <button id="gcal-prev" type="button" class="gcal-arrow" aria-label="Previous period">&#8249;</button>
          <button id="gcal-next" type="button" class="gcal-arrow" aria-label="Next period">&#8250;</button>
        </div>
      </div>
      <div class="gcal-month-row">
        <span id="gcal-month-title" class="gcal-month-big">${MONTHS[viewMonth]}</span>
        <span id="gcal-sel-readout" class="gw-sub-light"></span>
      </div>
      <div id="gcal-body"></div>
      <div class="gcal-foot">
        <span id="gcal-notes-label" class="gw-sub-light">1 scheduled note</span>
        <button id="gcal-add-note" type="button" class="gw-pill-btn">+ Add Note</button>
      </div>
    </article>

    <article id="gw-player-card" class="gw-dark-glass gw-player" data-playing="false" aria-label="Liquid glass audio player">
      <audio id="gw-audio" preload="metadata" src="assets/media/sayed-faqed-ansak.m4a"></audio>
      <div class="gw-player-head" dir="rtl" lang="ar">
        <button id="p-art-btn" type="button" class="gw-art-btn" aria-label="تكبير صورة غلاف أنساك">
          <img class="gw-art-img" src="assets/media/sayed-faqed-cover.jpg" alt="سيد فاقد الموسوي — أنساك" />
          <span id="p-expand-ico" class="gw-art-zoom-badge" aria-hidden="true"></span>
        </button>
        <div class="gw-track-meta">
          <div id="p-title" class="gw-track-title">أنساك</div>
          <div id="p-artist" class="gw-sub-light">سيد فاقد الموسوي</div>
        </div>
      </div>
      <div class="gw-scrub-zone">
        <div id="p-scrub" class="gw-scrub" role="slider" tabindex="0" data-scrubbing="false" aria-label="Track progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <span id="p-tip" class="gw-scrub-tip" aria-hidden="true">0:00</span>
          <div class="gw-scrub-track">
            <div id="p-buf" class="gw-scrub-buf"></div>
            <div id="p-hover-fill" class="gw-scrub-hover"></div>
            <div id="p-fill" class="gw-scrub-fill"></div>
          </div>
          <span id="p-thumb" class="gw-scrub-thumb" aria-hidden="true"></span>
        </div>
        <div class="gw-player-times"><span id="p-cur">0:00</span><span id="p-rem">-4:09</span></div>
      </div>
      <div class="gw-transport">
        <button id="p-prev" type="button" class="gw-glass-ctl gw-ctl-skip" data-dir="left" aria-label="Rewind 15 seconds" title="-15s"></button>
        <button id="p-play" type="button" class="gw-glass-ctl gw-ctl-main" aria-label="Play"></button>
        <button id="p-next" type="button" class="gw-glass-ctl gw-ctl-skip" data-dir="right" aria-label="Forward 15 seconds" title="+15s"></button>
      </div>
      <div id="p-vol-row" class="gw-vol-row" dir="ltr">
        <button id="p-mute" type="button" class="gw-vol-btn" data-level="high" data-muted="false" aria-label="Mute audio"></button>
        <div id="p-vol" class="gw-vol-scrub" role="slider" tabindex="0" data-dragging="false" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="80">
          <div id="p-vol-track" class="gw-vol-track"><div id="p-vol-fill" class="gw-vol-fill"></div></div>
          <span id="p-vol-thumb" class="gw-vol-thumb" aria-hidden="true"></span>
        </div>
        <span id="p-vol-pct" class="gw-vol-pct" aria-hidden="true">80%</span>
      </div>
    </article>

    <article class="gw-dark-glass gw-clock-card" aria-label="Frosted digital glass clock">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:.82rem;font-weight:650;">Glass Clock</span>
        <span id="clk-tz" class="gw-sub-light">Baghdad</span>
      </div>
      <div class="gw-clock-face">
        <span id="clk-live" class="gw-clock-live">--:--:--</span>
        <span id="clk-subdate" class="gw-clock-date">${MONTHS[nowInit.getMonth()].slice(0, 3)} ${nowInit.getDate()}, ${nowInit.getFullYear()}</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="gw-sub-light">Live 24H</span>
        <button id="clk-mode-btn" type="button" class="gw-pill-btn">Pause</button>
      </div>
    </article>

    <div class="gw-dark-glass gw-toggle-row">
      <div>
        <div style="font-size:.86rem;font-weight:650;">Liquid Glass Theme Switch</div>
        <div id="tg-status" class="gw-sub-light">Light Daylight · Drag or click glass switch</div>
      </div>
      <button id="tg-switch" type="button" class="tg-switch" role="switch" aria-checked="false" aria-label="Toggle studio dark mode">
        <span class="tg-track-icons" aria-hidden="true">
          <span class="tg-track-sun"></span>
          <span class="tg-track-moon"></span>
        </span>
        <span class="tg-thumb" aria-hidden="true">
          <span class="tg-thumb-sun"></span>
          <span class="tg-thumb-moon"></span>
        </span>
      </button>
    </div>
  `;

  const calTitle = root.querySelector("#gcal-month-title");
  const calReadout = root.querySelector("#gcal-sel-readout");
  const calBody = root.querySelector("#gcal-body");
  const calNotesEl = root.querySelector("#gcal-notes-label");
  const clkLive = root.querySelector("#clk-live");
  const clkTz = root.querySelector("#clk-tz");
  const clkModeBtn = root.querySelector("#clk-mode-btn");

  const player = bindGlassPlayer(root.querySelector("#gw-player-card"));
  const themeToggle = bindGlassThemeToggle(root.querySelector("#tg-switch"), root.querySelector("#tg-status"));
  const weather = bindLiveWeather(root, (w) => {
    clkTz.textContent = w.name;
    clkLive.textContent = clockWithSeconds(w.tz);
  });

  function renderGlassCal() {
    calTitle.textContent = MONTHS[viewMonth];
    calReadout.textContent = `${MONTHS[selDate.getMonth()].slice(0, 3)} ${selDate.getDate()}, ${selDate.getFullYear()}`;
    const todayKey = dateKey(new Date());
    const selKey = dateKey(selDate);
    if (calMode === "weekly") {
      const sun = new Date(selDate.getFullYear(), selDate.getMonth(), selDate.getDate() - selDate.getDay());
      const days = Array.from({ length: 7 }, (_, i) => new Date(sun.getFullYear(), sun.getMonth(), sun.getDate() + i));
      calBody.innerHTML = `<div class="gcal-week-grid">${days.map((d) => {
        const k = dateKey(d);
        return `<div class="gcal-day-col"><span class="gcal-dow">${DOWS[d.getDay()]}</span><button type="button" class="gcal-day-btn" data-ts="${d.getTime()}" data-today="${k === todayKey}" data-noted="${calNotes.has(k)}" aria-selected="${k === selKey}">${d.getDate()}</button></div>`;
      }).join("")}</div>`;
      calBody.querySelectorAll(".gcal-day-btn").forEach((b) => b.addEventListener("click", () => {
        selDate = new Date(Number(b.dataset.ts));
        viewYear = selDate.getFullYear(); viewMonth = selDate.getMonth();
        renderGlassCal();
      }));
    } else {
      const daysInM = new Date(viewYear, viewMonth + 1, 0).getDate();
      const firstDow = new Date(viewYear, viewMonth, 1).getDay();
      const total = firstDow + daysInM > 35 ? 42 : 35;
      const cells = Array.from({ length: total }, (_, i) => {
        const d = new Date(viewYear, viewMonth, i - firstDow + 1);
        return { d, inM: d.getMonth() === viewMonth };
      });
      calBody.innerHTML = `<div class="gcal-month-grid" id="gcal-mgrid"><span class="gcal-glide" id="gcal-glide" aria-hidden="true"></span>${cells.map(({ d, inM }) => `<button type="button" class="gcal-cell" data-out="${!inM}" data-ts="${d.getTime()}" aria-selected="${inM && dateKey(d) === selKey}">${d.getDate()}</button>`).join("")}</div>`;
      const mgrid = calBody.querySelector("#gcal-mgrid");
      const glide = calBody.querySelector("#gcal-glide");
      const syncBubble = () => {
        const active = mgrid.querySelector('[aria-selected="true"]');
        if (active && glide) {
          glide.style.opacity = "1";
          glide.style.left = `${active.offsetLeft + (active.offsetWidth - 32) * 0.5}px`;
          glide.style.top = `${active.offsetTop + (active.offsetHeight - 32) * 0.5}px`;
        } else if (glide) glide.style.opacity = "0";
      };
      mgrid.querySelectorAll(".gcal-cell").forEach((b) => b.addEventListener("click", () => {
        selDate = new Date(Number(b.dataset.ts));
        if (selDate.getMonth() !== viewMonth) { viewYear = selDate.getFullYear(); viewMonth = selDate.getMonth(); renderGlassCal(); return; }
        mgrid.querySelectorAll(".gcal-cell").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
        calReadout.textContent = `${MONTHS[selDate.getMonth()].slice(0, 3)} ${selDate.getDate()}, ${selDate.getFullYear()}`;
        syncBubble();
      }));
      syncBubble();
    }
  }

  let clockRunning = true;
  const tickClock = () => {
    if (!clockRunning || document.hidden || !visible) return;
    clkLive.textContent = clockWithSeconds(weather.getTz());
    const cityBtn = root.querySelector("#w-city-btn");
    if (cityBtn && cityBtn.textContent.includes("·")) {
      cityBtn.textContent = `${cityBtn.textContent.split("·")[0].trim()} · ${cityClock(weather.getTz())}`;
    }
  };

  root.querySelectorAll("[data-cmode]").forEach((b) => b.addEventListener("click", () => {
    calMode = b.dataset.cmode;
    root.querySelectorAll("[data-cmode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderGlassCal();
  }));
  root.querySelector("#gcal-prev").addEventListener("click", () => {
    if (calMode === "weekly") { selDate = new Date(selDate.getFullYear(), selDate.getMonth(), selDate.getDate() - 7); viewYear = selDate.getFullYear(); viewMonth = selDate.getMonth(); }
    else { viewMonth -= 1; if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; } }
    renderGlassCal();
  });
  root.querySelector("#gcal-next").addEventListener("click", () => {
    if (calMode === "weekly") { selDate = new Date(selDate.getFullYear(), selDate.getMonth(), selDate.getDate() + 7); viewYear = selDate.getFullYear(); viewMonth = selDate.getMonth(); }
    else { viewMonth += 1; if (viewMonth > 11) { viewMonth = 0; viewYear += 1; } }
    renderGlassCal();
  });
  root.querySelector("#gcal-add-note").addEventListener("click", () => { calNotes.add(dateKey(selDate)); noteCount += 1; calNotesEl.textContent = `${noteCount} scheduled notes`; renderGlassCal(); });
  clkModeBtn.addEventListener("click", () => { clockRunning = !clockRunning; clkModeBtn.textContent = clockRunning ? "Pause" : "Resume"; });

  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); }, { threshold: 0.05 }).observe(root);
  window.setInterval(tickClock, 1000);
  loadShowcaseIcons().then(({ weather: wIcons, media }) => {
    weather.setIcons(wIcons);
    player.setIcons(media);
    themeToggle.setIcons(media);
  });
  renderGlassCal();
  tickClock();
}
