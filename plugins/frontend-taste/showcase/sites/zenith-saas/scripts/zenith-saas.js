window.ZENITH_SAAS = (() => {
  const { ico, SAAS_KPIS, MONTHS, MRR_SERIES, ARR_SERIES, PLANS, CHANNELS } = window.ZENITH_DATA;

  const smoothPath = (pts) =>
    pts.reduce((acc, [x, y], i) => {
      if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = pts[i - 1];
      const mx = ((x + px) / 2).toFixed(1);
      return `${acc} C ${mx} ${py.toFixed(1)}, ${mx} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
    }, "");

  const renderSaasView = (root, { onJumpOrders }) => {
    let mode = "MRR";

    root.innerHTML = `
      <header class="zn-view-head">
        <div>
          <h1>SaaS Overview</h1>
          <p>Monochrome recurring revenue telemetry, plan mix, and conversion channels.</p>
        </div>
        <button type="button" class="zn-btn zn-btn-primary" id="zn-jump-orders">Open Orders Grid <span class="zn-ico">${ico("arrowUpRight")}</span></button>
      </header>

      <section class="zn-kpi-grid" aria-label="Key metrics">
        ${SAAS_KPIS.map((k) => `<article class="zn-card">
          <div class="zn-kpi-head"><span>${k.title}</span><span class="zn-ico">${ico(k.icon)}</span></div>
          <strong class="zn-kpi-val">${k.val}</strong>
          <div class="zn-kpi-foot">
            <span class="zn-delta" data-neg="${k.neg}"><span class="zn-ico">${ico(k.neg ? "arrowDownRight" : "arrowUpRight")}</span>${k.delta}</span>
            <span>${k.note}</span>
          </div>
        </article>`).join("")}
      </section>

      <section class="zn-card">
        <header class="zn-card-head">
          <div>
            <h2 id="zn-rev-title">Monthly Recurring Revenue (MRR)</h2>
            <p>Trailing 12 months · Hover or focus any month for exact figure</p>
          </div>
          <div class="zn-seg" role="group" aria-label="Revenue metric mode">
            <button type="button" data-rev-mode="MRR" aria-pressed="true">MRR</button>
            <button type="button" data-rev-mode="ARR" aria-pressed="false">ARR</button>
          </div>
        </header>
        <div class="zn-chart-box" id="zn-rev-chart"></div>
        <div class="zn-chart-months" aria-hidden="true">${MONTHS.map((m) => `<span>${m}</span>`).join("")}</div>
      </section>

      <div class="zn-split-2">
        <section class="zn-card">
          <header class="zn-card-head"><div><h2>Subscription Plans</h2><p>Active recurring share by tier</p></div></header>
          <div class="zn-bar-list">
            ${PLANS.map((p) => `<div class="zn-bar-row">
              <div class="zn-bar-meta"><strong>${p.name}</strong><span>${p.seats} · <b>${p.rev}</b></span></div>
              <div class="zn-bar-track"><i style="width:${p.share}%"></i></div>
            </div>`).join("")}
          </div>
        </section>

        <section class="zn-card">
          <header class="zn-card-head"><div><h2>Acquisition Channels</h2><p>Self-serve workspace signups by source</p></div></header>
          <div class="zn-bar-list">
            ${CHANNELS.map((c) => `<div class="zn-bar-row">
              <div class="zn-bar-meta"><strong>${c.name}</strong><span>${c.conv} · <b>${c.share}%</b></span></div>
              <div class="zn-bar-track"><i style="width:${c.share}%"></i></div>
            </div>`).join("")}
          </div>
        </section>
      </div>`;

    document.getElementById("zn-jump-orders").addEventListener("click", onJumpOrders);

    const chartBox = document.getElementById("zn-rev-chart");
    const revTitle = document.getElementById("zn-rev-title");

    const drawChart = () => {
      const series = mode === "MRR" ? MRR_SERIES : ARR_SERIES;
      revTitle.textContent = mode === "MRR" ? "Monthly Recurring Revenue (MRR)" : "Annualized Run Rate (ARR)";
      const w = 720;
      const h = 216;
      const minV = Math.min(...series) * 0.85;
      const maxV = Math.max(...series) * 1.08;
      const pts = series.map((v, i) => [(i * w) / (series.length - 1), h - ((v - minV) / (maxV - minV)) * (h - 24) - 10]);
      const d = smoothPath(pts);

      chartBox.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="${mode} 12-month trend">
          <defs>
            <linearGradient id="zn-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="var(--zn-fg)" stop-opacity="0.14"></stop>
              <stop offset="100%" stop-color="var(--zn-fg)" stop-opacity="0.01"></stop>
            </linearGradient>
          </defs>
          ${[0, 1, 2, 3].map((i) => `<line class="zn-chart-grid" x1="0" x2="${w}" y1="${(h * i) / 3}" y2="${(h * i) / 3}"></line>`).join("")}
          <path d="${d} L ${w} ${h} H 0 Z" fill="url(#zn-area)"></path>
          <path class="zn-chart-line" d="${d}"></path>
          <g data-zn-cur hidden>
            <line data-zn-cl x1="0" x2="0" y1="0" y2="${h}" stroke="var(--zn-border-strong)" stroke-dasharray="3 3"></line>
            <circle data-zn-cd cx="0" cy="0" r="4.5" fill="var(--zn-fg)"></circle>
          </g>
        </svg>
        <div class="zn-chart-zones">
          ${MONTHS.map((m, i) => `<button type="button" data-mi="${i}" aria-label="${m} 2026: $${series[i]}k ${mode}"></button>`).join("")}
        </div>
        <div class="zn-chart-tip" data-zn-tip hidden></div>`;

      const cur = chartBox.querySelector("[data-zn-cur]");
      const cl = chartBox.querySelector("[data-zn-cl]");
      const cd = chartBox.querySelector("[data-zn-cd]");
      const tip = chartBox.querySelector("[data-zn-tip]");

      const focusIdx = (idx) => {
        if (idx === null) { cur.hidden = true; tip.hidden = true; return; }
        const [x, y] = pts[idx];
        cl.setAttribute("x1", x);
        cl.setAttribute("x2", x);
        cd.setAttribute("cx", x);
        cd.setAttribute("cy", y);
        cur.hidden = false;
        tip.style.setProperty("--tx", `${(idx / (MONTHS.length - 1)) * 100}%`);
        tip.textContent = `${MONTHS[idx]} 2026 · $${series[idx]}K ${mode}`;
        tip.hidden = false;
      };

      chartBox.querySelectorAll("[data-mi]").forEach((btn) => {
        const i = Number(btn.dataset.mi);
        btn.addEventListener("mouseenter", () => focusIdx(i));
        btn.addEventListener("focus", () => focusIdx(i));
        btn.addEventListener("click", () => focusIdx(i));
      });
      chartBox.addEventListener("mouseleave", () => focusIdx(null));
    };

    root.querySelectorAll("[data-rev-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.revMode;
        root.querySelectorAll("[data-rev-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.revMode === mode)));
        drawChart();
      });
    });

    drawChart();
  };

  return { renderSaasView };
})();
