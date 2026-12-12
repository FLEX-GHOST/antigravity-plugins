window.ATLAS_DATA = (() => {
  const ICONS = {
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>',
    chartCol: '<path d="M3 3v16a2 2 0 0 0 2 2h16m-3-4V9m-5 8V5M8 17v-3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>',
    chartLine: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    calendar: '<path d="M8 2v4m8-4v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    workflow: '<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
    creditCard: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20M6 15h4"/>',
    sliders: '<path d="M10 5H3m9 14H3M14 3v4m2 10v4m5-9h-9m9 7h-5m5-14h-7m-6 5v4m0-2H3"/>',
    panelLeft: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0m-10.47-5.674A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7m7 7H5"/>',
    arrowUpRight: '<path d="M7 7h10v10M7 17 17 7"/>',
    arrowDownRight: '<path d="m7 7 10 10m0-10v10H7"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    download: '<path d="M12 15V3m9 12v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    dollar: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8m4 2V6"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    alert: '<path d="M3 9.101v5.798c0 .53.211 1.039.586 1.415l4.1 4.1c.375.375.884.586 1.415.586H14.9a2 2 0 0 0 1.414-.586l4.1-4.1c.375-.375.586-.884.586-1.415V9.101c0-.53-.211-1.039-.586-1.415l-4.1-4.1A2 2 0 0 0 14.9 3H9.101c-.53 0-1.039.211-1.415.586l-4.1 4.1A2 2 0 0 0 3 9.101M12 8v4m0 4h.01"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>'
  };

  const iconSvg = (name) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.compass}</svg>`;

  const NAV_ITEMS = [
    { id: "command", group: "core", icon: "compass", dock: true },
    { id: "analytics", group: "core", icon: "chartCol", dock: true },
    { id: "audience", group: "core", icon: "globe", dock: true },
    { id: "revenue", group: "core", icon: "chartLine", dock: false },
    { id: "retention", group: "intel", icon: "repeat", dock: false },
    { id: "operations", group: "intel", icon: "layers", dock: true, badgeType: "approvals" },
    { id: "calendar", group: "intel", icon: "calendar", dock: false },
    { id: "inbox", group: "intel", icon: "inbox", dock: false, badgeType: "inbox" },
    { id: "workflows", group: "ops", icon: "workflow", dock: false },
    { id: "team", group: "ops", icon: "users", dock: false },
    { id: "billing", group: "ops", icon: "creditCard", dock: false },
    { id: "glasslab", group: "ops", icon: "sliders", dock: true }
  ];

  const METRICS = {
    "7d": {
      revenue: 11600, orders: 319, visitors: 2184, automation: 304, subscribers: 1847, revenueChange: "+4.7%",
      axis: ["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"],
      axisAr: ["ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت", "أحد", "إثنين"],
      collected: [1.2, 1.5, 1.35, 1.9, 1.59, 1.72, 2.34], costs: [0.8, 0.92, 0.72, 0.85, 1.04, 1.01, 0.84], devices: [54, 38, 8]
    },
    "30d": {
      revenue: 47200, orders: 1328, visitors: 8344, automation: 1284, subscribers: 1847, revenueChange: "+8.3%",
      axis: ["Oct 19", "Oct 24", "Oct 29", "Nov 3", "Nov 8", "Nov 13", "Nov 17"],
      axisAr: ["19 أكتوبر", "24 أكتوبر", "29 أكتوبر", "3 نوفمبر", "8 نوفمبر", "13 نوفمبر", "17 نوفمبر"],
      collected: [5.5, 6.4, 5.2, 7.6, 6.8, 7.1, 8.6], costs: [4.3, 4.85, 4.52, 4.2, 5.85, 5.15, 5.5], devices: [56, 36, 8]
    },
    "90d": {
      revenue: 126100, orders: 3728, visitors: 24132, automation: 3562, subscribers: 1847, revenueChange: "+13.4%",
      axis: ["Aug 20", "Sep 4", "Sep 19", "Oct 4", "Oct 19", "Nov 3", "Nov 17"],
      axisAr: ["20 أغسطس", "4 سبتمبر", "19 سبتمبر", "4 أكتوبر", "19 أكتوبر", "3 نوفمبر", "17 نوفمبر"],
      collected: [13.7, 16.2, 15.4, 16.8, 18.6, 20.4, 25.0], costs: [10.2, 11.2, 12.1, 11.16, 13.4, 13.1, 14.9], devices: [58, 33, 9]
    }
  };

  const AUTOMATION_WEEK = [
    { label: "Tue", labelAr: "ثلاثاء", complete: 108, review: 10 },
    { label: "Wed", labelAr: "أربعاء", complete: 176, review: 11 },
    { label: "Thu", labelAr: "خميس", complete: 138, review: 14 },
    { label: "Fri", labelAr: "جمعة", complete: 213, review: 19 },
    { label: "Sat", labelAr: "سبت", complete: 155, review: 12 },
    { label: "Sun", labelAr: "أحد", complete: 161, review: 15 },
    { label: "Mon", labelAr: "إثنين", complete: 238, review: 14 }
  ];

  const BUDGET_ROWS = [
    { period: "Oct 19–25", periodAr: "19–25 أكتوبر", shortAr: "19 أكت", desktop: 3820, mobile: 3940 },
    { period: "Oct 26–Nov 1", periodAr: "26 أكت–1 نوف", shortAr: "26 أكت", desktop: 4180, mobile: 4090 },
    { period: "Nov 2–8", periodAr: "2–8 نوفمبر", shortAr: "2 نوف", desktop: 3940, mobile: 4310 },
    { period: "Nov 9–15", periodAr: "9–15 نوفمبر", shortAr: "9 نوف", desktop: 4510, mobile: 4480 },
    { period: "Nov 16–22", periodAr: "16–22 نوفمبر", shortAr: "16 نوف", desktop: 4290, mobile: 4210 },
    { period: "Nov 23–30", periodAr: "23–30 نوفمبر", shortAr: "23 نوف", desktop: 4088, mobile: 3980 }
  ];

  const RADAR_DATA = [
    { en: "Revenue", ar: "الإيرادات", val: 88 },
    { en: "Automation", ar: "الأتمتة", val: 94 },
    { en: "Retention", ar: "الاحتفاظ", val: 82 },
    { en: "Support", ar: "الدعم", val: 79 },
    { en: "Latency", ar: "السرعة", val: 91 },
    { en: "Security", ar: "الأمان", val: 96 }
  ];

  const GLOBE_REGIONS = [
    { id: "mena", en: "Baghdad · MENA", ar: "بغداد · الشرق الأوسط", lat: 33.3, lon: 44.4, users: "3,420", growth: "+24%" },
    { id: "gcc", en: "Dubai · GCC", ar: "دبي · الخليج", lat: 25.2, lon: 55.3, users: "2,180", growth: "+19%" },
    { id: "eu", en: "London · EU", ar: "لندن · أوروبا", lat: 51.5, lon: -0.1, users: "4,890", growth: "+14%" },
    { id: "us", en: "San Francisco · US", ar: "سان فرانسيسكو · أمريكا", lat: 37.7, lon: -122.4, users: "6,140", growth: "+11%" },
    { id: "apac", en: "Tokyo · APAC", ar: "طوكيو · آسيا", lat: 35.6, lon: 139.7, users: "2,910", growth: "+16%" }
  ];

  const COHORTS = [
    { month: "Jul 26", monthAr: "يوليو 26", vals: [100, 91, 86, 82, 79, 77] },
    { month: "Aug 26", monthAr: "أغسطس 26", vals: [100, 93, 88, 84, 81, 0] },
    { month: "Sep 26", monthAr: "سبتمبر 26", vals: [100, 92, 87, 85, 0, 0] },
    { month: "Oct 26", monthAr: "أكتوبر 26", vals: [100, 94, 90, 0, 0, 0] },
    { month: "Nov 26", monthAr: "نوفمبر 26", vals: [100, 95, 0, 0, 0, 0] },
    { month: "Dec 26", monthAr: "ديسمبر 26", vals: [100, 0, 0, 0, 0, 0] }
  ];

  const INITIAL_WORK = [
    { id: "OP-241", name: "Refund approval", nameAr: "موافقة استرداد مالي", desc: "A Stripe refund exception ($1,420) is ready for owner sign-off.", descAr: "طلب استرداد عبر Stripe بقيمة 1,420$ جاهز لاعتماد المالك.", tool: "Stripe", owner: "Finance", ownerAr: "المالية", status: "review", time: "10:42", conf: "96%" },
    { id: "OP-238", name: "Renewal batch cap", nameAr: "مراجعة دفعة التجديد", desc: "Approve first 250 enterprise renewal notices before dispatch.", descAr: "اعتماد أول 250 إشعار تجديد للمؤسسات قبل الإرسال.", tool: "HubSpot", owner: "Marketing", ownerAr: "التسويق", status: "review", time: "10:16", conf: "91%" },
    { id: "OP-236", name: "VIP pricing tier", nameAr: "تحديث تسعيرة VIP", desc: "AI agent prepared revised annual tier quote for Al-Noor Group.", descAr: "وكيل الذكاء جهّز عرض السعر السنوي المعدّل لمجموعة النور.", tool: "Salesforce", owner: "Sales", ownerAr: "المبيعات", status: "review", time: "09:58", conf: "89%" },
    { id: "OP-235", name: "Low-stock replenishment", nameAr: "تعويض المخزون المنخفض", desc: "23 high-velocity SKUs queued for supplier purchase order.", descAr: "23 منتجاً سريع الدوران جاهز لطلب التوريد القادم.", tool: "Shopify", owner: "Operations", ownerAr: "العمليات", status: "scheduled", time: "15:00", conf: "98%" },
    { id: "OP-232", name: "Sync 142 orders", nameAr: "مزامنة 142 طلباً", desc: "Updating CRM and warehouse fulfillment records continuously.", descAr: "تحديث سجلات الـ CRM والمستودع للطلبات المؤكدة لحظياً.", tool: "Shopify", owner: "Operations", ownerAr: "العمليات", status: "running", time: "09:52", conf: "99%" },
    { id: "OP-229", name: "Lead enrichment", nameAr: "إثراء بيانات العملاء", desc: "Matching incoming inquiries to enterprise revenue accounts.", descAr: "مطابقة الاستفسارات الواردة مع حسابات المبيعات المؤسسية.", tool: "HubSpot", owner: "Sales", ownerAr: "المبيعات", status: "running", time: "09:23", conf: "94%" },
    { id: "OP-227", name: "Duplicate billing profile", nameAr: "تكرار ملف الفوترة", desc: "Two CRM records share a billing tax ID — merge paused.", descAr: "سجلّان يشتركان بنفس الرقم الضريبي — تم إيقاف الدمج مؤقتاً.", tool: "Salesforce", owner: "Operations", ownerAr: "العمليات", status: "exceptions", time: "09:06", conf: "72%" }
  ];

  const ACTIVITY = [
    { event: "Order records validated", eventAr: "تم التحقق من سجلات الطلبات", source: "Shopify", status: "Complete", time: "10:38" },
    { event: "Refund routed to owner", eventAr: "إحالة الاسترداد لمراجعة المالك", source: "Stripe", status: "Needs review", time: "10:24" },
    { event: "Renewal sequence scheduled", eventAr: "جدولة حملة التجديد السنوي", source: "HubSpot", status: "Scheduled", time: "10:07" },
    { event: "Executive digest delivered", eventAr: "تسليم الملخص التنفيذي الصباحي", source: "Reports", status: "Complete", time: "09:51" },
    { event: "Duplicate merge paused", eventAr: "إيقاف دمج الحساب المكرر", source: "Salesforce", status: "Exceptions", time: "09:06" }
  ];

  const AGENDA = [
    { day: 12, time: "09:30", title: "Executive Revenue Briefing", titleAr: "إيجاز الإيرادات التنفيذي", cal: "Leadership", calAr: "القيادة", now: false },
    { day: 12, time: "11:00", title: "MENA Enterprise Rollout Review", titleAr: "مراجعة إطلاق الشرق الأوسط", cal: "Operations", calAr: "العمليات", now: true },
    { day: 12, time: "14:15", title: "Liquid Glass v3 Design Sign-off", titleAr: "اعتماد تصميم الزجاج السائل v3", cal: "Product", calAr: "المنتج", now: false },
    { day: 12, time: "16:30", title: "Q4 Automated Billing Audit", titleAr: "تدقيق الفوترة التلقائية للربع الرابع", cal: "Finance", calAr: "المالية", now: false },
    { day: 14, time: "10:00", title: "Supplier Inventory Sync", titleAr: "مزامنة مخزون الموردين", cal: "Operations", calAr: "العمليات", now: false },
    { day: 18, time: "13:00", title: "Board Telemetry Deck Prep", titleAr: "تجهيز عرض مجلس الإدارة", cal: "Leadership", calAr: "القيادة", now: false }
  ];

  const WORKFLOW_NODES = [
    { id: "n1", step: "01", en: "Webhook Trigger", ar: "مشغّل Webhook", descEn: "Captures Stripe & Shopify order events in <18ms.", descAr: "يلتقط أحداث Stripe وShopify بأقل من 18ms." },
    { id: "n2", step: "02", en: "AI Risk & Enrich", ar: "تحليل وإثراء بالذكاء", descEn: "Scores account value, region, and refund policy.", descAr: "يقيّم قيمة الحساب والمنطقة وسياسة الاسترداد." },
    { id: "n3", step: "03", en: "Owner Approval Gate", ar: "بوابة موافقة المالك", descEn: "Routes exceptions > $500 to Bell & Inbox queue.", descAr: "يحوّل الاستثناءات فوق 500$ لقائمة الإشعارات." },
    { id: "n4", step: "04", en: "Ledger & CRM Sync", ar: "مزامنة الدفتر والـ CRM", descEn: "Commits verified rows and exports audit CSV.", descAr: "يثبّت السجلات المؤكدة ويحفظ سجل التدقيق." }
  ];

  const TEAM_MEMBERS = [
    { name: "Zaid Al-Mansoor", nameAr: "زيد المنصور", role: "Owner", roleAr: "مالك النظام", region: "Baghdad · IQ", regionAr: "بغداد · العراق", status: "Complete", mfa: "Passkey", mfaAr: "مفتاح مرور" },
    { name: "Lina Haddad", nameAr: "لينا حداد", role: "Finance", roleAr: "المالية", region: "Dubai · AE", regionAr: "دبي · الإمارات", status: "Complete", mfa: "Passkey", mfaAr: "مفتاح مرور" },
    { name: "Tariq Al-Khatib", nameAr: "طارق الخطيب", role: "Operations", roleAr: "العمليات", region: "Amman · JO", regionAr: "عمّان · الأردن", status: "Running", mfa: "Authenticator", mfaAr: "تطبيق مصادقة" },
    { name: "Nadia Vance", nameAr: "نادية فانس", role: "Engineering", roleAr: "الهندسة", region: "London · UK", regionAr: "لندن · بريطانيا", status: "Complete", mfa: "Hardware Key", mfaAr: "مفتاح أمان" },
    { name: "Omar Kareem", nameAr: "عمر كريم", role: "Sales", roleAr: "المبيعات", region: "Riyadh · SA", regionAr: "الرياض · السعودية", status: "Scheduled", mfa: "Passkey", mfaAr: "مفتاح مرور" }
  ];

  const INVOICES = [
    { id: "INV-2026-12", date: "Dec 01, 2026", dateAr: "01 ديسمبر 2026", amount: 2400, status: "Complete" },
    { id: "INV-2026-11", date: "Nov 01, 2026", dateAr: "01 نوفمبر 2026", amount: 2400, status: "Complete" },
    { id: "INV-2026-10", date: "Oct 01, 2026", dateAr: "01 أكتوبر 2026", amount: 2150, status: "Complete" },
    { id: "INV-2026-09", date: "Sep 01, 2026", dateAr: "01 سبتمبر 2026", amount: 2150, status: "Complete" }
  ];

  const INITIAL_NOTIFS = [
    { id: "N-1", workId: "OP-241", kind: "approval", group: "today", read: false, icon: "dollar", tone: "coral", tool: "Stripe", time: "12m", timeAr: "منذ 12 د", title: "Refund exception ready ($1,420)", titleAr: "موافقة استرداد مالي (1,420$)", body: "Finance flagged order #4819 for owner sign-off · 96% confidence.", bodyAr: "قسم المالية جهّز طلب الاسترداد #4819 لاعتماد المالك · ثقة 96%." },
    { id: "N-2", workId: "OP-238", kind: "approval", group: "today", read: false, icon: "workflow", tone: "teal", tool: "HubSpot", time: "38m", timeAr: "منذ 38 د", title: "Enterprise renewal batch cap", titleAr: "اعتماد دفعة تجديد المؤسسات", body: "First 250 renewal notices queued and ready for dispatch.", bodyAr: "أول 250 إشعار تجديد للمؤسسات جاهز للإرسال." },
    { id: "N-3", workId: "OP-236", kind: "approval", group: "today", read: false, icon: "users", tone: "blue", tool: "Salesforce", time: "1h", timeAr: "منذ ساعة", title: "VIP annual quote for Al-Noor Group", titleAr: "عرض تسعيرة VIP لمجموعة النور", body: "AI agent drafted revised tier terms awaiting your approval.", bodyAr: "وكيل الذكاء أعدّ شروط الباقة السنوية بانتظار موافقتك." },
    { id: "N-4", workId: "OP-227", kind: "alert", group: "today", read: false, icon: "alert", tone: "coral", tool: "Salesforce", time: "2h", timeAr: "منذ ساعتين", title: "Duplicate tax ID merge paused", titleAr: "إيقاف دمج ملف فوترة مكرر", body: "Two CRM records share a billing profile — review exception.", bodyAr: "سجلّان يشتركان بنفس الرقم الضريبي — يرجى مراجعة الاستثناء." },
    { id: "N-5", workId: null, kind: "system", group: "earlier", read: true, icon: "shield", tone: "teal", tool: "ATLAS", time: "Yesterday", timeAr: "أمس", title: "Executive digest delivered", titleAr: "تم تسليم الملخص التنفيذي", body: "Weekly revenue ($47.2k, +8.3%) & cohort report archived.", bodyAr: "تم حفظ تقرير الإيرادات الأسبوعي (47.2k$، +8.3%)." },
    { id: "N-6", workId: null, kind: "system", group: "earlier", read: true, icon: "activity", tone: "teal", tool: "Shopify", time: "Yesterday", timeAr: "أمس", title: "142 warehouse orders synced", titleAr: "مزامنة 142 طلباً مع المستودع", body: "Zero connector errors across MENA & EU fulfillment hubs.", bodyAr: "تمت المزامنة دون أخطاء عبر مراكز الشرق الأوسط وأوروبا." }
  ];

  const SCENES = [
    { id: "alpine", en: "Alpine Fjord Dawn", ar: "مضيق الألب الفجري", src: "assets/background.jpg" },
    { id: "dusk", en: "Coastal Dusk", ar: "غسق الساحل", src: "assets/coastal-dusk.webp" },
    { id: "mist", en: "Alabaster Dunes Mist", ar: "ضباب الكثبان الهادئ", src: "assets/coastal-mist.jpg" }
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
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return { iconSvg, NAV_ITEMS, METRICS, AUTOMATION_WEEK, BUDGET_ROWS, RADAR_DATA, GLOBE_REGIONS, COHORTS, INITIAL_WORK, INITIAL_NOTIFS, ACTIVITY, AGENDA, WORKFLOW_NODES, TEAM_MEMBERS, INVOICES, SCENES, formatters, downloadCsv };
})();
