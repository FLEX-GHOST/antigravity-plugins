# Zero-AI-Aura & Human Craft Engineering Manifesto

Empirical rules derived from 2025–2026 design-engineering audits (`IOV Labs` 202-site empirical taxonomy, `Slop Patterns` 562-pattern catalog, `Undefault Studio`, `Echo UI` single-light physics, `Interface Playbook` / Jakub Krehel shadow-ring edges, Rauno Freiberg, Emil Kowalski, and Paco Coursey).

**Core Principle:** The "AI look" is not one color — it is **statistical averaging without deliberate art direction**, manifested in **Wave-1 tells** (glowing dark SaaS neon) and **Wave-2 tells** (the 2025–2026 "tasteful anti-purple" cliché). Eliminating AI aura requires removing synthetic lighting/ornament AND committing to real physical light, authentic materials, and explicit restraint.

---

## 1. Wave-1 AI Tells (Strictly Banned Unless Explicitly Requested)

| AI Tell | Concrete Symptom | Human Craft Replacement |
| :--- | :--- | :--- |
| **Radial Hero Halo / Aura** | Soft `radial-gradient(circle/ellipse ...)` blue, purple, cyan, or white cloud floating behind a dark hero lighting nothing | Flat architectural canvas (`#FFFFFF`, `#F4F4F5`, `#EDECE8`, or matte `#101114`) with real photography, interactive product UI, or sharp typography |
| **Faint Dark Hero Grid** | `repeating-linear-gradient(90deg/0deg, white/5)` or fading `grid.svg` slapped behind hero headlines to fake "technical" mood | Clean negative space and disciplined 12-column alignment; reserve subtle dot desks (`22×22px`) strictly for actual interactive workspace canvases (folders/boards) |
| **Blurred Ambient Orbs / Aurora** | `blur-3xl opacity-20..40` colored divs or purple-indigo-pink conic mesh washes | One restrained solid neutral base (`60%`) + secondary surface (`30%`) + one intentional brand accent (`10%`) |
| **Neon Colored Outer Glows** | Centered `box-shadow: 0 0 24px..60px rgba(...)` halos around buttons, badges, or dark cards | **Single physical key light (`145°` upper-left):** layered downward contact shadow + soft ambient drop on light; tonal lightness elevation steps (`+3–5% L`) + crisp `1px` hairline ring on dark |
| **Gradient Headline Text** | `background-clip: text; color: transparent` rainbow/purple/silver sweeps on H1 | Solid, high-contrast ink (`>= 7:1` headline contrast) driven by scale (`clamp`), tight leading (`0.98–1.08`), and disciplined negative tracking (`-0.025em..-0.04em`) |
| **Forced Dark-Mode Default** | Defaulting to `#09090b` dark mode with low-contrast mid-grey body text just to look "tech" | Default to crisp daylight/editorial light unless the product genuinely lives in dark environments; engineer dark mode as a dedicated tonal ladder (never blind inversion) |
| **AI Capsule & Sparkle Noise** | Floating `✨ Introducing...` / `AI-Powered` pill badges, rocket emojis, and endlessly pulsing status dots | Start directly with the real headline or functional navigation; a status dot only exists for a live real state, never with infinite pulse + glow |
| **Three Identical Icon Cards** | Symmetrical 3-column grid of rounded cards each holding an icon square, title, and two vague lines | Asymmetric layout (`7/5` or `8/4`), ruled list, or real interactive UI preview |
| **Cartoon SVGs for Physical Goods** | Flat 1-path polygon SVG garments, devices, or objects | Real studio photography (border flood-fill transparent alpha cutouts) or physically lit shaders/canvas |

---

## 2. Wave-2 AI Tells (2025–2026 "Tasteful Default" Clichés — Also Avoid Blindly!)

Banning purple + Inter caused models to converge on a **second statistical cliché** (`undefaultstudio.com/tells`, `sloppatterns.com`). Do NOT ship these as mindless defaults:

