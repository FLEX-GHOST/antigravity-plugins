window.ATLAS_OVERLAYS = (() => {
  const { iconSvg, NAV_ITEMS } = window.ATLAS_DATA;
  const { badgeHtml } = window.ATLAS_VIEWS_CORE;

  const createOverlays = ({ els, state, t, approveWork, markNotifRead, markAllRead, setView, toggleLang, toggleTheme, exportCsv }) => {
    const syncBellChrome = () => {
      const d = t();
      const unread = state.notifs.filter((n) => !n.read).length;
      els.notifBadge.textContent = unread > 99 ? "99+" : String(unread);
      els.notifBadge.hidden = unread === 0;
      els.notifBtn.setAttribute("aria-label", unread ? `${d.bellAria}, ${unread} ${d.unreadWord}` : d.bellAria);
    };

    const renderNotifPopover = () => {
      const d = t();
      const ar = state.lang === "ar";
      const unread = state.notifs.filter((n) => !n.read).length;
      const approvals = state.notifs.filter((n) => n.kind === "approval" && state.work.some((w) => w.id === n.workId && w.status === "review"));
      const filtered = state.notifTab === "unread" ? state.notifs.filter((n) => !n.read)
        : state.notifTab === "approvals" ? approvals
        : state.notifs;

      const tabs = [
        { id: "all", label: d.notifTabAll, count: state.notifs.length },
        { id: "unread", label: d.notifTabUnread, count: unread },
        { id: "approvals", label: d.notifTabApprovals, count: approvals.length }
      ];

      const rowHtml = (n) => {
        const pendingWork = n.workId && state.work.find((w) => w.id === n.workId && w.status === "review");
        return `<article class="gd-np-row" data-nid="${n.id}" data-read="${n.read}">
          <span class="gd-np-well" data-tone="${n.tone}"><span class="gd-ico">${iconSvg(n.icon)}</span></span>
          <div class="gd-np-body">
            <span class="gd-np-row-title">${ar ? n.titleAr : n.title}</span>
            <p class="gd-np-row-desc">${ar ? n.bodyAr : n.body}</p>
            <span class="gd-np-meta"><span>${n.tool}</span><span>·</span><span>${ar ? n.timeAr : n.time}</span></span>
            ${pendingWork ? `<div class="gd-np-acts">
              <button type="button" class="gd-primary gd-btn-sm" data-np-app="${n.workId}">${d.approveNow}</button>
              <button type="button" class="gd-secondary gd-btn-sm" data-np-ins="${n.workId}">${d.notifInspect}</button>
            </div>` : ""}
          </div>
          <div class="gd-np-trail">
            <span class="gd-np-dot" aria-hidden="true"></span>
            ${!n.read ? `<button type="button" class="gd-np-tick" data-np-read="${n.id}" title="${d.notifMarkOne}" aria-label="${d.notifMarkOne}"><span class="gd-ico">${iconSvg("check")}</span></button>` : ""}
          </div>
        </article>`;
      };

      const todayRows = filtered.filter((n) => n.group === "today");
      const earlierRows = filtered.filter((n) => n.group === "earlier");
      const feedHtml = filtered.length
        ? `${todayRows.length ? `<div class="gd-np-group">${d.notifToday}</div>${todayRows.map(rowHtml).join("")}` : ""}${earlierRows.length ? `<div class="gd-np-group">${d.notifEarlier}</div>${earlierRows.map(rowHtml).join("")}` : ""}`
        : `<div class="gd-np-empty">
            <span class="gd-np-empty-ico"><span class="gd-ico">${iconSvg("bell")}</span></span>
            <strong>${d.notifEmptyAll}</strong>
            <p>${d.notifEmptySub}</p>
            ${state.notifTab !== "all" ? `<button type="button" class="gd-secondary gd-btn-sm" id="atlas-np-all">${d.notifShowAll}</button>` : ""}
          </div>`;

      els.notifPop.innerHTML = `<header class="gd-np-head">
          <div class="gd-np-head-l">
            <strong class="gd-np-title">${d.notifTitle}</strong>
            <span class="gd-np-pill" data-zero="${unread === 0}">${unread ? `${unread} ${d.notifNew}` : d.notifAllRead}</span>
          </div>
          <button type="button" class="gd-np-markall" id="atlas-np-markall" ${unread === 0 ? "disabled" : ""}>${d.notifMarkAll}</button>
        </header>
        <div class="gd-np-tabs" role="tablist" aria-label="${d.notifTitle}">
          ${tabs.map((tb) => `<button type="button" class="gd-np-tab" role="tab" data-ntab="${tb.id}" aria-selected="${state.notifTab === tb.id}">${tb.label}<span class="gd-np-cnt">${tb.count}</span></button>`).join("")}
        </div>
        <div class="gd-np-scroll" role="tabpanel" aria-live="polite">${feedHtml}</div>
        <footer class="gd-np-foot">
          <button type="button" class="gd-secondary" id="atlas-np-inbox">${d.notifOpenInbox}</button>
          <button type="button" class="gd-secondary" id="atlas-np-board">${d.openBoard}</button>
        </footer>`;

      const tabEls = Array.from(els.notifPop.querySelectorAll("[data-ntab]"));
      tabEls.forEach((b, ti) => {
        b.addEventListener("click", (e) => { e.stopPropagation(); state.notifTab = b.dataset.ntab; renderNotifPopover(); });
        b.addEventListener("keydown", (e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          const dir = (state.lang === "ar" ? -1 : 1) * (e.key === "ArrowRight" ? 1 : -1);
          const next = tabEls[(ti + dir + tabEls.length) % tabEls.length];
          state.notifTab = next.dataset.ntab;
          renderNotifPopover();
          els.notifPop.querySelector(`[data-ntab="${state.notifTab}"]`)?.focus();
        });
      });
      const markAllBtn = document.getElementById("atlas-np-markall");
      if (markAllBtn) markAllBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const unreadRows = Array.from(els.notifPop.querySelectorAll('.gd-np-row[data-read="false"]'));
        unreadRows.forEach((r, idx) => setTimeout(() => { r.dataset.read = "true"; }, idx * 30));
        setTimeout(() => { markAllRead(); if (!els.notifPop.hidden) renderNotifPopover(); }, unreadRows.length * 30 + 180);
      });
      const showAllBtn = document.getElementById("atlas-np-all");
      if (showAllBtn) showAllBtn.addEventListener("click", (e) => { e.stopPropagation(); state.notifTab = "all"; renderNotifPopover(); });
      document.getElementById("atlas-np-inbox").addEventListener("click", (e) => { e.stopPropagation(); toggleNotif(false); setView("inbox"); });
      document.getElementById("atlas-np-board").addEventListener("click", (e) => { e.stopPropagation(); toggleNotif(false); setView("operations"); });
      els.notifPop.querySelectorAll('.gd-np-row[data-read="false"]').forEach((row) => row.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        e.stopPropagation();
        markNotifRead(row.dataset.nid);
        renderNotifPopover();
      }));
      els.notifPop.querySelectorAll("[data-np-read]").forEach((b) => b.addEventListener("click", (e) => {
        e.stopPropagation();
        markNotifRead(b.dataset.npRead);
        renderNotifPopover();
      }));
      els.notifPop.querySelectorAll("[data-np-app]").forEach((b) => b.addEventListener("click", (e) => {
        e.stopPropagation();
        approveWork(b.dataset.npApp);
      }));
      els.notifPop.querySelectorAll("[data-np-ins]").forEach((b) => b.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = state.work.find((w) => w.id === b.dataset.npIns);
        if (item) { toggleNotif(false); openWorkModal(item, els.notifBtn); }
      }));
      syncBellChrome();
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
        { label: d.labels.toggleTheme, desc: state.lang === "ar" ? "نهاري / ليلي" : "Light / Dark", icon: "sun", run: toggleTheme },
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
      openModal(state.lang === "ar" ? item.nameAr : item.name, `<div class="gd-modal-meta">${badgeHtml(item.status, state.lang)}<span class="gd-unit">${item.id}</span></div><p class="gd-modal-desc">${state.lang === "ar" ? item.descAr : item.desc}</p><dl class="gd-work-facts"><div><dt>${d.labels.system}</dt><dd>${item.tool}</dd></div><div><dt>${d.labels.owner}</dt><dd>${state.lang === "ar" ? item.ownerAr : item.owner}</dd></div><div><dt>${d.labels.reference}</dt><dd>${item.id}</dd></div></dl>${item.status === "review" ? `<div class="gd-modal-actions"><button type="button" class="gd-primary" id="atlas-wm-ok"><span class="gd-ico">${iconSvg("check")}</span>${d.labels.markReviewed}</button></div>` : ""}`, trigger);
      const ok = document.getElementById("atlas-wm-ok");
      if (ok) ok.addEventListener("click", () => { els.dialog.close(); approveWork(item.id); });
    };

    return { syncBellChrome, renderNotifPopover, toggleNotif, openCmdDialog, openWorkModal };
  };

  return { createOverlays };
})();
