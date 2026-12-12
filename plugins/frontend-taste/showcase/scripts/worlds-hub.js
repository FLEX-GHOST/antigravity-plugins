const DASHBOARD_SITES = [
  {
    href: "sites/atlas-glass/index.html",
    badge: "Liquid Glass v3 · AR / EN",
    kicker: "ATLAS Workspace · 12-View Bilingual Liquid Glass Suite",
    title: "ATLAS v3 — Bilingual Liquid Glass",
    desc: "12-view Arabic RTL & English LTR Liquid Glass dashboard with expandable searchable icon rail, draggable 3D globe & Sankey flows, radar & cohort heatmap, 4-lane Operations Kanban, AI Workflow tracer, live Glass Material Lab (frost/tint/3 backdrops), and Bell-anchored notifications.",
    img: "sites/atlas-glass/assets/background.jpg",
    alt: "ATLAS v3 misty alpine fjord dawn backdrop behind bilingual Liquid Glass workspace",
    cta: "Launch ATLAS v3",
  },
  {
    href: "sites/weatherly-glass/index.html",
    badge: "visionOS Glass · Live Map",
    kicker: "Weatherly · Full Liquid Glass Atmospheric Dashboard",
    title: "Weatherly — Liquid Glass Weather",
    desc: "Full original visionOS-grade Liquid Glass weather dashboard with dusk atmospheric canvas, interactive Recharts temperature graphs, Leaflet radar map, Calendar, Compare & Favorites views.",
    img: "sites/weatherly-glass/casablanca_dusk.webp",
    alt: "Weatherly Liquid Glass dusk coastal twilight atmospheric backdrop",
    cta: "Launch Weatherly",
  },
  {
    href: "sites/zenith-saas/dashboard/index.html",
    badge: "Next.js 16 · 50+ Pages",
    kicker: "Zenith Dashboard · Full Achromatic SaaS Admin Suite",
    title: "Zenith — Full SaaS Admin (50+ Pages)",
    desc: "Complete ready-made Next.js 16 + React 19 + shadcn/ui + Tailwind v4 suite: Dashboard, SaaS, Analytics, CRM, eCommerce, Orders, Products, Customers, Invoices, Kanban, Calendar, AI Chat, Mail & Docs.",
    img: "sites/zenith-saas/zenith-preview.svg",
    alt: "Zenith achromatic OKLCH enterprise SaaS dashboard preview",
    cta: "Launch Zenith",
  },
  {
    href: "sites/flyon-ecommerce/index.html",
    badge: "StoreOps · Live Inventory",
    kicker: "eCommerce Admin · Clean Fulfillment, Catalog & Payouts",
    title: "StoreOps — eCommerce Operations",
    desc: "Rebuilt clear eCommerce operations dashboard with 7D/30D/90D sales & order curves, warehouse fulfillment pipeline, live Order status updates & CSV export, real product photo inventory (+25 restock), and buyer payouts.",
    img: "sites/flyon-ecommerce/storeops-preview.svg",
    alt: "StoreOps clean eCommerce operations dashboard preview",
    cta: "Launch StoreOps",
  },
];

const SENSORY_SITES = [
  {
    href: "sites/aura-parfum/index.html",
    badge: "8 Royal Worlds · AR / EN",
    kicker: "Haute Parfumerie · Bilingual Sub-Site",
    title: "AURA — دار العطور الملكية",
    desc: "Eight bilingual Arabic-first sensory fragrance worlds led by Sheikh Zayed Royal Oud, Royal Taif Rose, Rose Noir, and White Saffron — frameless 3-column cinema HUD, live volumetric oud smoke, Gaussian sunbeams, atomizer mist & bag drawer.",
    img: "sites/aura-parfum/assets/sheikh-zayed-card.webp",
    alt: "AURA Sheikh Zayed Royal Oud studio perfume flacon with glowing golden incense",
    cta: "Launch AURA",
  },
  {
    href: "sites/pour-club/index.html",
    badge: "8 Ritual Drinks",
    kicker: "Specialty Matcha & Espresso · Standalone Sub-Site",
    title: "THE POUR CLUB — Sensory Café",
    desc: "Eight floating cutout iced drinks over giant display typography with full-screen fluid-wave splash transitions, orbiting botanicals, 4-column Matcha & Coffee menus, and a live Pour Customizer.",
    img: "sites/pour-club/assets/classic-matcha.webp",
    alt: "THE POUR CLUB iced ceremonial matcha latte splash",
    cta: "Launch Pour Club",
  },
  {
    href: "sites/sushi-verse/index.html",
    badge: "2.5D Conveyor",
    kicker: "Japanese Culinary Cinema · Standalone Sub-Site",
    title: "SUSHI VERSE — Art of Japanese Cuisine",
    desc: "Upright elliptical 6-plate conveyor with drag inertia & snap, interactive chopstick lift choreography, scrubbed layer assembly, and a Build-Your-Own Sushi Roll studio.",
    img: "sites/sushi-verse/assets/emerald-dragon.webp",
    alt: "SUSHI VERSE Emerald Dragon avocado roll on lacquer plate",
    cta: "Launch Sushi Verse",
  },
];

const renderCard = (s) => `
  <a class="world-card" href="${s.href}">
    <div class="world-poster">
      <img src="${s.img}" alt="${s.alt}" loading="lazy" decoding="async" />
      <span class="world-tag">${s.badge}</span>
    </div>
    <div class="world-body">
      <span class="world-kicker">${s.kicker}</span>
      <h3 class="world-title">${s.title}</h3>
      <p class="world-desc">${s.desc}</p>
      <div class="world-foot">
        <span>Full Standalone App</span>
        <span class="world-arrow">${s.cta}<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
      </div>
    </div>
  </a>`;

export function mountWorldsHub(root) {
  if (!root) return;
  root.className = "worlds-stack";
  root.innerHTML = `
    <div class="worlds-grid worlds-dashboards-grid">${DASHBOARD_SITES.map(renderCard).join("")}</div>
    <div class="worlds-grid">${SENSORY_SITES.map(renderCard).join("")}</div>`;
}
