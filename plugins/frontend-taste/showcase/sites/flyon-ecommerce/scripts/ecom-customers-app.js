(() => {
  const { ico, PROD_IMG, INITIAL_PRODUCTS, INITIAL_ORDERS, PAYOUTS, fmtUsd } = window.ECOM_DATA;
  const { renderOverview } = window.ECOM_OVERVIEW;
  const { renderOrders, renderProducts } = window.ECOM_OPS;

  const NAV = [
    { id: "overview", label: "Store Overview", icon: "home" },
    { id: "orders", label: "Orders", icon: "bag", badge: () => state.orders.filter((o) => o.status === "Packing").length },
    { id: "products", label: "Products", icon: "box", badge: () => state.products.length },
    { id: "customers", label: "Customers & Payouts", icon: "users" }
  ];

  const state = {
    view: NAV.some((n) => n.id === location.hash.slice(1)) ? location.hash.slice(1) : "overview",
    period: "30D",
    dark: localStorage.getItem("storeops-dark") === "true",
    orders: INITIAL_ORDERS.map((o) => ({ ...o })),
    products: INITIAL_PRODUCTS.map((p) => ({ ...p })),
    lastTrigger: null
  };

  const els = {
    app: document.getElementById("ec-app"),
    nav: document.getElementById("ec-nav"),
    main: document.getElementById("ec-main"),
    crumb: document.getElementById("ec-crumb-title"),
    periodGroup: document.getElementById("ec-period-group"),
    themeBtn: document.getElementById("ec-theme-btn"),
    mobileBtn: document.getElementById("ec-mobile-btn"),
    backdrop: document.getElementById("ec-backdrop"),
    quickAdd: document.getElementById("ec-quick-add"),
    dialog: document.getElementById("ec-dialog"),
    dialogTitle: document.getElementById("ec-dialog-title"),
    dialogBody: document.getElementById("ec-dialog-body"),
    dialogClose: document.getElementById("ec-dialog-close"),
    toast: document.getElementById("ec-toast")
  };

  let toastTimer = null;
  const showToast = (msg) => {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2500);
  };

  const applyTheme = (dark) => {
    state.dark = dark;
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("storeops-dark", String(dark));
    els.themeBtn.innerHTML = `<span class="ec-ico">${ico(dark ? "sun" : "moon")}</span>`;
    els.themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  };

  const openModal = (title, html, trigger) => {
    state.lastTrigger = trigger || document.activeElement;
    els.dialogTitle.textContent = title;
    els.dialogBody.innerHTML = html;
    if (!els.dialog.open) els.dialog.showModal();
  };

  const openOrderInspector = (ord, trigger) => {
    const nextMap = { Packing: "Shipped", Shipped: "Delivered" };
    const nextStatus = nextMap[ord.status];
    openModal(
      `Order ${ord.id}`,
      `<div style="display:grid;gap:12px;font-size:0.85rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div class="ec-user-cell"><img class="ec-avatar" src="${ord.avatar}" alt=""><div><strong>${ord.customer}</strong><div style="font-size:0.75rem;color:var(--ec-muted)">${ord.email}</div></div></div>
          <span class="ec-pill" data-s="${ord.status}"><i aria-hidden="true"></i>${ord.status}</span>
        </div>
        <div class="ec-prod-mini">
          <img class="ec-thumb" src="${ord.itemImg}" alt="${ord.item}">
          <div><strong>${ord.item}</strong><small>Quantity: ${ord.qty} · ${ord.payment}</small></div>
          <strong class="ec-num">${fmtUsd(ord.total)}</strong>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          ${ord.status !== "Refunded" ? '<button type="button" class="ec-btn" id="ec-ord-refund">Refund</button>' : ""}
          ${nextStatus ? `<button type="button" class="ec-btn ec-btn-primary" id="ec-ord-next">Mark as ${nextStatus}</button>` : ""}
        </div>
      </div>`,
      trigger
    );
    const nextBtn = document.getElementById("ec-ord-next");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        ord.status = nextStatus;
        els.dialog.close();
        render();
        showToast(`${ord.id} updated to ${nextStatus}`);
      });
    }
    const refBtn = document.getElementById("ec-ord-refund");
    if (refBtn) {
      refBtn.addEventListener("click", () => {
        ord.status = "Refunded";
        els.dialog.close();
        render();
        showToast(`${ord.id} marked Refunded`);
      });
    }
  };

  const openAddProductModal = (afterAdd, trigger) => {
    openModal(
      "Add Store Product",
      `<form class="ec-form" id="ec-new-prod-form">
        <div class="ec-field"><label for="np-name">Product Name</label><input id="np-name" required placeholder="e.g. Studio Display 27"></div>
        <div class="ec-field"><label for="np-cat">Category</label><select id="np-cat"><option>Electronics</option><option>Gaming</option><option>Wearables</option><option>Footwear</option><option>Accessories</option></select></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="ec-field"><label for="np-price">Price (USD)</label><input id="np-price" type="number" min="5" value="349" required></div>
          <div class="ec-field"><label for="np-stock">Initial Stock</label><input id="np-stock" type="number" min="0" value="40" required></div>
        </div>
        <button type="submit" class="ec-btn ec-btn-primary" style="height:40px;">Save to Inventory</button>
      </form>`,
      trigger
    );
    document.getElementById("np-name").focus();
    document.getElementById("ec-new-prod-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = state.products.length + 100;
      state.products.unshift({
        id,
        sku: `SKU-${41000 + id}`,
        name: document.getElementById("np-name").value.trim(),
        cat: document.getElementById("np-cat").value,
        price: Number(document.getElementById("np-price").value) || 199,
        stock: Number(document.getElementById("np-stock").value) || 20,
        sold: 0,
        img: PROD_IMG + "product-15.png"
      });
      els.dialog.close();
      if (afterAdd) afterAdd();
      renderNav();
      showToast("Product added to store inventory");
    });
  };

  const renderCustomers = (root) => {
    root.innerHTML = `
      <header class="ec-head">
        <div>
          <h1>Customers &amp; Payouts</h1>
          <p>Repeat buyer directory paired with live payment network settlements.</p>
        </div>
      </header>
      <div class="ec-grid-main">
        <section class="ec-card">
          <header class="ec-card-head"><div><h2>Top Buyers</h2><p>Sorted by recent checkout activity</p></div></header>
          <div class="ec-table-wrap" style="border:0;">
            <table class="ec-table" style="min-width:480px;">
              <thead><tr><th>Customer</th><th>Last Item</th><th>Status</th><th style="text-align:right">Spend</th></tr></thead>
              <tbody>
                ${state.orders.map((o) => `<tr>
                  <td><div class="ec-user-cell"><img class="ec-avatar" src="${o.avatar}" alt=""><div><strong>${o.customer}</strong><div style="font-size:0.74rem;color:var(--ec-muted)">${o.email}</div></div></div></td>
                  <td>${o.item}</td>
                  <td><span class="ec-pill" data-s="${o.status}"><i aria-hidden="true"></i>${o.status}</span></td>
                  <td style="text-align:right;font-weight:700">${fmtUsd(o.total)}</td>
                </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="ec-card">
          <header class="ec-card-head"><div><h2>Bank Payouts</h2><p>Card network settlements</p></div></header>
          <div class="ec-top-list">
            ${PAYOUTS.map((p) => `<div class="ec-prod-mini" style="grid-template-columns:46px minmax(0,1fr) auto;">
              <div class="ec-thumb" style="display:grid;place-items:center;"><img class="ec-pay-img" src="${p.img}" alt="${p.method}"></div>
              <div><strong>${p.method}</strong><small>${p.card} · ${p.date}</small></div>
              <div style="text-align:right;"><strong class="ec-num" style="display:block;font-size:0.86rem;">${fmtUsd(p.amount)}</strong><span class="ec-pill" data-s="${p.status}" style="margin-top:3px;"><i aria-hidden="true"></i>${p.status}</span></div>
            </div>`).join("")}
          </div>
        </section>
      </div>`;
  };

  const renderNav = () => {
    els.nav.innerHTML = NAV.map((n) => {
      const b = n.badge ? n.badge() : null;
      return `<button type="button" data-nav="${n.id}" ${n.id === state.view ? 'aria-current="page"' : ""}>
        <span class="ec-ico">${ico(n.icon)}</span><span>${n.label}</span>${b !== null ? `<span class="ec-nav-badge">${b}</span>` : ""}
      </button>`;
    }).join("");
    els.nav.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        els.app.dataset.mobileOpen = "false";
        els.backdrop.hidden = true;
        setView(btn.dataset.nav);
      });
    });
  };

  const render = () => {
    const active = NAV.find((n) => n.id === state.view) || NAV[0];
    els.crumb.textContent = active.label;
    els.periodGroup.hidden = active.id !== "overview";
    renderNav();
    if (active.id === "overview") {
      renderOverview(els.main, { period: state.period, orders: state.orders, products: state.products, onJump: setView, onInspectOrder: openOrderInspector });
    } else if (active.id === "orders") {
      renderOrders(els.main, { orders: state.orders, onInspectOrder: openOrderInspector, onToast: showToast });
    } else if (active.id === "products") {
      renderProducts(els.main, {
        products: state.products,
        onRestock: (id) => { const p = state.products.find((x) => x.id === id); if (p) p.stock += 25; },
        onOpenAdd: openAddProductModal,
        onToast: showToast
      });
    } else {
      renderCustomers(els.main);
    }
  };

  const setView = (id) => {
    if (!NAV.some((n) => n.id === id)) return;
    state.view = id;
    if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
    render();
  };

  document.querySelectorAll("[data-ico]").forEach((s) => { s.innerHTML = ico(s.dataset.ico); });
  els.mobileBtn.innerHTML = `<span class="ec-ico">${ico("menu")}</span>`;
  els.dialogClose.innerHTML = `<span class="ec-ico">${ico("x")}</span>`;

  els.periodGroup.querySelectorAll("[data-p]").forEach((b) => {
    b.addEventListener("click", () => {
      state.period = b.dataset.p;
      els.periodGroup.querySelectorAll("[data-p]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.p === state.period)));
      render();
    });
  });

  els.themeBtn.addEventListener("click", () => applyTheme(!state.dark));
  els.mobileBtn.addEventListener("click", () => { const open = els.app.dataset.mobileOpen !== "true"; els.app.dataset.mobileOpen = String(open); els.backdrop.hidden = !open; });
  els.backdrop.addEventListener("click", () => { els.app.dataset.mobileOpen = "false"; els.backdrop.hidden = true; });
  els.quickAdd.addEventListener("click", (e) => openAddProductModal(() => setView("products"), e.currentTarget));
  els.dialogClose.addEventListener("click", () => els.dialog.close());
  els.dialog.addEventListener("click", (e) => { if (e.target === els.dialog) els.dialog.close(); });
  els.dialog.addEventListener("close", () => { if (state.lastTrigger && typeof state.lastTrigger.focus === "function") state.lastTrigger.focus(); });
  window.addEventListener("hashchange", () => setView(location.hash.slice(1) || "overview"));

  applyTheme(state.dark);
  render();
})();
