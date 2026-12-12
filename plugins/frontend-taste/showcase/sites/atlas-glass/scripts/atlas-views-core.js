window.ATLAS_VIEWS_CORE = (() => {
  const { iconSvg, METRICS, AUTOMATION_WEEK, BUDGET_ROWS, RADAR_DATA, GLOBE_REGIONS, ACTIVITY, formatters } = window.ATLAS_DATA;
  const { legendHtml, renderStackChart, renderLineChart, renderDeviceDonut, renderRadarChart, renderSankeyFlow, renderInteractiveGlobe } = window.ATLAS_CHARTS;

  const badgeHtml = (status, lang) => {
    const arMap = { Complete: "مكتمل", Running: "قيد التشغيل", "Needs review": "مراجعة", Scheduled: "مجدولة", Exceptions: "استثناءات", review: "بانتظار المراجعة", scheduled: "مجدولة", running: "قيد التشغيل", exceptions: "استثناءات" };
    const enMap = { review: "Needs review", scheduled: "Scheduled", running: "Running", exceptions: "Exceptions" };
    const st = status === "Complete" || status === "Running" || status === "running" ? "teal" : status === "Needs review" || status === "Exceptions" || status === "review" || status === "exceptions" ? "coral" : "ink";
    const text = lang === "ar" ? (arMap[status] || status) : (enMap[status] || status);
    return `<span class="gd-status" data-state="${st}"><i aria-hidden="true"></i>${text}</span>`;
  };

  const metricCard = ({ title, icon, value, format = "number", change = "", detail = "", tone = "" }) => {
    const down = change.startsWith("-");
    return `<article class="gd-metric" ${tone ? `data-tone="${tone}"` : ""}>
      <div class="gd-metric-head"><span>${title}</span><span class="gd-metric-icon"><span class="gd-ico">${iconSvg(icon)}</span></span></div>
      <strong class="gd-metric-value" data-count="${value}" data-format="${format}">${formatters[format](value)}</strong>
      <div class="gd-metric-caption">${change ? `<span class="gd-delta" data-attention="${tone === "coral"}"><span class="gd-ico">${iconSvg(down ? "arrowDownRight" : "arrowUpRight")}</span>${change}</span>` : ""}<span>${detail}</span></div>
    </article>`;
  };

  const mountActivity = (panel, t, lang) => {
    let q = "";
    let st = "all";
    panel.innerHTML = `<header class="gd-panel-head"><div><h2>${t.labels.recentAct}</h2></div>
      <div class="gd-table-tools">
        <label class="gd-search"><span class="gd-ico">${iconSvg("search")}</span><input type="search" data-aq placeholder="${t.labels.searchAct}" aria-label="${t.labels.searchAct}"></label>
        <label class="gd-filter"><span class="gd-ico">${iconSvg("sliders")}</span><select data-af aria-label="${t.labels.allStatuses}"><option value="all">${t.labels.allStatuses}</option><option value="Complete">${t.labels.complete}</option><option value="Needs review">${t.lanes.review}</option><option value="Scheduled">${t.lanes.scheduled}</option><option value="Exceptions">${t.lanes.exceptions}</option></select></label>
      </div></header>
      <div class="gd-table-scroll"><table><thead><tr><th>${t.labels.recentAct}</th><th>${t.labels.system}</th><th>${t.labels.statusCol}</th><th>${t.labels.timeCol}</th></tr></thead><tbody data-ab></tbody></table></div>`;
    const tb = panel.querySelector("[data-ab]");
    const draw = () => {
      const rows = ACTIVITY.filter((r) => `${r.event} ${r.eventAr} ${r.source}`.toLowerCase().includes(q.toLowerCase()) && (st === "all" || r.status === st));
      tb.innerHTML = rows.map((r) => `<tr><td>${lang === "ar" ? r.eventAr : r.event}</td><td>${r.source}</td><td>${badgeHtml(r.status, lang)}</td><td>${r.time}</td></tr>`).join("");
    };
    panel.querySelector("[data-aq]").addEventListener("input", (e) => { q = e.target.value; draw(); });
    panel.querySelector("[data-af]").addEventListener("change", (e) => { st = e.target.value; draw(); });
    draw();
  };

  const renderCommand = (root, { period, t, lang, onNavigate }) => {
    const m = METRICS[period];
    const streams = [
      { l: t.labels.subscriptions, v: Math.round(m.revenue * 0.686) },
      { l: t.labels.services, v: Math.round(m.revenue * 0.208) },
      { l: t.labels.addons, v: Math.round(m.revenue * 0.106) }
    ];
    root.innerHTML = `<div class="gd-command-grid">
      <section class="gd-panel">
        <header class="gd-panel-head"><div><h2>${t.labels.totalRev}</h2></div><span class="gd-unit">${lang === "ar" ? "دولار أمريكي" : "USD"}</span></header>
        <div class="gd-balance-number" data-count="${m.revenue}" data-format="usd">${formatters.usd(m.revenue)}</div>
        <div class="gd-balance-change"><span class="gd-delta"><span class="gd-ico">${iconSvg("arrowUpRight")}</span>${m.revenueChange}</span><span>${t.vsPrior}</span></div>
        <div class="gd-balance-actions">
          <button type="button" class="gd-primary" data-jump="revenue">${t.labels.viewTrends} <span class="gd-ico">${iconSvg("arrowUpRight")}</span></button>
          <button type="button" class="gd-secondary" data-jump="analytics">${t.labels.viewAnalytics} <span class="gd-ico gd-ico-flip">${iconSvg("chevronRight")}</span></button>
        </div>
        <div class="gd-streams">${streams.map((s) => `<div><span>${s.l}</span><strong data-count="${s.v}" data-format="usd">${formatters.usd(s.v)}</strong></div>`).join("")}</div>
      </section>
      <div class="gd-summary">
        ${metricCard({ title: t.labels.automationsRun, icon: "activity", value: m.automation, change: "+9.6%", detail: t.vsPrior, tone: "teal" })}
        ${metricCard({ title: t.labels.subscribers, icon: "users", value: m.subscribers, change: "+124", detail: t.thisMonth })}
        ${metricCard({ title: t.labels.churnRate, icon: "arrowDownRight", value: 3.4, format: "percent", change: "-0.8%", detail: t.vsPrior, tone: "coral" })}
        ${metricCard({ title: t.labels.openTickets, icon: "alert", value: 12, detail: t.resolvedToday })}
      </div>
      <section class="gd-panel"><header class="gd-panel-head"><div><h2>${t.labels.autoActivity}</h2><p>${t.labels.autoSub}</p></div></header><div data-st></div></section>
      <section class="gd-panel"><header class="gd-panel-head"><div><h2>${t.labels.capacity}</h2></div></header>
        <div class="gd-cap-track" role="meter" aria-valuenow="1284" aria-valuemin="0" aria-valuemax="2200"><span class="gd-fill" style="width:58.4%"></span></div>
        <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--gd-muted);margin-top:8px;"><span><strong class="gd-num" data-count="1284" data-format="number">1,284</strong> ${t.labels.used}</span><span>${t.labels.monthlyRuns}</span></div>
        <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--gd-hairline);display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div><strong style="display:block;font-size:0.88rem;">${t.views.glasslab.label}</strong><small style="color:var(--gd-muted);font-size:0.76rem;">${t.views.glasslab.desc}</small></div>
          <button type="button" class="gd-secondary" data-jump="glasslab"><span class="gd-ico">${iconSvg("sliders")}</span></button>
        </div>
      </section>
      <section class="gd-panel gd-full-span" data-act></section>
    </div>`;
    root.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", () => onNavigate(b.dataset.jump)));
    renderStackChart(root.querySelector("[data-st]"), { items: AUTOMATION_WEEK.map((d) => ({ label: lang === "ar" ? d.labelAr : d.label, lower: d.complete, upper: d.review })), labels: [t.labels.complete, t.labels.review], tones: ["ink", "teal"], format: formatters.number, title: t.labels.autoActivity });
    mountActivity(root.querySelector("[data-act]"), t, lang);
  };

  const renderAnalytics = (root, { t, lang }) => {
    let showTbl = false;
    root.innerHTML = `<div class="gd-stack-v">
      <div class="gd-metric-grid">
        ${metricCard({ title: t.labels.sessions, icon: "activity", value: 6132, change: "+9.0%", detail: t.vsPrior, tone: "teal" })}
        ${metricCard({ title: t.labels.pageViews, icon: "chartCol", value: 11236, change: "+4.2%", detail: t.vsPrior })}
        ${metricCard({ title: t.labels.avgSession, icon: "clock", value: 4.1, format: "percent", change: "+22%", detail: lang === "ar" ? "4د 06ث" : "4m 06s" })}
        ${metricCard({ title: t.labels.bounceRate, icon: "arrowDownRight", value: 41.2, format: "percent", change: "-3.1%", detail: t.vsPrior })}
      </div>
      <div class="gd-split-wide">
        <section class="gd-panel">
          <header class="gd-panel-head"><div><h2>${t.labels.budgetsTitle}</h2><p>$49,838 · ${t.labels.desktop} $24,828 · ${t.labels.mobile} $25,010</p></div><button type="button" class="gd-secondary" id="atlas-toggle-btbl">${t.labels.showTable}</button></header>
          <div data-bchart></div>
          <div id="atlas-btbl" class="gd-table-scroll" style="margin-top:14px;" hidden>
            <table><thead><tr><th>${t.labels.periodCol}</th><th>${t.labels.desktop}</th><th>${t.labels.mobile}</th><th>${t.labels.totalCol}</th></tr></thead>
            <tbody>${BUDGET_ROWS.map((r) => `<tr><td>${lang === "ar" ? r.periodAr : r.period}</td><td>${formatters.usd(r.desktop)}</td><td>${formatters.usd(r.mobile)}</td><td><b>${formatters.usd(r.desktop + r.mobile)}</b></td></tr>`).join("")}</tbody></table>
          </div>
        </section>
        <section class="gd-panel"><header class="gd-panel-head"><div><h2>${t.labels.radarTitle}</h2></div></header><div data-radar></div></section>
      </div>
    </div>`;
    renderStackChart(root.querySelector("[data-bchart]"), { items: BUDGET_ROWS.map((r) => ({ label: lang === "ar" ? r.shortAr : r.period.split("–")[0], lower: r.desktop, upper: r.mobile })), labels: [t.labels.desktop, t.labels.mobile], tones: ["ink", "coral"], format: formatters.usd, title: t.labels.budgetsTitle });
    renderRadarChart(root.querySelector("[data-radar]"), RADAR_DATA, lang);
    document.getElementById("atlas-toggle-btbl").addEventListener("click", () => { showTbl = !showTbl; document.getElementById("atlas-btbl").hidden = !showTbl; });
  };

  const renderAudience = (root, { period, t, lang }) => {
    const m = METRICS[period];
    root.innerHTML = `<div class="gd-stack-v">
      <div class="gd-split-eq">
        <section class="gd-panel"><header class="gd-panel-head"><div><h2>${t.labels.globeTitle}</h2><p>${t.labels.globeSub}</p></div></header><div data-globe></div></section>
        <section class="gd-panel"><header class="gd-panel-head"><div><h2>${t.labels.deviceTraffic}</h2></div></header><div data-donut></div></section>
      </div>
      <section class="gd-panel"><header class="gd-panel-head"><div><h2>${t.labels.sankeyTitle}</h2><p>${t.labels.sankeySub}</p></div></header><div data-sankey></div></section>
    </div>`;
    renderInteractiveGlobe(root.querySelector("[data-globe]"), GLOBE_REGIONS, lang);
    renderDeviceDonut(root.querySelector("[data-donut]"), { mix: m.devices, visitors: m.visitors, labels: [t.labels.desktop, t.labels.mobile, t.labels.tablet], totalLabel: t.labels.visitors });
    renderSankeyFlow(root.querySelector("[data-sankey]"), lang);
  };

  const renderRevenue = (root, { period, t, lang }) => {
    const m = METRICS[period];
    const totalCost = Math.round(m.costs.reduce((a, b) => a + b, 0) * 1000);
    const margin = ((m.revenue - totalCost) / m.revenue) * 100;
    root.innerHTML = `<div class="gd-stack-v">
      <div class="gd-metric-grid">
        ${metricCard({ title: t.labels.revenue, icon: "dollar", value: m.revenue, format: "compact", change: m.revenueChange, detail: t.vsPrior, tone: "teal" })}
        ${metricCard({ title: t.labels.costs, icon: "arrowDownRight", value: totalCost, format: "compact", detail: t.vsPrior })}
        ${metricCard({ title: t.labels.netProfit, icon: "activity", value: m.revenue - totalCost, format: "compact", detail: t.vsPrior })}
        ${metricCard({ title: t.labels.margin, icon: "chartLine", value: margin, format: "percent", detail: t.vsPrior })}
      </div>
      <section class="gd-panel">
        <header class="gd-panel-head"><div><h2>${t.labels.revVsCost}</h2></div>${legendHtml([{ label: t.labels.revenue, tone: "coral" }, { label: t.labels.costs, tone: "ink" }])}</header>
        <div data-rline></div>
      </section>
      <section class="gd-panel" data-ract></section>
    </div>`;
    renderLineChart(root.querySelector("[data-rline]"), { labels: lang === "ar" ? m.axisAr : m.axis, primary: m.collected, secondary: m.costs, primaryLabel: t.labels.revenue, secondaryLabel: t.labels.costs });
    mountActivity(root.querySelector("[data-ract]"), t, lang);
  };

  return { badgeHtml, metricCard, renderCommand, renderAnalytics, renderAudience, renderRevenue };
})();
