window.ZENITH_ORDERS = (() => {
  const { ico, fmtUsd, exportCsv } = window.ZENITH_DATA;

  const sparklineSvg = (vals) => {
    const min = Math.min(...vals);
    const max = Math.max(...vals) || 1;
    const pts = vals.map((v, i) => `${((i * 60) / (vals.length - 1) + 2).toFixed(1)},${(18 - ((v - min) / Math.max(1, max - min)) * 14).toFixed(1)}`).join(" ");
    const rising = vals[vals.length - 1] >= vals[0];
    return `<svg class="zn-spark" viewBox="0 0 64 20" aria-hidden="true"><polyline fill="none" stroke="${rising ? "var(--zn-success)" : "var(--zn-destructive)"}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
  };

  const renderOrdersView = (root, { orders, onAddOrder, onInspectOrder, onToast }) => {
    const ui = {
      status: "All",
      query: "",
      sortKey: "date",
      sortDir: "desc",
      freshId: null,
      cols: { plan: true, trend: true, date: true, amount: true }
    };

    const STATUSES = ["All", "Completed", "Processing", "Pending", "Cancelled"];

    root.innerHTML = `
      <header class="zn-view-head">
        <div>
          <h1>Orders Data Grid</h1>
          <p>Sortable APG grid with status filters, multi-script truncation, inline sparklines & CSV export.</p>
        </div>
        <button type="button" class="zn-btn zn-btn-primary" id="zn-new-order-btn"><span class="zn-ico">${ico("plus")}</span>New Order</button>
      </header>

      <div class="zn-tabs" role="tablist" aria-label="Filter orders by status" id="zn-order-tabs"></div>

      <div class="zn-toolbar">
        <label class="zn-search-box">
          <span class="zn-ico">${ico("search")}</span>
          <input type="search" id="zn-order-search" placeholder="Search order ID, Arabic/CJK customer, email, or plan..." aria-label="Search orders">
        </label>
        <div class="zn-toolbar-actions">
          <button type="button" class="zn-btn" id="zn-cols-btn" aria-expanded="false" aria-controls="zn-col-menu"><span class="zn-ico">${ico("sliders")}</span>Columns</button>
          <div class="zn-col-menu" id="zn-col-menu" hidden>
            <label><input type="checkbox" data-col="plan" checked> Plan Tier</label>
            <label><input type="checkbox" data-col="trend" checked> 6w Trend</label>
            <label><input type="checkbox" data-col="date" checked> Order Date</label>
            <label><input type="checkbox" data-col="amount" checked> Amount (USD)</label>
          </div>
          <button type="button" class="zn-btn" id="zn-export-orders"><span class="zn-ico">${ico("download")}</span>Export CSV</button>
        </div>
      </div>

      <div class="zn-table-wrap">
        <table class="zn-grid-table" role="grid" aria-label="Enterprise orders">
          <thead>
            <tr>
              <th style="width:104px" aria-sort="none"><button type="button" class="zn-sort-btn" data-sort="id">Order <span class="zn-ico">${ico("sort")}</span></button></th>
              <th style="width:270px" aria-sort="none"><button type="button" class="zn-sort-btn" data-sort="customer">Customer <span class="zn-ico">${ico("sort")}</span></button></th>
              <th style="width:140px" data-col-cell="plan">Plan</th>
              <th style="width:124px">Status</th>
              <th style="width:94px" data-col-cell="trend">Trend</th>
              <th style="width:112px" data-col-cell="date" aria-sort="descending"><button type="button" class="zn-sort-btn" data-sort="date">Date <span class="zn-ico">${ico("sort")}</span></button></th>
              <th style="width:116px;text-align:right" data-col-cell="amount" aria-sort="none"><button type="button" class="zn-sort-btn" data-sort="amount">Amount <span class="zn-ico">${ico("sort")}</span></button></th>
            </tr>
          </thead>
          <tbody id="zn-orders-body"></tbody>
        </table>
      </div>
      <div id="zn-orders-empty" class="zn-card" style="margin-top:12px;text-align:center;" hidden>
        <p style="margin:0 0 10px;color:var(--zn-fg-muted);font-size:0.86rem;">No matching orders found.</p>
        <button type="button" class="zn-btn" id="zn-orders-reset">Reset filters</button>
      </div>`;

    const tabsEl = document.getElementById("zn-order-tabs");
    const tbody = document.getElementById("zn-orders-body");
    const emptyEl = document.getElementById("zn-orders-empty");
    const colMenu = document.getElementById("zn-col-menu");
    const colsBtn = document.getElementById("zn-cols-btn");

    const getFiltered = () => {
      const q = ui.query.trim().toLowerCase();
      return orders
        .filter((o) => (ui.status === "All" || o.status === ui.status) && `${o.id} ${o.customer} ${o.email} ${o.plan}`.toLowerCase().includes(q))
        .sort((a, b) => {
          const mul = ui.sortDir === "asc" ? 1 : -1;
          if (ui.sortKey === "amount") return (a.amount - b.amount) * mul;
          return String(a[ui.sortKey]).localeCompare(String(b[ui.sortKey])) * mul;
        });
    };

    const syncColumnVisibility = () => {
      root.querySelectorAll("[data-col-cell]").forEach((el) => {
        el.hidden = !ui.cols[el.dataset.colCell];
      });
    };

    const render = () => {
      tabsEl.innerHTML = STATUSES.map((st) => {
        const count = st === "All" ? orders.length : orders.filter((o) => o.status === st).length;
        return `<button type="button" class="zn-tab" role="tab" data-st="${st}" aria-selected="${ui.status === st}">${st} <b>${count}</b></button>`;
      }).join("");

      tabsEl.querySelectorAll("[data-st]").forEach((btn) => {
        btn.addEventListener("click", () => { ui.status = btn.dataset.st; render(); });
      });

      root.querySelectorAll("thead th[aria-sort]").forEach((th) => {
        const key = th.querySelector("[data-sort]").dataset.sort;
        th.setAttribute("aria-sort", key === ui.sortKey ? (ui.sortDir === "asc" ? "ascending" : "descending") : "none");
      });

      const list = getFiltered();
      tbody.innerHTML = list.map((o, idx) => `<tr tabindex="${idx === 0 ? "0" : "-1"}" data-oid="${o.id}" data-fresh="${o.id === ui.freshId}">
        <td class="zn-mono-id">${o.id}</td>
        <td><span class="zn-cell-clip" dir="auto" title="${o.customer}">${o.customer}</span><span class="zn-cell-sub" title="${o.email}">${o.email}</span></td>
        <td data-col-cell="plan">${o.plan}</td>
        <td><span class="zn-pill" data-s="${o.status}"><i aria-hidden="true"></i>${o.status}</span></td>
        <td data-col-cell="trend">${sparklineSvg(o.trend)}</td>
        <td data-col-cell="date">${o.date}</td>
        <td data-col-cell="amount" style="text-align:right;font-weight:600;">${fmtUsd(o.amount)}</td>
      </tr>`).join("");

      syncColumnVisibility();
      emptyEl.hidden = list.length > 0;

      const rows = Array.from(tbody.querySelectorAll("tr"));
      rows.forEach((tr, idx) => {
        const order = list[idx];
        tr.addEventListener("click", () => onInspectOrder(order, tr));
        tr.addEventListener("keydown", (e) => {
          if (e.key === "ArrowDown" && rows[idx + 1]) { e.preventDefault(); tr.tabIndex = -1; rows[idx + 1].tabIndex = 0; rows[idx + 1].focus(); }
          else if (e.key === "ArrowUp" && rows[idx - 1]) { e.preventDefault(); tr.tabIndex = -1; rows[idx - 1].tabIndex = 0; rows[idx - 1].focus(); }
          else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onInspectOrder(order, tr); }
        });
      });
    };

    document.getElementById("zn-order-search").addEventListener("input", (e) => { ui.query = e.target.value; render(); });
    root.querySelectorAll("[data-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.sort;
        ui.sortDir = ui.sortKey === k && ui.sortDir === "desc" ? "asc" : "desc";
        ui.sortKey = k;
        render();
      });
    });

    colsBtn.addEventListener("click", () => {
      const open = colMenu.hidden;
      colMenu.hidden = !open;
      colsBtn.setAttribute("aria-expanded", String(open));
    });
    colMenu.querySelectorAll("input[data-col]").forEach((cb) => {
      cb.addEventListener("change", () => { ui.cols[cb.dataset.col] = cb.checked; syncColumnVisibility(); });
    });

    document.getElementById("zn-export-orders").addEventListener("click", () => {
      const list = getFiltered();
      exportCsv("zenith-orders.csv", [
        ["Order ID", "Customer", "Email", "Plan", "Status", "Date", "Amount (USD)"],
        ...list.map((o) => [o.id, o.customer, o.email, o.plan, o.status, o.date, o.amount])
      ]);
      onToast(`Exported ${list.length} orders to CSV`);
    });

    document.getElementById("zn-orders-reset").addEventListener("click", () => {
      ui.status = "All";
      ui.query = "";
      document.getElementById("zn-order-search").value = "";
      render();
    });

    document.getElementById("zn-new-order-btn").addEventListener("click", (e) => {
      onAddOrder((created) => {
        ui.status = "All";
        ui.freshId = created.id;
        render();
        setTimeout(() => { ui.freshId = null; }, 1600);
      }, e.currentTarget);
    });

    render();
  };

  return { renderOrdersView };
})();
