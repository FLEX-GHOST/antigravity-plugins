import { playFoley, warmFoley } from "./foley-audio.js";
import { NOVELS_A } from "./dostoevsky-novels-a.js";
import { NOVELS_B } from "./dostoevsky-novels-b.js";

export const DOSTOEVSKY_NOVELS = [...NOVELS_A, ...NOVELS_B];

export function getNovelById(id) {
  return DOSTOEVSKY_NOVELS.find((n) => n.id === id) || DOSTOEVSKY_NOVELS[0];
}

export function createPageAudio() {
  return {
    playRustle(vel = 1) {
      warmFoley(["page-1", "page-2", "page-3"]);
      playFoley("page", vel);
    },
  };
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
