const BOOKS = [
  { id: "design-ill", title: "Design & Illustration", author: "Archive Monograph", year: "2024", h: 234, thickness: 46, rot: 0, cloth: "oklch(0.84 0.17 86)", ink: "oklch(0.16 0.01 60)", cover: "assets/books/cover-01.jpg", note: "Editorial print & visual system studies." },
  { id: "nk-print", title: "Made in Print", author: "N. Bonner", year: "2022", h: 214, thickness: 30, rot: 0, cloth: "oklch(0.64 0.16 346)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-02.jpg", note: "Graphic packaging & archival ephemera." },
  { id: "accident", title: "Design by Accident", author: "M. Spiekermann", year: "2023", h: 262, thickness: 56, rot: 0, cloth: "oklch(0.42 0.12 256)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-03.jpg", note: "Experimental typography & swiss layout craft." },
  { id: "creative", title: "The Creative Act", author: "R. Rubin", year: "2023", h: 248, thickness: 28, rot: -2.2, cloth: "oklch(0.56 0.21 26)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-04.jpg", note: "A way of being for makers and designers." },
  { id: "smlxl", title: "S M L XL", author: "R. Koolhaas", year: "1995", h: 256, thickness: 40, rot: 0, cloth: "oklch(0.54 0.21 288)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-05.jpg", note: "Monumental spatial architecture anthology." },
  { id: "optic", title: "Optic", author: "L. Vermeer", year: "2026", h: 240, thickness: 46, rot: 0, cloth: "oklch(0.67 0.17 65)", ink: "oklch(0.99 0 0)", cover: "assets/books/cover-06.jpg", note: "Glass refraction, caustics & surface craft." },
  { id: "dead13", title: "Dead Thirteen", author: "K. Muller", year: "2021", h: 224, thickness: 32, rot: 0, cloth: "oklch(0.84 0.17 88)", ink: "oklch(0.16 0.01 60)", cover: "assets/books/cover-07.jpg", note: "Poster grid & high-contrast ink printing." },
  { id: "visible", title: "1984 · Visible Signs", author: "G. Orwell / Ed.", year: "2025", h: 258, thickness: 46, rot: 0, cloth: "oklch(0.26 0.06 266)", ink: "oklch(0.98 0 0)", cover: "assets/books/cover-08.jpg", note: "Collector edition poster cover & typography." },
  { id: "manual", title: "Ideal Manual of Style", author: "A. Lindqvist", year: "2024", h: 266, thickness: 52, rot: 0, cloth: "oklch(0.45 0.01 260)", ink: "oklch(0.9 0.005 85)", cover: "assets/books/cover-09.jpg", note: "Complete reference on bookbinding & margins." },
  { id: "print", title: "Printable Editions", author: "S. Takahashi", year: "2025", h: 246, thickness: 42, rot: -2.8, cloth: "oklch(0.76 0.08 242)", ink: "oklch(0.24 0.08 258)", cover: "assets/books/cover-10.jpg", note: "Smyth-sewn linen volumes & studio papers." },
];

function createShelfAudio() {
  let ctx = null;
  function play(pull) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      if (ctx.state === "suspended") ctx.resume();
      const t = ctx.currentTime + 0.005;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pull ? 185 : 145, t);
      osc.frequency.exponentialRampToValueAtTime(pull ? 92 : 68, t + 0.065);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.08);
    } catch {}
  }
  return { play };
}

function layoutShelf(books, activeIdx, coverW, gap, openGap) {
  const slots = [];
  let x = 8;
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
  const audio = createShelfAudio();

  root.innerHTML = `
    <div class="st-card-head">
      <div>
        <h3 class="st-card-title">REA 3D Hardcover Bookshelf</h3>
        <p class="st-card-meta">10 real cover volumes · Varied spine heights · Arrow keys + Esc</p>
      </div>
      <div style="display:flex;gap:.4rem;align-items:center;">
        <button type="button" id="sb-sound-btn" class="st-chip" aria-pressed="true">Sound: On</button>
        <button type="button" id="sb-close-btn" class="st-chip">Shelve</button>
      </div>
    </div>
    <div class="shelf-viewport" tabindex="0" aria-label="Interactive 3D hardcover bookshelf">
      <div class="shelf-track" id="sb-track"></div>
    </div>
    <div class="shelf-plank" aria-hidden="true"></div>
    <div class="shelf-detail-bar" id="sb-detail"></div>
  `;

  const track = root.querySelector("#sb-track");
  const detail = root.querySelector("#sb-detail");
  const soundBtn = root.querySelector("#sb-sound-btn");
  const closeBtn = root.querySelector("#sb-close-btn");

  track.innerHTML = BOOKS.map((b) => `
    <button type="button" class="sb-book" data-id="${b.id}" aria-expanded="false" style="--book-cloth:${b.cloth};--book-ink:${b.ink};--spine-w:${b.thickness}px;--book-h:${b.h}px;--book-rot:${b.rot}deg;--cover-w:174px;">
      <span class="sb-spine">
        <span class="sb-spine-title">${b.title}</span>
        <span class="sb-spine-year">${b.year}</span>
      </span>
      <span class="sb-cover">
        <img class="sb-cover-img" src="${b.cover}" alt="${b.title} hardcover" loading="lazy" />
        <span class="sb-cover-hinge" aria-hidden="true"></span>
      </span>
      <span class="sb-page-edge" aria-hidden="true"></span>
    </button>
  `).join("");

  const bookBtns = Array.from(track.querySelectorAll(".sb-book"));

  function renderShelf(silent = false) {
    const activeIdx = BOOKS.findIndex((b) => b.id === activeId);
    const { slots, width } = layoutShelf(BOOKS, activeIdx, 174, 4, 18);
    track.style.width = `${Math.max(width, 360)}px`;
    bookBtns.forEach((btn, idx) => {
      const open = idx === activeIdx;
      btn.style.left = `${slots[idx]}px`;
      btn.style.width = open ? "192px" : `${BOOKS[idx].thickness}px`;
      btn.setAttribute("aria-expanded", String(open));
    });
    if (!silent && soundOn) audio.play(activeIdx >= 0);
    const book = BOOKS[activeIdx];
    detail.innerHTML = book
      ? `<div><strong>${book.title}</strong> · <span class="st-card-meta">${book.author} (${book.year}) — ${book.note}</span></div><button type="button" id="sb-jump-spread" class="st-chip" aria-pressed="true">Open Spread</button>`
      : `<span class="st-card-meta">All 10 volumes shelved · Click any spine to pull forward</span>`;
    detail.querySelector("#sb-jump-spread")?.addEventListener("click", () => onJumpSpread?.(activeIdx));
  }

  bookBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeId = activeId === btn.dataset.id ? null : btn.dataset.id;
      renderShelf(false);
    });
  });
  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });
  closeBtn.addEventListener("click", () => { activeId = null; renderShelf(false); });
  root.querySelector(".shelf-viewport").addEventListener("keydown", (e) => {
    const idx = BOOKS.findIndex((b) => b.id === activeId);
    if (e.key === "ArrowRight") { e.preventDefault(); activeId = BOOKS[(idx + 1 + BOOKS.length) % BOOKS.length].id; renderShelf(false); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); activeId = BOOKS[(idx - 1 + BOOKS.length) % BOOKS.length].id; renderShelf(false); }
    else if (e.key === "Escape") { activeId = null; renderShelf(false); }
  });

  renderShelf(true);
}
