window.ECOM_OVERVIEW = (() => {
  const { ico, PERIOD_STATS, fmtUsd } = window.ECOM_DATA;

  const curve = (pts) =>
    pts.reduce((acc, [x, y], i) => {
      if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = pts[i - 1];
      const mx = ((x + px) / 2).toFixed(1);
      return `${acc} C ${mx} ${py.toFixed(1)}, ${mx} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
    }, "");

  const renderOverview = (root, { period, orders, products, onJump, onInspectOrder }) => {
    const p = PERIOD_STATS[period];
    const counts = {
      Delivered: orders.filter((o) => o.status === "Delivered").length,
      Shipped: orders.filter((o) => o.status === "Shipped").length,
      Packing: orders.filter((o) => o.status === "Packing").length,
      Refunded: orders.filter((o) => o.status === "Refunded").length
    };
    const totalOrd = Math.max(1, orders.length);
    const topProducts = [...products].sort((a, b) => b.sold - a.sold).slice(0, 4);

    const kpis = [
      { label: "Gross Sales", val: fmtUsd(p.revenue), delta: p.revDelta, note: `last ${period}`, icon: "dollar" },
      { label: "Completed Orders", val: String(p.orders), delta: p.ordDelta, note: `${counts.Packing} awaiting pack`, icon: "bag" },
      { label: "Average Order Value", val: fmtUsd(p.aov), delta: p.aovDelta, note: "per checkout", icon: "card" },
      { label: "Store Conversion", val: p.conv, delta: p.convDelta, note: "checkout rate", icon: "truck" }
    ];

    root.innerHTML = `
      <header class="ec-head">
        <div>
          <h1>Store Overview</h1>
          <p>Clear daily snapshot of gross sales, order fulfillment, top hardware, and live checkouts.</p>
        </div>
        <button type="button" class="ec-btn" data-go="orders">Manage All Orders</button>
      </header>

      <section class="ec-kpis" aria-label="Store KPIs">
        ${kpis.map((k) => `<article class="ec-card">
          <div class="ec-kpi-top"><span>${k.label}</span><span class="ec-kpi-ico"><span class="ec-ico">${ico(k.icon)}</span></span></div>
          <strong class="ec-kpi-val">${k.val}</strong>
          <div class="ec-kpi-foot">
            <span class="ec-delta"><span class="ec-ico">${ico("trendUp")}</span>${k.delta}</span>
            <span>${k.note}</span>
          </div>
        </article>`).join("")}
      </section>

      <div class="ec-grid-main">
        <section class="ec-card">
          <header class="ec-card-head">
            <div>
              <h2>Sales Revenue &amp; Order Volume</h2>
              <p>Hover or tap any point to inspect exact daily revenue and orders</p>
            </div>
            <div style="display:flex;gap:12px;font-size:0.76rem;color:var(--ec-muted);">
              <span style="display:inline-flex;align-items:center;gap:5px;"><i class="ec-dot" style="background:var(--ec-accent)"></i>Revenue ($K)</span>
              <span style="display:inline-flex;align-items:center;gap:5px;"><i class="ec-dot" style="background:var(--ec-info)"></i>Orders</span>
            </div>
          </header>
          <div class="ec-chart-wrap" id="ec-rev-chart"></div>
          <div class="ec-axis" aria-hidden="true">${p.labels.map((lb) => `<span>${lb}</span>`).join("")}</div>
        </section>

        <div style="display:grid;gap:16px;align-content:start;">
          <section class="ec-card">
            <header class="ec-card-head">
              <div><h2>Order Fulfillment Pipeline</h2><p>Live distribution across warehouse stages</p></div>
            </header>
            <div class="ec-pipe-bar" aria-hidden="true">
              <i style="width:${(counts.Delivered / totalOrd) * 100}%;background:var(--ec-ok)"></i>
              <i style="width:${(counts.Shipped / totalOrd) * 100}%;background:var(--ec-info)"></i>
              <i style="width:${(counts.Packing / totalOrd) * 100}%;background:var(--ec-warn)"></i>
              <i style="width:${(counts.Refunded / totalOrd) * 100}%;background:var(--ec-bad)"></i>
            </div>
            <div class="ec-pipe-list">
              <div class="ec-pipe-row"><span><i class="ec-dot" style="background:var(--ec-ok)"></i>Delivered</span><strong>${counts.Delivered}</strong></div>
              <div class="ec-pipe-row"><span><i class="ec-dot" style="background:var(--ec-info)"></i>Shipped</span><strong>${counts.Shipped}</strong></div>
              <div class="ec-pipe-row"><span><i class="ec-dot" style="background:var(--ec-warn)"></i>Packing (Action Needed)</span><strong>${counts.Packing}</strong></div>
              <div class="ec-pipe-row"><span><i class="ec-dot" style="background:var(--ec-bad)"></i>Refunded</span><strong>${counts.Refunded}</strong></div>
            </div>
          </section>

          <section class="ec-card">
            <header class="ec-card-head">
              <div><h2>Top Selling Products</h2></div>
              <button type="button" class="ec-btn" style="height:30px;padding:0 10px;font-size:0.75rem;" data-go="products">Inventory</button>
            </header>
            <div class="ec-top-list">
              ${topProducts.map((pr) => `<div class="ec-prod-mini">
                <img class="ec-thumb" src="${pr.img}" alt="${pr.name}" loading="lazy">
                <div style="min-width:0"><strong>${pr.name}</strong><small>${pr.sold} sold · ${pr.stock} in stock</small></div>
                <strong class="ec-num" style="font-size:0.84rem">${fmtUsd(pr.price)}</strong>
              </div>`).join("")}
            </div>
          </section>
        </div>
      </div>

      <section class="ec-card">
        <header class="ec-card-head">
          <div><h2>Recent Orders</h2><p>Click any order row to inspect items or advance fulfillment stage</p></div>
          <button type="button" class="ec-btn" data-go="orders">View Full Ledger</button>
        </header>
        <div class="ec-table-wrap" style="border:0;">
          <table class="ec-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Product</th><th>Status</th><th>Date</th><th style="text-align:right">Total</th></tr></thead>
            <tbody>
              ${orders.slice(0, 5).map((o) => `<tr class="ec-row-click" data-oid="${o.id}" tabindex="0">
                <td style="font-weight:700">${o.id}</td>
                <td><div class="ec-user-cell"><img class="ec-avatar" src="${o.avatar}" alt=""><span>${o.customer}</span></div></td>
                <td><div class="ec-user-cell"><img class="ec-thumb" style="width:30px;height:30px" src="${o.itemImg}" alt=""><span>${o.item} × ${o.qty}</span></div></td>
                <td><span class="ec-pill" data-s="${o.status}"><i aria-hidden="true"></i>${o.status}</span></td>
                <td style="color:var(--ec-muted)">${o.date}</td>
                <td style="text-align:right;font-weight:700">${fmtUsd(o.total)}</td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>`;

    root.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => onJump(b.dataset.go)));
    root.querySelectorAll("[data-oid]").forEach((tr) => {
      const ord = orders.find((x) => x.id === tr.dataset.oid);
      tr.addEventListener("click", () => ord && onInspectOrder(ord, tr));
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter" && ord) onInspectOrder(ord, tr); });
    });

    const box = document.getElementById("ec-rev-chart");
    const w = 640;
    const h = 212;
    const maxR = Math.max(...p.revSeries) * 1.15;
    const maxO = Math.max(...p.ordSeries) * 1.25;
    const rPts = p.revSeries.map((v, i) => [(i * w) / 6, h - (v / maxR) * (h - 24) - 8]);
    const oPts = p.ordSeries.map((v, i) => [(i * w) / 6, h - (v / maxO) * (h - 24) - 8]);
    const rPath = curve(rPts);

    box.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="Sales revenue and orders trend">
        <defs><linearGradient id="ec-g" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="var(--ec-accent)" stop-opacity="0.22"></stop><stop offset="100%" stop-color="var(--ec-accent)" stop-opacity="0.01"></stop></linearGradient></defs>
        ${[0, 1, 2, 3].map((i) => `<line class="ec-grid-line" x1="0" x2="${w}" y1="${(h * i) / 3}" y2="${(h * i) / 3}"></line>`).join("")}
        <path d="${rPath} L ${w} ${h} H 0 Z" fill="url(#ec-g)"></path>
        <path class="ec-rev-line" d="${rPath}"></path>
        <path class="ec-ord-line" d="${curve(oPts)}"></path>
        <g data-c hidden>
          <line data-cl x1="0" x2="0" y1="0" y2="${h}" stroke="var(--ec-border-strong)" stroke-dasharray="3 3"></line>
          <circle data-cr cx="0" cy="0" r="4.5" fill="var(--ec-accent)"></circle>
          <circle data-co cx="0" cy="0" r="4" fill="var(--ec-info)"></circle>
        </g>
      </svg>
      <div class="ec-zones">${p.labels.map((lb, i) => `<button type="button" data-i="${i}" aria-label="${lb}: $${p.revSeries[i]}k sales, ${p.ordSeries[i]} orders"></button>`).join("")}</div>
      <div class="ec-tip" data-tip hidden></div>`;

    const cG = box.querySelector("[data-c]");
    const cL = box.querySelector("[data-cl]");
    const cR = box.querySelector("[data-cr]");
    const cO = box.querySelector("[data-co]");
    const tip = box.querySelector("[data-tip]");
    const showPt = (idx) => {
      if (idx === null) { cG.hidden = true; tip.hidden = true; return; }
      cL.setAttribute("x1", rPts[idx][0]);
      cL.setAttribute("x2", rPts[idx][0]);
      cR.setAttribute("cx", rPts[idx][0]);
      cR.setAttribute("cy", rPts[idx][1]);
      cO.setAttribute("cx", oPts[idx][0]);
      cO.setAttribute("cy", oPts[idx][1]);
      cG.hidden = false;
      tip.style.setProperty("--tx", `${(idx / 6) * 100}%`);
      tip.innerHTML = `<strong>${p.labels[idx]}</strong> · $${p.revSeries[idx]}K sales · ${p.ordSeries[idx]} orders`;
      tip.hidden = false;
    };
    box.querySelectorAll("[data-i]").forEach((b) => {
      const i = Number(b.dataset.i);
      b.addEventListener("mouseenter", () => showPt(i));
      b.addEventListener("focus", () => showPt(i));
      b.addEventListener("click", () => showPt(i));
    });
    box.addEventListener("mouseleave", () => showPt(null));
  };

  return { renderOverview };
})();
