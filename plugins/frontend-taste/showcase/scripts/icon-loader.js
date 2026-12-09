let cachePromise = null;

export function loadShowcaseIcons() {
  if (!cachePromise) {
    cachePromise = fetch("assets/showcase-icons.json")
      .then((r) => r.json())
      .catch(() => ({ solarNav: {}, lucideNav: {}, lucideLab: [], solarLab: [] }));
  }
  return cachePromise;
}

export function svgMarkup(icon, size = 20, extraClass = "") {
  if (!icon) return "";
  const isStroke = icon.family === "lucide" || icon.family === "tabler" || icon.family === "hugeicons" || icon.family === "heroicons";
  const body = isStroke ? icon.body.replace(/<(path|circle|rect|line|polyline|polygon)\b/g, '<$1 pathLength="1"') : icon.body;
  const cls = extraClass ? ` class="${extraClass}"` : "";
  return `<svg${cls} width="${size}" height="${size}" viewBox="${icon.vb || icon.viewBox || "0 0 24 24"}" fill="none" aria-hidden="true">${body}</svg>`;
}
