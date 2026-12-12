(() => {
  const { ico, NAV, INITIAL_ORDERS, fmtUsd } = window.ZENITH_DATA;
  const { renderSaasView } = window.ZENITH_SAAS;
  const { renderOrdersView } = window.ZENITH_ORDERS;
  const { renderProductsView, renderBagContents } = window.ZENITH_COMMERCE;
  const { renderDocsView } = window.ZENITH_DOCS;
  const { createDialogs } = window.ZENITH_DIALOGS;

  const state = {
    view: NAV.some((n) => n.id === location.hash.slice(1)) ? location.hash.slice(1) : "saas",
    dark: localStorage.getItem("zenith-dark") === "true",
    orders: INITIAL_ORDERS.map((o) => ({ ...o })),
    bag: [{ key: "p-key:Obsidian", id: "p-key", name: "K-65 Machined Deck", variant: "Obsidian", price: 229, qty: 1 }],
    lastTrigger: null,
    undoFn: null
  };

  const els = {
    app: document.getElementById("zn-app"),
    nav: document.getElementById("zn-nav"),
    main: document.getElementById("zn-main"),
    crumb: document.getElementById("zn-crumb-current"),
    collapseBtn: document.getElementById("zn-collapse-btn"),
    mobileBtn: document.getElementById("zn-mobile-menu"),
    themeBtn: document.getElementById("zn-theme-btn"),
    cmdBtn: document.getElementById("zn-cmd-trigger"),
    bagBtn: document.getElementById("zn-bag-btn"),
    bagCount: document.getElementById("zn-bag-count"),
    bagDrawer: document.getElementById("zn-bag-drawer"),
    bagBackdrop: document.getElementById("zn-drawer-backdrop"),
    bagClose: document.getElementById("zn-bag-close"),
    bagBody: document.getElementById("zn-bag-body"),
    bagFoot: document.getElementById("zn-bag-foot"),
    bagSub: document.getElementById("zn-bag-sub"),
    shipFill: document.getElementById("zn-ship-fill"),
    dialog: document.getElementById("zn-dialog"),
    dialogTitle: document.getElementById("zn-dialog-title"),
    dialogBody: document.getElementById("zn-dialog-body"),
    dialogClose: document.getElementById("zn-dialog-close"),
    toast: document.getElementById("zn-toast"),
    toastMsg: document.getElementById("zn-toast-msg"),
    toastUndo: document.getElementById("zn-toast-undo")
  };

  let toastTimer = null;
  const showToast = (msg, undoFn = null) => {
    els.toastMsg.textContent = msg;
    state.undoFn = undoFn;
    els.toastUndo.hidden = !undoFn;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.hidden = true; state.undoFn = null; }, 3400);
  };

  const applyTheme = (dark) => {
    state.dark = dark;
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("zenith-dark", String(dark));
    els.themeBtn.innerHTML = `<span class="zn-ico">${ico(dark ? "sun" : "moon")}</span>`;
    els.themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  };

  const setBagOpen = (open) => {
    els.bagDrawer.hidden = !open;
    els.bagBackdrop.hidden = !open;
    if (open) els.bagClose.focus();
  };

  const syncBag = () => {
    renderBagContents({
      bag: state.bag,
      bodyEl: els.bagBody,
      footEl: els.bagFoot,
      subEl: els.bagSub,
      fillEl: els.shipFill,
      countEl: els.bagCount,
      onChangeQty: (key, delta) => {
        const it = state.bag.find((x) => x.key === key);
        if (!it) return;
        it.qty += delta;
        if (it.qty <= 0) state.bag = state.bag.filter((x) => x.key !== key);
        syncBag();
      },
      onRemove: (key) => {
        const prev = state.bag.find((x) => x.key === key);
        state.bag = state.bag.filter((x) => x.key !== key);
        syncBag();
        if (prev) showToast(`Removed ${prev.name}`, () => { state.bag.push(prev); syncBag(); });
      },
      onCheckout: () => {
        const sum = state.bag.reduce((s, x) => s + x.price * x.qty, 0);
        state.bag = [];
        syncBag();
        setBagOpen(false);
        showToast(`Studio order confirmed (${fmtUsd(sum)})`);
      }
    });
  };

  const renderNav = () => {
    els.nav.innerHTML = NAV.map((n) => `<a href="#${n.id}" data-nav="${n.id}" ${n.id === state.view ? 'aria-current="page"' : ""}>
      <span class="zn-ico">${ico(n.icon)}</span><span class="zn-nav-label">${n.label}</span>
    </a>`).join("");
    els.nav.querySelectorAll("[data-nav]").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        els.app.dataset.mobileOpen = "false";
        setView(a.dataset.nav);
      });
    });
  };

  let dialogs = null;

  const renderView = () => {
    const active = NAV.find((n) => n.id === state.view) || NAV[0];
    els.crumb.textContent = active.label;
    renderNav();

    if (active.id === "saas") renderSaasView(els.main, { onJumpOrders: () => setView("orders") });
    else if (active.id === "orders") renderOrdersView(els.main, { orders: state.orders, onAddOrder: dialogs.openNewOrderDialog, onInspectOrder: dialogs.openOrderInspector, onToast: showToast });
    else if (active.id === "products") {
      renderProductsView(els.main, {
        onToast: showToast,
        onAddToBag: (prod, variant) => {
          const key = `${prod.id}:${variant}`;
          const existing = state.bag.find((x) => x.key === key);
          if (existing) existing.qty += 1;
          else state.bag.push({ key, id: prod.id, name: prod.name, variant, price: prod.price, qty: 1 });
          syncBag();
          setBagOpen(true);
        }
      });
    } else renderDocsView(els.main, { onToast: showToast });
  };

  const setView = (id) => {
    if (!NAV.some((n) => n.id === id)) return;
    state.view = id;
    if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
    renderView();
  };

  dialogs = createDialogs({
    dialog: els.dialog,
    dialogTitle: els.dialogTitle,
    dialogBody: els.dialogBody,
    state,
    setView,
    applyTheme,
    setBagOpen,
    renderView,
    showToast
  });

  document.querySelectorAll("[data-ico]").forEach((s) => { s.innerHTML = ico(s.dataset.ico); });
  els.collapseBtn.innerHTML = `<span class="zn-ico">${ico("panelLeft")}</span>`;
  els.mobileBtn.innerHTML = `<span class="zn-ico">${ico("panelLeft")}</span>`;
  els.bagClose.innerHTML = `<span class="zn-ico">${ico("x")}</span>`;
  els.dialogClose.innerHTML = `<span class="zn-ico">${ico("x")}</span>`;

  els.collapseBtn.addEventListener("click", () => { els.app.dataset.collapsed = String(els.app.dataset.collapsed !== "true"); });
  els.mobileBtn.addEventListener("click", () => { els.app.dataset.mobileOpen = String(els.app.dataset.mobileOpen !== "true"); });
  els.themeBtn.addEventListener("click", () => applyTheme(!state.dark));
  els.cmdBtn.addEventListener("click", () => dialogs.openCommandPalette(els.cmdBtn));
  els.bagBtn.addEventListener("click", () => setBagOpen(true));
  els.bagClose.addEventListener("click", () => setBagOpen(false));
  els.bagBackdrop.addEventListener("click", () => setBagOpen(false));
  els.dialogClose.addEventListener("click", () => els.dialog.close());
  els.dialog.addEventListener("click", (e) => { if (e.target === els.dialog) els.dialog.close(); });
  els.dialog.addEventListener("close", () => { if (state.lastTrigger && typeof state.lastTrigger.focus === "function") state.lastTrigger.focus(); });
  els.toastUndo.addEventListener("click", () => { if (state.undoFn) { const fn = state.undoFn; state.undoFn = null; els.toast.hidden = true; fn(); } });

  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dialogs.openCommandPalette(els.cmdBtn); }
    else if (e.key === "[" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) { els.app.dataset.collapsed = String(els.app.dataset.collapsed !== "true"); }
    else if (e.key === "Escape" && !els.bagDrawer.hidden) setBagOpen(false);
  });
  window.addEventListener("hashchange", () => setView(location.hash.slice(1) || "saas"));

  applyTheme(state.dark);
  syncBag();
  renderView();
})();
