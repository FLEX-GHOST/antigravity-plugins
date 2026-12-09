# Responsive Images, LCP Media & Definitive SVG Favicon Pipeline

Grounded in `web.dev/articles/responsive-images`, `web.dev/articles/fetch-priority`, and Evil Martians' definitive 6-file favicon standard.

## 1. LCP Hero Image Standard

- **Never** set `loading="lazy"` on the above-the-fold LCP image.
- Always declare intrinsic `width` and `height` (plus CSS `aspect-ratio` / `h-auto w-full object-cover`) so the browser reserves layout space before download (`CLS = 0`).
- Prioritize the single hero LCP image with `fetchpriority="high"` and `decoding="sync"` (or omit `decoding="async"` on LCP); reserve `loading="lazy"` and `decoding="async"` for below-the-fold images.
- Keep `src` in `<img>` pointing directly to a discoverable URL (avoid hiding LCP inside CSS `background-image` without `<link rel="preload" as="image" fetchpriority="high">` or JS-injected elements).

```html
<picture>
  <source
    type="image/avif"
    srcset="/hero-640.avif 640w, /hero-1280.avif 1280w, /hero-1920.avif 1920w"
    sizes="(max-width: 768px) 100vw, 1280px"
  />
  <source
    type="image/webp"
    srcset="/hero-640.webp 640w, /hero-1280.webp 1280w, /hero-1920.webp 1920w"
    sizes="(max-width: 768px) 100vw, 1280px"
  />
  <img
    src="/hero-1280.jpg"
    alt="Descriptive subject text grounded in the product"
    width="1280"
    height="720"
    fetchpriority="high"
  />
</picture>
```

### Format Decision Matrix

| Content Kind | Best Format | Notes |
| :--- | :--- | :--- |
| **Logos, icons, line art, diagrams** | **SVG** (minified via SVGO) | Resolution-independent; use `image/svg+xml` |
| **Photographs & editorial stills** | **AVIF** → **WebP** → **JPEG** fallback | Generate `640`, `960`, `1280`, `1920` width cuts |
| **Transparent product renders / UI screenshots** | **AVIF** → **WebP** → **PNG** fallback | Never serve uncompressed multi-MB raw PNGs |
| **Looping product demos / micro-video** | **MP4 (H.264)** / **WebM (AV1/VP9)** | `<video autoplay muted loop playsinline poster="...">` instead of heavy GIFs |

## 2. Definitive 6-File Favicon Stack (Evil Martians Standard)

Avoid bloated 25-file legacy favicon generators. Ship exactly **6 files** at the site root (never rename or hide `/favicon.ico`):

1. `/favicon.ico` — single `32x32` ICO for legacy clients & RSS/bookmark crawlers.
2. `/icon.svg` — scalable vector icon with optional `@media (prefers-color-scheme: dark)` inside `<style>`.
3. `/apple-touch-icon.png` — `180x180` PNG (opaque background + ~10–15% padding, because iOS rounds corners automatically).
4. `/icon-192.png` — `192x192` PNG for Android home screens.
5. `/icon-512.png` — `512x512` PNG for splash screens and PWAs.
6. `/icon-mask.png` — `512x512` PNG (`"purpose": "maskable"`, keep critical mark inside the central 80% safe circle `409px` diameter).

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
```

`manifest.webmanifest`:
```json
{
  "icons": [
    { "src": "/icon-192.png", "type": "image/png", "sizes": "192x192" },
    { "src": "/icon-mask.png", "type": "image/png", "sizes": "512x512", "purpose": "maskable" },
    { "src": "/icon-512.png", "type": "image/png", "sizes": "512x512" }
  ]
}
```

### Adaptive Light/Dark SVG Favicon
**NEVER use `stroke="currentColor"` or transparent black outlines inside an external `<link rel="icon" type="image/svg+xml">` favicon** — outside inline DOM inheritance, `currentColor` resolves to `#000000` black and vanishes on dark browser tabs! Either render a solid high-contrast geometric emblem tile (`fill="#2563EB"` + pure white mark, verified via `logo-design/scripts/svg_audit.py`) OR include an explicit `@media (prefers-color-scheme: dark)` rule inside `<style>`:
```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <style>
    .fg { fill: #0f172a; }
    @media (prefers-color-scheme: dark) {
      .fg { fill: #f8fafc; }
    }
  </style>
  <rect class="fg" x="6" y="6" width="20" height="20" rx="5"/>
</svg>
```

## 3. Social / OpenGraph Preview Assets

- **OpenGraph (`og:image`) & Twitter/X (`summary_large_image`):** `1200x630` px (`1.91:1`), keep headline & logo inside a central `1040x480` safe zone to prevent circular/square feed cropping.
- Serve as **absolute `https://` URL** in `<meta property="og:image">` and include `og:image:width`, `og:image:height`, and `og:image:alt`.
- Do **not** use SVG for `og:image` (most social/messaging crawlers including Telegram, X, Discord, and WhatsApp ignore SVG `og:image` — export PNG or JPEG under `1 MB`).

## 4. Subtle Lightweight Vector Surface Grain

Use inline SVG `feTurbulence` **only** when the visual direction calls for tactile editorial paper/film warmth (keep opacity `0.03–0.06`, `pointer-events: none`, static — **never animate `feTurbulence` or blur filters per frame**):

```css
.paper-grain::after {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.035;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
```
