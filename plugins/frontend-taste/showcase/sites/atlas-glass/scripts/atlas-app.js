(() => {
  const { iconSvg, VIEWS, PERIODS, METRICS_BY_PERIOD, INITIAL_WORK, downloadCsv } = window.ATLAS_DATA;
  const { renderCommandView, renderAnalyticsView, renderOperationsView } = window.ATLAS_VIEWS;
  const { createDialogs } = window.ATLAS_DIALOGS;

  const state = {
    view: VIEWS.some((v) => v.id === location.hash.slice(1)) ? location.hash.slice(1) : "command",
    period: "30 days",
    theme: localStorage.getItem("atlas-glass-theme") || "light",
    laneFilter: "All lanes",
    work: INITIAL_WORK.map((item) => ({ ...item })),
    lastTrigger: null
  };

  const els = {
    title: document.getElementById("atlas-view-title"),
    desc: document.getElementById("atlas-view-desc"),
    actions: document.getElementById("atlas-view-actions"),
    content: document.getElementById("atlas-content"),
    prompt: document.getElementById("atlas-prompt-text"),
    themeBtn: document.getElementById("atlas-theme-btn"),
    notifBtn: document.getElementById("atlas-notif-btn"),
    notifDot: document.getElementById("atlas-notif-dot"),
    cmdTrigger: document.getElementById("atlas-cmd-trigger"),
    dockSide: document.getElementById("atlas-dock-side"),
    dockBottom: document.getElementById("atlas-dock-bottom"),
    dialog: document.getElementById("atlas-dialog"),
    dialogTitle: document.getElementById("atlas-dialog-title"),
    dialogBody: document.getElementById("atlas-dialog-body"),
    dialogClose: document.getElementById("atlas-dialog-close"),
    toast: document.getElementById("atlas-toast")
  };

  let toastTimer = null;
  const showToast = (msg) => {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2400);
  };

  const applyTheme = (theme) => {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("atlas-glass-theme", theme);
    const next = theme === "light" ? "dark" : "light";
    els.themeBtn.setAttribute("aria-label", `Switch to ${next} theme`);
    els.themeBtn.innerHTML = `<span class="gd-ico">${iconSvg(theme === "light" ? "moon" : "sun")}</span>`;
  };

  const buildDock = (navEl) => {
    const ind = navEl.querySelector(".gd-dock-indicator");
    VIEWS.forEach((v) => {
      const a = document.createElement("a");
      a.href = `#${v.id}`;
      a.dataset.viewId = v.id;
      a.setAttribute("aria-label", v.label);
      a.innerHTML = `<span class="gd-ico">${iconSvg(v.icon)}</span><span class="gd-dock-text">${v.label}</span><span class="gd-dock-short">${v.short}</span>`;
      a.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        setView(v.id);
      });
      navEl.appendChild(a);
    });

    const syncIndicator = () => {
      const active = navEl.querySelector('[aria-current="page"]');
      if (!active || active.offsetWidth === 0) return;
      ind.style.width = `${active.offsetWidth}px`;
      ind.style.height = `${active.offsetHeight}px`;
      ind.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
      ind.dataset.ready = "true";
    };

    const ro = new ResizeObserver(syncIndicator);
    ro.observe(navEl);
    navEl.querySelectorAll("a").forEach((a) => ro.observe(a));
    return syncIndicator;
  };

  const syncSideDock = buildDock(els.dockSide);
  const syncBottomDock = buildDock(els.dockBottom);

  const exportCurrentCsv = () => {
    if (state.view === "operations") {
      downloadCsv("atlas-operations.csv", [
        ["ID", "Workflow", "System", "Owner", "Status", "Time"],
        ...state.work.map((w) => [w.id, w.name, w.tool, w.owner, w.status, w.timestamp])
      ]);
      showToast("Exported atlas-operations.csv");
      return;
    }
    const m = METRICS_BY_PERIOD[state.period];
    downloadCsv(`atlas-trends-${state.period.replace(" ", "-")}.csv`, [
      ["Period", "Revenue (USD)", "Operating costs (USD)"],
      ...m.axis.map((lb, i) => [lb, Math.round(m.collected[i] * 1000), Math.round(m.costs[i] * 1000)])
    ]);
    showToast(`Exported ${state.period} trends CSV`);
  };

  const renderActions = () => {
    const periodHtml = state.view !== "operations"
      ? `<div class="gd-period" role="group" aria-label="Reporting period">
          ${PERIODS.map((p) => `<button type="button" data-period="${p}" aria-pressed="${p === state.period}">${p}</button>`).join("")}
        </div>`
      : "";
    const exportHtml = state.view === "trends" || state.view === "operations"
      ? `<button type="button" class="gd-primary" data-export-csv><span class="gd-ico">${iconSvg("download")}</span>Export CSV</button>`
      : "";
    els.actions.innerHTML = periodHtml + exportHtml;

    els.actions.querySelectorAll("[data-period]").forEach((btn) => {
      btn.addEventListener("click", () => { state.period = btn.dataset.period; renderView(); });
    });
    const expBtn = els.actions.querySelector("[data-export-csv]");
    if (expBtn) expBtn.addEventListener("click", exportCurrentCsv);
  };

  const setView = (viewId) => {
    if (!VIEWS.some((v) => v.id === viewId)) return;
    state.view = viewId;
    if (location.hash !== `#${viewId}`) history.replaceState(null, "", `#${viewId}`);
    renderView();
  };

  let dialogs = null;

  const renderView = () => {
    const cfg = VIEWS.find((v) => v.id === state.view) || VIEWS[0];
    els.title.textContent = cfg.label;
    els.desc.textContent = cfg.description;
    els.prompt.textContent = cfg.prompt;
    els.content.dataset.view = cfg.id;

    document.querySelectorAll("[data-view-id]").forEach((a) => {
      if (a.dataset.viewId === cfg.id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    renderActions();
    els.notifDot.hidden = state.work.filter((w) => w.status === "Needs review").length === 0;

    if (cfg.id === "command") {
      renderCommandView(els.content, { period: state.period, onNavigate: setView });
    } else if (cfg.id === "trends" || cfg.id === "metrics") {
      renderAnalyticsView(els.content, { period: state.period, type: cfg.id, onDownload: exportCurrentCsv });
    } else {
      renderOperationsView(els.content, {
        work: state.work,
        laneFilter: state.laneFilter,
        onLaneChange: (lane) => { state.laneFilter = lane; renderView(); },
        onInspect: (item, trigger) => dialogs.openWorkDialog(item, trigger)
      });
    }

    requestAnimationFrame(() => { syncSideDock(); syncBottomDock(); });
  };

  dialogs = createDialogs({
    dialog: els.dialog,
    dialogTitle: els.dialogTitle,
    dialogBody: els.dialogBody,
    state,
    setView,
    applyTheme,
    exportCurrentCsv,
    renderView,
    showToast
  });

  document.querySelectorAll("[data-icon]").forEach((slot) => { slot.innerHTML = iconSvg(slot.dataset.icon); });
  els.dialogClose.innerHTML = `<span class="gd-ico">${iconSvg("x")}</span>`;
  els.dialogClose.addEventListener("click", () => els.dialog.close());
  els.dialog.addEventListener("click", (e) => { if (e.target === els.dialog) els.dialog.close(); });
  els.dialog.addEventListener("close", () => { if (state.lastTrigger && typeof state.lastTrigger.focus === "function") state.lastTrigger.focus(); });
  els.themeBtn.addEventListener("click", () => applyTheme(state.theme === "light" ? "dark" : "light"));
  els.cmdTrigger.addEventListener("click", () => dialogs.openSearchDialog(els.cmdTrigger));
  els.notifBtn.addEventListener("click", () => dialogs.openNotificationsDialog(els.notifBtn));
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dialogs.openSearchDialog(els.cmdTrigger); }
  });
  window.addEventListener("hashchange", () => setView(location.hash.slice(1) || "command"));

  applyTheme(state.theme);
  renderView();
})();
