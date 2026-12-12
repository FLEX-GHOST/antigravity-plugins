window.ZENITH_DATA = (() => {
  const ICONS = {
    chartLine: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
    creditCard: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20M6 14h2"/>',
    bag: '<path d="M16 10a4 4 0 0 1-8 0M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>',
    book: '<path d="M12 5v16m8.001-2A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2a5 5 0 0 1 4-2z"/>',
    panelLeft: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7m7 7H5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M5 12h14m-7-7v14"/>',
    minus: '<path d="M5 12h14"/>',
    download: '<path d="M12 15V3m9 12v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    sliders: '<path d="M10 5H3m9 14H3M14 3v4m2 10v4m5-9h-9m9 7h-5m5-14h-7m-6 5v4m0-2H3"/>',
    sort: '<path d="m21 16-4 4-4-4m4 4V4M3 8l4-4 4 4M7 4v16"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    dollar: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8m4 2V6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    arrowUpRight: '<path d="M7 7h10v10M7 17 17 7"/>',
    arrowDownRight: '<path d="m7 7 10 10m0-10v10H7"/>',
    trash: '<path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>'
  };

  const ico = (name) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.chartLine}</svg>`;

  const NAV = [
    { id: "saas", label: "SaaS Overview", icon: "chartLine", desc: "Recurring revenue, churn, plan mix, and acquisition channels." },
    { id: "orders", label: "Orders Grid", icon: "creditCard", desc: "Sortable, filterable enterprise order ledger with multi-script safety." },
    { id: "products", label: "Products Store", icon: "bag", desc: "Monochrome workspace hardware catalog with accessible variants and bag." },
    { id: "docs", label: "API Docs", icon: "book", desc: "Three-column developer reference with scrollend ToC and code tabs." }
  ];

  const SAAS_KPIS = [
    { title: "Monthly Recurring Revenue", val: "$48,240", delta: "+12.4%", neg: false, note: "vs last month", icon: "dollar" },
    { title: "Active Workspaces", val: "2,847", delta: "+8.9%", neg: false, note: "184 added this week", icon: "users" },
    { title: "Net Logo Churn", val: "3.2%", delta: "-0.4%", neg: false, note: "below 4% target", icon: "activity" },
    { title: "Trial Conversion", val: "24.8%", delta: "+2.1%", neg: false, note: "14-day self-serve", icon: "shield" }
  ];

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MRR_SERIES = [29.4, 31.2, 33.8, 34.9, 36.7, 38.5, 40.1, 41.9, 43.2, 45.0, 46.8, 48.24];
  const ARR_SERIES = MRR_SERIES.map((v) => Number((v * 12).toFixed(1)));

  const PLANS = [
    { name: "Enterprise Annual", seats: "612 workspaces", share: 48, rev: "$23,155" },
    { name: "Team Pro", seats: "1,490 workspaces", share: 36, rev: "$17,366" },
    { name: "Starter Studio", seats: "745 workspaces", share: 16, rev: "$7,719" }
  ];

  const CHANNELS = [
    { name: "Organic & Technical Docs", conv: "31.2% conv", share: 44 },
    { name: "Direct & Partner Referrals", conv: "28.4% conv", share: 31 },
    { name: "Product-Led Team Invites", conv: "22.1% conv", share: 17 },
    { name: "Targeted Dev Sponsorships", conv: "14.6% conv", share: 8 }
  ];

  const INITIAL_ORDERS = [
    { id: "ZN-9482", customer: "عبد الرحمن محمد الخالدي — شركة النور للتجارة والمستلزمات الهندسية", email: "a.alkhalidi@alnoor-eng.iq", plan: "Enterprise Annual", status: "Completed", date: "2026-12-12", amount: 14800, trend: [12, 14, 13, 16, 19, 22] },
    { id: "ZN-9481", customer: "東京精密株式会社・エンタープライズ契約", email: "billing@tokyo-seimitsu.co.jp", plan: "Enterprise Annual", status: "Completed", date: "2026-12-12", amount: 24500, trend: [18, 19, 21, 20, 24, 27] },
    { id: "ZN-9480", customer: "Nordic Cloud Systems GmbH", email: "procurement.operations.emea@sub.enterprise-example.co.uk", plan: "Team Pro", status: "Processing", date: "2026-12-11", amount: 4290, trend: [9, 11, 10, 13, 12, 15] },
    { id: "ZN-9479", customer: "Elena Rostova Studio", email: "finance@rostova.design", plan: "Team Pro", status: "Completed", date: "2026-12-11", amount: 1840, trend: [6, 7, 8, 9, 8, 10] },
    { id: "ZN-9478", customer: "Basra Port Logistics Co.", email: "ops-billing@basraport.iq", plan: "Enterprise Annual", status: "Pending", date: "2026-12-10", amount: 11200, trend: [14, 13, 12, 12, 11, 12] },
    { id: "ZN-9477", customer: "Kestrel Robotics Inc.", email: "ap@kestrelrobotics.io", plan: "Team Pro", status: "Completed", date: "2026-12-09", amount: 3600, trend: [8, 9, 11, 13, 15, 16] },
    { id: "ZN-9476", customer: "Atelier Vermeer BV", email: "accounts@vermeer.nl", plan: "Starter Studio", status: "Cancelled", date: "2026-12-08", amount: 590, trend: [10, 9, 8, 6, 5, 4] },
    { id: "ZN-9475", customer: "Meridian BioLabs", email: "purchasing@meridianbio.com", plan: "Enterprise Annual", status: "Processing", date: "2026-12-08", amount: 18950, trend: [15, 16, 18, 19, 21, 22] }
  ];

  const PRODUCTS = [
    { id: "p-key", name: "K-65 Machined Deck", cat: "Hardware", price: 229, rating: 4.9, tag: "CNC Aluminum", desc: "65% gasket-mounted mechanical deck with matte bead-blasted chassis.", variants: [{ name: "Obsidian", color: "oklch(0.22 0 0)", soldOut: false }, { name: "Silver", color: "oklch(0.84 0 0)", soldOut: false }, { name: "Sage Anodized", color: "oklch(0.56 0.06 160)", soldOut: true }], glyph: '<rect x="14" y="22" width="84" height="40" rx="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M24 34h8M38 34h8M52 34h8M66 34h8M80 34h8M24 46h12M42 46h28M76 46h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' },
    { id: "p-lamp", name: "Lumen Bar 02", cat: "Lighting", price: 148, rating: 4.8, tag: "CRI 98+", desc: "Asymmetric monitor light bar eliminating screen glare with rotary dial.", variants: [{ name: "Graphite", color: "oklch(0.26 0 0)", soldOut: false }, { name: "Warm Brass", color: "oklch(0.7 0.09 78)", soldOut: true }], glyph: '<path d="M18 32h76" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M46 32v14h20V32M34 58h44" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
    { id: "p-hub", name: "Dock-TB5 Studio", cat: "Hardware", price: 279, rating: 4.9, tag: "120 Gbps", desc: "Single-cable Thunderbolt 5 desktop hub with 140W host delivery.", variants: [{ name: "Anodized Slate", color: "oklch(0.32 0.01 250)", soldOut: false }, { name: "Raw Alloy", color: "oklch(0.78 0 0)", soldOut: false }], glyph: '<rect x="20" y="30" width="72" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="34" cy="42" r="2.5" fill="currentColor"/><rect x="46" y="39" width="12" height="6" rx="2" fill="currentColor"/><rect x="66" y="39" width="14" height="6" rx="2" fill="currentColor"/>' },
    { id: "p-mat", name: "Merino Felt Pad XL", cat: "Desk", price: 74, rating: 4.7, tag: "Acoustic", desc: "4mm German merino wool desk mat with natural cork grip backing.", variants: [{ name: "Charcoal", color: "oklch(0.28 0 0)", soldOut: false }, { name: "Stone", color: "oklch(0.66 0.01 80)", soldOut: false }], glyph: '<rect x="16" y="24" width="80" height="36" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 34h64M24 44h44" stroke="currentColor" stroke-width="1.5" opacity="0.45"/>' },
    { id: "p-mon", name: "Studio Monitor Dac", cat: "Audio", price: 195, rating: 4.8, tag: "Balanced", desc: "Zero-noise desktop DAC and stepped attenuator for studio headphones.", variants: [{ name: "Matte Black", color: "oklch(0.18 0 0)", soldOut: false }, { name: "Titanium", color: "oklch(0.62 0.01 240)", soldOut: true }], glyph: '<rect x="24" y="24" width="64" height="36" rx="6" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="64" cy="42" r="10" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M36 36v12M42 40v8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
    { id: "p-tray", name: "Walnut Valet Tray", cat: "Desk", price: 62, rating: 4.6, tag: "Hand-oiled", desc: "Milled solid walnut organizer for fountain pens, keys, and NFC cards.", variants: [{ name: "Dark Walnut", color: "oklch(0.36 0.05 58)", soldOut: false }, { name: "Smoked Oak", color: "oklch(0.24 0.02 65)", soldOut: false }], glyph: '<rect x="18" y="26" width="76" height="32" rx="8" fill="none" stroke="currentColor" stroke-width="2.2"/><line x1="56" y1="26" x2="56" y2="58" stroke="currentColor" stroke-width="1.8"/>' }
  ];

  const DOC_SECTIONS = [
    {
      id: "doc-auth",
      title: "Authentication & Scoping",
      body: "Authenticate every API request with a scoped Bearer token bound to your workspace. Rotate signing keys without downtime using dual-key verification headers.",
      callout: "Never expose write-scoped tokens in browser bundles. Use short-lived session tokens minted server-side.",
      snippets: {
        cURL: 'curl https://api.zenith.example/v4/orders \\\n  -H "Authorization: Bearer zn_live_98f2a1" \\\n  -H "Zenith-Version: 2026-12-01"',
        TypeScript: 'import { ZenithClient } from "@zenith/sdk";\n\nconst zenith = new ZenithClient({ apiKey: process.env.ZENITH_KEY });\nconst { data } = await zenith.orders.list({ status: "Completed", limit: 25 });',
        Go: 'client := zenith.New(os.Getenv("ZENITH_KEY"))\norders, err := client.Orders.List(ctx, &zenith.OrderParams{Limit: 25})'
      }
    },
    {
      id: "doc-grid",
      title: "Cursor Pagination & Sorting",
      body: "Data grids scale to 50k+ rows using deterministic keyset cursors instead of offset queries. Pass sort_by and sort_dir alongside starting_after for stable page snapshots.",
      callout: "Keep tabular-nums active on numeric columns so streaming rows never trigger layout shift.",
      snippets: {
        cURL: 'curl "https://api.zenith.example/v4/orders?sort_by=amount&sort_dir=desc&limit=50"',
        TypeScript: 'const page = await zenith.orders.list({\n  sortBy: "amount",\n  sortDir: "desc",\n  startingAfter: "ZN-9482"\n});',
        Go: 'page, err := client.Orders.List(ctx, &zenith.OrderParams{\n  SortBy: "amount", SortDir: "desc", StartingAfter: "ZN-9482",\n})'
      }
    },
    {
      id: "doc-webhooks",
      title: "Idempotent Webhooks",
      body: "Verify the X-Zenith-Signature header in constant time before parsing JSON payloads. Deduplicate deliveries using the immutable event_id key.",
      callout: "Return HTTP 200 within 200ms and offload heavy ledger writes to an asynchronous worker queue.",
      snippets: {
        cURL: 'curl -X POST https://api.zenith.example/v4/webhooks/test \\\n  -H "Authorization: Bearer zn_live_98f2a1" \\\n  -d \'{"event": "order.completed"}\'',
        TypeScript: 'const event = zenith.webhooks.verify(rawBody, req.headers["x-zenith-signature"], secret);\nif (event.type === "order.completed") await syncLedger(event.data);',
        Go: 'evt, err := zenith.VerifyWebhook(rawBody, r.Header.Get("X-Zenith-Signature"), secret)\nif err == nil && evt.Type == "order.completed" { enqueue(evt) }'
      }
    }
  ];

  const fmtUsd = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  const exportCsv = (filename, rows) => {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return { ico, NAV, SAAS_KPIS, MONTHS, MRR_SERIES, ARR_SERIES, PLANS, CHANNELS, INITIAL_ORDERS, PRODUCTS, DOC_SECTIONS, fmtUsd, exportCsv };
})();
