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
2. **Arabic Vertical Metrics & Zero-Collision Headroom Law (MANDATORY — NEVER Copy Latin `line-height: 1.0–1.15`!):**
   - Calligraphic Arabic Naskh / Serif display fonts (`Amiri`, `Scheherazade`, `Aref Ruqaa`, `Noto Naskh Arabic`) have extreme vertical ink overhangs (`ascent ≈ +1.10em`, `descent ≈ -0.66em`, total ink box `~1.75em`). Setting Latin hero `line-height: 0.95–1.15` causes top **Hamza/Alif (`أ`, `إ`, `آ`)** to stab straight into eyebrows (`kicker`) above AND deep **sub-baseline bowls (`خ`, `ح`, `ج`, `ع`, `غ`, `ق`, `ي`, `ن`)** to collide directly over subtitles below!
   - **Required Minimums for Arabic Script:**
     - **Calligraphic Display Headings (`Amiri` / Naskh serif `h1`, `h2`, `h3`, brand marks, watermarks):** `line-height: 1.48–1.55` + `padding-block: 0.08em 0.14em` (keep tight `1.04–1.15` strictly scoped to `html[lang="en"]`!).
     - **Modern Geometric Arabic Headings (`IBM Plex Sans Arabic`, `Cairo`, `Readex Pro`):** `line-height: 1.35–1.45`.
     - **Body & Subtitles:** `line-height: 1.65–1.85`.
     - **Vertical Sibling Separation:** Keep `>= 0.7rem` gap between an eyebrow (`kicker`) and an Arabic display heading, and `>= 0.35rem` gap below the heading's padded box before a subtitle.
3. **Ban Synthetic Italics on Arabic Script:** Never apply `font-style: italic` to Arabic subtitles or quotes (`html[lang="ar"]` must stay `font-style: normal;` — scope `font-style: italic` strictly to `html[lang="en"]`); distinguish emphasis via font weight (`500`/`600`/`700`), color contrast, or surface markers.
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

## 6. Human-Readable 12-Hour Time Standard (English & Arabic RTL)

Grounded in W3C Bidi Isolation, Adobe React Aria RTL time-field findings, Unicode CLDR 48/49 `h12` day periods, and modern SaaS dashboard UX standards:

1. **Always Use 12-Hour `h12` Clock in User-Facing UI (Ban 24-Hour Military Timestamps):**
   - Never render raw 24-hour times (`20:21:58`, `20:25`, `00:15`) in tables, log rows, headers, mobile cards, charts, notifications, or human-facing exports (`HTML`/`PDF`/`CSV`).
   - **English (`en`):** **`h:mm AM`** / **`h:mm PM`** — hour `1–12` with **no leading zero**, two-digit minutes, single space, uppercase `AM` / `PM` (e.g. `8:25 AM`, `8:25 PM`, `12:00 AM`, `12:00 PM`).
   - **Arabic (`ar`):** **`h:mm صباحاً`** / **`h:mm مساءً`** — Western Arabic digits (`0–9`), hour `1–12` with **no leading zero**, two-digit minutes, single space, full Arabic period word **`صباحاً`** (`00:00–11:59`) or **`مساءً`** (`12:00–23:59`). Never abbreviate to single-letter `ص`/`م` and never render raw `20:25`.

   | 24h Raw Input | English (`en`) | Arabic (`ar`) |
   | :--- | :--- | :--- |
   | `00:00` | `12:00 AM` | `12:00 صباحاً` |
   | `08:25` | `8:25 AM` | `8:25 صباحاً` |
   | `12:00` | `12:00 PM` | `12:00 مساءً` |
   | `20:25` | `8:25 PM` | `8:25 مساءً` |
   | `23:59` | `11:59 PM` | `11:59 مساءً` |

2. **Bidi Isolation & Typography Separation (Zero Flipped Colons, Zero Broken Arabic Ligatures):**
   - Never wrap an Arabic time string (`8:25 مساءً`) inside a bare `dir="ltr"` container (flips visual order to `مساءً 8:25`) and never render `صباحاً`/`مساءً` inside a Latin-only monospace font.
   - Use semantic `<time dateTime={iso}>` with `<bdi dir="ltr">` around the `h:mm` digits only, keeping the period word in the RTL flow with UI sans font and `letter-spacing: 0`:
     ```tsx
     <time dateTime={iso} title={fullTooltip} className="inline-flex items-baseline gap-1 whitespace-nowrap">
       <bdi dir="ltr" className="font-mono tabular-nums">8:25</bdi>
       <span className="tracking-normal">مساءً</span>
     </time>
     ```
   - For plain text, CSV cells, SVG axis ticks, or tooltips, isolate the digits using Unicode LRI/PDI: `"\u20668:25\u2069 مساءً"` (Arabic) or `"8:25 PM"` (English).
3. **Chronological Storage & Exact-Seconds Tooltip Separation:**
   - Store, sort, and group time buckets strictly by UTC ISO 8601 / RFC 3339 or Unix epoch timestamps — never sort rows or bucket charts by formatted 12-hour strings.
   - Surface exact seconds and full date in `<time title="2026/12/27 • 8:25:58 مساءً">` hover tooltips or expandable log inspection drawers while keeping table cells crisp (`8:25 مساءً` / `8:25 PM`).
