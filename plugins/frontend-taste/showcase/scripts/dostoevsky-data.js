import { NOVELS_A } from "./dostoevsky-novels-a.js";
import { NOVELS_B } from "./dostoevsky-novels-b.js";

export const DOSTOEVSKY_NOVELS = [...NOVELS_A, ...NOVELS_B];

export function getNovelById(id) {
  return DOSTOEVSKY_NOVELS.find((n) => n.id === id) || DOSTOEVSKY_NOVELS[0];
}

export function createPageAudio() {
  let ctx = null;
  function playRustle(vel = 1) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      if (ctx.state === "suspended") ctx.resume();
      const dur = 0.24;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      let smooth = 0.5;
      for (let i = 0; i < len; i++) {
        if (i % 120 === 0) smooth = 0.35 + Math.random() * 0.65;
        const env = Math.sin((i / len) * Math.PI) * Math.pow(1 - i / len, 0.45);
        ch[i] = (Math.random() * 2 - 1) * env * smooth * 0.42;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.Q.value = 1.25;
      const t = ctx.currentTime + 0.005;
      filt.frequency.setValueAtTime(1650 + Math.min(500, vel * 220), t);
      filt.frequency.exponentialRampToValueAtTime(540, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.004, t + dur);
      src.connect(filt).connect(g).connect(ctx.destination);
      src.start(t);
    } catch {}
  }
  return { playRustle };
}

export function rightFaceHtml(s, bookTitle = "الجريمة والعقاب") {
  return `
    <div class="fp-sheet fp-sheet-right">
      <div>
        <span class="flip-ornament">${s.rightPart}</span>
        <h4 class="flip-book-title">${s.rightTitle}</h4>
        <div class="flip-author">${s.rightAuthor}</div>
        <p class="flip-prose" style="margin-top:.65rem;">${s.rightBody}</p>
      </div>
      <div class="flip-folio"><span>${bookTitle}</span><span>${s.rightPage}</span></div>
    </div>
  `;
}

export function leftFaceHtml(s) {
  return `
    <div class="fp-sheet fp-sheet-left">
      <div>
        <span class="flip-ornament">${s.leftTitle}</span>
        <blockquote class="flip-quote" style="margin:.55rem 0;">${s.leftQuote}</blockquote>
        <p class="flip-prose">${s.leftBody}</p>
      </div>
      <div class="flip-folio"><span>فيودور دوستويفسكي</span><span>${s.leftPage}</span></div>
    </div>
  `;
}
