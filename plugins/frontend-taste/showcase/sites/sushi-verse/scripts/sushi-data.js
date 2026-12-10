export const SUSHI_DISHES = [
  {
    id: "salmon-sensation",
    num: "01",
    name: "Salmon Sensation",
    desc: "Flame-kissed Atlantic salmon belly draped over warm vinegar shari, toasted sesame, and shaved Kyoto scallions.",
    ingredients: ["Seared Salmon", "Koshihikari Shari", "Toasted Sesame", "Scallions"],
    img: "assets/salmon-sensation.webp",
  },
  {
    id: "crimson-tuna",
    num: "02",
    name: "Crimson Tuna",
    desc: "Marbled bluefin chutoro glazed with aged nikiri soy, hand-grated Shizuoka wasabi, and tender pink gari.",
    ingredients: ["Bluefin Chutoro", "Shizuoka Wasabi", "Pickled Ginger", "Aged Nikiri"],
    img: "assets/crimson-tuna.webp",
  },
  {
    id: "emerald-dragon",
    num: "03",
    name: "Emerald Dragon",
    desc: "Velvety fanned Hass avocado layered atop crisp cucumber, roasted Ariake nori, and delicate tempura flakes.",
    ingredients: ["Fanned Avocado", "Crisp Cucumber", "Ariake Nori", "Tempura Crunch"],
    img: "assets/emerald-dragon.webp",
  },
  {
    id: "golden-tempura",
    num: "04",
    name: "Golden Tempura",
    desc: "Feather-light crispy ebi tiger shrimp rolled inside warm seasoned rice with toasted sesame and umami tare.",
    ingredients: ["Ebi Shrimp", "Crisp Panko", "Sweet Tare", "Sesame Seeds"],
    img: "assets/golden-tempura.webp",
  },
  {
    id: "midnight-maki",
    num: "05",
    name: "Midnight Maki",
    desc: "Precision-cut toasted nori rolls bursting with sweet snow crab, vibrant orange tobiko roe, and crisp greens.",
    ingredients: ["Roasted Nori", "Tobiko Roe", "Snow Crab", "Micro Herbs"],
    img: "assets/midnight-maki.webp",
  },
  {
    id: "tokyo-signature",
    num: "06",
    name: "Tokyo Signature",
    desc: "Edomae slow-simmered sea eel anago lightly charred and lacquered in reduced sweet soy over hand-pressed shari.",
    ingredients: ["Seared Anago", "Reduced Tare", "Ariake Band", "Sakura Ceramic"],
    img: "assets/tokyo-signature.webp",
  },
];

export const ASSEMBLY_STEPS = [
  "01 · Warm Koshihikari Shari pressed at 37°C",
  "02 · Fresh grated Shizuoka wasabi bridge",
  "03 · Hand-sliced seared Atlantic salmon crown",
  "04 · Golden toasted white sesame scatter",
  "05 · Fine Kyoto scallions & brushed aged nikiri",
];

export const ROLL_OPTIONS = {
  rice: [
    { id: "white", label: "Koshihikari Shari", color: "oklch(0.95 0.018 82)" },
    { id: "black", label: "Forbidden Black Rice", color: "oklch(0.28 0.025 285)" },
  ],
  wrap: [
    { id: "nori", label: "Roasted Ariake Nori", color: "oklch(0.2 0.025 148)" },
    { id: "soy", label: "Golden Soy Sheet", color: "oklch(0.78 0.1 84)" },
  ],
  fish: [
    { id: "salmon", label: "Torched Salmon", color: "oklch(0.67 0.16 36)" },
    { id: "tuna", label: "Bluefin Chutoro", color: "oklch(0.49 0.17 18)" },
    { id: "avocado", label: "Emerald Avocado", color: "oklch(0.62 0.13 134)" },
  ],
  sauce: [
    { id: "nikiri", label: "Aged Nikiri Soy", color: "oklch(0.22 0.03 42)" },
    { id: "yuzu", label: "Yuzu Kosho Glaze", color: "oklch(0.78 0.13 96)" },
    { id: "spicy", label: "Smoked Chili Mayo", color: "oklch(0.64 0.16 48)" },
  ],
};
