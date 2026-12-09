import { scheduleFbmPaint } from "./fbm-art.js";

export function makeFolderBackSvg(id, tone, d) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "gf-plate-svg");
  svg.setAttribute("viewBox", "0 0 340 272");
  svg.setAttribute("aria-hidden", "true");
  const c0 = tone === "dark" ? "#303238" : "#f4f4f6";
  const c1 = tone === "dark" ? "#191b20" : "#e6e7ec";
  svg.innerHTML = `<defs><linearGradient id="gfb-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></linearGradient><linearGradient id="gfs-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.28"/><stop offset="0.26" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="${d}" fill="url(#gfb-${id})"/><path d="${d}" fill="url(#gfs-${id})"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity="0.52" stroke-width="1.2"/>`;
  return svg;
}

export function makeFolderFrontSvg(id, tone, d) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "gf-plate-svg");
  svg.setAttribute("viewBox", "0 0 340 198");
  svg.setAttribute("aria-hidden", "true");
  const t0 = tone === "dark" ? "rgba(38,40,46,0.58)" : "rgba(255,255,255,0.54)";
  const t1 = tone === "dark" ? "rgba(24,26,32,0.82)" : "rgba(250,251,254,0.80)";
  const t2 = tone === "dark" ? "rgba(14,16,20,0.96)" : "rgba(248,249,252,0.95)";
  const sp = tone === "dark" ? "0.22" : "0.36";
  svg.innerHTML = `<defs><linearGradient id="gft-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t0}"/><stop offset="0.42" stop-color="${t1}"/><stop offset="1" stop-color="${t2}"/></linearGradient><linearGradient id="gfp-${id}" x1="0" y1="0" x2="0.7" y2="0.85"><stop offset="0" stop-color="#fff" stop-opacity="${sp}"/><stop offset="0.42" stop-color="#fff" stop-opacity="0.06"/><stop offset="0.65" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="gfr-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0.12"/></linearGradient></defs><path d="${d}" fill="url(#gft-${id})"/><path class="gf-spec-path" d="${d}" fill="url(#gfp-${id})" opacity="0.6"/><path d="${d}" fill="none" stroke="url(#gfr-${id})" stroke-width="2.2"/>`;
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
    const img = document.createElement("img");
    img.className = "gf-sheet-art";
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    btn.append(img);
    scheduleFbmPaint(img, doc.art, doc.seed || idx + 11, 272, 184, null, true);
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

export function bindFolderTilt(el, tilt, onEnter) {
  let boxRect = null;
  let tiltRaf = 0;
  let curX = 0;
  let curY = 0;
  let tgtX = 0;
  let tgtY = 0;
  let lastT = 0;

  function applyTilt(px, py) {
    tilt.style.transform = `rotateX(${(-py * 3).toFixed(2)}deg) rotateY(${(px * 4).toFixed(2)}deg)`;
  }

  function tickTilt(now) {
    tiltRaf = 0;
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    const k = 1 - Math.exp(-10 * dt);
    curX += (tgtX - curX) * k;
    curY += (tgtY - curY) * k;
    if (Math.abs(tgtX - curX) < 0.002 && Math.abs(tgtY - curY) < 0.002) {
      curX = tgtX;
      curY = tgtY;
      applyTilt(curX, curY);
      lastT = 0;
      return;
    }
    applyTilt(curX, curY);
    tiltRaf = requestAnimationFrame(tickTilt);
  }

  function wakeTilt() {
    if (!tiltRaf && !document.hidden) tiltRaf = requestAnimationFrame(tickTilt);
  }

  el.addEventListener("pointerenter", () => { boxRect = el.getBoundingClientRect(); onEnter?.(); });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const r = boxRect || el.getBoundingClientRect();
    tgtX = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    tgtY = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    wakeTilt();
  });
  el.addEventListener("pointerleave", () => {
    boxRect = null;
    tgtX = 0;
    tgtY = 0;
    wakeTilt();
  });
}
