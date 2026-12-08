export const BACK_PATH = "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z";

export const FRONT_PATH = "M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 176A22 22 0 0 1 318 198L22 198A22 22 0 0 1 0 176Z";

export const INITIAL_FOLDERS = [
  {
    id: "files",
    label: "My Files",
    tone: "light",
    place: "bottom-left",
    action: "add",
    art: "aurora",
    seed: 3,
    items: [
      { name: "Cover — final", meta: "PNG · 4.8 MB", art: "ember", seed: 19 },
      { name: "Moodboard", meta: "24 images", art: "dusk", seed: 41 },
      { name: "Brief.pdf", meta: "PDF · 1.2 MB" },
    ],
  },
  {
    id: "archives",
    label: "Archives",
    tone: "light",
    place: "top-left",
    action: "more",
    art: null,
    seed: 7,
    items: [
      { name: "Lookbook AW26", meta: "38 plates", art: "dusk", seed: 53 },
      { name: "Invoices", meta: "12 PDFs" },
      { name: "Shoot — Lisbon", meta: "RAW · 2.1 GB", art: "ember", seed: 71 },
      { name: "Contract.pdf", meta: "PDF · 320 KB" },
    ],
  },
  {
    id: "studio",
    label: "Studio Grade",
    metaOverride: "Wed 19 Aug",
    tone: "dark",
    place: "top-right",
    action: "none",
    art: "ember",
    seed: 11,
    items: [
      { name: "Stills", meta: "64 images", art: "verdant", seed: 29 },
      { name: "Edit notes", meta: "TXT · 4 KB" },
      { name: "Grade v3", meta: "DRX · 18 MB", art: "aurora", seed: 83 },
    ],
  },
];

export const EXTRA_FILES = [
  { name: "Dye_Sample.raw", meta: "RAW · 3.1 MB", art: "aurora", seed: 101 },
  { name: "Loom_Spec.pdf", meta: "PDF · 310 KB" },
  { name: "Studio_Cut.jpg", meta: "JPG · 1.9 MB", art: "verdant", seed: 137 },
];
