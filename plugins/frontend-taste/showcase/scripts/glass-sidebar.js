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

  loadShowcaseIcons().then(({ solarNav, lucideNav }) => {
    aside.querySelectorAll(".gs-ico-slot").forEach((slot) => {
      const id = slot.dataset.ico;
      const ic = solarNav[id] || lucideNav[id];
      if (ic) slot.innerHTML = svgMarkup(ic, 20, "gs-duotone-svg");
    });
  });

  const toggleBtn = aside.querySelector("#sidebar-toggle");
  const pill = aside.querySelector(".gs-pill");
  const links = Array.from(aside.querySelectorAll(".gs-item"));
  const modeBtns = Array.from(aside.querySelectorAll(".gs-mode-btn"));

  function setActive(sectionId) {
    let activeIdx = 0;
    links.forEach((link, idx) => {
      const hit = link.dataset.section === sectionId;
      link.setAttribute("aria-current", hit ? "page" : "false");
      if (hit) activeIdx = idx;
    });
    if (pill) pill.style.transform = `translate3d(0, ${activeIdx * 41}px, 0)`;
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
    link.addEventListener("click", () => {
      setActive(link.dataset.section);
      if (window.innerWidth <= 1359) {
        aside.dataset.mobileOpen = "false";
        mobileTrigger?.setAttribute("aria-expanded", "false");
      }
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("kova-glass-preset", { detail: btn.dataset.preset }));
    });
  });

  window.addEventListener("kova-glass-style", (e) => {
    const { preset, blur, opacity, sat, edge, tint } = e.detail;
    aside.style.setProperty("--kg-blur", `${blur}px`);
    aside.style.setProperty("--kg-opacity", String(opacity));
    aside.style.setProperty("--kg-sat", String(sat));
    aside.style.setProperty("--kg-edge", String(edge));
    if (tint) aside.style.setProperty("--kg-tint", tint);
    modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === preset)));
  });

  const sections = NAV_ITEMS.map((i) => document.getElementById(i.id)).filter(Boolean);
  if (sections.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) {
        setActive(visible.target.id);
        window.dispatchEvent(new CustomEvent("kova-section-change", { detail: visible.target.id }));
      }
    }, { rootMargin: "-22% 0px -48% 0px", threshold: [0.15, 0.4, 0.7] });
    sections.forEach((s) => io.observe(s));
  }
}
