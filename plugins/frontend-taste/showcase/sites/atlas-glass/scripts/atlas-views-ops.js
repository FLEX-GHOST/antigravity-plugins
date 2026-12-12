window.ATLAS_VIEWS_OPS = (() => {
  const { iconSvg, COHORTS, AGENDA } = window.ATLAS_DATA;
  const { metricCard } = window.ATLAS_VIEWS_CORE;

  const renderRetention = (root, { t, lang }) => {
    const ar = lang === "ar";
    const months = ar ? ["ش0", "ش1", "ش2", "ش3", "ش4", "ش5"] : ["M0", "M1", "M2", "M3", "M4", "M5"];
    root.innerHTML = `<div class="gd-stack-v">
      <div class="gd-metric-grid">
        ${metricCard({ title: t.labels.ndr, icon: "chartLine", value: 118.4, format: "percent", change: "+4.2%", detail: t.vsPrior, tone: "teal" })}
        ${metricCard({ title: t.labels.grr, icon: "shield", value: 94.1, format: "percent", change: "+0.9%", detail: t.vsPrior })}
        ${metricCard({ title: t.labels.avgLife, icon: "clock", value: 28, detail: t.labels.monthsUnit })}
        ${metricCard({ title: t.labels.expansion, icon: "dollar", value: 19400, format: "compact", change: "+14.8%", detail: t.thisMonth })}
      </div>
      <section class="gd-panel">
        <header class="gd-panel-head"><div><h2>${t.labels.cohortTitle}</h2><p>${t.labels.cohortSub}</p></div><span class="gd-chart-readout" data-cr>—</span></header>
        <div class="gd-cohort-grid" role="table" aria-label="${t.labels.cohortTitle}">
          <div></div>${months.map((m) => `<div class="gd-cohort-head">${m}</div>`).join("")}
          ${COHORTS.map((row, ri) => `<div class="gd-cohort-lbl">${ar ? row.monthAr : row.month}</div>` +
            row.vals.map((v, ci) => v
              ? `<button type="button" class="gd-cohort-cell" data-empty="false" data-strong="${v >= 88}" data-rc="${ri}-${ci}" data-tip="${ar ? row.monthAr : row.month} · ${months[ci]} · ${v}%" style="--cell-a:${Math.max(24, v - 6)}%">${v}%</button>`
              : `<div class="gd-cohort-cell" data-empty="true" data-rc="${ri}-${ci}">—</div>`).join("")
          ).join("")}
        </div>
      </section>
    </div>`;
    const cr = root.querySelector("[data-cr]");
    root.querySelectorAll('.gd-cohort-cell[data-empty="false"]').forEach((b) => {
      const show = () => { cr.textContent = b.dataset.tip; };
      b.addEventListener("mouseenter", show);
      b.addEventListener("focus", show);
      b.addEventListener("click", show);
    });
    root.querySelector(".gd-cohort-grid").addEventListener("mouseleave", () => { cr.textContent = "—"; });
  };

  const renderOperations = (root, { work, laneFilter, onLaneChange, onInspect, t, lang }) => {
    const LANE_KEYS = ["review", "scheduled", "running", "exceptions"];
    const laneIcons = { review: "alert", scheduled: "clock", running: "activity", exceptions: "shield" };
    const visible = laneFilter === "all" ? LANE_KEYS : [laneFilter];
    const pending = work.filter((w) => w.status === "review").length;
    const tools = new Set(work.map((w) => w.tool)).size;

    root.innerHTML = `<div class="gd-stack-v">
      <div class="gd-metric-grid">
        ${metricCard({ title: t.labels.totalRev, icon: "dollar", value: 126100, format: "compact", detail: t.periods["90d"], tone: "teal" })}
        ${metricCard({ title: t.views.operations.short, icon: "layers", value: work.length, detail: t.lanes.running })}
        ${metricCard({ title: t.lanes.review, icon: "alert", value: pending, detail: t.labels.owner, tone: pending > 0 ? "coral" : "" })}
        ${metricCard({ title: t.labels.system, icon: "shield", value: tools, detail: t.labels.connected })}
      </div>
      <section class="gd-panel">
        <header class="gd-panel-head">
          <div><h2>${t.views.operations.label}</h2><p>${t.views.operations.desc}</p></div>
          <label class="gd-filter"><span class="gd-ico">${iconSvg("sliders")}</span>
            <select data-lf aria-label="${t.labels.allLanes}">
              <option value="all">${t.labels.allLanes}</option>
              ${LANE_KEYS.map((k) => `<option value="${k}" ${k === laneFilter ? "selected" : ""}>${t.lanes[k]}</option>`).join("")}
            </select>
          </label>
        </header>
        <div class="gd-lanes" data-filtered="${laneFilter !== "all"}">
          ${visible.map((lk) => {
            const items = work.filter((w) => w.status === lk);
            return `<section class="gd-lane" aria-label="${t.lanes[lk]}">
              <header><span class="gd-ico">${iconSvg(laneIcons[lk])}</span><h3>${t.lanes[lk]}</h3><span>${items.length}</span></header>
              ${items.map((w) => `<button type="button" class="gd-work-item" data-wid="${w.id}">
                <span class="gd-work-titlerow"><strong>${lang === "ar" ? w.nameAr : w.name}</strong><span class="gd-ico gd-ico-flip">${iconSvg("chevronRight")}</span></span>
                <span class="gd-work-detail">${lang === "ar" ? w.descAr : w.desc}</span>
                <span class="gd-work-meta"><span>${w.tool}</span><span>${w.time}</span></span>
              </button>`).join("")}
              ${items.length === 0 ? `<p class="gd-empty">${t.labels.queueClear}</p>` : ""}
            </section>`;
          }).join("")}
        </div>
      </section>
    </div>`;

    root.querySelector("[data-lf]").addEventListener("change", (e) => onLaneChange(e.target.value));
    root.querySelectorAll("[data-wid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hit = work.find((w) => w.id === btn.dataset.wid);
        if (hit) onInspect(hit, btn);
      });
    });
  };

  const renderCalendar = (root, { t, lang }) => {
    let selectedDay = 12;
    const dows = lang === "ar" ? ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const eventDays = new Set(AGENDA.map((a) => a.day));
    const days = Array.from({ length: 35 }, (_, i) => i - 1);

    root.innerHTML = `<div class="gd-split-wide">
      <section class="gd-panel">
        <header class="gd-panel-head"><div><h2>${lang === "ar" ? "ديسمبر 2026" : "December 2026"}</h2><p>${t.views.calendar.desc}</p></div></header>
        <div class="gd-cal-grid" id="atlas-cal-grid"></div>
      </section>
      <section class="gd-panel">
        <header class="gd-panel-head"><div><h2 id="atlas-ag-head">${t.labels.scheduleTitle}</h2></div></header>
        <div class="gd-agenda" id="atlas-agenda-list"></div>
      </section>
    </div>`;

    const grid = document.getElementById("atlas-cal-grid");
    const list = document.getElementById("atlas-agenda-list");
    const head = document.getElementById("atlas-ag-head");

    const draw = () => {
      grid.innerHTML = dows.map((d) => `<div class="gd-cal-dow">${d}</div>`).join("") +
        days.map((d) => {
          const valid = d >= 1 && d <= 31;
          const num = valid ? d : (d < 1 ? 30 + d : d - 31);
          return `<button type="button" class="gd-cal-day" data-day="${valid ? d : 0}" data-muted="${!valid}" aria-pressed="${valid && d === selectedDay}">${num}${valid && eventDays.has(d) ? '<i class="gd-cal-dot" aria-hidden="true"></i>' : ""}</button>`;
        }).join("");

      grid.querySelectorAll("[data-day]").forEach((b) => {
        const d = Number(b.dataset.day);
        if (d > 0) b.addEventListener("click", () => { selectedDay = d; draw(); });
      });

      const items = AGENDA.filter((a) => a.day === selectedDay);
      head.textContent = `${t.labels.scheduleTitle} · ${lang === "ar" ? `${selectedDay} ديسمبر` : `Dec ${selectedDay}`}`;
      list.innerHTML = items.length
        ? items.map((a) => `<div class="gd-agenda-item" data-now="${a.now}">
            <strong class="gd-num">${a.time}</strong>
            <div><strong>${lang === "ar" ? a.titleAr : a.title}</strong><small>${lang === "ar" ? a.calAr : a.cal}</small></div>
            ${a.now ? `<span class="gd-status" data-state="teal"><i aria-hidden="true"></i>${t.labels.nextTag}</span>` : ""}
          </div>`).join("")
        : `<p class="gd-empty">${t.labels.queueClear}</p>`;
    };

    draw();
  };

  return { renderRetention, renderOperations, renderCalendar };
})();
