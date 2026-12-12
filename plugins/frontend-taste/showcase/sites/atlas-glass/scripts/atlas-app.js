(() => {
  const { DICT } = window.ATLAS_I18N;
  const { iconSvg, NAV_ITEMS, METRICS, INITIAL_WORK, INITIAL_NOTIFS, SCENES, downloadCsv } = window.ATLAS_DATA;
  const { choreograph, cancelAll } = window.ATLAS_MOTION;
  const { stopGlobe } = window.ATLAS_CHARTS;
  const { renderCommand, renderAnalytics, renderAudience, renderRevenue } = window.ATLAS_VIEWS_CORE;
  const { renderRetention, renderOperations, renderCalendar } = window.ATLAS_VIEWS_OPS;
  const { renderInbox, renderWorkflows, renderGlassLab } = window.ATLAS_VIEWS_STUDIO;
  const { renderTeam, renderBilling } = window.ATLAS_VIEWS_ADMIN;
  const { createOverlays } = window.ATLAS_OVERLAYS;

  const DEFAULT_GLASS = { frost: 12, alpha: 0.66, sat: 1.28, edge: 0.84, tint: "neutral", scene: "alpine" };
  const state = {
    view: NAV_ITEMS.some((n) => n.id === location.hash.slice(1)) ? location.hash.slice(1) : "command",
    lang: localStorage.getItem("atlas-v3-lang") || "en",
    theme: localStorage.getItem("atlas-v3-theme") || "light",
    period: "30d", laneFilter: "all", navQuery: "", notifTab: "all",
    glass: { ...DEFAULT_GLASS },
    work: INITIAL_WORK.map((w) => ({ ...w })),
    notifs: INITIAL_NOTIFS.map((n) => ({ ...n })),
    lastTrigger: null
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    app: $("atlas-app"), bgImg: $("atlas-bg-img"), brandSub: $("atlas-brand-sub"), backLabel: $("atlas-back-label"),
    prompt: $("atlas-prompt-text"), langBtn: $("atlas-lang-btn"), labBtn: $("atlas-lab-shortcut"), themeBtn: $("atlas-theme-btn"),
    railToggle: $("atlas-rail-toggle"), railNav: $("atlas-rail-nav"), railInd: $("atlas-rail-indicator"), railGroups: $("atlas-rail-groups"),
    railFilter: $("atlas-nav-filter"), railBackdrop: $("atlas-rail-backdrop"), notifAnchor: $("atlas-notif-anchor"),
    notifBtn: $("atlas-notif-btn"), notifBadge: $("atlas-notif-badge"), notifPop: $("atlas-notif-pop"), dockBottom: $("atlas-dock-bottom"),
    title: $("atlas-view-title"), desc: $("atlas-view-desc"), actions: $("atlas-view-actions"), content: $("atlas-content"),
    cmdTrigger: $("atlas-cmd-trigger"), dialog: $("atlas-dialog"), dialogTitle: $("atlas-dialog-title"),
    dialogBody: $("atlas-dialog-body"), dialogClose: $("atlas-dialog-close"), toast: $("atlas-toast")
  };

  let toastTimer = null;
  const showToast = (msg) => {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2500);
  };

  const t = () => DICT[state.lang] || DICT.en;
  const ringBell = () => {
    els.notifBtn.dataset.ring = "false";
    requestAnimationFrame(() => { els.notifBtn.dataset.ring = "true"; });
    setTimeout(() => { els.notifBtn.dataset.ring = "false"; }, 520);
  };

  const applyGlass = () => {
    const r = document.documentElement;
    r.style.setProperty("--gd-frost", `${state.glass.frost}px`);
    r.style.setProperty("--gd-alpha", String(state.glass.alpha));
    r.style.setProperty("--gd-sat", String(state.glass.sat));
    r.style.setProperty("--gd-edge", String(state.glass.edge));
    r.setAttribute("data-tint", state.glass.tint);
    const sc = SCENES.find((s) => s.id === state.glass.scene) || SCENES[0];
    if (els.bgImg.getAttribute("src") !== sc.src) els.bgImg.setAttribute("src", sc.src);
  };

  const applyTheme = (theme) => {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("atlas-v3-theme", theme);
    els.themeBtn.innerHTML = `<span class="gd-ico">${iconSvg(theme === "light" ? "moon" : "sun")}</span>`;
  };

  const applyLang = (lang) => {
    state.lang = lang;
    localStorage.setItem("atlas-v3-lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    const d = t();
    els.brandSub.textContent = d.brandSub;
    els.backLabel.textContent = d.backLabel;
    els.prompt.textContent = d.askPrompt;
    els.langBtn.textContent = d.langToggle;
    els.railFilter.placeholder = d.filterNav;
  };

  const syncRailIndicator = () => {
    const active = els.railGroups.querySelector('.gd-rail-item[aria-current="page"]');
    if (!els.railInd || !active || active.offsetHeight === 0) { if (els.railInd) els.railInd.dataset.ready = "false"; return; }
    const y = active.getBoundingClientRect().top - els.railNav.getBoundingClientRect().top + els.railNav.scrollTop;
    els.railInd.style.height = `${active.offsetHeight}px`;
    els.railInd.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    els.railInd.dataset.ready = "true";
  };

  const syncBottomIndicator = () => {
    const ind = els.dockBottom.querySelector(".gd-dock-indicator");
    const active = els.dockBottom.querySelector('[aria-current="page"]');
    if (!ind || !active || active.offsetWidth === 0) { if (ind) ind.dataset.ready = "false"; return; }
    ind.style.width = `${active.offsetWidth}px`;
    ind.style.height = `${active.offsetHeight}px`;
    ind.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
    ind.dataset.ready = "true";
  };

  const renderNavigation = () => {
    const d = t();
    const pending = state.work.filter((w) => w.status === "review").length;
    const inboxCnt = state.work.filter((w) => w.status === "review" || w.status === "exceptions").length;
    overlays.syncBellChrome();

    const q = state.navQuery.trim().toLowerCase();
    els.railGroups.innerHTML = ["core", "intel", "ops"].map((gk) => {
      const items = NAV_ITEMS.filter((n) => n.group === gk && (`${d.views[n.id].label} ${n.id}`).toLowerCase().includes(q));
      if (!items.length) return "";
      return `<div class="gd-rail-group"><span class="gd-rail-group-title">${d.groups[gk]}</span>
        ${items.map((n) => {
          const b = n.badgeType === "approvals" ? pending : n.badgeType === "inbox" ? inboxCnt : 0;
          return `<a class="gd-rail-item" href="#${n.id}" data-nav="${n.id}" title="${d.views[n.id].label}" ${n.id === state.view ? 'aria-current="page"' : ""}>
            <span class="gd-ico">${iconSvg(n.icon)}</span>
            <span class="gd-rail-label">${d.views[n.id].label}</span>
            ${b > 0 ? `<span class="gd-rail-badge">${b}</span>` : ""}
          </a>`;
        }).join("")}</div>`;
    }).join("");

    els.railGroups.querySelectorAll("[data-nav]").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        els.app.dataset.mobileNav = "false";
        els.railBackdrop.hidden = true;
        setView(a.dataset.nav);
      });
    });

    els.dockBottom.querySelectorAll("a").forEach((a) => a.remove());
    NAV_ITEMS.filter((n) => n.dock).forEach((n) => {
      const a = document.createElement("a");
      a.href = `#${n.id}`;
      a.dataset.nav = n.id;
      if (n.id === state.view) a.setAttribute("aria-current", "page");
      a.innerHTML = `<span class="gd-ico">${iconSvg(n.icon)}</span><span class="gd-dock-lbl">${d.views[n.id].short}</span>`;
      a.addEventListener("click", (e) => { e.preventDefault(); setView(n.id); });
      els.dockBottom.appendChild(a);
    });
    requestAnimationFrame(() => { syncRailIndicator(); syncBottomIndicator(); });
  };

  const approveWork = (id) => {
    const hit = state.work.find((w) => w.id === id);
    if (!hit) return;
    hit.status = "scheduled";
    state.notifs.forEach((n) => { if (n.workId === id) n.read = true; });
    ringBell();
    renderView();
    if (!els.notifPop.hidden) overlays.renderNotifPopover();
    showToast(`${hit.id} · ${t().labels.approvedToast}`);
  };

  const exportCsv = () => {
    if (state.view === "operations") {
      downloadCsv("atlas-operations.csv", [["ID", "Task", "System", "Owner", "Status"], ...state.work.map((w) => [w.id, w.name, w.tool, w.owner, w.status])]);
    } else {
      const m = METRICS[state.period];
      downloadCsv(`atlas-revenue-${state.period}.csv`, [["Period", "Revenue", "Costs"], ...m.axis.map((lb, i) => [lb, Math.round(m.collected[i] * 1000), Math.round(m.costs[i] * 1000)])]);
    }
    showToast(t().csvToast);
  };

  const setView = (id) => {
    if (!NAV_ITEMS.some((n) => n.id === id)) return;
    state.view = id;
    if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
    renderView();
  };

  const overlays = createOverlays({
    els, state, t, approveWork, setView, exportCsv,
    markNotifRead: (id) => { const h = state.notifs.find((n) => n.id === id); if (h) h.read = true; overlays.syncBellChrome(); },
    markAllRead: () => { state.notifs.forEach((n) => { n.read = true; }); overlays.syncBellChrome(); },
    toggleLang: () => { applyLang(state.lang === "en" ? "ar" : "en"); renderView(); },
    toggleTheme: () => applyTheme(state.theme === "light" ? "dark" : "light")
  });

  const renderView = () => {
    stopGlobe();
    cancelAll();
    const d = t();
    const v = d.views[state.view] || d.views.command;
    els.title.textContent = v.label;
    els.desc.textContent = v.desc;
    els.content.dataset.view = state.view;
    renderNavigation();

    const showPeriod = ["command", "audience", "revenue"].includes(state.view);
    const showCsv = ["revenue", "operations"].includes(state.view);
    els.actions.innerHTML =
      (showPeriod ? `<div class="gd-period" role="group">${["7d", "30d", "90d"].map((pk) => `<button type="button" data-p="${pk}" aria-pressed="${pk === state.period}">${d.periods[pk]}</button>`).join("")}</div>` : "") +
      (showCsv ? `<button type="button" class="gd-primary" data-csv><span class="gd-ico">${iconSvg("download")}</span>${d.exportCsv}</button>` : "");
    els.actions.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => { state.period = b.dataset.p; renderView(); }));
    const cb = els.actions.querySelector("[data-csv]");
    if (cb) cb.addEventListener("click", exportCsv);

    const handlers = {
      command: () => renderCommand(els.content, { period: state.period, t: d, lang: state.lang, onNavigate: setView }),
      analytics: () => renderAnalytics(els.content, { t: d, lang: state.lang }),
      audience: () => renderAudience(els.content, { period: state.period, t: d, lang: state.lang }),
      revenue: () => renderRevenue(els.content, { period: state.period, t: d, lang: state.lang }),
      retention: () => renderRetention(els.content, { t: d, lang: state.lang }),
      operations: () => renderOperations(els.content, { work: state.work, laneFilter: state.laneFilter, onLaneChange: (lf) => { state.laneFilter = lf; renderView(); }, onInspect: overlays.openWorkModal, t: d, lang: state.lang }),
      calendar: () => renderCalendar(els.content, { t: d, lang: state.lang }),
      inbox: () => renderInbox(els.content, { work: state.work, onApprove: approveWork, onSnooze: (id) => { showToast(`${id} · ${d.snoozeToast}`); }, t: d, lang: state.lang }),
      workflows: () => renderWorkflows(els.content, { t: d, lang: state.lang, onToast: showToast }),
      team: () => renderTeam(els.content, { t: d, lang: state.lang }),
      billing: () => renderBilling(els.content, { t: d, lang: state.lang, onToast: showToast }),
      glasslab: () => renderGlassLab(els.content, { glass: state.glass, onGlassChange: (patch) => { Object.assign(state.glass, patch); applyGlass(); }, onResetGlass: () => { state.glass = { ...DEFAULT_GLASS }; applyGlass(); renderView(); }, t: d, lang: state.lang })
    };
    (handlers[state.view] || handlers.glasslab)();
    choreograph(els.content);
  };

  document.querySelectorAll("[data-icon]").forEach((s) => { s.innerHTML = iconSvg(s.dataset.icon); });
  [[els.railToggle, "panelLeft"], [els.labBtn, "sliders"], [els.dialogClose, "x"]].forEach(([el, ic]) => { el.innerHTML = `<span class="gd-ico">${iconSvg(ic)}</span>`; });
  els.railToggle.addEventListener("click", () => {
    if (window.innerWidth <= 980) { const open = els.app.dataset.mobileNav !== "true"; els.app.dataset.mobileNav = String(open); els.railBackdrop.hidden = !open; }
    else { els.app.dataset.sidebar = els.app.dataset.sidebar === "expanded" ? "collapsed" : "expanded"; setTimeout(syncRailIndicator, 250); }
  });
  els.railBackdrop.addEventListener("click", () => { els.app.dataset.mobileNav = "false"; els.railBackdrop.hidden = true; });
  els.railFilter.addEventListener("input", (e) => { state.navQuery = e.target.value; renderNavigation(); });
  els.langBtn.addEventListener("click", () => { applyLang(state.lang === "en" ? "ar" : "en"); renderView(); if (!els.notifPop.hidden) overlays.renderNotifPopover(); });
  els.labBtn.addEventListener("click", () => setView("glasslab"));
  els.themeBtn.addEventListener("click", () => applyTheme(state.theme === "light" ? "dark" : "light"));
  els.notifBtn.addEventListener("click", (e) => { e.stopPropagation(); overlays.toggleNotif(els.notifPop.hidden); });
  els.cmdTrigger.addEventListener("click", () => overlays.openCmdDialog(els.cmdTrigger));
  els.dialogClose.addEventListener("click", () => els.dialog.close());
  els.dialog.addEventListener("click", (e) => { if (e.target === els.dialog) els.dialog.close(); });
  els.dialog.addEventListener("close", () => { state.lastTrigger?.focus?.(); });
  els.notifPop.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", (e) => {
    if (els.notifPop.hidden) return;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    if (!path.includes(els.notifAnchor) && !els.notifAnchor.contains(e.target)) overlays.toggleNotif(false);
  });
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); overlays.toggleNotif(false); overlays.openCmdDialog(els.cmdTrigger); }
    else if (e.key === "Escape" && !els.notifPop.hidden) { overlays.toggleNotif(false); els.notifBtn.focus(); }
    else if (e.key === "[" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) els.railToggle.click();
  });
  window.addEventListener("hashchange", () => setView(location.hash.slice(1) || "command"));
  const ro = new ResizeObserver(() => { syncRailIndicator(); syncBottomIndicator(); });
  ro.observe(els.railNav); ro.observe(els.dockBottom);
  applyGlass(); applyTheme(state.theme); applyLang(state.lang); renderView();
})();
