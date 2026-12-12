import { mountFlutedGlass } from "./fluted-glass.js";
import { HERO_MODES } from "./fluted-shaders.js";
import { mountGlassSidebar } from "./glass-sidebar.js";
import { mountGlassWorkbench } from "./glass-workbench.js";
import { mountGlassWidgets } from "./glass-widgets.js";
import { mountBooksStationery } from "./stationery.js";
import { mountFolders } from "./folders.js";
import { mountRail } from "./rail.js";
import { mountCheckout } from "./checkout.js";
import { mountFanDeckAndAuth } from "./fandeck-auth.js";
import { mountLabAndDock } from "./lab-dock.js";
import { mountUnlockedLab } from "./unlocked-lab.js";
import { mountWorldsHub } from "./worlds-hub.js";

let allThemes = [];
let activeTheme = null;
let flutedCtrl = null;

function applyThemeTokens(theme, isDark) {
  const html = document.documentElement;
  const palette = isDark ? theme.dark : theme.light;
  Object.entries(palette).forEach(([key, val]) => {
    if (key.startsWith("--")) {
      html.style.setProperty(key, val.startsWith("oklch") ? val : `oklch(${val})`);
    }
  });
  html.style.setProperty("--radius", theme.radius || "0.5rem");
  html.dataset.theme = theme.slug;
}

function syncTelemetry(fromUserTheme = false) {
  const html = document.documentElement;
  const isDark = html.classList.contains("dark");
  if (activeTheme) applyThemeTokens(activeTheme, isDark);
  const radius = getComputedStyle(html).getPropertyValue("--radius").trim() || "0.5rem";
  const themeEl = document.getElementById("metric-theme");
  const radiusEl = document.getElementById("metric-radius");
  const modeLabel = document.getElementById("mode-label");
  const modeBtn = document.getElementById("mode-toggle");
  const selectLabel = document.getElementById("theme-select-label");
  const name = activeTheme ? activeTheme.name : "21st Platform";
  if (selectLabel) selectLabel.textContent = name;
  if (themeEl) themeEl.textContent = `${name} · ${isDark ? "Dark" : "Light"}`;
  if (radiusEl) radiusEl.textContent = radius;
  if (modeLabel) modeLabel.textContent = isDark ? "Dark" : "Light";
  if (modeBtn) modeBtn.setAttribute("aria-pressed", String(isDark));
  flutedCtrl?.syncTheme(isDark, fromUserTheme);
  if (fromUserTheme) {
    document.querySelectorAll("[data-gl-pal]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.glPal === "theme")));
  }
  window.dispatchEvent(new CustomEvent("kova-theme-change", { detail: { isDark, theme: activeTheme } }));
}

function initLiquidButtons() {
  document.querySelectorAll(".lg-btn").forEach((btn) => {
    let rect = null;
    let btnRaf = 0;
    let mx = "30%";
    let my = "0%";
    btn.addEventListener("pointerenter", () => { rect = btn.getBoundingClientRect(); });
    btn.addEventListener("pointermove", (e) => {
      const r = rect || btn.getBoundingClientRect();
      mx = `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`;
      my = `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`;
      if (!btnRaf) {
        btnRaf = requestAnimationFrame(() => {
          btnRaf = 0;
          btn.style.setProperty("--mx", mx);
          btn.style.setProperty("--my", my);
        });
      }
    });
    btn.addEventListener("pointerleave", () => {
      rect = null;
      if (btnRaf) { cancelAnimationFrame(btnRaf); btnRaf = 0; }
    });
    btn.addEventListener("pointerdown", () => {
      btn.classList.remove("lg-btn--squish");
      requestAnimationFrame(() => btn.classList.add("lg-btn--squish"));
    });
    btn.addEventListener("animationend", () => btn.classList.remove("lg-btn--squish"));
  });
  document.getElementById("hero-glass-btn")?.addEventListener("click", () => {
    document.getElementById("glass-suite")?.scrollIntoView({ behavior: "smooth" });
  });
}

function initHeroSpecimenModes() {
  const btns = Array.from(document.querySelectorAll("[data-gl-mode]"));
  const palBtns = Array.from(document.querySelectorAll("[data-gl-pal]"));
  const code = document.getElementById("specimen-code");
  const title = document.getElementById("specimen-title");
  btns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.glMode) || 0;
      const spec = HERO_MODES[idx] || HERO_MODES[0];
      flutedCtrl?.setMode?.(idx);
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      if (code) code.textContent = spec.code;
      if (title) title.textContent = spec.title;
    });
  });
  palBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      flutedCtrl?.setPalette?.(btn.dataset.glPal);
      palBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    });
  });
}

function initAnchorScroll() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  });
}

async function initThemeVault() {
  const select = document.getElementById("theme-select");
  const toggle = document.getElementById("mode-toggle");
  try {
    const res = await fetch("assets/themes-47.json");
    allThemes = await res.json();
    if (select && allThemes.length) {
      select.innerHTML = allThemes.map((t) => `<option value="${t.slug}">${t.name}</option>`).join("");
      activeTheme = allThemes.find((t) => t.slug === "21st-platform") || allThemes[0];
      select.value = activeTheme.slug;
    }
  } catch {
    activeTheme = null;
  }

  select?.addEventListener("change", () => {
    activeTheme = allThemes.find((t) => t.slug === select.value) || activeTheme;
    syncTelemetry(true);
  });

  toggle?.addEventListener("click", () => {
    document.documentElement.classList.toggle("dark");
    syncTelemetry(false);
  });
  window.addEventListener("kova-external-dark", () => syncTelemetry(false));

  syncTelemetry();
}

mountFlutedGlass && (flutedCtrl = mountFlutedGlass(document.getElementById("fluted-canvas")));
mountWorldsHub(document.getElementById("worlds-hub-root"));
initLiquidButtons();
initHeroSpecimenModes();
initAnchorScroll();
initThemeVault();
mountGlassSidebar(document.getElementById("glass-sidebar"), document.getElementById("sidebar-mobile-trigger"));
mountGlassWorkbench(document.getElementById("glass-workbench-root"), document.getElementById("glass-suite-shell"));
mountGlassWidgets(document.getElementById("glass-widgets-root"));
mountBooksStationery(document.getElementById("stationery-root"));
mountFolders(document.getElementById("folder-grid"));
mountRail(document.getElementById("rail-root"), document.getElementById("rail-modal-root"));
mountCheckout(document.getElementById("checkout-root"));
mountFanDeckAndAuth(document.getElementById("fandeck-root"), document.getElementById("auth-root"));
mountLabAndDock(
  document.getElementById("icon-lab-root"),
  document.getElementById("rtl-lab-root"),
  document.getElementById("glass-dock")
);
mountUnlockedLab(document.getElementById("unlocked-lab-root"));
