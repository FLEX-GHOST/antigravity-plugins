const SUB_SITES = [
  {
    href: "sites/aura-parfum/index.html",
    badge: "6 Fragrance Worlds",
    kicker: "Haute Parfumerie · Standalone Sub-Site",
    title: "AURA — Luxury Fragrance House",
    desc: "Six full-bleed atmospheric worlds (Rose Noir, Ocean Blue, Vanilla Silk, Wild Forest, Midnight, Golden Oud) with live petals, sunbeams, silk & smoke physics, chromatic mist transitions, and 3-column olfactory HUD.",
    img: "sites/aura-parfum/assets/rose-noir.webp",
    alt: "AURA Rose Noir full-bleed ruby crystal perfume atmosphere",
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

export function mountWorldsHub(root) {
  if (!root) return;
  root.className = "worlds-grid";
  root.innerHTML = SUB_SITES.map((s) => `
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
          <span>Full Standalone Experience</span>
          <span class="world-arrow">${s.cta}<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
        </div>
      </div>
    </a>
  `).join("");
}
