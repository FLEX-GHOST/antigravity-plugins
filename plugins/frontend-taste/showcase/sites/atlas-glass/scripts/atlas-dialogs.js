window.ATLAS_DIALOGS = (() => {
  const { iconSvg, VIEWS } = window.ATLAS_DATA;
  const { badgeHtml } = window.ATLAS_VIEWS;

  const createDialogs = ({ dialog, dialogTitle, dialogBody, state, setView, applyTheme, exportCurrentCsv, renderView, showToast }) => {
    const openDialog = (title, html, triggerEl) => {
      state.lastTrigger = triggerEl || document.activeElement;
      dialogTitle.textContent = title;
      dialogBody.innerHTML = html;
      if (!dialog.open) dialog.showModal();
    };

    const openSearchDialog = (triggerEl) => {
      openDialog(
        "Search ATLAS",
        `<label class="gd-search" style="width:100%;height:40px;"><span class="gd-ico">${iconSvg("search")}</span>
          <input type="search" id="atlas-cmd-input" role="combobox" aria-expanded="true" aria-controls="atlas-cmd-list" placeholder="Find a view, action, or theme..." autocomplete="off">
        </label>
        <div class="gd-quick-list" id="atlas-cmd-list" role="listbox"></div>`,
        triggerEl
      );

      const input = document.getElementById("atlas-cmd-input");
      const list = document.getElementById("atlas-cmd-list");
      const cmds = [
        ...VIEWS.map((v) => ({ id: v.id, label: v.label, desc: v.description, icon: v.icon, run: () => setView(v.id) })),
        { id: "theme", label: "Toggle Light / Dark Glass", desc: "Switch crystal surface theme", icon: "sun", run: () => applyTheme(state.theme === "light" ? "dark" : "light") },
        { id: "csv", label: "Export Current CSV", desc: "Download active telemetry report", icon: "download", run: exportCurrentCsv }
      ];
      let activeIdx = 0;

      const renderList = () => {
        const q = input.value.trim().toLowerCase();
        const filtered = cmds.filter((c) => `${c.label} ${c.desc}`.toLowerCase().includes(q));
        activeIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1));
        list.innerHTML = filtered.length
          ? filtered.map((c, i) => `<button type="button" role="option" data-cmd-idx="${i}" data-active="${i === activeIdx}">
              <span class="gd-ico">${iconSvg(c.icon)}</span>
              <div><strong>${c.label}</strong><small>${c.desc}</small></div>
              <span class="gd-ico">${iconSvg("chevronRight")}</span>
            </button>`).join("")
          : '<p class="gd-empty">No matching commands.</p>';

        list.querySelectorAll("[data-cmd-idx]").forEach((btn, i) => {
          btn.addEventListener("click", () => { dialog.close(); filtered[i].run(); });
        });
        return filtered;
      };

      let visible = renderList();
      input.addEventListener("input", () => { activeIdx = 0; visible = renderList(); });
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); activeIdx = (activeIdx + 1) % Math.max(1, visible.length); renderList(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); activeIdx = (activeIdx - 1 + visible.length) % Math.max(1, visible.length); renderList(); }
        else if (e.key === "Enter" && visible[activeIdx]) { e.preventDefault(); dialog.close(); visible[activeIdx].run(); }
      });
      input.focus();
    };

    const openWorkDialog = (item, triggerEl) => {
      openDialog(
        item.name,
        `${badgeHtml(item.status)}
        <p style="margin:0;font-size:0.88rem;line-height:1.5;color:var(--gd-muted);">${item.description}</p>
        <dl class="gd-work-facts">
          <div><dt>System</dt><dd>${item.tool}</dd></div>
          <div><dt>Owner</dt><dd>${item.owner}</dd></div>
          <div><dt>Reference</dt><dd>${item.id}</dd></div>
        </dl>
        ${item.status === "Needs review" ? `<button type="button" class="gd-primary" id="atlas-approve-btn">Mark reviewed <span class="gd-ico">${iconSvg("check")}</span></button>` : ""}`,
        triggerEl
      );
      const approveBtn = document.getElementById("atlas-approve-btn");
      if (approveBtn) {
        approveBtn.addEventListener("click", () => {
          item.status = "Scheduled";
          dialog.close();
          renderView();
          showToast(`${item.id} moved to Scheduled`);
        });
      }
    };

    const openNotificationsDialog = (triggerEl) => {
      const pending = state.work.filter((w) => w.status === "Needs review");
      openDialog(
        "Pending Approvals",
        `<div class="gd-quick-list">
          ${pending.length ? pending.map((w) => `<button type="button" data-open-item="${w.id}">
            <span class="gd-ico">${iconSvg("bell")}</span>
            <div><strong>${w.name}</strong><small>${w.description}</small></div>
            <span class="gd-ico">${iconSvg("chevronRight")}</span>
          </button>`).join("") : '<p class="gd-empty">You are all caught up.</p>'}
        </div>`,
        triggerEl
      );
      dialogBody.querySelectorAll("[data-open-item]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.work.find((w) => w.id === btn.dataset.openItem);
          if (item) { setView("operations"); openWorkDialog(item, triggerEl); }
        });
      });
    };

    return { openSearchDialog, openNotificationsDialog, openWorkDialog };
  };

  return { createDialogs };
})();
