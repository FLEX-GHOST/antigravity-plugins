window.ATLAS_DATA = (() => {
  const ICONS = {
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>',
    chartLine: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
    chartCol: '<path d="M3 3v16a2 2 0 0 0 2 2h16m-3-4V9m-5 8V5M8 17v-3"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0m-10.47-5.674A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    arrowUpRight: '<path d="M7 7h10v10M7 17 17 7"/>',
    arrowDownRight: '<path d="m7 7 10 10m0-10v10H7"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7m7 7H5"/>',
    download: '<path d="M12 15V3m9 12v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    shieldCheck: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    dollar: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8m4 2V6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    bag: '<path d="M16 10a4 4 0 0 1-8 0M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    sliders: '<path d="M10 5H3m9 14H3M14 3v4m2 10v4m5-9h-9m9 7h-5m5-14h-7m-6 5v4m0-2H3"/>',
    alert: '<path d="M3 9.101v5.798c0 .53.211 1.039.586 1.415l4.1 4.1c.375.375.884.586 1.415.586H14.9a2 2 0 0 0 1.414-.586l4.1-4.1c.375-.375.586-.884.586-1.415V9.101c0-.53-.211-1.039-.586-1.415l-4.1-4.1A2 2 0 0 0 14.9 3H9.101c-.53 0-1.039.211-1.415.586l-4.1 4.1A2 2 0 0 0 3 9.101M12 8v4m0 4h.01"/>'
  };

  const iconSvg = (name) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.compass}</svg>`;

  const VIEWS = [
    { id: "command", label: "Command Center", short: "Command", icon: "compass", description: "Revenue, automations, and what needs your attention.", prompt: "Show me what needs attention." },
    { id: "trends", label: "Trends", short: "Trends", icon: "chartLine", description: "Compare operating costs and revenue over time.", prompt: "How is revenue trending this month?" },
    { id: "metrics", label: "Metrics", short: "Metrics", icon: "chartCol", description: "Track orders, traffic, and device performance.", prompt: "Show me traffic by device." },
    { id: "operations", label: "Premium Operations", short: "Operations", icon: "layers", description: "Manage approvals, schedules, and exceptions across systems.", prompt: "Which actions are waiting for review?" }
  ];

  const PERIODS = ["7 days", "30 days", "90 days"];

  const METRICS_BY_PERIOD = {
    "7 days": {
      revenue: 11600, orders: 319, visitors: 2184, refunds: 14, automation: 304, subscribers: 1847,
      revenueChange: "+4.7%", orderChange: "+7.4%", visitorChange: "+5.2%", refundChange: "-8.0%",
      axis: ["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"],
      collected: [1.2, 1.5, 1.35, 1.9, 1.59, 1.72, 2.34],
      costs: [0.8, 0.92, 0.72, 0.85, 1.04, 1.01, 0.84],
      desktop: [58, 63, 61, 57, 59, 64, 60],
      devices: [54, 38, 8]
    },
    "30 days": {
      revenue: 47200, orders: 1328, visitors: 8344, refunds: 56, automation: 1284, subscribers: 1847,
      revenueChange: "+8.3%", orderChange: "+12.2%", visitorChange: "+9.0%", refundChange: "-3.4%",
      axis: ["Oct 19", "Oct 24", "Oct 29", "Nov 3", "Nov 8", "Nov 13", "Nov 17"],
      collected: [5.5, 6.4, 5.2, 7.6, 6.8, 7.1, 8.6],
      costs: [4.3, 4.85, 4.52, 4.2, 5.85, 5.15, 5.5],
      desktop: [66, 57, 64, 58, 60, 55, 61],
      devices: [56, 36, 8]
    },
    "90 days": {
      revenue: 126100, orders: 3728, visitors: 24132, refunds: 162, automation: 3562, subscribers: 1847,
      revenueChange: "+13.4%", orderChange: "+17.5%", visitorChange: "+11.6%", refundChange: "-5.2%",
      axis: ["Aug 20", "Sep 4", "Sep 19", "Oct 4", "Oct 19", "Nov 3", "Nov 17"],
      collected: [13.7, 16.2, 15.4, 16.8, 18.6, 20.4, 25.0],
      costs: [10.2, 11.2, 12.1, 11.16, 13.4, 13.1, 14.9],
      desktop: [64, 62, 59, 53, 56, 63, 57],
      devices: [58, 33, 9]
    }
  };

  const AUTOMATION_WEEK = [
    { label: "Tue", complete: 108, review: 10 },
    { label: "Wed", complete: 176, review: 11 },
    { label: "Thu", complete: 138, review: 14 },
    { label: "Fri", complete: 213, review: 19 },
    { label: "Sat", complete: 155, review: 12 },
    { label: "Sun", complete: 161, review: 15 },
    { label: "Mon", complete: 238, review: 14 }
  ];

  const LANES = ["Needs review", "Scheduled", "Running", "Exceptions"];

  const INITIAL_WORK = [
    { id: "OP-241", name: "Refund approval", description: "A refund exception is ready for the owner to review.", tool: "Stripe", owner: "Finance", status: "Needs review", timestamp: "10:42" },
    { id: "OP-238", name: "Send cap review", description: "Review the first batch size for the renewal campaign.", tool: "HubSpot", owner: "Marketing", status: "Needs review", timestamp: "10:16" },
    { id: "OP-235", name: "Inventory check", description: "Review 23 low-stock items for the next supplier order.", tool: "Shopify", owner: "Operations", status: "Scheduled", timestamp: "15:00" },
    { id: "OP-234", name: "Executive summary", description: "Compile revenue, support and campaign performance.", tool: "Reports", owner: "Analytics", status: "Scheduled", timestamp: "Fri 09:00" },
    { id: "OP-232", name: "Sync 142 orders", description: "Update CRM and fulfillment records with validated orders.", tool: "Shopify", owner: "Operations", status: "Running", timestamp: "09:52" },
    { id: "OP-229", name: "Lead enrichment", description: "Match recent support requests to the sales pipeline.", tool: "HubSpot", owner: "Sales", status: "Running", timestamp: "09:23" },
    { id: "OP-227", name: "Duplicate account", description: "Two CRM entries share a billing address. Updates on hold.", tool: "Salesforce", owner: "Operations", status: "Exceptions", timestamp: "09:06" },
    { id: "OP-223", name: "Calendar access", description: "Scheduling connector needs an owner to restore write access.", tool: "Google", owner: "Marketing", status: "Exceptions", timestamp: "08:41" }
  ];

  const ACTIVITY = [
    { id: "ACT-108", event: "Order records validated", source: "Shopify", status: "Complete", time: "10:38" },
    { id: "ACT-107", event: "Refund sent to review", source: "Stripe", status: "Needs review", time: "10:24" },
    { id: "ACT-106", event: "Renewal sequence scheduled", source: "HubSpot", status: "Scheduled", time: "10:07" },
    { id: "ACT-105", event: "Support digest delivered", source: "Reports", status: "Complete", time: "09:51" },
    { id: "ACT-104", event: "Account match paused", source: "Salesforce", status: "Exceptions", time: "09:06" }
  ];

  const fmtNum = new Intl.NumberFormat("en-US");
  const fmtUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const fmtCompact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

  const formatters = {
    number: (v) => fmtNum.format(Math.round(v)),
    usd: (v) => fmtUsd.format(v),
    compact: (v) => fmtCompact.format(v),
    percent: (v) => `${Number(v).toFixed(1)}%`
  };

  const downloadCsv = (filename, rows) => {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return { iconSvg, VIEWS, PERIODS, METRICS_BY_PERIOD, AUTOMATION_WEEK, LANES, INITIAL_WORK, ACTIVITY, formatters, downloadCsv };
})();