- **Reflex Cream + Terracotta:** Automatically painting every light page `#FAF7F2` cream with `#D97757` terracotta regardless of domain. Rotate intentionally across cool gallery plaster (`#F4F4F5` / `#EDECE8`), pure crisp white (`#FFFFFF`), slate/stone studio neutrals, or domain-authentic palettes.
- **Single Italic Serif Word in a Sans H1:** `"Interfaces built to be <em>handled</em>, not scrolled past"` — the canonical 2025–2026 AI hero gimmick. Pick ONE unified typographic voice per heading (or pair serif + sans structurally across headline vs. prose, not one token italic word for fake editorial flair).
- **Shouting Tracked All-Caps Mono Eyebrows (`·`):** Tiny `10–11px` uppercase `letter-spacing: 0.2em` labels (`01 · LIVE PHYSICS · 47 THEMES`) stamped above every H1/H2 repeating what the heading already says. Use sentence-case muted labels or clean numeric indices (`01`) only when they add real navigational clarity.
- **Audio AI Slop (Synthetic Oscillator Beeps, Raw White-Noise Fizz & Hover Sound Spam — Exa-verified):**
  - **STRICTLY BAN hover audio (`pointerenter` / `mouseenter` / `mouseover` sound cues):** Moving a mouse across bookshelves, menus, or lists must be **silent** — cues that can fire twice in one second destroy perceived craft.
  - **STRICTLY BAN `createOscillator()` triangle/sine frequency-sweep "bloop/pew" beeps AND single-filter raw `Math.random()` white-noise hiss** to fake paper rustles, book pulls, sprays, or mechanical clicks — they instantly read as cheap AI placeholder audio.
  - **Production Standard:** Default to **intentional silence** unless physical sound adds genuine tactile craft; when sound is warranted (e.g. real book page-turns, hardcover pull/shelve, mechanical clicks), bundle **real microphone-recorded CC0 foley clips** (`onset-trimmed`, `-18..-22 LUFS`, multi-take non-repeating selection per Josh Comeau's multi-sampling rule, `±3–5%` playbackRate micro-variation, `>= 50ms` anti-stack cooldown), trigger **ONLY on intentional physical commits**, and always ship a visible mute toggle.

---

## 3. Physical Light & Surface Craft (Echo UI + Jakub Krehel Standard)

### One Key Light (`145°` Upper-Left)
- **Raised surfaces (touchable controls, cards):** Catch crisp light on the top edge and cast shadow downward. Never emit light outward in all directions.
- **Recessed surfaces (inputs, tracks, slider wells):** Shaded subtly along the top inner edge, crisp lip at the bottom.
- **Flush surfaces (canvas, structural dividers):** Flat on the plane, no fake lift.

### Translucent Shadow-Ring Edges (Adapts Across Light, Tints & Photography)
```css
.craft-surface {
  box-shadow:
    0 0 0 1px rgb(15 17 22 / 0.08),
    0 1px 2px rgb(15 17 22 / 0.06),
    0 8px 20px -6px rgb(15 17 22 / 0.10);
}

.dark .craft-surface {
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.07),
    0 0 0 1px rgb(255 255 255 / 0.09),
    0 14px 32px -12px rgb(0 0 0 / 0.55);
}
```

### CSS, Flex/Grid Containment & Platform Hygiene
- Always include `[hidden] { display: none !important; }` in base CSS so component layout rules (`.field { display: grid; }`) never override HTML's native `hidden` attribute.
- Always enforce explicit `<select>` `line-height: normal` so native dropdown labels stay vertically centered on Windows & macOS Chromium.
- **Intrinsic Input & Flex/Grid Containment Law (Zero Child-Spilling-Out-Of-Frame Defects):**
  - Chromium/Blink gives `<input type="range">` an intrinsic minimum width of `~129px` under default `min-width: auto`. Placed beside segmented pills or sibling value spans (`1.75px`) inside a flex row, it silently pushes trailing text outside the parent frame.
  - **Mandatory pattern:** Give the parent `flex-wrap: wrap; max-width: 100%;`, give the input wrapper `flex: 1 1 168px; min-width: 0; max-width: 100%;`, set `flex: 1 1 0; min-width: 0; width: 100%;` on `input[type="range"]`, and pin numeric readouts with `flex-shrink: 0; min-width: 3.4rem; text-align: right; font-variant-numeric: tabular-nums;`.
  - **Ban Split-Brain Width vs Grid Minimums:** Never set `width: 240px` on a container whose grid demands `repeat(2, minmax(126px, 1fr))` (`252px + chrome > 240px`). Always use `grid-template-columns: repeat(N, minmax(0, 1fr))` + `width: min(Xpx, 100%); max-width: 100%;` + `min-width: 0` on `.seg-btn` children.
  - **Daylight Liquid Glass Contrast:** On pure light grounds, recessed Liquid Glass controls require a cool smoked-crystal trough tint (`oklch(0.84 0.032 238 / 0.62)`), translucent rim (`oklch(0.32 0.06 244 / 0.16)`), `mask-composite: exclude` specular refraction edge, and grounded elevated lens (`::before`) — never invisible translucent-white-on-white.
  - **Static Containment Verification:** Audit flex/grid CSS for `min-width: 0`, `max-width: 100%`, `overflow-x: clip`, and responsive `@media` breakpoints (`1440px`, `1120px`, `390px`) and run `ui_review.py --strict` — never launch Playwright or headless browser verification gates unless the user explicitly asks.
- Always specify a **Restraint** line in your Design Read naming what the interface deliberately omits (e.g., *"Restraint: zero radial glows, zero background hero grids, zero gradient headlines, zero eyebrow pills"*).

---

## 4. Automated Verification Gate (`scripts/ui_review.py` — 22 Rules)

Run `python scripts/ui_review.py <dir> --strict` before shipping any UI. Six dedicated anti-slop rules enforce this manifesto automatically:
- `ai-slop-ambient-glow`: flags `blur-3xl`, `blur-[>=60px]`, and `radial-gradient(circle|ellipse ...)` glow washes.
- `ai-slop-hero-grid`: flags faint `repeating-linear-gradient(90deg|0deg|to right|to bottom)` and `grid.svg` hero backdrops.
- `ai-slop-gradient-text`: flags `bg-clip-text` + `text-transparent` and `background-clip: text`.
- `ai-slop-neon-shadow`: flags centered neon halo shadows (`0 0 >=20px <color>`).
- `ai-slop-sparkle-badge`: flags `✨`, `🚀`, and cliché `"AI-Powered" / "Supercharge your"` copy.
- `ai-slop-eyebrow-spam`: flags wide-tracked uppercase shouting eyebrows (`tracking-[>=0.2em]` / `uppercase` + `tracking-widest`).
