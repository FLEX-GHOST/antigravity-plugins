import { armFbmQueue, scheduleFbmPaint } from "./fbm-art.js";
import { BACK_PATH, EXTRA_FILES, FRONT_PATH, INITIAL_FOLDERS } from "./folders-data.js";
import { buildSheet, makeSvgRim } from "./folders-dom.js";

export function mountFolders(root) {
  if (!root) return;
  const folders = INITIAL_FOLDERS.map((f) => ({ ...f, open: false, menuOpen: false, items: [...f.items] }));
  let extraPtr = 0;
  const refs = [];

  folders.forEach((folder, fIdx) => {
    const el = document.createElement("div");
    el.className = "gf-root";
    el.dataset.tone = folder.tone;
    el.dataset.place = folder.place;
    el.dataset.open = "false";

    const stage = document.createElement("div");
    stage.className = "gf-stage";
    const tilt = document.createElement("div");
    tilt.className = "gf-tilt";

    const shadow = document.createElement("div");
    shadow.className = "gf-shadow";
    shadow.setAttribute("aria-hidden", "true");

    const back = document.createElement("div");
    back.className = "gf-back";
    back.style.clipPath = `path('${BACK_PATH}')`;
    back.setAttribute("aria-hidden", "true");
    if (folder.art) {
      const bgCanvas = document.createElement("canvas");
      bgCanvas.className = "gf-art";
      back.append(bgCanvas);
      scheduleFbmPaint(bgCanvas, folder.art, folder.seed, 364, 296);
    }
    const sheen = document.createElement("div");
    sheen.className = "gf-back-sheen";
    back.append(sheen);

    const files = document.createElement("div");
    files.className = "gf-files";
    files.setAttribute("role", "list");
    files.setAttribute("aria-label", `${folder.label} files`);

    const front = document.createElement("div");
    front.className = "gf-front";
    front.style.clipPath = `path('${FRONT_PATH}')`;
    front.innerHTML = `<div class="gf-tint" aria-hidden="true"></div><div class="gf-spec" aria-hidden="true"></div>`;
    front.append(makeSvgRim("gf-front-rim", 340, 198, FRONT_PATH, `gf-rim-${folder.id}`));

    const hit = document.createElement("button");
    hit.type = "button";
    hit.className = "gf-hit";
    const lbl = document.createElement("div");
    lbl.className = "gf-label";
    lbl.innerHTML = `<span class="gf-title">${folder.label}</span><span class="gf-meta"></span>`;
    const metaEl = lbl.querySelector(".gf-meta");
    front.append(hit, lbl);
    tilt.append(shadow, back, makeSvgRim("gf-back-rim", 340, 272, BACK_PATH, null), files, front);

    let moreBtn = null;
    let menuEl = null;
    let toggleMenuItem = null;

    function syncFolder(animateMeta = false) {
      el.dataset.open = String(folder.open);
      hit.setAttribute("aria-expanded", String(folder.open));
      hit.setAttribute("aria-label", `${folder.open ? "Close" : "Open"} ${folder.label}, ${folder.items.length} items`);
      metaEl.textContent = folder.metaOverride || `${folder.items.length} ${folder.items.length === 1 ? "item" : "items"}`;
      if (animateMeta) {
        metaEl.classList.remove("gf-meta--roll");
        void metaEl.offsetWidth;
        metaEl.classList.add("gf-meta--roll");
      }
      Array.from(files.children).forEach((btn) => { btn.tabIndex = folder.open ? 0 : -1; });
      if (moreBtn && menuEl) {
        moreBtn.setAttribute("aria-expanded", String(folder.menuOpen));
        menuEl.dataset.open = String(folder.menuOpen);
        if (toggleMenuItem) toggleMenuItem.textContent = folder.open ? "Close folder" : "Open folder";
      }
    }

    function layoutSheetSlots() {
      const children = Array.from(files.children);
      const total = children.length;
      children.forEach((btn, idx) => {
        const slot = total <= 1 ? 0 : (idx / (total - 1)) * 2 - 1;
        btn.style.setProperty("--gf-slot", slot.toFixed(3));
        btn.style.setProperty("--gf-depth", String(total - 1 - idx));
        btn.style.zIndex = String(idx + 1);
      });
    }

    function appendItem(doc) {
      folder.items.push(doc);
      if (files.children.length >= 4) files.firstElementChild?.remove();
      const node = buildSheet(doc, files.children.length, Math.min(4, folder.items.length), fIdx, folder, syncFolder, true);
      files.append(node);
      layoutSheetSlots();
      front.classList.remove("gf-front--bump");
      void front.offsetWidth;
      front.classList.add("gf-front--bump");
      folder.open = true;
      syncFolder(true);
    }

    folder.items.slice(-4).forEach((doc, idx, arr) => {
      files.append(buildSheet(doc, idx, arr.length, fIdx, folder, syncFolder, false));
    });

    hit.addEventListener("click", () => {
      folder.menuOpen = false;
      folder.open = !folder.open;
      syncFolder();
    });

    if (folder.action === "add") {
      const key = document.createElement("button");
      key.type = "button";
      key.className = "gf-key gf-key--add";
      key.setAttribute("aria-label", `Add a file to ${folder.label}`);
      key.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 4.5v15M4.5 12h15"/></svg>`;
      key.addEventListener("click", (e) => {
        e.stopPropagation();
        const svg = key.querySelector("svg");
        svg?.classList.remove("gf-plus-spin");
        void key.offsetWidth;
        svg?.classList.add("gf-plus-spin");
        appendItem({ ...EXTRA_FILES[extraPtr++ % EXTRA_FILES.length] });
      });
      tilt.append(key);
    } else if (folder.action === "more") {
      moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "gf-key gf-key--more";
      moreBtn.setAttribute("aria-label", `More options for ${folder.label}`);
      moreBtn.setAttribute("aria-haspopup", "menu");
      moreBtn.innerHTML = `<svg width="28" height="12" viewBox="0 0 30 12" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="1" y="1.5" width="8" height="9" rx="3.4"/><rect x="11" y="1.5" width="8" height="9" rx="3.4"/><rect x="21" y="1.5" width="8" height="9" rx="3.4"/></svg>`;
      moreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        folder.menuOpen = !folder.menuOpen;
        syncFolder();
      });

      menuEl = document.createElement("div");
      menuEl.className = "gf-menu";
      menuEl.setAttribute("role", "menu");
      [
        { key: "toggle", label: "Open folder", fn: () => { folder.open = !folder.open; } },
        { key: "add", label: "Add plate", fn: () => appendItem({ ...EXTRA_FILES[extraPtr++ % EXTRA_FILES.length] }) },
        { key: "trash", label: "Move to Trash", danger: true, fn: () => { if (folder.items.length > 1) { folder.items.pop(); files.lastElementChild?.remove(); layoutSheetSlots(); } } },
      ].forEach((act) => {
        const mi = document.createElement("button");
        mi.type = "button";
        mi.setAttribute("role", "menuitem");
        mi.className = `gf-menu-item${act.danger ? " gf-menu-item--danger" : ""}`;
        mi.textContent = act.label;
        if (act.key === "toggle") toggleMenuItem = mi;
        mi.addEventListener("click", (e) => {
          e.stopPropagation();
          folder.menuOpen = false;
          act.fn();
          syncFolder(act.key === "trash");
        });
        menuEl.append(mi);
      });
      tilt.append(moreBtn, menuEl);
    }

    let boxRect = null;
    let moveRaf = 0;
    let nextPx = "0";
    let nextPy = "0";
    el.addEventListener("pointerenter", () => { boxRect = el.getBoundingClientRect(); armFbmQueue(); });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = boxRect || el.getBoundingClientRect();
      nextPx = (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3);
      nextPy = (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3);
      if (!moveRaf) {
        moveRaf = requestAnimationFrame(() => {
          moveRaf = 0;
          el.style.setProperty("--gf-px", nextPx);
          el.style.setProperty("--gf-py", nextPy);
        });
      }
    });
    el.addEventListener("pointerleave", () => {
      boxRect = null;
      if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
      el.style.setProperty("--gf-px", "0");
      el.style.setProperty("--gf-py", "0");
    });

    stage.append(tilt);
    el.append(stage);
    root.append(el);
    syncFolder();
    refs.push({ folder, syncFolder });
  });

  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => armFbmQueue(), { timeout: 600 });
  } else {
    window.setTimeout(() => armFbmQueue(), 220);
  }

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    refs.forEach(({ folder, syncFolder }) => {
      if (folder.menuOpen || folder.open) {
        folder.menuOpen = false;
        folder.open = false;
        syncFolder();
      }
    });
  });
}
