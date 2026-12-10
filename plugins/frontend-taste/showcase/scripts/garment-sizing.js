export const SIZE_ORDER = ["XS", "S", "M", "L", "XL"];

export const SIZE_SCALE = {
  XS: { sx: 0.90, sy: 0.92, height: "160–168 cm", weight: "52–61 kg" },
  S: { sx: 0.95, sy: 0.96, height: "167–175 cm", weight: "60–69 kg" },
  M: { sx: 1.00, sy: 1.00, height: "174–182 cm", weight: "68–78 kg" },
  L: { sx: 1.055, sy: 1.04, height: "180–188 cm", weight: "77–88 kg" },
  XL: { sx: 1.11, sy: 1.08, height: "186–195 cm", weight: "87–99 kg" },
};

const BLOCKS = {
  riviera: { fit: "Boxy camp drape", base: [52, 67, 45, 22], step: [3, 2, 1.8, 1.0], stock: { XS: 3, S: 5, M: 7, L: 4, XL: 2 } },
  thornfield: { fit: "Drop-shoulder heavy", base: [54, 68, 50, 21], step: [3.2, 2.2, 2.0, 0.9], stock: { XS: 4, S: 6, M: 9, L: 5, XL: 3 } },
  "bone-tee": { fit: "Structured regular", base: [49, 66, 44, 20], step: [2.8, 2.0, 1.6, 0.8], stock: { XS: 5, S: 8, M: 6, L: 4, XL: 2 } },
  "polo-forest": { fit: "Tailored resort", base: [48, 66, 43, 21], step: [2.6, 2.0, 1.5, 0.8], stock: { XS: 2, S: 5, M: 6, L: 3, XL: 2 } },
  "oxford-sky": { fit: "Relaxed overshirt", base: [53, 71, 45, 60], step: [2.8, 2.0, 1.6, 1.5], stock: { XS: 3, S: 4, M: 7, L: 5, XL: 2 } },
  breton: { fit: "Classic maritime", base: [50, 65, 44, 58], step: [2.8, 2.0, 1.6, 1.4], stock: { XS: 3, S: 6, M: 5, L: 4, XL: 2 } },
  "cardigan-olive": { fit: "Lofty relaxed knit", base: [53, 66, 46, 61], step: [3.0, 2.0, 1.8, 1.4], stock: { XS: 2, S: 3, M: 5, L: 3, XL: 1 } },
  "henley-brick": { fit: "Contoured thermal", base: [47, 66, 42, 60], step: [2.6, 2.0, 1.5, 1.3], stock: { XS: 4, S: 6, M: 7, L: 4, XL: 2 } },
  "hoodie-heather": { fit: "Oversized fleece", base: [57, 67, 53, 59], step: [3.4, 2.2, 2.2, 1.4], stock: { XS: 3, S: 5, M: 8, L: 6, XL: 3 } },
  "oversized-ochre": { fit: "Boxy studio tee", base: [55, 69, 51, 22], step: [3.2, 2.2, 2.0, 0.9], stock: { XS: 4, S: 7, M: 6, L: 5, XL: 2 } },
};

export function getSizeSpec(garmentId, size, unit = "cm") {
  const b = BLOCKS[garmentId] || BLOCKS.riviera;
  const idx = Math.max(0, SIZE_ORDER.indexOf(size));
  const raw = b.base.map((v, k) => v + b.step[k] * idx);
  const fmt = (cm) => (unit === "in" ? `${(cm / 2.54).toFixed(1)}"` : `${Math.round(cm)} cm`);
  const meta = SIZE_SCALE[size] || SIZE_SCALE.M;
  return {
    fit: b.fit,
    chest: fmt(raw[0] * 2),
    length: fmt(raw[1]),
    shoulder: fmt(raw[2]),
    sleeve: fmt(raw[3]),
    height: meta.height,
    weight: meta.weight,
    sx: meta.sx,
    sy: meta.sy,
    baseStock: b.stock[size] ?? 4,
  };
}

export function getRemainingStock(garmentId, size, bag) {
  const b = BLOCKS[garmentId] || BLOCKS.riviera;
  const base = b.stock[size] ?? 4;
  const inBag = bag.reduce((sum, it) => sum + (it.id === garmentId && it.size === size ? it.qty : 0), 0);
  return Math.max(0, base - inBag);
}
