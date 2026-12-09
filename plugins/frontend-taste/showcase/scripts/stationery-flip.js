import { getNovelById, createPageAudio, rightFaceHtml, leftFaceHtml } from "./dostoevsky-data.js";
import { loadShowcaseIcons, svgMarkup } from "./icon-loader.js";
import { createBookReaderModal } from "./stationery-book-modal.js";

export function mountFlipBook(root) {
  let novel = getNovelById("crime-punishment");
  const leafCount = novel.spreads.length - 1;
  let targetPage = 0, soundOn = true, mediaIcons = {};
  const audio = createPageAudio();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const f = Array(leafCount).fill(0), v = Array(leafCount).fill(0);
  let dragIdx = -1, dragSide = "", grabU = 0, hoverSide = "", raf = 0, lastT = 0, stageRect = null, moved = false, downX = 0;

  root.innerHTML = `
    <div class="st-card-head">
      <div class="flip-head-ar" dir="rtl" lang="ar">
        <h3 class="st-card-title flip-head-title" id="flip-head-title">${novel.arTitle} — فيودور دوستويفسكي</h3>
        <p class="flip-head-sub" id="flip-head-sub">${novel.note}</p>
      </div>
      <div style="display:flex;gap:.4rem;align-items:center;flex-shrink:0;">
        <button type="button" id="flip-sound-btn" class="st-chip" aria-pressed="true">الصوت: مفعّل</button>
        <span class="st-card-meta" id="flip-counter">1 / ${novel.spreads.length}</span>
      </div>
    </div>
    <div class="flip-book-desk" id="flip-desk">
      <div class="flip-book-cover" id="flip-cover" data-expanded="false" style="--flip-leather:${novel.cloth};">
        <div class="flip-stage" id="flip-stage" dir="rtl" lang="ar" tabindex="0" aria-label="كتاب ${novel.arTitle} التفاعلي">
          <div class="flip-base flip-base-right" id="fb-right"></div>
          <div class="flip-base flip-base-left" id="fb-left"></div>
          <div class="flip-cast flip-cast-right" id="fc-right" aria-hidden="true"></div>
          <div class="flip-cast flip-cast-left" id="fc-left" aria-hidden="true"></div>
          ${Array.from({ length: leafCount }, (_, i) => `
            <div class="flip-leaf" data-leaf="${i}">
              <div class="flip-face flip-face-front"><div class="flip-face-body"></div><span class="flip-shade" aria-hidden="true"></span></div>
              <div class="flip-face flip-face-back"><div class="flip-face-body"></div><span class="flip-shade" aria-hidden="true"></span></div>
            </div>
          `).join("")}
          <div class="flip-spine-shadow" aria-hidden="true"></div>
        </div>
      </div>
    </div>
    <div class="flip-controls" dir="rtl" lang="ar">
      <button type="button" id="flip-prev" class="btn-secondary">الصفحة السابقة</button>
      <div class="flip-mid-tools">
        <span class="flip-page-status" id="flip-status">صفحة 1 من ${novel.spreads.length}</span>
        <button type="button" id="flip-expand-btn" class="flip-ico-btn" aria-label="قراءة الكتاب بملء الشاشة" title="ملء الشاشة"></button>
      </div>
      <button type="button" id="flip-next" class="btn-secondary">الصفحة التالية</button>
    </div>
  `;

  const headTitle = root.querySelector("#flip-head-title");
  const headSub = root.querySelector("#flip-head-sub");
  const desk = root.querySelector("#flip-desk");
  const cover = root.querySelector("#flip-cover");
  const stage = root.querySelector("#flip-stage");
  const baseRight = root.querySelector("#fb-right");
  const baseLeft = root.querySelector("#fb-left");
  const leaves = Array.from(stage.querySelectorAll(".flip-leaf"));
  const frontBodies = leaves.map((l) => l.querySelector(".flip-face-front .flip-face-body"));
  const backBodies = leaves.map((l) => l.querySelector(".flip-face-back .flip-face-body"));
  const frontShades = leaves.map((l) => l.querySelector(".flip-face-front .flip-shade"));
  const backShades = leaves.map((l) => l.querySelector(".flip-face-back .flip-shade"));
  const castLeft = root.querySelector("#fc-left");
  const castRight = root.querySelector("#fc-right");
  const counter = root.querySelector("#flip-counter");
  const statusEl = root.querySelector("#flip-status");
  const soundBtn = root.querySelector("#flip-sound-btn");
  const expandBtn = root.querySelector("#flip-expand-btn");

  const modal = createBookReaderModal({
    deskEl: desk,
    coverEl: cover,
    onPrev: () => goTo(targetPage - 1, true),
    onNext: () => goTo(targetPage + 1, true),
    getStatus: () => `صفحة ${targetPage + 1} من ${novel.spreads.length}`,
    getTitle: () => `${novel.arTitle} — دوستويفسكي`,
  });

  function fillNovelPages(item) {
    const sp = item.spreads;
    headTitle.textContent = `${item.arTitle} — فيودور دوستويفسكي`;
    headSub.textContent = `${item.note} · اسحب الورقة للتقليب`;
    cover.style.setProperty("--flip-leather", item.cloth);
    stage.setAttribute("aria-label", `كتاب ${item.arTitle} التفاعلي`);
    baseRight.innerHTML = rightFaceHtml(sp[0], item.arTitle);
    baseLeft.innerHTML = leftFaceHtml(sp[sp.length - 1]);
    for (let i = 0; i < leafCount; i++) {
      frontBodies[i].innerHTML = leftFaceHtml(sp[i]);
      backBodies[i].innerHTML = rightFaceHtml(sp[i + 1], item.arTitle);
    }
    modal.syncStatus();
  }

  function paint() {
    let maxL = 0;
    let maxR = 0;
    for (let i = 0; i < leafCount; i++) {
      const p = f[i];
      leaves[i].style.transform = `rotateY(${(180 * p).toFixed(2)}deg)`;
      leaves[i].style.zIndex = String(p < 0.5 ? 20 + (leafCount - i) * 2 : 20 + i * 2 + 1);
      const lift = Math.sin(p * Math.PI);
      frontShades[i].style.opacity = (lift * 0.26).toFixed(3);
      backShades[i].style.opacity = (lift * 0.26).toFixed(3);
      if (p > 0.01 && p < 0.5) maxL = Math.max(maxL, lift);
      if (p >= 0.5 && p < 0.99) maxR = Math.max(maxR, lift);
    }
    castLeft.style.opacity = (maxL * 0.36).toFixed(3);
    castRight.style.opacity = (maxR * 0.36).toFixed(3);
    counter.textContent = `${targetPage + 1} / ${novel.spreads.length}`;
    statusEl.textContent = `صفحة ${targetPage + 1} من ${novel.spreads.length}`;
    modal.syncStatus();
  }

  function goalFor(i) {
    const base = i < targetPage ? 1 : 0;
    if (reduced) return base;
    if (hoverSide === "left" && i === targetPage) return 0.075;
    if (hoverSide === "right" && i === targetPage - 1) return 0.925;
    return base;
  }

  function tick(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    const h = dt * 0.5;
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < leafCount; i++) {
        if (i === dragIdx) continue;
        const g = goalFor(i);
        v[i] += ((g - f[i]) * 210 - v[i] * 22) * h;
        f[i] = Math.max(0, Math.min(1, f[i] + v[i] * h));
      }
      for (let i = 1; i < leafCount; i++) {
        if (f[i] > f[i - 1]) { f[i] = f[i - 1]; v[i] = Math.min(v[i], v[i - 1]); }
      }
    }
    paint();
    const busy = dragIdx >= 0 || f.some((p, i) => Math.abs(p - goalFor(i)) > 0.001 || Math.abs(v[i]) > 0.008);
    if (busy) raf = requestAnimationFrame(tick);
    else { for (let i = 0; i < leafCount; i++) { f[i] = goalFor(i); v[i] = 0; } paint(); }
  }

  function kick() { if (!raf && !document.hidden) { lastT = performance.now(); raf = requestAnimationFrame(tick); } }

  function goTo(page, playSfx = true) {
    const clamped = Math.max(0, Math.min(leafCount, page));
    if (clamped !== targetPage && playSfx && soundOn) audio.playRustle(1);
    targetPage = clamped;
    if (reduced) { for (let i = 0; i < leafCount; i++) f[i] = i < targetPage ? 1 : 0; paint(); return; }
    kick();
  }

  function openNovel(novelId) {
    novel = getNovelById(novelId);
    fillNovelPages(novel);
    targetPage = 0;
    for (let i = 0; i < leafCount; i++) { f[i] = 0; v[i] = 0; }
    if (soundOn) audio.playRustle(1.15);
    paint();
    root.dataset.opened = "true";
    window.setTimeout(() => { root.dataset.opened = "false"; }, 750);
  }

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    stageRect = stage.getBoundingClientRect();
    downX = e.clientX;
    moved = false;
    const u = ((e.clientX - stageRect.left) / Math.max(1, stageRect.width)) * 2 - 1;
    dragSide = u < 0 ? "left" : "right";
    grabU = u;
  });

  stage.addEventListener("pointermove", (e) => {
    if (stageRect && downX && e.buttons === 1) {
      if (!moved && Math.abs(e.clientX - downX) > 6) {
        moved = true;
        try { stage.setPointerCapture(e.pointerId); } catch {}
        dragIdx = dragSide === "left" ? (targetPage < leafCount ? targetPage : -1) : (targetPage > 0 ? targetPage - 1 : -1);
        hoverSide = "";
      }
      if (dragIdx >= 0) {
        const u = ((e.clientX - stageRect.left) / Math.max(1, stageRect.width)) * 2 - 1;
        const c = Math.max(-1, Math.min(1, u - grabU + (dragSide === "left" ? -1 : 1)));
        const nextF = Math.acos(-c) / Math.PI;
        v[dragIdx] = (nextF - f[dragIdx]) * 40;
        f[dragIdx] = nextF;
        kick();
      }
      return;
    }
    if (e.pointerType !== "mouse" || reduced) return;
    const r = stage.getBoundingClientRect();
    const rel = (e.clientX - r.left) / Math.max(1, r.width);
    const nextH = rel < 0.24 ? "left" : rel > 0.76 ? "right" : "";
    if (nextH !== hoverSide) { hoverSide = nextH; kick(); }
  });

  const endDrag = (e) => {
    if (dragIdx >= 0) {
      try { if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId); } catch {}
      const idx = dragIdx;
      const prog = f[idx];
      const vel = v[idx];
      dragIdx = -1;
      if (dragSide === "left" && (prog > 0.28 || vel > 1.4)) goTo(idx + 1, true);
      else if (dragSide === "right" && (prog < 0.72 || vel < -1.4)) goTo(idx, true);
      else kick();
    } else if (stageRect && downX && !moved) {
      goTo(dragSide === "left" ? targetPage + 1 : targetPage - 1, true);
    }
    downX = 0;
  };

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  stage.addEventListener("pointerleave", () => { if (hoverSide) { hoverSide = ""; kick(); } });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(targetPage + 1, true); }
    else if (e.key === "ArrowRight") { e.preventDefault(); goTo(targetPage - 1, true); }
  });

  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "الصوت: مفعّل" : "الصوت: مكتوم";
  });
  expandBtn.addEventListener("click", () => modal.openModal(mediaIcons, expandBtn));
  root.querySelector("#flip-prev").addEventListener("click", () => goTo(targetPage - 1, true));
  root.querySelector("#flip-next").addEventListener("click", () => goTo(targetPage + 1, true));

  loadShowcaseIcons().then(({ media }) => {
    mediaIcons = media || {};
    if (mediaIcons.expand) expandBtn.innerHTML = svgMarkup(mediaIcons.expand, 16, "gw-stroke-ico");
  });

  fillNovelPages(novel);
  paint();
  return openNovel;
}
