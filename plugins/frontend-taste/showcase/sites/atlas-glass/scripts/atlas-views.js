window.ATLAS_VIEWS = (() => {
  const { iconSvg, METRICS_BY_PERIOD, AUTOMATION_WEEK, LANES, ACTIVITY, formatters } = window.ATLAS_DATA;
  const { legendMarkup, renderStackChart, renderRevenueLineChart, renderDeviceDonut } = window.ATLAS_CHARTS;

  const badgeHtml = (status) => {
    const state = status === "Complete" || status === "Running" ? "teal" : status === "Needs review" || status === "Exceptions" ? "coral" : "ink";
    return `<span class="gd-status" data-state="${state}"><i aria-hidden="true"></i>${status}</span>`;
  };

  const metricCardHtml = ({ title, icon, value, format = "number", change = "", detail = "vs prior period", tone = "" }) => {
    const down = change.startsWith("-");
    return `<article class="gd-metric" ${tone ? `data-tone="${tone}"` : ""}>
      <div class="gd-metric-head"><span>${title}</span><span class="gd-metric-icon"><span class="gd-ico">${iconSvg(icon)}</span></span></div>
      <strong class="gd-metric-value">${formatters[format](value)}</strong>
      <div class="gd-metric-caption">
        ${change ? `<span class="gd-delta" data-attention="${tone === "coral"}"><span class="gd-ico">${iconSvg(down ? "arrowDownRight" : "arrowUpRight")}</span>${change}</span>` : ""}
        <span>${detail}</span>
      </div>
    </article>`;
  };

  const mountActivityPanel = (panelEl) => {
    let query = "";
    let statusFilter = "All statuses";

    panelEl.innerHTML = `
      <header class="gd-panel-head">
        <div><h2>Recent activity</h2><p>Live operational audit stream across connected tools</p></div>
        <div class="gd-table-tools">
          <label class="gd-search"><span class="gd-ico">${iconSvg("search")}</span><input type="search" data-act-search placeholder="Search activity" aria-label="Search activity"></label>
          <label class="gd-filter"><span class="gd-ico">${iconSvg("sliders")}</span>
            <select data-act-filter aria-label="Filter activity status">
              <option>All statuses</option><option>Complete</option><option>Needs review</option><option>Scheduled</option><option>Exceptions</option>
            </select>
          </label>
        </div>
      </header>
      <div class="gd-table-scroll">
        <table>
          <thead><tr><th scope="col">Activity</th><th scope="col">Source</th><th scope="col">Status</th><th scope="col">Time</th></tr></thead>
          <tbody data-act-body></tbody>
        </table>
      </div>
      <p class="gd-empty" data-act-empty hidden role="status">No matching activity.</p>`;

    const tbody = panelEl.querySelector("[data-act-body]");
    const emptyEl = panelEl.querySelector("[data-act-empty]");
    const renderRows = () => {
      const q = query.trim().toLowerCase();
      const rows = ACTIVITY.filter((r) => `${r.event} ${r.source} ${r.status}`.toLowerCase().includes(q) && (statusFilter === "All statuses" || r.status === statusFilter));
      tbody.innerHTML = rows.map((r) => `<tr><td>${r.event}</td><td>${r.source}</td><td>${badgeHtml(r.status)}</td><td>${r.time}</td></tr>`).join("");
      emptyEl.hidden = rows.length > 0;
    };
    panelEl.querySelector("[data-act-search]").addEventListener("input", (e) => { query = e.target.value; renderRows(); });
    panelEl.querySelector("[data-act-filter]").addEventListener("change", (e) => { statusFilter = e.target.value; renderRows(); });
    renderRows();
  };

  const renderCommandView = (root, { period, onNavigate }) => {
    const m = METRICS_BY_PERIOD[period];
    const streams = [
      { label: "Subscriptions", value: Math.round(m.revenue * 0.686) },
      { label: "Services", value: Math.round(m.revenue * 0.208) },
      { label: "Add-ons", value: Math.round(m.revenue * 0.106) }
    ];
    root.innerHTML = `<div class="gd-command-grid">
        <section class="gd-panel">
          <header class="gd-panel-head"><div><h2>Total revenue</h2></div><span class="gd-unit">USD</span></header>
          <div class="gd-balance-number">${formatters.usd(m.revenue)}</div>
          <div class="gd-balance-change"><span class="gd-delta"><span class="gd-ico">${iconSvg("arrowUpRight")}</span>${m.revenueChange}</span><span>vs prior period</span></div>
          <div class="gd-balance-actions">
            <button type="button" class="gd-primary" data-jump="trends">View trends <span class="gd-ico">${iconSvg("arrowUpRight")}</span></button>
            <button type="button" class="gd-secondary" data-jump="metrics">View metrics <span class="gd-ico">${iconSvg("chevronRight")}</span></button>
          </div>
          <div class="gd-streams" aria-label="Revenue sources">${streams.map((s) => `<div><span>${s.label}</span><strong>${formatters.usd(s.value)}</strong></div>`).join("")}</div>
        </section>
        <div class="gd-summary">
          ${metricCardHtml({ title: "Automations run", icon: "activity", value: m.automation, change: "+9.6%", tone: "teal" })}
          ${metricCardHtml({ title: "Subscribers", icon: "users", value: m.subscribers, change: "+124", detail: "this month" })}
          ${metricCardHtml({ title: "Churn rate", icon: "arrowDownRight", value: 4.2, format: "percent", change: "+0.6%", tone: "coral" })}
          ${metricCardHtml({ title: "Open tickets", icon: "alert", value: 12, detail: "9 resolved today" })}
        </div>
        <section class="gd-panel"><header class="gd-panel-head"><div><h2>Automation activity</h2><p>Completed and sent to review · last 7 days</p></div></header><div data-cmd-stack></div></section>
        <div class="gd-command-side">
          <section class="gd-panel">
            <header class="gd-panel-head"><div><h2>Automation capacity</h2></div></header>
            <div class="gd-capacity-track" role="meter" aria-label="Monthly automation capacity" aria-valuenow="1284" aria-valuemin="0" aria-valuemax="2200"><span class="gd-fill" style="width:${((1284 / 2200) * 100).toFixed(1)}%"></span></div>
            <div class="gd-capacity-label"><span><strong>1,284</strong> used</span><span>2,200 monthly runs</span></div>
          </section>
          <section class="gd-panel">
            <header class="gd-panel-head"><div><h2>Approvals</h2><p>Decisions that need an owner</p></div></header>
            <div class="gd-approval-content"><span class="gd-list-icon"><span class="gd-ico">${iconSvg("shieldCheck")}</span></span><div><strong>Owner review</strong><small>Refunds and renewal campaigns</small></div><button type="button" class="gd-icon-button" data-jump="operations" aria-label="Open Premium Operations"><span class="gd-ico">${iconSvg("arrowUpRight")}</span></button></div>
          </section>
        </div>
        <section class="gd-panel gd-activity" data-activity-slot></section>
      </div>`;

    root.querySelectorAll("[data-jump]").forEach((btn) => btn.addEventListener("click", () => onNavigate(btn.dataset.jump)));
    renderStackChart(root.querySelector("[data-cmd-stack]"), {
      items: AUTOMATION_WEEK.map((d) => ({ label: d.label, lower: d.complete, upper: d.review })),
      labels: ["Complete", "Review"],
      tones: ["ink", "teal"],
      format: formatters.number,
      title: "Automation runs by day"
    });
    mountActivityPanel(root.querySelector("[data-activity-slot]"));
  };

  const renderAnalyticsView = (root, { period, type, onDownload }) => {
    const m = METRICS_BY_PERIOD[period];
    const isTrends = type === "trends";
    const totalCosts = Math.round(m.costs.reduce((a, b) => a + b, 0) * 1000);
    const margin = ((m.revenue - totalCosts) / m.revenue) * 100;

    const kpis = (isTrends
      ? [
          { title: "Revenue", icon: "dollar", value: m.revenue, format: "compact", change: m.revenueChange, tone: "teal" },
          { title: "Operating costs", icon: "arrowDownRight", value: totalCosts, format: "compact", detail: "in this period" },
          { title: "Net revenue", icon: "activity", value: m.revenue - totalCosts, format: "compact", detail: "after operating costs" },
          { title: "Operating margin", icon: "chartLine", value: margin, format: "percent", detail: "of revenue" }
        ]
      : [
          { title: "Revenue", icon: "dollar", value: m.revenue, format: "compact", change: m.revenueChange, tone: "teal" },
          { title: "Orders", icon: "bag", value: m.orders, change: m.orderChange },
          { title: "Visitors", icon: "users", value: m.visitors, change: m.visitorChange },
          { title: "Refunds", icon: "arrowDownRight", value: m.refunds, change: m.refundChange }
        ]).map(metricCardHtml).join("");

    root.innerHTML = `
      <div class="gd-analytics">
        <div class="gd-metric-grid">${kpis}</div>
        <div class="gd-analytics-grid">
          <section class="gd-panel">
            <header class="gd-panel-head">
              <div>
                <h2>${isTrends ? "Revenue vs operating costs" : "Revenue by device"}</h2>
                <p>${isTrends ? "Compare revenue and costs across the selected period" : "Desktop and mobile revenue across the selected period"}</p>
              </div>
              ${isTrends ? legendMarkup([{ label: "Revenue", tone: "coral" }, { label: "Costs", tone: "ink" }]) : ""}
            </header>
            <div data-primary-chart></div>
          </section>
          <section class="gd-panel">
            <header class="gd-panel-head"><div><h2>Traffic by device</h2></div></header>
            <div data-donut-slot></div>
          </section>
        </div>
        ${isTrends ? `<section class="gd-panel">
          <header class="gd-panel-head"><div><h2>Reporting snapshot</h2></div></header>
          <div class="gd-approval-content">
            <span class="gd-list-icon"><span class="gd-ico">${iconSvg("clock")}</span></span>
            <div><strong>Revenue and operating costs</strong><small>${period} · ${m.axis[0]} to ${m.axis[m.axis.length - 1]}</small></div>
            <button type="button" class="gd-icon-button" data-csv-btn aria-label="Download revenue CSV"><span class="gd-ico">${iconSvg("download")}</span></button>
          </div>
        </section>` : `<section class="gd-panel" data-activity-slot></section>`}
      </div>`;

    const primarySlot = root.querySelector("[data-primary-chart]");
    if (isTrends) {
      renderRevenueLineChart(primarySlot, { labels: m.axis, revenue: m.collected, costs: m.costs });
      root.querySelector("[data-csv-btn]").addEventListener("click", onDownload);
    } else {
      renderStackChart(primarySlot, {
        title: "Revenue by device and date",
        labels: ["Desktop", "Mobile"],
        tones: ["ink", "coral"],
        format: formatters.usd,
        items: m.axis.map((lb, i) => {
          const total = m.collected[i] * 1000;
          const desk = Math.round((total * m.desktop[i]) / 100);
          return { label: lb, lower: desk, upper: total - desk };
        })
      });
      mountActivityPanel(root.querySelector("[data-activity-slot]"));
    }
    renderDeviceDonut(root.querySelector("[data-donut-slot]"), { mix: m.devices, visitors: m.visitors });
  };

  const renderOperationsView = (root, { work, laneFilter, onLaneChange, onInspect }) => {
    const needsCount = work.filter((w) => w.status === "Needs review").length;
    const systemsCount = new Set(work.map((w) => w.tool)).size;
    const visibleLanes = laneFilter === "All lanes" ? LANES : [laneFilter];
    const laneIcons = { "Needs review": "alert", Scheduled: "clock", Running: "activity", Exceptions: "shieldCheck" };

    root.innerHTML = `
      <div class="gd-analytics">
        <div class="gd-metric-grid">
          ${metricCardHtml({ title: "Revenue at work", icon: "dollar", value: 126100, format: "compact", detail: "last 90 days", tone: "teal" })}
          ${metricCardHtml({ title: "Active work items", icon: "activity", value: work.length, detail: "in the operations queue" })}
          ${metricCardHtml({ title: "Needs approval", icon: "alert", value: needsCount, detail: "waiting for an owner", tone: needsCount > 0 ? "coral" : "" })}
          ${metricCardHtml({ title: "Connected systems", icon: "shieldCheck", value: systemsCount, detail: "represented in the queue" })}
        </div>
        <section class="gd-panel">
          <header class="gd-panel-head">
            <div><h2>Active work board</h2><p>Track queued actions, approvals, and connector exceptions.</p></div>
            <label class="gd-filter"><span class="gd-ico">${iconSvg("sliders")}</span>
              <select data-lane-select aria-label="Filter operations lanes">
                <option value="All lanes">All lanes</option>
                ${LANES.map((ln) => `<option value="${ln}" ${ln === laneFilter ? "selected" : ""}>${ln}</option>`).join("")}
              </select>
            </label>
          </header>
          <div class="gd-lanes" data-filtered="${laneFilter !== "All lanes"}">
            ${visibleLanes.map((lane) => {
              const items = work.filter((w) => w.status === lane);
              return `<section class="gd-lane" aria-label="${lane}">
                <header><span class="gd-ico">${iconSvg(laneIcons[lane])}</span><h3>${lane}</h3><span>${items.length}</span></header>
                ${items.map((item) => `<button type="button" class="gd-work-item" data-work-id="${item.id}">
                  <span class="gd-work-titlerow"><strong>${item.name}</strong><span class="gd-ico">${iconSvg("chevronRight")}</span></span>
                  <span class="gd-work-detail">${item.description}</span>
                  <span class="gd-work-meta"><span>${item.tool}</span><span>${item.timestamp}</span></span>
                </button>`).join("")}
                ${items.length === 0 ? '<p class="gd-empty">Queue clear.</p>' : ""}
              </section>`;
            }).join("")}
          </div>
        </section>
      </div>`;

    root.querySelector("[data-lane-select]").addEventListener("change", (e) => onLaneChange(e.target.value));
    root.querySelectorAll("[data-work-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = work.find((w) => w.id === btn.dataset.workId);
        if (found) onInspect(found, btn);
      });
    });
  };

  return { badgeHtml, renderCommandView, renderAnalyticsView, renderOperationsView };
})();
