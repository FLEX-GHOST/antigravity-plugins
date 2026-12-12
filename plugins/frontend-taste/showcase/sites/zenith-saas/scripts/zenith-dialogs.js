window.ZENITH_DIALOGS = (() => {
  const { ico, NAV, fmtUsd } = window.ZENITH_DATA;

  const createDialogs = ({ dialog, dialogTitle, dialogBody, state, setView, applyTheme, setBagOpen, renderView, showToast }) => {
    const openModal = (title, html, trigger) => {
      state.lastTrigger = trigger || document.activeElement;
      dialogTitle.textContent = title;
      dialogBody.innerHTML = html;
      if (!dialog.open) dialog.showModal();
    };

    const openCommandPalette = (trigger) => {
      openModal(
        "Command Palette",
        `<div class="zn-cmd-input-row"><span class="zn-ico">${ico("search")}</span>
          <input id="zn-cmd-in" type="search" role="combobox" aria-expanded="true" aria-controls="zn-cmd-list" placeholder="Type a module, order ID, or action..." autocomplete="off">
        </div>
        <div class="zn-cmd-list" id="zn-cmd-list" role="listbox"></div>
        <div class="zn-cmd-foot"><span>↑↓ Navigate · ↵ Select · Esc Close</span><span>Zenith v4</span></div>`,
        trigger
      );

      const input = document.getElementById("zn-cmd-in");
      const list = document.getElementById("zn-cmd-list");
      const commands = [
        ...NAV.map((n) => ({ id: n.id, label: `Go to ${n.label}`, desc: n.desc, icon: n.icon, run: () => setView(n.id) })),
        { id: "new-ord", label: "Create New Order", desc: "Insert a live order with highlight", icon: "plus", run: () => { setView("orders"); document.getElementById("zn-new-order-btn").click(); } },
        { id: "open-bag", label: "Open Hardware Bag", desc: "Inspect cart items and checkout", icon: "bag", run: () => setBagOpen(true) },
        { id: "theme", label: "Toggle Light / Dark Theme", desc: "Switch monochrome OKLCH polarity", icon: "sun", run: () => applyTheme(!state.dark) }
      ];

      let idx = 0;
      const draw = () => {
        const q = input.value.trim().toLowerCase();
        const hits = commands.filter((c) => `${c.label} ${c.desc}`.toLowerCase().includes(q));
        idx = Math.min(idx, Math.max(0, hits.length - 1));
        list.innerHTML = hits.length
          ? hits.map((c, i) => `<button type="button" class="zn-cmd-item" id="zn-opt-${i}" role="option" aria-selected="${i === idx}" data-ci="${i}">
              <span class="zn-ico">${ico(c.icon)}</span><div><strong>${c.label}</strong><small>${c.desc}</small></div><span class="zn-ico">${ico("chevronRight")}</span>
            </button>`).join("")
          : '<p style="margin:8px 0;font-size:0.82rem;color:var(--zn-fg-muted);">No matching commands.</p>';
        input.setAttribute("aria-activedescendant", hits.length ? `zn-opt-${idx}` : "");
        list.querySelectorAll("[data-ci]").forEach((b, i) => b.addEventListener("click", () => { dialog.close(); hits[i].run(); }));
        return hits;
      };

      let visible = draw();
      input.addEventListener("input", () => { idx = 0; visible = draw(); });
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); idx = (idx + 1) % Math.max(1, visible.length); draw(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); idx = (idx - 1 + visible.length) % Math.max(1, visible.length); draw(); }
        else if (e.key === "Enter" && visible[idx]) { e.preventDefault(); dialog.close(); visible[idx].run(); }
      });
      input.focus();
    };

    const openOrderInspector = (order, trigger) => {
      openModal(
        `Order ${order.id}`,
        `<div style="display:grid;gap:10px;font-size:0.84rem;">
          <div><span class="zn-pill" data-s="${order.status}"><i aria-hidden="true"></i>${order.status}</span></div>
          <div><strong dir="auto">${order.customer}</strong><div style="color:var(--zn-fg-muted);margin-top:2px;">${order.email}</div></div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px;border-radius:10px;background:var(--zn-muted);">
            <div><small style="color:var(--zn-fg-muted)">Plan</small><div style="font-weight:600">${order.plan}</div></div>
            <div><small style="color:var(--zn-fg-muted)">Date</small><div class="zn-num" style="font-weight:600">${order.date}</div></div>
            <div><small style="color:var(--zn-fg-muted)">Amount</small><div class="zn-num" style="font-weight:600">${fmtUsd(order.amount)}</div></div>
          </div>
          ${order.status !== "Completed" ? '<button type="button" class="zn-btn zn-btn-primary" id="zn-mark-paid">Mark Completed</button>' : ""}
        </div>`,
        trigger
      );
      const paidBtn = document.getElementById("zn-mark-paid");
      if (paidBtn) {
        paidBtn.addEventListener("click", () => {
          order.status = "Completed";
          dialog.close();
          renderView();
          showToast(`${order.id} marked Completed`);
        });
      }
    };

    const openNewOrderDialog = (onCreated, trigger) => {
      openModal(
        "Create Order",
        `<form class="zn-form-grid" id="zn-new-ord-form">
          <div class="zn-field"><label for="no-cust">Customer Name</label><input id="no-cust" required placeholder="e.g. Tigris Cloud Holdings"></div>
          <div class="zn-field"><label for="no-email">Billing Email</label><input id="no-email" type="email" required placeholder="finance@company.example"></div>
          <div class="zn-field"><label for="no-plan">Plan Tier</label><select id="no-plan"><option>Enterprise Annual</option><option>Team Pro</option><option>Starter Studio</option></select></div>
          <div class="zn-field"><label for="no-amt">Amount (USD)</label><input id="no-amt" type="number" min="50" step="10" value="4800" required></div>
          <button type="submit" class="zn-btn zn-btn-primary" style="height:38px;">Insert Live Order</button>
        </form>`,
        trigger
      );
      document.getElementById("no-cust").focus();
      document.getElementById("zn-new-ord-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const created = {
          id: `ZN-${9483 + state.orders.length}`,
          customer: document.getElementById("no-cust").value.trim(),
          email: document.getElementById("no-email").value.trim(),
          plan: document.getElementById("no-plan").value,
          status: "Processing",
          date: "2026-12-12",
          amount: Number(document.getElementById("no-amt").value) || 4800,
          trend: [10, 12, 14, 15, 18, 21]
        };
        state.orders.unshift(created);
        dialog.close();
        onCreated(created);
        showToast(`Inserted ${created.id} with pale-fade highlight`);
      });
    };

    return { openCommandPalette, openOrderInspector, openNewOrderDialog };
  };

  return { createDialogs };
})();
