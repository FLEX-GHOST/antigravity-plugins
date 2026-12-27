---
name: modern-css-and-media
description: >-
  Source-verified Web Platform Baseline (2024–2026) modern CSS patterns,
  responsive AVIF/WebP image & definitive 6-file SVG favicon pipelines, and
  production Arabic RTL / bilingual bidi typography engineering. Use when
  choosing modern native CSS APIs without browser-support guesswork, optimizing
  hero/LCP images and favicons, or building Arabic / RTL / bilingual websites.
version: 1.1.0
license: MIT
---

# Modern CSS (Baseline 2024–2026), Web Media & Arabic RTL

Progressive-disclosure reference hub verified against `web.dev/baseline/{2024,2025,2026}`, MDN browser compatibility data, Evil Martians' favicon specification, and W3C Internationalization bidi guidelines.

## Reference Manuals

| Domain | Manual | Use When |
| :--- | :--- | :--- |
| **Baseline 2024–2026 CSS** | [baseline-css-2026.md](references/baseline-css-2026.md) | Choosing native CSS Anchor Positioning + `@position-try`, Scroll-Driven Animations, `@scope`, `contrast-color()`, `field-sizing`, `text-box-trim`, `shape()`, `@starting-style`, `light-dark()`, `oklch()`, Popover, Invoker commands, or checking Limited/Watch-list APIs (`@container scroll-state()`, `interpolate-size`, `calc-size()`). |
| **Responsive Media & Favicons** | [responsive-media-favicons.md](references/responsive-media-favicons.md) | Wiring `<picture>`/`srcset`/`sizes` (AVIF/WebP), `fetchpriority="high"` LCP images, CLS-free `aspect-ratio`, dark-mode SVG favicons, the 6-file favicon + `manifest.webmanifest` stack, and OpenGraph image specs. |
| **Arabic RTL & Bilingual Bidi** | [arabic-rtl-typography.md](references/arabic-rtl-typography.md) | Designing Arabic, Kurdish, Persian, or mixed Arabic/English interfaces using logical CSS properties, cursive-safe typography (zero `letter-spacing`), `<bdi>` / `dir="auto"`, numeric directionality, and icon mirroring rules. |

## High-Priority Guardrails

1. **Verify Baseline before dropping polyfills:** Never assume `interpolate-size` or `calc-size()` are cross-browser Baseline — guard them inside `@supports (interpolate-size: allow-keywords)`.
2. **Never lazy-load the LCP hero image:** Set `fetchpriority="high"` with explicit `width` and `height` (no `loading="lazy"` on above-the-fold hero media).
3. **Never apply non-zero `letter-spacing` to Arabic text:** Arabic is a joining cursive script; positive or negative tracking detaches ligatures and breaks glyph shaping. Always reset `tracking-normal` (`letter-spacing: 0`) on Arabic headings and badges.
4. **Always isolate mixed-direction inline values:** Wrap user names, SKUs, emails, URLs, and Latin tokens inside Arabic sentences with `<bdi>` or `dir="auto"`.
5. **Always format human-facing UI timestamps in 12-hour `h12` clock:** Render **`8:25 AM` / `8:25 PM`** in English and **`8:25 صباحاً` / `8:25 مساءً`** in Arabic (`<bdi dir="ltr">` around digits with `tabular-nums`, connected Arabic period word with `letter-spacing: 0`, raw ISO/Unix kept strictly in `<time dateTime>` and sorting keys). Ban raw 24-hour strings (`20:25`, `20:21:58`, `hour12: false`) in visible UI.
