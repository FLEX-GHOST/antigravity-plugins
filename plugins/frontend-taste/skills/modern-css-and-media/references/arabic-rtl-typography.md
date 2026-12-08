# Arabic RTL & Bilingual Bidirectional Web Typography Standard

Grounded in W3C Internationalization inline bidirectional markup guidelines (`w3.org/International/articles/inline-bidi-markup`) and CSS Logical Properties.

## 1. Document Direction & Language Root

- Always declare both `lang` and `dir` on `<html>`:
  ```html
  <html lang="ar" dir="rtl">
  ```
- For bilingual sections inside an opposite-direction document, scope `dir="ltr" lang="en"` (or `dir="rtl" lang="ar"`) on the container block.
- Never emulate RTL by adding `text-align: right` to an `ltr` page — punctuation, tables, scrollbars, grids, flex order, and form controls break immediately.

## 2. CSS Logical Properties (Ban Physical Left/Right)

Always author directional spacing, borders, offsets, and alignment using logical properties so switching `dir="ltr"` ↔ `dir="rtl"` mirrors layout automatically with zero overrides:

| Physical (Avoid) | Logical CSS | Tailwind CSS v4 Utility |
| :--- | :--- | :--- |
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` | `ms-*` / `me-*` |
| `padding-left` / `padding-right` | `padding-inline-start` / `padding-inline-end` | `ps-*` / `pe-*` |
| `left` / `right` | `inset-inline-start` / `inset-inline-end` | `start-*` / `end-*` |
| `border-left` / `border-right` | `border-inline-start` / `border-inline-end` | `border-s-*` / `border-e-*` |
| `border-top-left-radius` | `border-start-start-radius` | `rounded-ss-*` / `rounded-s-*` |
| `text-align: left` / `right` | `text-align: start` / `end` | `text-start` / `text-end` |
| `float: left` / `right` | `float: inline-start` / `inline-end` | `float-start` / `float-end` |

## 3. Arabic Typography Rules (Zero Broken Ligatures)

1. **`letter-spacing: 0` (MANDATORY):** Never apply positive or negative `letter-spacing` (`tracking-tight`, `tracking-wide`, `tracking-widest`) to Arabic text. Arabic is a contextual joining script; tracking splits connected letters apart. Also disable `text-transform: uppercase` assumptions (Arabic has no uppercase/lowercase distinction).
2. **Generous Line-Height & Ascender Room:** Arabic glyphs feature tall ascenders, deep descenders, dots, and optional tashkeel (diacritics). Use `line-height: 1.65–1.85` for body copy and `1.25–1.40` for display headings (tight `leading-none` / `1.0` clips diacritics and dots).
3. **Avoid Oblique / Fake Italics:** Avoid italicizing Arabic UI text; distinguish emphasis via font weight (`500`/`600`/`700`), color contrast, or surface markers.
4. **Optical Size Pairing (Bilingual AR + EN):** Arabic x-height often appears ~5–10% smaller than Latin at the same `px` value. Use harmonious dual-script families with matched metrics:
   - **Modern SaaS / Technical:** `IBM Plex Sans Arabic` + `IBM Plex Sans` + `IBM Plex Mono`
   - **Bold Editorial / Landing Pages:** `Readex Pro` or `Cairo` + `Plus Jakarta Sans`
   - **High-Legibility Long-Form / Docs:** `Noto Sans Arabic` or `Rubik` + `Geist`
   - **Classic Editorial / Literary Serif:** `Amiri` or `Noto Naskh Arabic`
5. **Numeric Styling:** Keep tabular alignment (`font-variant-numeric: tabular-nums`) on prices, tables, dashboards, and counters. Decide consistently per audience between Western Arabic numerals (`0–9`, standard in tech/SaaS/Maghreb/Gulf apps) and Eastern Arabic numerals (`٠–٩`).

## 4. Inline Bidirectional Isolation (W3C Standard)

When embedding opposite-direction or user-supplied inline spans (usernames, URLs, product names, error codes, phone numbers, `@handles`, mixed Arabic + English titles):

- **Always wrap unknown or opposite-direction values with `<bdi>`** so neutral characters (`:`, `-`, `!`, parentheses, numbers) do not reorder visually across boundaries:
  ```html
  <p>تم تسجيل الدخول بواسطة <bdi>@user_dev</bdi> بنجاح.</p>
  ```
- For user-generated `<input>`, `<textarea>`, or paragraphs whose language is unknown at render time, set `dir="auto"`.
- Keep phone numbers (`+964 770 ...`), code snippets (`<code>`, `<pre>`), emails, API keys, and file paths explicitly `dir="ltr"` with `unicode-bidi: isolate` (`display: inline-block` or `<bdi dir="ltr">`).
- Avoid forcing legacy Unicode control characters (`RLM`/`LRM`) when HTML `dir` / `<bdi>` solves the isolation structurally.

## 5. Directional Icons, Animations & Transforms

- **Mirror in RTL (`rtl:-scale-x-100`):** Directional arrows, chevrons, back/next pagination, reply/forward, undo/redo, logout door, sidebar drawer toggle, list indent, external link, linear progress advancing along reading direction.
- **Keep Unmirrored in RTL:** Checkmarks, close (`X`), plus/minus, brand logos, clocks/circular timers, media playback controls (`play`, `pause`, `skip`), padlock, camera, battery, phone handset, numeric X/Y charts (time left-to-right unless localized explicitly).
- **Slide / Enter Transitions:** Invert horizontal entrance offsets (`translateX`) in RTL (or drive via a CSS variable `--dir: 1;` / `[dir="rtl"] { --dir: -1; }`) so drawers, toasts, and page transitions slide along the natural reading axis.
