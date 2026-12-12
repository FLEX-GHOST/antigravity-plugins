window.ZENITH_COMMERCE = (() => {
  const { ico, PRODUCTS, fmtUsd } = window.ZENITH_DATA;

  const renderProductsView = (root, { onAddToBag, onToast }) => {
    const ui = { category: "All", sort: "featured", selectedVariants: {} };
    PRODUCTS.forEach((p) => { ui.selectedVariants[p.id] = p.variants[0].name; });
    const CATS = ["All", "Hardware", "Desk", "Lighting", "Audio"];

    root.innerHTML = `
      <header class="zn-view-head">
        <div>
          <h1>Products Store</h1>
          <p>Filterable catalog with removable chips, focusable sold-out swatches & optimistic bag drawer.</p>
        </div>
        <select id="zn-prod-sort" class="zn-btn" aria-label="Sort products">
          <option value="featured">Sort: Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="rating">Top Rated</option>
        </select>
      </header>
      <div class="zn-tabs" role="tablist" aria-label="Product categories" id="zn-cat-tabs"></div>
      <div class="zn-chip-row" id="zn-filter-chips" hidden></div>
      <div class="zn-product-grid" id="zn-prod-grid"></div>`;

    const tabsEl = document.getElementById("zn-cat-tabs");
    const chipsEl = document.getElementById("zn-filter-chips");
    const gridEl = document.getElementById("zn-prod-grid");

    const render = () => {
      tabsEl.innerHTML = CATS.map((c) => `<button type="button" class="zn-tab" role="tab" data-cat="${c}" aria-selected="${ui.category === c}">${c}</button>`).join("");
      tabsEl.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => { ui.category = b.dataset.cat; render(); }));

      const activeChips = [];
      if (ui.category !== "All") activeChips.push({ key: "cat", label: `Category: ${ui.category}` });
      if (ui.sort !== "featured") activeChips.push({ key: "sort", label: `Sort: ${ui.sort}` });
      chipsEl.hidden = activeChips.length === 0;
      chipsEl.innerHTML = activeChips.map((c) => `<button type="button" class="zn-chip" data-clear="${c.key}">${c.label} <span class="zn-ico">${ico("x")}</span></button>`).join("") +
        (activeChips.length ? '<button type="button" class="zn-chip" data-clear="all">Clear all</button>' : "");

      chipsEl.querySelectorAll("[data-clear]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.dataset.clear;
          if (k === "cat" || k === "all") ui.category = "All";
          if (k === "sort" || k === "all") { ui.sort = "featured"; document.getElementById("zn-prod-sort").value = "featured"; }
          render();
        });
      });

      const items = PRODUCTS.filter((p) => ui.category === "All" || p.cat === ui.category).sort((a, b) => {
        if (ui.sort === "price-asc") return a.price - b.price;
        if (ui.sort === "price-desc") return b.price - a.price;
        if (ui.sort === "rating") return b.rating - a.rating;
        return 0;
      });

      gridEl.innerHTML = items.map((p) => {
        const chosen = p.variants.find((v) => v.name === ui.selectedVariants[p.id]) || p.variants[0];
        return `<article class="zn-prod-card">
          <div class="zn-prod-stage">
            <span class="zn-prod-tag">${p.tag}</span>
            <svg viewBox="0 0 112 84" aria-hidden="true">${p.glyph}</svg>
          </div>
          <div class="zn-prod-body">
            <div>
              <div class="zn-prod-head"><h3>${p.name}</h3><span class="zn-prod-price">${fmtUsd(p.price)}</span></div>
              <p class="zn-prod-desc">${p.desc}</p>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div class="zn-swatches" role="radiogroup" aria-label="${p.name} finish">
                ${p.variants.map((v) => `<button type="button" class="zn-swatch" role="radio" data-pid="${p.id}" data-vname="${v.name}" aria-checked="${chosen.name === v.name}" aria-disabled="${v.soldOut}" title="${v.name}${v.soldOut ? " (Sold out — click to notify)" : ""}" aria-label="${v.name}${v.soldOut ? ", sold out" : ""}" style="background:${v.color};"></button>`).join("")}
              </div>
              <button type="button" class="zn-btn ${chosen.soldOut ? "" : "zn-btn-primary"}" data-buy="${p.id}">
                ${chosen.soldOut ? "Notify me" : "Add to bag"}
              </button>
            </div>
          </div>
        </article>`;
      }).join("");

      gridEl.querySelectorAll(".zn-swatch").forEach((sw) => {
        sw.addEventListener("click", () => {
          ui.selectedVariants[sw.dataset.pid] = sw.dataset.vname;
          render();
        });
      });

      gridEl.querySelectorAll("[data-buy]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const prod = PRODUCTS.find((p) => p.id === btn.dataset.buy);
          const v = prod.variants.find((x) => x.name === ui.selectedVariants[prod.id]) || prod.variants[0];
          if (v.soldOut) {
            onToast(`Restock alert enabled for ${prod.name} (${v.name})`);
            return;
          }
          onAddToBag(prod, v.name);
        });
      });
    };

    document.getElementById("zn-prod-sort").addEventListener("change", (e) => { ui.sort = e.target.value; render(); });
    render();
  };

  const renderBagContents = ({ bag, bodyEl, footEl, subEl, fillEl, countEl, onChangeQty, onRemove, onCheckout }) => {
    const totalQty = bag.reduce((s, x) => s + x.qty, 0);
    const subtotal = bag.reduce((s, x) => s + x.price * x.qty, 0);
    const tax = Math.round(subtotal * 0.08);
    const remain = Math.max(0, 250 - subtotal);

    countEl.textContent = String(totalQty);
    subEl.textContent = remain === 0 ? "Unlocked: Free express studio shipping" : `Add ${fmtUsd(remain)} more for free express shipping`;
    fillEl.style.width = `${Math.min(100, (subtotal / 250) * 100).toFixed(1)}%`;

    if (bag.length === 0) {
      bodyEl.innerHTML = '<p style="color:var(--zn-fg-muted);font-size:0.86rem;margin:0;">Your bag is empty. Add any hardware item from Products Store.</p>';
      footEl.innerHTML = "";
      return;
    }

    bodyEl.innerHTML = bag.map((item) => `<div class="zn-bag-item">
      <div>
        <strong>${item.name}</strong>
        <small>${item.variant} · ${fmtUsd(item.price)}</small>
        <div class="zn-qty">
          <button type="button" data-qdec="${item.key}" aria-label="Decrease quantity"><span class="zn-ico">${ico("minus")}</span></button>
          <span class="zn-num" style="min-width:20px;text-align:center;font-size:0.82rem;">${item.qty}</span>
          <button type="button" data-qinc="${item.key}" aria-label="Increase quantity"><span class="zn-ico">${ico("plus")}</span></button>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between;">
        <strong class="zn-num">${fmtUsd(item.price * item.qty)}</strong>
        <button type="button" class="zn-icon-btn" data-qrem="${item.key}" aria-label="Remove ${item.name}"><span class="zn-ico">${ico("trash")}</span></button>
      </div>
    </div>`).join("");

    bodyEl.querySelectorAll("[data-qdec]").forEach((b) => b.addEventListener("click", () => onChangeQty(b.dataset.qdec, -1)));
    bodyEl.querySelectorAll("[data-qinc]").forEach((b) => b.addEventListener("click", () => onChangeQty(b.dataset.qinc, 1)));
    bodyEl.querySelectorAll("[data-qrem]").forEach((b) => b.addEventListener("click", () => onRemove(b.dataset.qrem)));

    footEl.innerHTML = `
      <div class="zn-bag-row"><span>Subtotal</span><span>${fmtUsd(subtotal)}</span></div>
      <div class="zn-bag-row"><span>Estimated tax (8%)</span><span>${fmtUsd(tax)}</span></div>
      <div class="zn-bag-row total"><span>Total</span><span>${fmtUsd(subtotal + tax)}</span></div>
      <button type="button" class="zn-btn zn-btn-primary" id="zn-checkout-btn" style="height:40px;">Complete Studio Order</button>`;

    document.getElementById("zn-checkout-btn").addEventListener("click", onCheckout);
  };

  return { renderProductsView, renderBagContents };
})();
