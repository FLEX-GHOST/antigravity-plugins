import { mountBookshelf } from "./stationery-shelf.js";
import { mountFlipBook } from "./stationery-flip.js";
import { mountPenCase3D } from "./stationery-pens-3d.js";
import { mountPenStudio } from "./stationery-pen.js";
import { mountPadAndCatalog } from "./stationery-pad.js";

export function mountBooksStationery(root) {
  if (!root) return;
  root.innerHTML = `
    <div class="stationery-stage">
      <article class="st-card" id="st-shelf-card"></article>
      <article class="st-card" id="st-flip-card"></article>
    </div>
    <div class="pen-case-section" id="st-pens-3d"></div>
    <div class="stationery-desk-grid">
      <article class="st-card" id="st-pen-card"></article>
      <article class="st-card" id="st-pad-card"></article>
    </div>
    <div class="stationery-catalog" id="stationery-catalog"></div>
  `;
  const jumpToSpread = mountFlipBook(root.querySelector("#st-flip-card"));
  mountBookshelf(root.querySelector("#st-shelf-card"), jumpToSpread);
  mountPenCase3D(root.querySelector("#st-pens-3d"));
  mountPenStudio(root.querySelector("#st-pen-card"));
  mountPadAndCatalog(root.querySelector("#st-pad-card"), root.querySelector("#stationery-catalog"));
}
