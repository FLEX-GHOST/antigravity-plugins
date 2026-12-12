window.ATLAS_OVERLAYS = (() => {
  const { iconSvg, NAV_ITEMS } = window.ATLAS_DATA;
  const { badgeHtml } = window.ATLAS_VIEWS_CORE;

  const createOverlays = ({ els, state, t, approveWork, setView, toggleLang, toggleTheme, exportCsv }) => {
    const renderNotifPopover = () => {
      const d = t();
      const pending = state.work.filter((w) => w.status === "review");
      els.notifPop.innerHTML = `<div class="gd-np-head">
          <div><strong class="gd-np-title">${d.notifTitle}</strong><small class="gd-np-sub">${d.notifSub}</small></div>
          <button type="button" class="gd-tool-icon" id="atlas-np-close" aria-label="Close"><span class="gd-ico">${iconSvg("x")}</span></button>
        </div>
        <div class="gd-inbox-list">
          ${pending.length ? pending.map((w) => `<div class="gd-inbox-card gd-np-card">
            <div class="gd-inbox-top"><strong>${state.lang === "ar" ? w.nameAr : w.name}</strong><span class="gd-np-time">${w.time}</span></div>
            <small class="gd-np-sub">${state.lang === "ar" ? w.descAr : w.desc}</small>
            <div class="gd-inbox-actions"><button type="button" class="gd-primary gd-btn-sm" data-np-app="${w.id}">${d.approveNow}</button></div>
          </div>`).join("") : `<p class="gd-empty">${d.notifClear}</p>`}
        </div>
        <button type="button" class="gd-secondary gd-btn-block" id="atlas-np-board">${d.openBoard}</button>`;

      document.getElementById("atlas-np-close").addEventListener("click", () => toggleNotif(false));
      document.getElementById("atlas-np-board").addEventListener("click", () => { toggleNotif(false); setView("operations"); });
      els.notifPop.querySelectorAll("[data-np-app]").forEach((b) => b.addEventListener("click", () => approveWork(b.dataset.npApp)));
    };

    const toggleNotif = (open) => {
      els.notifPop.hidden = !open;
      els.notifBtn.setAttribute("aria-expanded", String(open));
      if (open) renderNotifPopover();
    };

    const openModal = (title, html, trigger) => {
      state.lastTrigger = trigger || document.activeElement;
      els.dialogTitle.textContent = title;
      els.dialogBody.innerHTML = html;
      if (!els.dialog.open) els.dialog.showModal();
    };

    const openCmdDialog = (trigger) => {
      const d = t();
      openModal(d.labels.cmdTitle, `<label class="gd-search gd-cmd-search"><span class="gd-ico">${iconSvg("search")}</span><input id="atlas-ci" type="search" placeholder="${d.labels.cmdPlaceholder}" autocomplete="off"></label><div class="gd-quick-list" id="atlas-cl"></div>`, trigger);
      const inp = document.getElementById("atlas-ci");
      const list = document.getElementById("atlas-cl");
      const cmds = [
        ...NAV_ITEMS.map((n) => ({ label: d.views[n.id].label, desc: d.views[n.id].desc, icon: n.icon, run: () => setView(n.id) })),
        { label: d.labels.toggleLang, desc: "العربية / English", icon: "globe", run: toggleLang },
        { label: d.labels.toggleTheme, desc: "Light / Dark", icon: "sun", run: toggleTheme },
        { label: d.exportCsv, desc: "CSV", icon: "download", run: exportCsv }
      ];
      let idx = 0;
      const draw = () => {
        const q = inp.value.trim().toLowerCase();
        const hits = cmds.filter((c) => `${c.label} ${c.desc}`.toLowerCase().includes(q));
        idx = Math.min(idx, Math.max(0, hits.length - 1));
        list.innerHTML = hits.map((c, i) => `<button type="button" data-ci="${i}" data-active="${i === idx}"><span class="gd-ico">${iconSvg(c.icon)}</span><div><strong>${c.label}</strong><small>${c.desc}</small></div><span class="gd-ico gd-ico-flip">${iconSvg("chevronRight")}</span></button>`).join("");
        list.querySelectorAll("[data-ci]").forEach((b, i) => b.addEventListener("click", () => { els.dialog.close(); hits[i].run(); }));
        return hits;
      };
      let vis = draw();
      inp.addEventListener("input", () => { idx = 0; vis = draw(); });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); idx = (idx + 1) % Math.max(1, vis.length); draw(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); idx = (idx - 1 + vis.length) % Math.max(1, vis.length); draw(); }
        else if (e.key === "Enter" && vis[idx]) { e.preventDefault(); els.dialog.close(); vis[idx].run(); }
      });
      inp.focus();
    };

    const openWorkModal = (item, trigger) => {
      const d = t();
      openModal(state.lang === "ar" ? item.nameAr : item.name, `${badgeHtml(item.status, state.lang)}<p class="gd-modal-desc">${state.lang === "ar" ? item.descAr : item.desc}</p><dl class="gd-work-facts"><div><dt>${d.labels.system}</dt><dd>${item.tool}</dd></div><div><dt>${d.labels.owner}</dt><dd>${item.owner}</dd></div><div><dt>${d.labels.reference}</dt><dd>${item.id}</dd></div></dl>${item.status === "review" ? `<button type="button" class="gd-primary" id="atlas-wm-ok">${d.labels.markReviewed}</button>` : ""}`, trigger);
      const ok = document.getElementById("atlas-wm-ok");
      if (ok) ok.addEventListener("click", () => { els.dialog.close(); approveWork(item.id); });
    };

    return { renderNotifPopover, toggleNotif, openCmdDialog, openWorkModal };
  };

  return { createOverlays };
})();
