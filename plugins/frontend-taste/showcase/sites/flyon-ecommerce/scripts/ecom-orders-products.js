window.ECOM_OPS = (() => {
  const { ico, fmtUsd, exportCsv } = window.ECOM_DATA;

  const stockLabel = (qty) => (qty === 0 ? "Out of Stock" : qty <= 15 ? "Low Stock" : "In Stock");

  const renderOrders = (root, { orders, onInspectOrder, onToast }) => {
    const ui = { status: "All", query: "" };
    const STATUSES = ["All", "Packing", "Shipped", "Delivered", "Refunded"];

    root.innerHTML = `
      <header class="ec-head">
        <div>
          <h1>Orders &amp; Fulfillment</h1>
          <p>Filter orders by warehouse status, inspect line items, advance shipments, or export CSV.</p>
        </div>
        <button type="button" class="ec-btn" id="ec-exp-ord"><span class="ec-ico">${ico("download")}</span>Export CSV</button>
      </header>
      <div class="ec-tabs" role="tablist" id="ec-ord-tabs"></div>
      <div class="ec-toolbar">
        <label class="ec-search"><span class="ec-ico">${ico("search")}</span><input type="search" id="ec-ord-q" placeholder="Search order ID, customer, or item..." aria-label="Search orders"></label>
      </div>
      <div class="ec-table-wrap">
        <table class="ec-table">
          <thead><tr><th>Order</th><th>Customer</th><th>Item</th><th>Payment</th><th>Status</th><th>Date</th><th style="text-align:right">Total</th></tr></thead>
          <tbody id="ec-ord-body"></tbody>
        </table>
      </div>`;

    const tabsEl = document.getElementById("ec-ord-tabs");
    const bodyEl = document.getElementById("ec-ord-body");

    const filtered = () => {
      const q = ui.query.trim().toLowerCase();
      return orders.filter((o) =>
        (ui.status === "All" || o.status === ui.status) &&
        `${o.id} ${o.customer} ${o.item} ${o.payment}`.toLowerCase().includes(q)
      );
    };

    const draw = () => {
      tabsEl.innerHTML = STATUSES.map((st) => {
        const cnt = st === "All" ? orders.length : orders.filter((o) => o.status === st).length;
        return `<button type="button" class="ec-tab" role="tab" data-s="${st}" aria-selected="${ui.status === st}">${st} <b>${cnt}</b></button>`;
      }).join("");
      tabsEl.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => { ui.status = b.dataset.s; draw(); }));

      const rows = filtered();
      bodyEl.innerHTML = rows.length
        ? rows.map((o) => `<tr class="ec-row-click" data-oid="${o.id}" tabindex="0">
            <td style="font-weight:700">${o.id}</td>
            <td><div class="ec-user-cell"><img class="ec-avatar" src="${o.avatar}" alt=""><div><div>${o.customer}</div><small style="color:var(--ec-muted)">${o.email}</small></div></div></td>
            <td><div class="ec-user-cell"><img class="ec-thumb" style="width:32px;height:32px" src="${o.itemImg}" alt=""><span>${o.item} × ${o.qty}</span></div></td>
            <td><div class="ec-user-cell"><img class="ec-pay-img" src="${o.payImg}" alt=""><span>${o.payment}</span></div></td>
            <td><span class="ec-pill" data-s="${o.status}"><i aria-hidden="true"></i>${o.status}</span></td>
            <td style="color:var(--ec-muted)">${o.date}</td>
            <td style="text-align:right;font-weight:700">${fmtUsd(o.total)}</td>
          </tr>`).join("")
        : '<tr><td colspan="7" style="text-align:center;color:var(--ec-muted);padding:24px;">No orders match this filter.</td></tr>';

      bodyEl.querySelectorAll("[data-oid]").forEach((tr) => {
        const ord = orders.find((x) => x.id === tr.dataset.oid);
        tr.addEventListener("click", () => ord && onInspectOrder(ord, tr));
        tr.addEventListener("keydown", (e) => { if (e.key === "Enter" && ord) onInspectOrder(ord, tr); });
      });
    };

    document.getElementById("ec-ord-q").addEventListener("input", (e) => { ui.query = e.target.value; draw(); });
    document.getElementById("ec-exp-ord").addEventListener("click", () => {
      const list = filtered();
      exportCsv("storeops-orders.csv", [["Order", "Customer", "Item", "Qty", "Status", "Payment", "Total"], ...list.map((o) => [o.id, o.customer, o.item, o.qty, o.status, o.payment, o.total])]);
      onToast(`Exported ${list.length} orders to CSV`);
    });
    draw();
  };

  const renderProducts = (root, { products, onRestock, onOpenAdd, onToast }) => {
    const ui = { cat: "All", query: "" };
    const CATS = ["All", "Electronics", "Gaming", "Wearables", "Footwear", "Accessories"];

    root.innerHTML = `
      <header class="ec-head">
        <div>
          <h1>Catalog &amp; Inventory</h1>
          <p>Real product stock levels with one-click +25 warehouse restock and SKU search.</p>
        </div>
        <button type="button" class="ec-btn ec-btn-primary" id="ec-add-prod-btn"><span class="ec-ico">${ico("plus")}</span>Add Product</button>
      </header>
      <div class="ec-tabs" role="tablist" id="ec-cat-tabs"></div>
      <div class="ec-toolbar">
        <label class="ec-search"><span class="ec-ico">${ico("search")}</span><input type="search" id="ec-prod-q" placeholder="Search product name or SKU..." aria-label="Search products"></label>
      </div>
      <div class="ec-table-wrap">
        <table class="ec-table">
          <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Status</th><th>Units</th><th>Sold</th><th style="text-align:right">Price</th><th style="text-align:right">Action</th></tr></thead>
          <tbody id="ec-prod-body"></tbody>
        </table>
      </div>`;

    const tabsEl = document.getElementById("ec-cat-tabs");
    const bodyEl = document.getElementById("ec-prod-body");

    const draw = () => {
      tabsEl.innerHTML = CATS.map((c) => {
        const cnt = c === "All" ? products.length : products.filter((p) => p.cat === c).length;
        return `<button type="button" class="ec-tab" role="tab" data-c="${c}" aria-selected="${ui.cat === c}">${c} <b>${cnt}</b></button>`;
      }).join("");
      tabsEl.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => { ui.cat = b.dataset.c; draw(); }));

      const q = ui.query.trim().toLowerCase();
      const rows = products.filter((p) => (ui.cat === "All" || p.cat === ui.cat) && `${p.name} ${p.sku} ${p.cat}`.toLowerCase().includes(q));
      bodyEl.innerHTML = rows.length
        ? rows.map((p) => {
            const st = stockLabel(p.stock);
            return `<tr>
              <td><div class="ec-user-cell"><img class="ec-thumb" src="${p.img}" alt="${p.name}"><strong>${p.name}</strong></div></td>
              <td style="color:var(--ec-muted)">${p.sku}</td>
              <td>${p.cat}</td>
              <td><span class="ec-pill" data-s="${st}"><i aria-hidden="true"></i>${st}</span></td>
              <td style="font-weight:700">${p.stock}</td>
              <td style="color:var(--ec-muted)">${p.sold}</td>
              <td style="text-align:right;font-weight:700">${fmtUsd(p.price)}</td>
              <td style="text-align:right"><button type="button" class="ec-btn" style="height:30px;padding:0 10px;font-size:0.75rem;" data-restock="${p.id}">+25 Stock</button></td>
            </tr>`;
          }).join("")
        : '<tr><td colspan="8" style="text-align:center;color:var(--ec-muted);padding:24px;">No products match this filter.</td></tr>';

      bodyEl.querySelectorAll("[data-restock]").forEach((b) => {
        b.addEventListener("click", () => {
          onRestock(Number(b.dataset.restock));
          draw();
          onToast("Added +25 units to warehouse stock");
        });
      });
    };

    document.getElementById("ec-prod-q").addEventListener("input", (e) => { ui.query = e.target.value; draw(); });
    document.getElementById("ec-add-prod-btn").addEventListener("click", (e) => onOpenAdd(draw, e.currentTarget));
    draw();
  };

  return { renderOrders, renderProducts };
})();
