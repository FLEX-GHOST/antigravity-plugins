window.ATLAS_CHARTS = (() => {
  const { formatters } = window.ATLAS_DATA;

  const legendMarkup = (entries) =>
    `<div class="gd-legend">${entries.map((e) => `<span><i data-tone="${e.tone}" aria-hidden="true"></i>${e.label}</span>`).join("")}</div>`;

  const renderStackChart = (container, { items, labels, tones, format, title }) => {
    const maxVal = Math.max(1, ...items.map((x) => x.lower + x.upper)) * 1.12;
    container.innerHTML = `
      <figure class="gd-stack" aria-label="${title}">
        <div class="gd-stack-meta">
          ${legendMarkup([{ label: labels[0], tone: tones[0] }, { label: labels[1], tone: tones[1] }])}
          <span class="gd-chart-readout" data-stack-readout>Hover or select a day</span>
        </div>
        <div class="gd-stack-plot" style="--gd-series-count:${items.length}">
          ${items.map((item, idx) => {
            const pct = ((item.lower + item.upper) / maxVal) * 100;
            return `<button type="button" class="gd-stack-column" data-idx="${idx}" aria-pressed="false" aria-label="${item.label}: ${format(item.lower)} ${labels[0]}, ${format(item.upper)} ${labels[1]}">
              <span class="gd-stack-track" aria-hidden="true">
                <span class="gd-stack-bar" style="height:${pct.toFixed(1)}%">
                  <i data-tone="${tones[1]}" style="flex-grow:${item.upper}"></i>
                  <i data-tone="${tones[0]}" style="flex-grow:${item.lower}"></i>
                </span>
              </span>
              <span class="gd-stack-label" aria-hidden="true">${item.label}</span>
            </button>`;
          }).join("")}
        </div>
      </figure>`;

    const readout = container.querySelector("[data-stack-readout]");
    const cols = Array.from(container.querySelectorAll(".gd-stack-column"));
    const activate = (idx) => {
      cols.forEach((btn, i) => btn.setAttribute("aria-pressed", String(i === idx)));
      if (idx === null) {
        readout.textContent = "Hover or select a day";
        return;
      }
      const it = items[idx];
      readout.textContent = `${it.label} · ${format(it.lower + it.upper)} (${format(it.lower)} / ${format(it.upper)})`;
    };

    cols.forEach((btn, idx) => {
      btn.addEventListener("mouseenter", () => activate(idx));
      btn.addEventListener("focus", () => activate(idx));
      btn.addEventListener("click", () => activate(idx));
    });
    container.querySelector(".gd-stack-plot").addEventListener("mouseleave", () => activate(null));
  };

  const smoothCurve = (pts) =>
    pts.reduce((acc, [x, y], i) => {
      if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = pts[i - 1];
      const mx = ((x + px) / 2).toFixed(1);
      return `${acc} C ${mx} ${py.toFixed(1)}, ${mx} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
    }, "");

  const renderRevenueLineChart = (container, { labels, revenue, costs }) => {
    const w = 600;
    const h = 204;
    const maxY = Math.ceil((Math.max(...revenue, ...costs) * 1.15) / 2.5) * 2.5;
    const toPts = (arr) => arr.map((v, i) => [(i * w) / Math.max(1, arr.length - 1), h - (v / maxY) * h]);
    const revPts = toPts(revenue);
    const costPts = toPts(costs);
    const revPath = smoothCurve(revPts);
    const costPath = smoothCurve(costPts);
    const ticks = [maxY, maxY * 0.75, maxY * 0.5, maxY * 0.25, 0];

    container.innerHTML = `
      <figure class="gd-revenue-chart" aria-label="Revenue and operating costs by date">
        <div class="gd-revenue-main">
          <div class="gd-chart-y" aria-hidden="true">
            ${ticks.map((t) => `<span>${t === 0 ? "0" : `$${Number(t.toFixed(1))}k`}</span>`).join("")}
          </div>
          <div class="gd-line-plot">
            <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="atlas-rev-grad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stop-color="var(--gd-coral)" stop-opacity="0.28"></stop>
                  <stop offset="100%" stop-color="var(--gd-coral)" stop-opacity="0.02"></stop>
                </linearGradient>
              </defs>
              ${ticks.map((_, i) => `<line class="gd-grid-line" x1="0" x2="${w}" y1="${(h * i) / 4}" y2="${(h * i) / 4}"></line>`).join("")}
              <path d="${revPath} L ${w} ${h} H 0 Z" fill="url(#atlas-rev-grad)"></path>
              <path class="gd-chart-path" data-tone="coral" d="${revPath}"></path>
              <path class="gd-chart-path" data-tone="ink" d="${costPath}"></path>
              <g data-cursor-group hidden>
                <line class="gd-line-cursor" data-cursor-line x1="0" x2="0" y1="0" y2="${h}"></line>
                <circle data-dot-rev cx="0" cy="0" r="4.5" fill="var(--gd-coral)"></circle>
                <circle data-dot-cost cx="0" cy="0" r="4.5" fill="var(--gd-graph-ink)"></circle>
              </g>
            </svg>
            <div class="gd-chart-zones">
              ${labels.map((lb, i) => `<button type="button" data-pt="${i}" aria-label="${lb}: Revenue ${formatters.usd(revenue[i] * 1000)}, Costs ${formatters.usd(costs[i] * 1000)}"></button>`).join("")}
            </div>
            <div class="gd-line-tooltip" data-line-tip hidden></div>
          </div>
        </div>
        <div class="gd-chart-axis" aria-hidden="true">${labels.map((lb) => `<span>${lb}</span>`).join("")}</div>
      </figure>`;

    const cursorGroup = container.querySelector("[data-cursor-group]");
    const cursorLine = container.querySelector("[data-cursor-line]");
    const dotRev = container.querySelector("[data-dot-rev]");
    const dotCost = container.querySelector("[data-dot-cost]");
    const tip = container.querySelector("[data-line-tip]");

    const showPoint = (idx) => {
      if (idx === null) {
        cursorGroup.hidden = true;
        tip.hidden = true;
        return;
      }
      const [rx, ry] = revPts[idx];
      const [, cy] = costPts[idx];
      cursorLine.setAttribute("x1", rx);
      cursorLine.setAttribute("x2", rx);
      dotRev.setAttribute("cx", rx);
      dotRev.setAttribute("cy", ry);
      dotCost.setAttribute("cx", rx);
      dotCost.setAttribute("cy", cy);
      cursorGroup.hidden = false;
      tip.style.setProperty("--gd-tooltip-x", `${(idx / Math.max(1, labels.length - 1)) * 100}%`);
      tip.innerHTML = `<strong>${labels[idx]}</strong><span>Revenue <b>${formatters.usd(revenue[idx] * 1000)}</b></span><span>Costs <b>${formatters.usd(costs[idx] * 1000)}</b></span>`;
      tip.hidden = false;
    };

    container.querySelectorAll("[data-pt]").forEach((btn) => {
      const idx = Number(btn.dataset.pt);
      btn.addEventListener("mouseenter", () => showPoint(idx));
      btn.addEventListener("focus", () => showPoint(idx));
      btn.addEventListener("click", () => showPoint(idx));
    });
    container.querySelector(".gd-line-plot").addEventListener("mouseleave", () => showPoint(null));
  };

  const renderDeviceDonut = (container, { mix, visitors }) => {
    const names = ["Desktop", "Mobile", "Tablet"];
    const tones = ["coral", "ink", "teal"];
    let offset = 0;
    const circles = mix.map((val, i) => {
      const dash = `${Math.max(0, val - 1.2)} 100`;
      const curOffset = -offset;
      offset += val;
      return `<circle cx="62" cy="62" r="47" pathLength="100" fill="none" stroke-width="14" data-tone="${tones[i]}" data-seg="${i}" class="gd-device-segment" stroke-dasharray="${dash}" stroke-dashoffset="${curOffset}"></circle>`;
    }).join("");

    container.innerHTML = `
      <div class="gd-device" aria-label="Visitors by device">
        <div class="gd-device-ring">
          <svg viewBox="0 0 124 124" aria-hidden="true">
            <circle cx="62" cy="62" r="47" fill="none" stroke="var(--gd-track)" stroke-width="14"></circle>
            <g transform="rotate(-90 62 62)">${circles}</g>
          </svg>
          <div class="gd-device-total">
            <strong data-donut-val>${formatters.number(visitors)}</strong>
            <span data-donut-lbl>Visitors</span>
          </div>
        </div>
        <div class="gd-device-list">
          ${mix.map((val, i) => `<button type="button" data-dev="${i}" aria-pressed="false" aria-label="${names[i]} ${val}%">
            <span><i data-tone="${tones[i]}" aria-hidden="true"></i>${names[i]}</span>
            <span class="gd-mix-track" aria-hidden="true"><i class="gd-fill" data-tone="${tones[i]}" style="width:${val}%"></i></span>
            <strong>${val}%</strong>
          </button>`).join("")}
        </div>
      </div>`;

    let selected = null;
    const valEl = container.querySelector("[data-donut-val]");
    const lblEl = container.querySelector("[data-donut-lbl]");
    const segs = Array.from(container.querySelectorAll("[data-seg]"));
    const btns = Array.from(container.querySelectorAll("[data-dev]"));

    btns.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        selected = selected === idx ? null : idx;
        btns.forEach((b, i) => b.setAttribute("aria-pressed", String(selected === i)));
        segs.forEach((s, i) => s.setAttribute("data-muted", String(selected !== null && selected !== i)));
        valEl.textContent = selected === null ? formatters.number(visitors) : formatters.number((visitors * mix[selected]) / 100);
        lblEl.textContent = selected === null ? "Visitors" : names[selected];
      });
    });
  };

  return { legendMarkup, renderStackChart, renderRevenueLineChart, renderDeviceDonut };
})();
