const BOOKS = [
  { id: "design-ill", title: "Design & Illustration", author: "Archive Monograph", year: "2024", h: 232, thickness: 42, rot: 0, cloth: "oklch(0.84 0.17 86)", ink: "oklch(0.16 0.01 60)", cover: "assets/books/cover-01.jpg", note: "Editorial print & visual system studies." },
  { id: "nk-print", title: "Made in Print", author: "N. Bonner", year: "2022", h: 214, thickness: 30, rot: 0, cloth: "oklch(0.64 0.16 346)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-02.jpg", note: "Graphic packaging & archival ephemera." },
  { id: "accident", title: "Design by Accident", author: "M. Spiekermann", year: "2023", h: 256, thickness: 48, rot: 0, cloth: "oklch(0.42 0.12 256)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-03.jpg", note: "Experimental typography & swiss layout craft." },
  { id: "creative", title: "The Creative Act", author: "R. Rubin", year: "2023", h: 244, thickness: 28, rot: -2, cloth: "oklch(0.56 0.21 26)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-04.jpg", note: "A way of being for makers and designers." },
  { id: "smlxl", title: "S M L XL", author: "R. Koolhaas", year: "1995", h: 252, thickness: 38, rot: 0, cloth: "oklch(0.54 0.21 288)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-05.jpg", note: "Monumental spatial architecture anthology." },
  { id: "optic", title: "Optic", author: "L. Vermeer", year: "2026", h: 238, thickness: 42, rot: 0, cloth: "oklch(0.67 0.17 65)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-06.jpg", note: "Glass refraction, caustics & surface craft." },
  { id: "dead13", title: "Dead Thirteen", author: "K. Muller", year: "2021", h: 222, thickness: 32, rot: 0, cloth: "oklch(0.84 0.17 88)", ink: "oklch(0.16 0.01 60)", cover: "assets/books/cover-07.jpg", note: "Poster grid & high-contrast ink printing." },
  { id: "visible", title: "1984 · Visible Signs", author: "G. Orwell / Ed.", year: "2025", h: 254, thickness: 44, rot: 0, cloth: "oklch(0.26 0.06 266)", ink: "oklch(0.98 0 0)", cover: "assets/books/cover-08.jpg", note: "Collector edition poster cover & typography." },
  { id: "manual", title: "Ideal Manual of Style", author: "A. Lindqvist", year: "2024", h: 260, thickness: 48, rot: 0, cloth: "oklch(0.45 0.01 260)", ink: "oklch(0.9 0.005 85)", cover: "assets/books/cover-09.jpg", note: "Complete reference on bookbinding & margins." },
  { id: "print", title: "Printable Editions", author: "S. Takahashi", year: "2025", h: 242, thickness: 38, rot: -2.4, cloth: "oklch(0.76 0.08 242)", ink: "oklch(0.24 0.08 258)", cover: "assets/books/cover-10.jpg", note: "Smyth-sewn linen volumes & studio papers." },
];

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

export function mountBookshelf(root, onJumpSpread) {
  let activeId = "visible";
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
        <h3 class="st-card-title">3D Hardcover Edition Bookshelf</h3>
        <p class="st-card-meta">10 real cover volumes · Drag to glide · Arrow keys + Esc</p>
      </div>
      <div style="display:flex;gap:.4rem;align-items:center;">
        <button type="button" id="sb-prev-btn" class="st-chip" aria-label="Previous book">&#8249;</button>
        <button type="button" id="sb-next-btn" class="st-chip" aria-label="Next book">&#8250;</button>
        <button type="button" id="sb-sound-btn" class="st-chip" aria-pressed="true">Sound: On</button>
        <button type="button" id="sb-close-btn" class="st-chip">Shelve</button>
      </div>
    </div>
    <div class="shelf-viewport" id="sb-viewport" tabindex="0" aria-label="Interactive 3D hardcover bookshelf">
      <div class="shelf-track" id="sb-track"></div>
    </div>
    <div class="shelf-plank" aria-hidden="true"></div>
    <div class="shelf-detail-bar" id="sb-detail"></div>
  `;

  const viewport = root.querySelector("#sb-viewport");
  const track = root.querySelector("#sb-track");
  const detail = root.querySelector("#sb-detail");
  const soundBtn = root.querySelector("#sb-sound-btn");

  track.innerHTML = BOOKS.map((b) => `
    <button type="button" class="sb-book" data-id="${b.id}" aria-expanded="false" style="--book-cloth:${b.cloth};--book-ink:${b.ink};--spine-w:${b.thickness}px;--book-h:${b.h}px;--book-rot:${b.rot}deg;--cover-w:168px;">
      <span class="sb-spine">
        <span class="sb-spine-title">${b.title}</span>
        <span class="sb-spine-year">${b.year}</span>
      </span>
      <span class="sb-cover">
        <img class="sb-cover-img" src="${b.cover}" alt="${b.title} hardcover" loading="lazy" draggable="false" />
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

  function renderShelf(silent = false) {
    const activeIdx = BOOKS.findIndex((b) => b.id === activeId);
    const { slots, width } = layoutShelf(BOOKS, activeIdx, 168, 4, 16);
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
      btn.style.width = open ? "186px" : `${BOOKS[idx].thickness}px`;
      btn.setAttribute("aria-expanded", String(open));
    });
    applyTrackTransform(false);
    if (!silent && soundOn) audio.play(activeIdx >= 0 ? "pull" : "push");
    const book = BOOKS[activeIdx];
    detail.innerHTML = book
      ? `<div><strong>${book.title}</strong> · <span class="st-card-meta">${book.author} (${book.year}) — ${book.note}</span></div><button type="button" id="sb-jump-spread" class="st-chip" aria-pressed="true">Open Spread</button>`
      : `<span class="st-card-meta">All 10 volumes shelved · Click any spine or drag shelf</span>`;
    detail.querySelector("#sb-jump-spread")?.addEventListener("click", () => onJumpSpread?.(activeIdx));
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
    const idx = BOOKS.findIndex((b) => b.id === activeId);
    const next = idx < 0 ? 0 : (idx + delta + BOOKS.length) % BOOKS.length;
    activeId = BOOKS[next].id;
    renderShelf(false);
  };
  root.querySelector("#sb-prev-btn").addEventListener("click", () => stepBook(-1));
  root.querySelector("#sb-next-btn").addEventListener("click", () => stepBook(1));
  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });
  root.querySelector("#sb-close-btn").addEventListener("click", () => { activeId = null; renderShelf(false); });
  viewport.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); stepBook(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); stepBook(-1); }
    else if (e.key === "Escape") { activeId = null; renderShelf(false); }
  });
  new ResizeObserver(() => renderShelf(true)).observe(viewport);
  renderShelf(true);
}
