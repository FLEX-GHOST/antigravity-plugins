import { scheduleFbmPaint } from "./fbm-art.js";

export function makeSvgRim(cls, w, h, d, gradId) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", `gf-rim ${cls}`);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = gradId
    ? `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0.12"/></linearGradient></defs><path d="${d}" stroke="url(#${gradId})"/>`
    : `<path d="${d}"/>`;
  return svg;
}

export function buildSheet(doc, idx, total, fIdx, folder, syncFolder, isDropped) {
  const slot = total <= 1 ? 0 : (idx / (total - 1)) * 2 - 1;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `gf-sheet${doc.art ? " gf-sheet--art" : ""}${isDropped ? " gf-sheet--drop" : ""}`;
  btn.style.setProperty("--gf-slot", slot.toFixed(3));
  btn.style.setProperty("--gf-depth", String(total - 1 - idx));
  btn.style.setProperty("--gf-jx", `${(((idx * 37 + fIdx * 13) % 10) - 5)}px`);
  btn.style.setProperty("--gf-jr", `${((((idx * 23) % 7) - 3) * 0.5).toFixed(1)}deg`);
  btn.style.zIndex = String(idx + 1);
  btn.tabIndex = folder.open ? 0 : -1;

  if (doc.art) {
    const cv = document.createElement("canvas");
    cv.className = "gf-sheet-art";
    btn.append(cv);
    scheduleFbmPaint(cv, doc.art, doc.seed || idx + 11, 272, 184);
  } else {
    btn.innerHTML = `<span class="gf-lines" aria-hidden="true"><i style="width:84%"></i><i style="width:90%"></i><i style="width:62%"></i><i style="width:86%"></i></span>`;
  }
  const head = document.createElement("span");
  head.className = "gf-sheet-head";
  head.innerHTML = `<span class="gf-sheet-name">${doc.name}</span><span class="gf-sheet-meta">${doc.meta}</span>`;
  btn.append(head);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    folder.open = !folder.open;
    syncFolder();
  });
  return btn;
}
