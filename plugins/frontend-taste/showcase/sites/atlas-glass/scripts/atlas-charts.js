window.ATLAS_CHARTS = (() => {
  const { formatters } = window.ATLAS_DATA;

  const legendHtml = (entries) =>
    `<div class="gd-legend">${entries.map((e) => `<span><i data-tone="${e.tone}" aria-hidden="true"></i>${e.label}</span>`).join("")}</div>`;

  const renderStackChart = (el, { items, labels, tones, format, title }) => {
    const maxV = Math.max(1, ...items.map((x) => x.lower + x.upper)) * 1.12;
    el.innerHTML = `<figure class="gd-stack" aria-label="${title}">
      <div class="gd-stack-meta">${legendHtml([{ label: labels[0], tone: tones[0] }, { label: labels[1], tone: tones[1] }])}<span class="gd-chart-readout" data-sr>—</span></div>
      <div class="gd-stack-plot" style="--gd-series-count:${items.length}">
        ${items.map((it, i) => `<button type="button" class="gd-stack-column" data-i="${i}" aria-pressed="false" aria-label="${it.label}: ${format(it.lower + it.upper)}">
          <span class="gd-stack-track" aria-hidden="true"><span class="gd-stack-bar" style="height:${(((it.lower + it.upper) / maxV) * 100).toFixed(1)}%"><i data-tone="${tones[1]}" style="flex-grow:${it.upper}"></i><i data-tone="${tones[0]}" style="flex-grow:${it.lower}"></i></span></span>
          <span class="gd-stack-label">${it.label}</span>
        </button>`).join("")}
      </div></figure>`;
    const sr = el.querySelector("[data-sr]");
    const cols = Array.from(el.querySelectorAll(".gd-stack-column"));
    const set = (idx) => {
      cols.forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
      sr.textContent = idx === null ? "—" : `${items[idx].label} · ${format(items[idx].lower + items[idx].upper)}`;
    };
    cols.forEach((b, i) => {
      b.addEventListener("mouseenter", () => set(i));
      b.addEventListener("focus", () => set(i));
      b.addEventListener("click", () => set(i));
    });
    el.querySelector(".gd-stack-plot").addEventListener("mouseleave", () => set(null));
  };

  const smooth = (pts) =>
    pts.reduce((a, [x, y], i) => {
      if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = pts[i - 1];
      const mx = ((x + px) / 2).toFixed(1);
      return `${a} C ${mx} ${py.toFixed(1)}, ${mx} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
    }, "");

  const renderLineChart = (el, { labels, primary, secondary, primaryLabel, secondaryLabel }) => {
    const w = 600;
    const h = 200;
    const maxY = Math.ceil((Math.max(...primary, ...secondary) * 1.15) / 2.5) * 2.5;
    const mapPts = (arr) => arr.map((v, i) => [(i * w) / Math.max(1, arr.length - 1), h - (v / maxY) * h]);
    const p1 = mapPts(primary);
    const p2 = mapPts(secondary);
    const d1 = smooth(p1);
    const d2 = smooth(p2);
    const ticks = [maxY, maxY * 0.75, maxY * 0.5, maxY * 0.25, 0];
    const gridSvg = ticks.map((_, i) => `<line class="gd-grid-line" x1="0" x2="${w}" y1="${(h * i) / 4}" y2="${(h * i) / 4}"></line>`).join("");
    const tipDir = document.documentElement.dir || "ltr";

    el.innerHTML = `<div class="gd-line-wrap"><div class="gd-line-main">
      <div class="gd-chart-y" aria-hidden="true">${ticks.map((t) => `<span>${t === 0 ? "0" : `$${Number(t.toFixed(1))}k`}</span>`).join("")}</div>
      <div class="gd-line-plot">
        <svg class="gd-line-layer" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${gridSvg}</svg>
        <svg class="gd-line-layer" data-line-reveal="0" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="atlas-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="var(--gd-coral)" stop-opacity="0.28"></stop><stop offset="100%" stop-color="var(--gd-coral)" stop-opacity="0.02"></stop></linearGradient></defs>
          <path data-area-fill d="${d1} L ${w} ${h} H 0 Z" fill="url(#atlas-area)"></path>
          <path class="gd-chart-path" data-tone="coral" d="${d1}"></path>
        </svg>
        <svg class="gd-line-layer" data-line-reveal="1" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
          <path class="gd-chart-path" data-tone="ink" d="${d2}"></path>
        </svg>
        <svg class="gd-line-layer" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
          <g data-cur hidden><line data-cl x1="0" x2="0" y1="0" y2="${h}" stroke="var(--gd-muted)" stroke-dasharray="3 3"></line><circle data-c1 cx="0" cy="0" r="4.5" fill="var(--gd-coral)"></circle><circle data-c2 cx="0" cy="0" r="4" fill="var(--gd-graph-ink)"></circle></g>
        </svg>
        <div class="gd-chart-zones">${labels.map((lb, i) => `<button type="button" data-i="${i}" aria-label="${lb}"></button>`).join("")}</div>
        <div class="gd-line-tooltip" data-tip dir="${tipDir}" hidden></div>
      </div></div><div class="gd-chart-axis" aria-hidden="true">${labels.map((lb) => `<span>${lb}</span>`).join("")}</div></div>`;

    const cur = el.querySelector("[data-cur]");
    const cl = el.querySelector("[data-cl]");
    const c1 = el.querySelector("[data-c1]");
    const c2 = el.querySelector("[data-c2]");
    const tip = el.querySelector("[data-tip]");
    const show = (i) => {
      if (i === null) { cur.hidden = true; tip.hidden = true; return; }
      cl.setAttribute("x1", p1[i][0]);
      cl.setAttribute("x2", p1[i][0]);
      c1.setAttribute("cx", p1[i][0]);
      c1.setAttribute("cy", p1[i][1]);
      c2.setAttribute("cx", p2[i][0]);
      c2.setAttribute("cy", p2[i][1]);
      cur.hidden = false;
      tip.style.setProperty("--gd-tooltip-x", `${(i / Math.max(1, labels.length - 1)) * 100}%`);
      tip.innerHTML = `<strong>${labels[i]}</strong><span>${primaryLabel}: <b class="gd-num">${formatters.usd(primary[i] * 1000)}</b></span><span>${secondaryLabel}: <b class="gd-num">${formatters.usd(secondary[i] * 1000)}</b></span>`;
      tip.hidden = false;
    };
    el.querySelectorAll("[data-i]").forEach((b) => {
      const i = Number(b.dataset.i);
      b.addEventListener("mouseenter", () => show(i));
      b.addEventListener("focus", () => show(i));
      b.addEventListener("click", () => show(i));
    });
    el.querySelector(".gd-line-plot").addEventListener("mouseleave", () => show(null));
  };

  const renderDeviceDonut = (el, { mix, visitors, labels, totalLabel }) => {
    const tones = ["coral", "ink", "teal"];
    let off = 0;
    const segs = mix.map((v, i) => {
      const d = `${Math.max(0, v - 1.2)} 100`;
      const cur = -off;
      off += v;
      return `<circle cx="62" cy="62" r="47" pathLength="100" fill="none" stroke-width="14" data-tone="${tones[i]}" data-s="${i}" class="gd-device-segment" stroke-dasharray="${d}" stroke-dashoffset="${cur}"></circle>`;
    }).join("");
    el.innerHTML = `<div class="gd-device"><div class="gd-device-ring"><svg viewBox="0 0 124 124" aria-hidden="true"><circle cx="62" cy="62" r="47" fill="none" stroke="var(--gd-track)" stroke-width="14"></circle><g transform="rotate(-90 62 62)">${segs}</g></svg><div class="gd-device-total"><strong data-dv data-count="${visitors}" data-format="number">${formatters.number(visitors)}</strong><span data-dl>${totalLabel}</span></div></div>
      <div class="gd-device-list">${mix.map((v, i) => `<button type="button" data-d="${i}" aria-pressed="false"><span><i data-tone="${tones[i]}"></i>${labels[i]}</span><span class="gd-mix-track"><i class="gd-fill" data-tone="${tones[i]}" style="width:${v}%"></i></span><strong>${v}%</strong></button>`).join("")}</div></div>`;
    let sel = null;
    const dv = el.querySelector("[data-dv]");
    const dl = el.querySelector("[data-dl]");
    const btns = Array.from(el.querySelectorAll("[data-d]"));
    const circles = Array.from(el.querySelectorAll("[data-s]"));
    btns.forEach((b, i) => b.addEventListener("click", () => {
      sel = sel === i ? null : i;
      btns.forEach((x, k) => x.setAttribute("aria-pressed", String(sel === k)));
      circles.forEach((c, k) => c.setAttribute("data-muted", String(sel !== null && sel !== k)));
      dv.textContent = sel === null ? formatters.number(visitors) : formatters.number((visitors * mix[sel]) / 100);
      dl.textContent = sel === null ? totalLabel : labels[sel];
    }));
  };

  const renderRadarChart = (el, items, lang) => {
    const cx = 118;
    const cy = 110;
    const r = 74;
    const n = items.length;
    const pt = (idx, scale) => {
      const ang = (Math.PI * 2 * idx) / n - Math.PI / 2;
      return [cx + Math.cos(ang) * r * scale, cy + Math.sin(ang) * r * scale];
    };
    const rings = [0.33, 0.66, 1].map((s) => `<polygon points="${items.map((_, i) => pt(i, s).join(",")).join(" ")}" fill="none" stroke="var(--gd-hairline)" stroke-width="1"></polygon>`).join("");
    const poly = items.map((it, i) => pt(i, it.val / 100).join(",")).join(" ");
    const labels = items.map((it, i) => {
      const [lx, ly] = pt(i, 1.24);
      return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="var(--gd-muted)" font-size="10.5" font-weight="600">${lang === "ar" ? it.ar : it.en}</text>`;
    }).join("");
    el.innerHTML = `<div class="gd-radar-wrap"><svg class="gd-radar-svg" viewBox="-16 0 268 220" aria-label="Performance radar">${rings}<g data-radar-poly><polygon points="${poly}" fill="var(--gd-teal)" fill-opacity="0.26" stroke="var(--gd-teal)" stroke-width="2"></polygon>${items.map((it, i) => { const [x, y] = pt(i, it.val / 100); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="var(--gd-teal-deep)"></circle>`; }).join("")}</g>${labels}</svg><div class="gd-legend">${items.slice(0, 3).map((it) => `<span><i data-tone="teal"></i>${lang === "ar" ? it.ar : it.en}: <b>${it.val}</b></span>`).join("")}</div></div>`;
  };

  const renderSankeyFlow = (el, lang) => {
    const ar = lang === "ar";
    const cols = [
      [{ y: 20, h: 66, t: ar ? "بحث عضوي 44%" : "Organic 44%" }, { y: 102, h: 48, t: ar ? "مباشر 31%" : "Direct 31%" }, { y: 166, h: 42, t: ar ? "إحالات 25%" : "Referral 25%" }],
      [{ y: 24, h: 86, t: ar ? "صفحة المنتج" : "Product Docs" }, { y: 128, h: 76, t: ar ? "التسعير" : "Pricing Flow" }],
      [{ y: 20, h: 76, t: ar ? "مؤسسات 52%" : "Enterprise 52%" }, { y: 112, h: 56, t: ar ? "فرق 34%" : "Team Pro 34%" }, { y: 182, h: 28, t: ar ? "تجريبي 14%" : "Trial 14%" }]
    ];
    const xs = [16, 232, 448];
    const paths = [
      [0, 52, 1, 56, 26, "var(--gd-teal)"], [0, 74, 1, 148, 14, "var(--gd-coral)"],
      [1, 126, 1, 86, 18, "var(--gd-teal)"], [1, 138, 1, 168, 16, "var(--gd-blue)"],
      [2, 186, 1, 188, 22, "var(--gd-coral)"],
      [3, 56, 2, 54, 32, "var(--gd-teal)"], [3, 88, 2, 132, 22, "var(--gd-blue)"],
      [4, 152, 2, 76, 20, "var(--gd-teal)"], [4, 174, 2, 148, 18, "var(--gd-coral)"], [4, 194, 2, 196, 12, "var(--gd-ochre)"]
    ];
    const rib = (x1, y1, x2, y2, w, c) => `<path class="gd-sankey-link" d="M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}" stroke="${c}" stroke-width="${w}"></path>`;
    const svgRibs = paths.map(([s, y1, d, y2, w, c]) => rib(s < 3 ? xs[0] + 10 : xs[1] + 10, y1, s < 3 ? xs[1] : xs[2], y2, w, c)).join("");
    const svgNodes = cols.map((col, ci) => col.map((nd) => `<rect class="gd-sankey-node" x="${xs[ci]}" y="${nd.y}" width="10" height="${nd.h}"></rect><text class="gd-sankey-lbl" x="${ci === 2 ? xs[ci] - 8 : xs[ci] + 16}" y="${nd.y + nd.h / 2 + 4}" text-anchor="${ci === 2 ? "end" : "start"}">${nd.t}</text>`).join("")).join("");
    el.innerHTML = `<svg class="gd-sankey-svg" viewBox="0 0 560 228" aria-label="Acquisition flow Sankey">${svgRibs}${svgNodes}</svg>`;
  };

  let globeCleanup = null;
  const stopGlobe = () => { if (globeCleanup) { globeCleanup(); globeCleanup = null; } };
  const renderInteractiveGlobe = (el, regions, lang) => {
    stopGlobe();
    let rot = -0.65;
    let activeId = regions[0].id;
    let dragging = false;
    let inView = true;
    let lastX = 0;

    el.innerHTML = `<div class="gd-globe-stage" data-gs><canvas class="gd-globe-canvas" width="256" height="256"></canvas><div class="gd-globe-pins">${regions.map((r) => `<button type="button" class="gd-globe-pin-btn" data-rid="${r.id}" aria-pressed="${r.id === activeId}"><span>${lang === "ar" ? r.ar : r.en}</span><b>${r.growth}</b></button>`).join("")}</div></div>`;
    const canvas = el.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const stage = el.querySelector("[data-gs]");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; }, { threshold: 0.05 });
    io.observe(stage);

    const draw = () => {
      const dark = document.documentElement.dataset.theme === "dark";
      ctx.clearRect(0, 0, 256, 256);
      ctx.beginPath();
      ctx.arc(128, 128, 104, 0, Math.PI * 2);
      ctx.fillStyle = dark ? "rgba(255,255,255,0.05)" : "rgba(18,52,56,0.06)";
      ctx.fill();
      ctx.strokeStyle = dark ? "rgba(255,255,255,0.22)" : "rgba(18,52,56,0.2)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let lat = -60; lat <= 60; lat += 20) {
        for (let lon = 0; lon < 360; lon += 18) {
          const la = (lat * Math.PI) / 180;
          const lo = (lon * Math.PI) / 180 + rot;
          const z = Math.cos(la) * Math.cos(lo);
          if (z <= 0) continue;
          const x = 128 + Math.cos(la) * Math.sin(lo) * 98;
          const y = 128 - Math.sin(la) * 98;
          ctx.fillStyle = dark ? `rgba(170,225,215,${(0.16 + z * 0.45).toFixed(2)})` : `rgba(26,74,72,${(0.14 + z * 0.42).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.4 + z * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      regions.forEach((rg) => {
        const la = (rg.lat * Math.PI) / 180;
        const lo = (rg.lon * Math.PI) / 180 + rot;
        const z = Math.cos(la) * Math.cos(lo);
        if (z <= -0.05) return;
        const x = 128 + Math.cos(la) * Math.sin(lo) * 98;
        const y = 128 - Math.sin(la) * 98;
        const hot = rg.id === activeId;
        ctx.beginPath();
        ctx.arc(x, y, hot ? 7.5 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = hot ? "#e8784e" : "#2f9c8c";
        ctx.fill();
      });
    };

    let rafId = 0;
    const tick = () => {
      if (!document.hidden && inView && !dragging && !reduced) { rot += 0.004; draw(); }
      rafId = requestAnimationFrame(tick);
    };
    draw();
    if (!reduced) rafId = requestAnimationFrame(tick);

    stage.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; dragging = true; lastX = e.clientX; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointermove", (e) => { if (!dragging) return; rot += (e.clientX - lastX) * 0.01; lastX = e.clientX; draw(); });
    stage.addEventListener("pointerup", () => { dragging = false; });
    el.querySelectorAll("[data-rid]").forEach((b) => b.addEventListener("click", () => {
      activeId = b.dataset.rid;
      const rg = regions.find((x) => x.id === activeId);
      if (rg) rot = -(rg.lon * Math.PI) / 180;
      el.querySelectorAll("[data-rid]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.rid === activeId)));
      draw();
    }));
    globeCleanup = () => { cancelAnimationFrame(rafId); io.disconnect(); };
  };

  return { legendHtml, renderStackChart, renderLineChart, renderDeviceDonut, renderRadarChart, renderSankeyFlow, renderInteractiveGlobe, stopGlobe };
})();
