import { loadShowcaseIcons, svgMarkup } from "./icon-loader.js";

const NAV_ITEMS = [
  { id: "hero", label: "Optics Hero" },
  { id: "glass-suite", label: "Glass Suite" },
  { id: "stationery", label: "Books & Pens" },
  { id: "archive", label: "Folders" },
  { id: "rail", label: "Apparel Rail" },
  { id: "checkout", label: "Checkout" },
  { id: "systems", label: "FanDeck & Auth" },
  { id: "craft-lab", label: "Icons & RTL" },
  { id: "unlocked-lab", label: "Unlocked Pro" },
];

export function mountGlassSidebar(aside, mobileTrigger) {
  if (!aside) return;
  aside.innerHTML = `
    <div class="gs-head">
      <span class="gs-brand">KOVA GLASS</span>
      <button id="sidebar-toggle" type="button" class="gs-toggle" aria-expanded="false" aria-label="Expand navigation sidebar">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>
    <nav class="gs-nav" aria-label="Floating glass navigation">
      <span class="gs-pill" aria-hidden="true"></span>
      ${NAV_ITEMS.map((it, idx) => `
        <a class="gs-item" href="#${it.id}" data-section="${it.id}" title="${it.label}" aria-current="${idx === 0 ? "page" : "false"}">
          <span class="gs-ico-slot" data-ico="${it.id}"></span>
          <span class="gs-label">${it.label}</span>
        </a>
      `).join("")}
    </nav>
    <div class="gs-modes" role="group" aria-label="Glass material preset">
      <button type="button" class="gs-mode-btn" data-preset="clear" aria-pressed="false">Clear</button>
      <button type="button" class="gs-mode-btn" data-preset="frosted" aria-pressed="true">Frost</button>
      <button type="button" class="gs-mode-btn" data-preset="solid" aria-pressed="false">Solid</button>
    </div>
  `;

  loadShowcaseIcons().then(({ nav }) => {
    aside.querySelectorAll(".gs-ico-slot").forEach((slot) => {
      const ic = nav?.[slot.dataset.ico];
      if (ic) slot.innerHTML = svgMarkup(ic, 19, "gs-nav-svg");
    });
  });

  const toggleBtn = aside.querySelector("#sidebar-toggle");
  const pill = aside.querySelector(".gs-pill");
  const links = Array.from(aside.querySelectorAll(".gs-item"));
  const modeBtns = Array.from(aside.querySelectorAll(".gs-mode-btn"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const order = NAV_ITEMS.map((i) => i.id);
  const visibleSet = new Set();
  let slotTops = links.map((_, idx) => idx * 41);
  let activeId = order[0];
  let locked = false;
  let lockAbort = null;
  let lockTimer = 0;

  function cacheSlots() {
    slotTops = links.map((link, idx) => link.offsetTop || idx * 41);
    const idx = Math.max(0, order.indexOf(activeId));
    if (pill) pill.style.transform = `translate3d(0, ${slotTops[idx]}px, 0)`;
  }

  function setActive(sectionId, broadcast = false) {
    const idx = order.indexOf(sectionId);
    if (idx < 0) return;
    activeId = sectionId;
    links.forEach((link, i) => link.setAttribute("aria-current", i === idx ? "page" : "false"));
    if (pill) pill.style.transform = `translate3d(0, ${slotTops[idx]}px, 0)`;
    if (broadcast) window.dispatchEvent(new CustomEvent("kova-section-change", { detail: sectionId }));
  }

  function resolveVisible() {
    if (window.scrollY <= 24) return order[0];
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 28) return order[order.length - 1];
    for (let i = order.length - 1; i >= 0; i--) {
      if (visibleSet.has(order[i])) return order[i];
    }
    return activeId;
  }

  function lockUntilScrollEnd(targetId) {
    if (lockAbort) lockAbort.abort();
    window.clearTimeout(lockTimer);
    locked = true;
    setActive(targetId, false);
    lockAbort = new AbortController();
    const { signal } = lockAbort;
    const release = () => {
      if (!locked) return;
      locked = false;
      window.clearTimeout(lockTimer);
      lockAbort?.abort();
      lockAbort = null;
    };
    if ("onscrollend" in window) window.addEventListener("scrollend", release, { once: true, signal });
    window.addEventListener("wheel", release, { once: true, passive: true, signal });
    window.addEventListener("touchstart", release, { once: true, passive: true, signal });
    lockTimer = window.setTimeout(release, 2200);
  }

  function jumpToSection(sectionId) {
    const target = document.getElementById(sectionId);
    if (!target) return;
    lockUntilScrollEnd(sectionId);
    window.dispatchEvent(new CustomEvent("kova-nav-jump", { detail: sectionId }));
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (history.replaceState) history.replaceState(null, "", `#${sectionId}`);
  }

  toggleBtn?.addEventListener("click", () => {
    if (window.innerWidth <= 1359) {
      const next = aside.dataset.mobileOpen !== "true";
      aside.dataset.mobileOpen = String(next);
      mobileTrigger?.setAttribute("aria-expanded", String(next));
      return;
    }
    const next = aside.dataset.expanded !== "true";
    aside.dataset.expanded = String(next);
    toggleBtn.setAttribute("aria-expanded", String(next));
  });

  mobileTrigger?.addEventListener("click", () => {
    const next = aside.dataset.mobileOpen !== "true";
    aside.dataset.mobileOpen = String(next);
    mobileTrigger.setAttribute("aria-expanded", String(next));
  });

  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      jumpToSection(link.dataset.section);
      if (window.innerWidth <= 1359) {
        aside.dataset.mobileOpen = "false";
        mobileTrigger?.setAttribute("aria-expanded", "false");
      }
    });
  });

  document.querySelectorAll('.nav-links a[href^="#"]').forEach((topLink) => {
    topLink.addEventListener("click", (e) => {
      const id = topLink.getAttribute("href")?.slice(1);
      if (!id || !order.includes(id)) return;
      e.preventDefault();
      jumpToSection(id);
    });
  });

  window.addEventListener("kova-nav-jump", (e) => {
    if (e.detail && e.detail !== activeId) lockUntilScrollEnd(e.detail);
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("kova-glass-preset", { detail: btn.dataset.preset }));
    });
  });

  window.addEventListener("kova-glass-style", (e) => {
    const { preset, blur, opacity, sat, edge, tint } = e.detail;
    aside.style.setProperty("--kg-blur", `${Math.min(12, blur)}px`);
    aside.style.setProperty("--kg-opacity", String(opacity));
    aside.style.setProperty("--kg-sat", String(sat));
    aside.style.setProperty("--kg-edge", String(edge));
    if (tint) aside.style.setProperty("--kg-tint", tint);
    modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === preset)));
  });

  const sections = order.map((id) => document.getElementById(id)).filter(Boolean);
  if (sections.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleSet.add(entry.target.id);
        else visibleSet.delete(entry.target.id);
      });
      if (locked) return;
      const next = resolveVisible();
      if (next !== activeId) setActive(next, true);
    }, { rootMargin: "-88px 0px -62% 0px", threshold: 0 });
    sections.forEach((s) => io.observe(s));
  }

  new ResizeObserver(cacheSlots).observe(aside);
  cacheSlots();
}
