import { DOSTOEVSKY_NOVELS } from "./dostoevsky-data.js";

function createShelfAudio() {
  let ctx = null;
  function play(kind) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      if (ctx.state === "suspended") ctx.resume();
      const t = ctx.currentTime + 0.004;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const f0 = kind === "pull" ? 195 : kind === "tap" ? 420 : 140;
      const f1 = kind === "pull" ? 96 : kind === "tap" ? 260 : 66;
      const dur = kind === "tap" ? 0.032 : 0.075;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      gain.gain.setValueAtTime(kind === "tap" ? 0.035 : 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.008);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.015);
    } catch {}
  }
  return { play };
}

function layoutShelf(books, activeIdx, coverW, gap, openGap) {
  const slots = [];
  let x = 14;
  books.forEach((b, idx) => {
    const open = idx === activeIdx;
    if (idx > 0) x += open || idx - 1 === activeIdx ? openGap : gap;
    slots.push(x);
    x += open ? coverW + 16 : b.thickness;
  });
  return { slots, width: x + 18 };
}

export function mountBookshelf(root, onOpenNovel) {
  let activeId = DOSTOEVSKY_NOVELS[0].id;
  let readingId = DOSTOEVSKY_NOVELS[0].id;
  let soundOn = true;
  let userPan = 0;
  let baseOffset = 0;
  let minPan = 0;
  let maxPan = 0;
  let dragging = false;
  let didDrag = false;
  let downX = 0;
  let startPan = 0;
  const audio = createShelfAudio();

  root.innerHTML = `
    <div class="st-card-head">
      <div>
        <h3 class="st-card-title">Fyodor Dostoevsky 3D Hardcover Shelf</h3>
        <p class="st-card-meta">8 collector volumes · Click spine to inspect · Open in reader</p>
      </div>
      <div class="sb-toolbar">
        <button type="button" id="sb-prev-btn" class="st-chip" aria-label="Previous novel">&#8249;</button>
        <button type="button" id="sb-next-btn" class="st-chip" aria-label="Next novel">&#8250;</button>
        <button type="button" id="sb-sound-btn" class="st-chip" aria-pressed="true">Sound: On</button>
        <button type="button" id="sb-close-btn" class="st-chip">Shelve</button>
      </div>
    </div>
    <div class="shelf-viewport" id="sb-viewport" tabindex="0" aria-label="Interactive 3D Dostoevsky hardcover bookshelf">
      <div class="shelf-track" id="sb-track"></div>
    </div>
    <div class="shelf-plank" aria-hidden="true"></div>
    <div class="shelf-detail-bar" id="sb-detail"></div>
  `;

  const viewport = root.querySelector("#sb-viewport");
  const track = root.querySelector("#sb-track");
  const detail = root.querySelector("#sb-detail");
  const soundBtn = root.querySelector("#sb-sound-btn");
  const closeBtn = root.querySelector("#sb-close-btn");

  track.innerHTML = DOSTOEVSKY_NOVELS.map((b) => `
    <button type="button" class="sb-book" data-id="${b.id}" data-reading="${b.id === readingId}" aria-expanded="false" style="--book-cloth:${b.cloth};--book-ink:${b.ink};--spine-w:${b.thickness}px;--book-h:${b.h}px;--book-rot:${b.rot}deg;--cover-w:168px;">
      <span class="sb-spine">
        <span class="sb-spine-title">${b.title}</span>
        <span class="sb-spine-year">${b.year}</span>
      </span>
      <span class="sb-cover">
        <img class="sb-cover-img" src="${b.cover}" alt="${b.arTitle} — ${b.title}" loading="lazy" draggable="false" />
        <span class="sb-cover-hinge" aria-hidden="true"></span>
      </span>
      <span class="sb-page-edge" aria-hidden="true"></span>
    </button>
  `).join("");

  const bookBtns = Array.from(track.querySelectorAll(".sb-book"));

  function applyTrackTransform(instant = false) {
    track.style.transition = instant ? "none" : "transform 440ms cubic-bezier(0.16, 1, 0.3, 1)";
    track.style.transform = `translate3d(${(baseOffset + userPan).toFixed(1)}px, 0, 0)`;
  }

  function openBookInReader(novelId) {
    readingId = novelId;
    bookBtns.forEach((b) => { b.dataset.reading = String(b.dataset.id === readingId); });
    onOpenNovel?.(novelId);
    renderShelf(true);
  }

  function renderShelf(silent = false) {
    const activeIdx = DOSTOEVSKY_NOVELS.findIndex((b) => b.id === activeId);
    const { slots, width } = layoutShelf(DOSTOEVSKY_NOVELS, activeIdx, 168, 5, 16);
    const vw = viewport.clientWidth || 540;
    track.style.width = `${width}px`;
    if (width <= vw) {
      baseOffset = (vw - width) * 0.5;
      minPan = 0; maxPan = 0; userPan = 0;
    } else {
      const center = activeIdx >= 0 ? slots[activeIdx] + 92 : width * 0.5;
      baseOffset = Math.max(vw - width, Math.min(0, vw * 0.5 - center));
      minPan = (vw - width) - baseOffset;
      maxPan = -baseOffset;
      userPan = 0;
    }
    bookBtns.forEach((btn, idx) => {
      const open = idx === activeIdx;
      btn.style.left = `${slots[idx]}px`;
      btn.style.width = open ? "186px" : `${DOSTOEVSKY_NOVELS[idx].thickness}px`;
      btn.setAttribute("aria-expanded", String(open));
      btn.dataset.reading = String(btn.dataset.id === readingId);
    });
    applyTrackTransform(false);
    if (!silent && soundOn) audio.play(activeIdx >= 0 ? "pull" : "push");
    const book = DOSTOEVSKY_NOVELS[activeIdx];
    closeBtn.disabled = !book;
    closeBtn.textContent = book ? "Shelve" : "Shelved";
    closeBtn.setAttribute("aria-pressed", String(Boolean(book)));
    const isReading = book && book.id === readingId;
    detail.innerHTML = book
      ? `<div class="sb-detail-copy" dir="rtl" lang="ar"><strong>${book.arTitle}</strong> <span class="st-card-meta">(${book.year}) · ${book.note}</span></div><div class="sb-detail-actions"><button type="button" id="sb-open-btn" class="st-chip" aria-pressed="${isReading ? "true" : "false"}">${isReading ? "Open in Reader" : "Open"}</button></div>`
      : `<span class="st-card-meta">All 8 Dostoevsky volumes shelved · Click any spine to pull &amp; open</span>`;
    detail.querySelector("#sb-open-btn")?.addEventListener("click", () => openBookInReader(book.id));
  }

  bookBtns.forEach((btn) => {
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && soundOn && btn.dataset.id !== activeId) audio.play("tap");
    });
    btn.addEventListener("click", () => {
      if (didDrag) { didDrag = false; return; }
      activeId = activeId === btn.dataset.id ? null : btn.dataset.id;
      renderShelf(false);
    });
    btn.addEventListener("dblclick", () => {
      activeId = btn.dataset.id;
      openBookInReader(btn.dataset.id);
    });
  });

  viewport.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true; didDrag = false; downX = e.clientX; startPan = userPan;
  });
  viewport.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - downX;
    if (!didDrag && Math.abs(dx) < 6) return;
    didDrag = true;
    const raw = startPan + dx;
    const over = raw > maxPan ? raw - maxPan : raw < minPan ? raw - minPan : 0;
    userPan = raw - over + over * 0.28;
    applyTrackTransform(true);
  });
  const endPan = () => {
    if (!dragging) return;
    dragging = false;
    userPan = Math.max(minPan, Math.min(maxPan, userPan));
    applyTrackTransform(false);
  };
  window.addEventListener("pointerup", endPan);
  viewport.addEventListener("pointercancel", endPan);
  viewport.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || minPan === maxPan) return;
    e.preventDefault();
    userPan = Math.max(minPan, Math.min(maxPan, userPan - e.deltaX));
    applyTrackTransform(true);
  }, { passive: false });

  const stepBook = (delta) => {
    const idx = DOSTOEVSKY_NOVELS.findIndex((b) => b.id === activeId);
    const next = idx < 0 ? 0 : (idx + delta + DOSTOEVSKY_NOVELS.length) % DOSTOEVSKY_NOVELS.length;
    activeId = DOSTOEVSKY_NOVELS[next].id;
    renderShelf(false);
  };
  root.querySelector("#sb-prev-btn").addEventListener("click", () => stepBook(-1));
  root.querySelector("#sb-next-btn").addEventListener("click", () => stepBook(1));
  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });
  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!activeId) return;
    activeId = null;
    userPan = 0;
    renderShelf(false);
  });
  viewport.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); stepBook(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); stepBook(-1); }
    else if (e.key === "Enter" && activeId) { e.preventDefault(); openBookInReader(activeId); }
    else if (e.key === "Escape" && activeId) { activeId = null; renderShelf(false); }
  });
  new ResizeObserver(() => renderShelf(true)).observe(viewport);
  renderShelf(true);
}
