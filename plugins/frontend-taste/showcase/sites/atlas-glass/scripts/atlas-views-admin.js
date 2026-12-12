window.ATLAS_VIEWS_ADMIN = (() => {
  const { iconSvg, TEAM_MEMBERS, INVOICES, formatters } = window.ATLAS_DATA;
  const { badgeHtml, metricCard } = window.ATLAS_VIEWS_CORE;

  const renderTeam = (root, { t, lang }) => {
    let role = "all";
    const ar = lang === "ar";
    const roles = Array.from(new Map(TEAM_MEMBERS.map((m) => [m.role, ar ? m.roleAr : m.role])));

    root.innerHTML = `<div class="gd-stack-v">
      <div class="gd-metric-grid">
        ${metricCard({ title: t.labels.teamSeats, icon: "users", value: TEAM_MEMBERS.length, detail: ar ? "/ 15 مقعداً" : "/ 15 seats", tone: "teal" })}
        ${metricCard({ title: t.labels.mfaRate, icon: "shield", value: 100, format: "percent", detail: ar ? "مفتاح مرور / WebAuthn" : "Passkey / WebAuthn" })}
        ${metricCard({ title: t.labels.regionsOnline, icon: "globe", value: 5, detail: ar ? "الشرق الأوسط · أوروبا · الخليج" : "MENA · EU · GCC" })}
        ${metricCard({ title: t.labels.automationsRun, icon: "activity", value: 1284, change: "+9.6%", detail: t.vsPrior })}
      </div>
      <section class="gd-panel">
        <header class="gd-panel-head">
          <div><h2>${t.views.team.label}</h2><p>${t.views.team.desc}</p></div>
          <label class="gd-filter"><span class="gd-ico">${iconSvg("sliders")}</span>
            <select id="atlas-role-filter" aria-label="${t.labels.roleFilter}">
              <option value="all">${t.labels.roleFilter}</option>
              ${roles.map(([rk, rl]) => `<option value="${rk}">${rl}</option>`).join("")}
            </select>
          </label>
        </header>
        <div class="gd-table-scroll">
          <table>
            <thead><tr><th>${t.labels.memberCol}</th><th>${t.labels.roleCol}</th><th>${t.labels.regionCol}</th><th>${ar ? "التحقق الثنائي" : "MFA"}</th><th>${t.labels.statusCol}</th></tr></thead>
            <tbody id="atlas-team-body"></tbody>
          </table>
        </div>
      </section>
    </div>`;

    const tb = document.getElementById("atlas-team-body");
    const draw = () => {
      const rows = TEAM_MEMBERS.filter((m) => role === "all" || m.role === role);
      tb.innerHTML = rows.map((m) => `<tr>
        <td><strong>${ar ? m.nameAr : m.name}</strong></td>
        <td>${ar ? m.roleAr : m.role}</td>
        <td>${ar ? m.regionAr : m.region}</td>
        <td><span class="gd-unit">${ar ? m.mfaAr : m.mfa}</span></td>
        <td>${badgeHtml(m.status, lang)}</td>
      </tr>`).join("");
    };
    document.getElementById("atlas-role-filter").addEventListener("change", (e) => { role = e.target.value; draw(); });
    draw();
  };

  const renderBilling = (root, { t, lang, onToast }) => {
    const ar = lang === "ar";
    root.innerHTML = `<div class="gd-stack-v">
      <div class="gd-metric-grid">
        ${metricCard({ title: t.labels.planTitle, icon: "creditCard", value: 2400, format: "usd", detail: t.thisMonth, tone: "teal" })}
        ${metricCard({ title: t.labels.nextBill, icon: "calendar", value: 2400, format: "usd", detail: ar ? "01 يناير 2027" : "Jan 01, 2027" })}
        ${metricCard({ title: t.labels.apiQuota, icon: "activity", value: 68.4, format: "percent", detail: ar ? "684 ألف / 1 مليون طلب" : "684k / 1M req" })}
        ${metricCard({ title: t.labels.teamSeats, icon: "users", value: TEAM_MEMBERS.length, detail: ar ? "المشمولة: 15" : "Included: 15" })}
      </div>
      <section class="gd-panel">
        <header class="gd-panel-head">
          <div><h2>${t.labels.invoicesTitle}</h2><p>${t.views.billing.desc}</p></div>
        </header>
        <div class="gd-table-scroll">
          <table>
            <thead><tr><th>${t.labels.invoiceCol}</th><th>${t.labels.dateCol}</th><th>${t.labels.amountCol}</th><th>${t.labels.statusCol}</th><th></th></tr></thead>
            <tbody>
              ${INVOICES.map((inv) => `<tr>
                <td><strong>${inv.id}</strong></td>
                <td>${ar ? inv.dateAr : inv.date}</td>
                <td class="gd-num"><b>${formatters.usd(inv.amount)}</b></td>
                <td>${badgeHtml(inv.status, lang)}</td>
                <td style="text-align:end;"><button type="button" class="gd-secondary" data-inv="${inv.id}"><span class="gd-ico">${iconSvg("download")}</span>${t.labels.downloadReceipt}</button></td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>`;

    root.querySelectorAll("[data-inv]").forEach((b) => {
      b.addEventListener("click", () => {
        onToast(`${b.dataset.inv} · ${ar ? "تم تجهيز الإيصال" : "Receipt ready"}`);
      });
    });
  };

  return { renderTeam, renderBilling };
})();
