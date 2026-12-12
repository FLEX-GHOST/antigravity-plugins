window.ATLAS_VIEWS_STUDIO = (() => {
  const { iconSvg, WORKFLOW_NODES, SCENES } = window.ATLAS_DATA;
  const { badgeHtml } = window.ATLAS_VIEWS_CORE;

  const renderInbox = (root, { work, onApprove, onSnooze, t, lang }) => {
    const queue = work.filter((w) => w.status === "review" || w.status === "exceptions");
    const done = work.filter((w) => w.status === "scheduled" || w.status === "running");

    root.innerHTML = `<div class="gd-split-wide">
      <section class="gd-panel">
        <header class="gd-panel-head"><div><h2>${t.views.inbox.label}</h2><p>${t.views.inbox.desc}</p></div><span class="gd-unit">${queue.length}</span></header>
        <div class="gd-inbox-list">
          ${queue.length ? queue.map((w) => `<article class="gd-inbox-card">
            <div class="gd-inbox-top"><strong>${lang === "ar" ? w.nameAr : w.name}</strong>${badgeHtml(w.status, lang)}</div>
            <p style="margin:0;font-size:0.8rem;color:var(--gd-muted);line-height:1.5;">${lang === "ar" ? w.descAr : w.desc}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <span style="font-size:0.74rem;color:var(--gd-muted);">${w.tool} · ${t.labels.confidence}: <b class="gd-num">${w.conf}</b></span>
              <div class="gd-inbox-actions">
                <button type="button" class="gd-primary" data-app="${w.id}"><span class="gd-ico">${iconSvg("check")}</span>${t.approveNow}</button>
                <button type="button" class="gd-secondary" data-snz="${w.id}">${t.labels.snooze}</button>
              </div>
            </div>
          </article>`).join("") : `<p class="gd-empty">${t.notifEmptyAll}</p>`}
        </div>
      </section>

      <section class="gd-panel">
        <header class="gd-panel-head"><div><h2>${t.lanes.scheduled} &amp; ${t.lanes.running}</h2></div></header>
        <div class="gd-inbox-list">
          ${done.map((w) => `<div class="gd-inbox-card">
            <div class="gd-inbox-top"><strong>${lang === "ar" ? w.nameAr : w.name}</strong>${badgeHtml(w.status, lang)}</div>
            <small style="color:var(--gd-muted);">${w.tool} · ${lang === "ar" ? w.ownerAr : w.owner} · ${w.time}</small>
          </div>`).join("")}
        </div>
      </section>
    </div>`;

    root.querySelectorAll("[data-app]").forEach((b) => b.addEventListener("click", () => onApprove(b.dataset.app)));
    root.querySelectorAll("[data-snz]").forEach((b) => b.addEventListener("click", () => onSnooze(b.dataset.snz)));
  };

  const renderWorkflows = (root, { t, lang, onToast }) => {
    const logs = [];
    root.innerHTML = `<div class="gd-stack-v">
      <section class="gd-panel">
        <header class="gd-panel-head">
          <div><h2>${t.views.workflows.label}</h2><p>${t.views.workflows.desc}</p></div>
          <button type="button" class="gd-primary" id="atlas-wf-run"><span class="gd-ico">${iconSvg("play")}</span>${t.labels.runFlow}</button>
        </header>
        <div class="gd-wf-stage" id="atlas-wf-stage">
          ${WORKFLOW_NODES.map((n) => `<article class="gd-wf-node" data-nid="${n.id}" data-running="false">
            <span class="gd-unit" style="justify-self:start;">${t.labels.stepPrefix} ${n.step}</span>
            <strong>${lang === "ar" ? n.ar : n.en}</strong>
            <small>${lang === "ar" ? n.descAr : n.descEn}</small>
          </article>`).join("")}
        </div>
      </section>
      <section class="gd-panel">
        <header class="gd-panel-head"><div><h2>${t.labels.runLog}</h2></div></header>
        <div id="atlas-wf-log" class="gd-inbox-list"><p class="gd-empty">${lang === "ar" ? "اضغط محاكاة تشغيل مباشر لتتبّع الخطوات." : "Press Simulate Live Run to trace each stage in real time."}</p></div>
      </section>
    </div>`;

    const runBtn = document.getElementById("atlas-wf-run");
    const logEl = document.getElementById("atlas-wf-log");
    let busy = false;
    runBtn.addEventListener("click", () => {
      if (busy) return;
      busy = true;
      const nodes = Array.from(root.querySelectorAll("[data-nid]"));
      nodes.forEach((n) => { n.dataset.running = "false"; });
      WORKFLOW_NODES.forEach((nd, i) => {
        setTimeout(() => {
          nodes.forEach((n, k) => { n.dataset.running = String(k === i); });
          const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          logs.unshift({ ts, step: nd.step, title: lang === "ar" ? nd.ar : nd.en });
          logEl.innerHTML = logs.slice(0, 6).map((l) => `<div class="gd-inbox-card" style="padding:9px 12px;"><div class="gd-inbox-top"><span><b>#${l.step}</b> · ${l.title}</span><span class="gd-num" style="font-size:0.74rem;color:var(--gd-muted);">${l.ts}</span></div></div>`).join("");
          if (i === WORKFLOW_NODES.length - 1) {
            setTimeout(() => {
              nodes.forEach((n) => { n.dataset.running = "false"; });
              busy = false;
              onToast(lang === "ar" ? "اكتمل تشغيل مسار الأتمتة بنجاح" : "Automation workflow trace complete");
            }, 420);
          }
        }, i * 420);
      });
    });
  };

  const renderGlassLab = (root, { glass, onGlassChange, onResetGlass, t, lang }) => {
    const tints = [
      { id: "neutral", en: "Crystal Neutral", ar: "كريستال محايد" },
      { id: "alpine", en: "Alpine Teal", ar: "أخضر الألب" },
      { id: "amber", en: "Warm Alabaster", ar: "مرمر دافئ" },
      { id: "cobalt", en: "Nordic Cobalt", ar: "كوبالت شمالي" }
    ];

    root.innerHTML = `<div class="gd-stack-v">
      <div class="gd-split-eq">
        <section class="gd-panel">
          <header class="gd-panel-head">
            <div><h2>${t.views.glasslab.label}</h2><p>${t.views.glasslab.desc}</p></div>
            <button type="button" class="gd-secondary" id="atlas-glass-reset">${t.labels.resetGlass}</button>
          </header>
          <div class="gd-lab-sliders">
            <label class="gd-slider-row"><span class="gd-slider-head"><span>${t.labels.frost}</span><b id="val-frost">${glass.frost}px</b></span><input type="range" id="sl-frost" min="0" max="20" step="1" value="${glass.frost}"></label>
            <label class="gd-slider-row"><span class="gd-slider-head"><span>${t.labels.opacity}</span><b id="val-alpha">${Math.round(glass.alpha * 100)}%</b></span><input type="range" id="sl-alpha" min="38" max="90" step="2" value="${Math.round(glass.alpha * 100)}"></label>
            <label class="gd-slider-row"><span class="gd-slider-head"><span>${t.labels.saturation}</span><b id="val-sat">${glass.sat.toFixed(2)}×</b></span><input type="range" id="sl-sat" min="100" max="175" step="5" value="${Math.round(glass.sat * 100)}"></label>
            <label class="gd-slider-row"><span class="gd-slider-head"><span>${t.labels.edge}</span><b id="val-edge">${Math.round(glass.edge * 100)}%</b></span><input type="range" id="sl-edge" min="20" max="100" step="5" value="${Math.round(glass.edge * 100)}"></label>
          </div>
        </section>

        <section class="gd-panel">
          <header class="gd-panel-head"><div><h2>${t.labels.tintTitle}</h2></div></header>
          <div class="gd-swatch-row">
            ${tints.map((tn) => `<button type="button" class="gd-tint-btn" data-tint="${tn.id}" aria-pressed="${glass.tint === tn.id}">${lang === "ar" ? tn.ar : tn.en}</button>`).join("")}
          </div>
          <header class="gd-panel-head" style="margin-top:18px;"><div><h2>${t.labels.sceneTitle}</h2></div></header>
          <div class="gd-scene-grid">
            ${SCENES.map((sc) => `<button type="button" class="gd-scene-btn" data-scene="${sc.id}" aria-pressed="${glass.scene === sc.id}">
              <img src="${sc.src}" alt="${lang === "ar" ? sc.ar : sc.en}" loading="lazy">
              <span>${lang === "ar" ? sc.ar : sc.en}</span>
            </button>`).join("")}
          </div>
        </section>
      </div>
    </div>`;

    document.getElementById("sl-frost").addEventListener("input", (e) => { const v = Number(e.target.value); document.getElementById("val-frost").textContent = `${v}px`; onGlassChange({ frost: v }); });
    document.getElementById("sl-alpha").addEventListener("input", (e) => { const v = Number(e.target.value) / 100; document.getElementById("val-alpha").textContent = `${e.target.value}%`; onGlassChange({ alpha: v }); });
    document.getElementById("sl-sat").addEventListener("input", (e) => { const v = Number(e.target.value) / 100; document.getElementById("val-sat").textContent = `${v.toFixed(2)}×`; onGlassChange({ sat: v }); });
    document.getElementById("sl-edge").addEventListener("input", (e) => { const v = Number(e.target.value) / 100; document.getElementById("val-edge").textContent = `${e.target.value}%`; onGlassChange({ edge: v }); });
    root.querySelectorAll("[data-tint]").forEach((b) => b.addEventListener("click", () => {
      onGlassChange({ tint: b.dataset.tint });
      root.querySelectorAll("[data-tint]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.tint === b.dataset.tint)));
    }));
    root.querySelectorAll("[data-scene]").forEach((b) => b.addEventListener("click", () => {
      onGlassChange({ scene: b.dataset.scene });
      root.querySelectorAll("[data-scene]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.scene === b.dataset.scene)));
    }));
    document.getElementById("atlas-glass-reset").addEventListener("click", onResetGlass);
  };

  return { renderInbox, renderWorkflows, renderGlassLab };
})();
