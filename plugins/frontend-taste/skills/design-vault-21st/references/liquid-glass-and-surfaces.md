# Liquid Glass, Surface Elevation & Studio Backdrops

Optical surface recipes extracted from live `21st.dev` CSS bundles (`21st.dev` `.g3-root`), `Apple Tahoe Liquid Glass Button` (`@jahed`, `1.3K`), `Liquid Glass Button` (`@designali-in`, `7.3K`), `Liquid Glass Hover Card` (`@obaidqatan`), `Liquid Glass Checkout` (`@gughigug`, `911`), and `/community/gradients`.

## 1. Engineered Liquid Glass vs. AI-Slop Glassmorphism

| Dimension | High-Craft Liquid Glass | Muddy AI-Slop Glassmorphism |
| :--- | :--- | :--- |
| **Lens isolation** | Dedicated `z-index: 0` pseudo-element/layer holds `backdrop-filter` & distortion; text/icons sit on `z-index: 1` (zero text ghosting) | `filter` or blur placed on the text parent, smearing typography |
| **Rim lighting** | Multi-stop **inset** specular highlight (`0.25px–1px` bright top/left bevel + subtle inner sheen + crisp outer drop shadow) | Flat `border-white/20` rectangle with uniform opacity on all 4 edges |
| **Backdrop tinting** | Adaptive semi-opaque tint (`oklch` / `color-mix`) preserving `>= 4.5:1` text contrast over photography or gradients | Bare `bg-white/10` floating over busy bright/dark backgrounds causing illegible labels |
| **Usage budget** | Focal control or hero object (dock, checkout card, floating pill bar, frosted folder flap, single popover) | Every card, table row, sidebar, input, and footer blurred simultaneously |
| **GPU discipline** | Bounded static focal elements (`backdrop-blur <= 14px`), `overflow-hidden`, never attached to full-width scrolling chrome (`topbar`/`fixed dock`), never layered over animating WebGL canvases, and **never** `backdrop-filter: url(#svg-filter)` (Chromium `#404285923`) | Stacked nested `backdrop-blur-2xl/3xl`, persistent header+dock blur, or SVG `feDisplacementMap` backdrop filters collapsing scroll FPS |

## 2. Exact `21st.dev` Production Surface & Shadow System

Extracted verbatim from live `https://21st.dev` stylesheets:

```css
:root {
  --card-shadow-rest:
    0 48px 72px -12px #00000005,
    0 32px 44px -12px #00000008;
  --card-shadow-hover:
    0 56px 72px 0 #0000000f,
    0 32px 48px -14px #0000000f;
  --border-gradient-start: #ffffff03;
  --border-gradient-mid: #00000080;
  --border-gradient-end: #ffffff03;
}

.dark {
  --g-cell-border: 1px solid oklch(97.5% 0.002 286 / 0.075);
  --g-panel-shadow:
    0 30px 80px -30px #000000bf,
    0 0 0 1px oklch(97.5% 0.002 286 / 0.09);
  --card-shadow-rest:
    0 12px 24px 0 #ffffff08 inset,
    0 0.5px 0.5px 0 #ffffff0f inset,
    0 0.25px 0.25px 0 #ffffff1f inset,
    0 48px 72px -12px #0000003d,
    0 32px 44px -12px #00000052;
  --card-shadow-hover:
    0 12px 24px 0 #ffffff0d inset,
    0 0.5px 0.5px 0 #ffffff0f inset,
    0 0.25px 0.25px 0 #ffffff1f inset,
    0 48px 72px -12px #00000052,
    0 32px 44px -12px #0000007a;
  --border-gradient-mid: #fffc;
}
```

### Scale & Radii Hierarchy (`.g3-root`)
- `--g-r-card`: `20px` (`.g-root`: `24px`) — outer bento panels
- `--g-r-panel`: `16px` — nested app preview frames & modals
- `--g-r-media`: `12px` — embedded videos/screenshots
- `--g-r-tile`: `10px` — inner item tiles
- `--g-r-btn`: `10px` — primary/secondary controls (`h: 40px` default, `34px` sm, `50px` lg)
- `--g-r-chip`: `8px` — filter pills and `⌘K` keycaps
- **Concentric radius rule:** `innerRadius = outerRadius - padding` (e.g. `20px` shell with `6px` padding → `14px` inner media).

## 3. Engineered Liquid Glass Recipe (Isolated Lens Layer)

Architecture synthesized from `Apple Tahoe Liquid Glass Button` (`@jahed`) and `Liquid Glass Hover Card` (`@obaidqatan`):

```css
.liquid-glass {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 9999px;
  color: oklch(0.985 0 0);
  box-shadow:
    inset 0 1px 1px oklch(1 0 0 / 0.55),
    inset 0 -1px 2px oklch(0 0 0 / 0.25),
    inset 0 12px 24px oklch(1 0 0 / 0.14),
    0 18px 40px -14px oklch(0 0 0 / 0.45),
    0 0 0 1px oklch(1 0 0 / 0.22);
  transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 180ms ease;
}

.liquid-glass::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background: color-mix(in oklch, oklch(0.2 0.01 260) 42%, transparent);
  backdrop-filter: blur(14px) saturate(150%) brightness(1.05);
  -webkit-backdrop-filter: blur(14px) saturate(150%) brightness(1.05);
  pointer-events: none;
}

.liquid-glass::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background: linear-gradient(
    135deg,
    oklch(1 0 0 / 0.32) 0%,
    oklch(1 0 0 / 0.04) 42%,
    transparent 60%,
    oklch(1 0 0 / 0.14) 100%
  );
  pointer-events: none;
}

.liquid-glass > * {
  position: relative;
  z-index: 1;
}

.liquid-glass:active {
  transform: scale(0.97);
}
```

### Banned: SVG `url(#...)` Inside `backdrop-filter` (Chromium `#404285923`)
- **Never** assign `backdrop-filter: url(#glass-refract)` with `<feDisplacementMap>` in production CSS or JS. Confirmed Chromium Issue `#404285923` (Chrome 134+) shows SVG backdrop filters force full-size cross-process bitmap readbacks on every commit frame, collapsing scroll and interaction FPS.
- Instead, deliver liquid refraction via a **bounded demand-driven WebGL shader** (see [`webgl-and-fluid-physics.md`](webgl-and-fluid-physics.md) and [`rendering-60fps-budget.md`](rendering-60fps-budget.md)) OR pure compositor multi-stop inset specular rims (`mask-composite: exclude` travelling highlight) with `@supports not (backdrop-filter: blur(1px))` opaque fallbacks (`bg-neutral-900/94` or `bg-white/94`).
- **Scroll-Chrome Rule:** Persistent `position: sticky` headers and `position: fixed` bottom docks MUST use high-opacity translucent fills (`94–96%`) + shadow-ring borders (`0` backdrop-filter reads per scroll frame). Reserve `backdrop-filter: blur(<= 14px)` strictly for static focal surfaces (`gf-front`, open modal scrim).

### Milk-Glass Variant (Light Studio Canvas — as in `Glassmorphism Folder Cards`)
- Surface tint: `linear-gradient(160deg, oklch(1 0 0 / 0.86), oklch(0.97 0.004 260 / 0.68))`
- Top bevel rim: `inset 0 1px 0 oklch(1 0 0 / 0.95), inset 0 -1px 0 oklch(0 0 0 / 0.06)`
- Ambient floor shadow: `0 22px 44px -18px oklch(0.2 0.02 260 / 0.22)`
- Foreground ink: `#111113` (`oklch(0.16 0.005 285)`) — guarantees crisp contrast over peeking vibrant cards behind the translucent flap.

### Mandatory WCAG 4.5:1 Contrast Guard
- **Dark photography / vivid cobalt / video backdrop:** use dark-tinted glass scrim (`oklch(0.14 0.01 260 / 0.52)`) + light text (`#ffffff`). **Never** place `#111` dark ink on transparent glass over deep blue (verified live failure on `Apple Tahoe Liquid Glass Button` demo card).
- **Bright studio backdrop:** use milk-glass scrim (`oklch(0.99 0 0 / 0.72)`) + dark text (`oklch(0.16 0 0)`).
- **Reduced transparency:** respect `@media (prefers-reduced-transparency: reduce)` by raising scrim opacity to `>= 0.90`.

## 4. Tactile Liquid-Wave Card Stack (`Liquid Glass Checkout` Pattern)

Inspired by `@gughigug/liquid-glass-checkout` (`911` bookmarks, `#DCEBF5` sky backdrop):
- **Stage backdrop:** low-contrast soft sky `#DCEBF5` or warm studio neutral so translucent specular edges pop without dark neon glare.
- **Apple Wallet 3-card stack:** 3 cards stacked with vertical negative offset (`translateY(-28px * index)`), slight receding scale (`scale(1 - 0.04 * depth)`), distinct glass density per card (`milk white`, `obsidian smoked`, `cobalt refractive`), and clickable radio semantics (`role="radiogroup"`).
- **Sloshing wave layer:** clipped SVG sine wave (or 2D canvas spring-heightfield with tilt impulse driven by pointer `rotateX`/`rotateY`) sandwiched at `z-index: 1` behind crisp card numerals/chip (`z-index: 2`). Freeze wave oscillation when `prefers-reduced-motion: reduce`.
- **CVC flip:** `transform-style: preserve-3d`, `backface-visibility: hidden` on front/back faces; rotate `180deg` on CVC input focus or explicit `Flip card` toggle button.
- **Liquid confirmation button:** state machine (`idle -> filling -> confirmed`) where a bottom-origin clip-path/scale fill resolves into a centered checkmark with accessible `aria-live="polite"` status text.

## 5. Studio Desk & Surface Textures (Zero AI Hero Grids or Glow Blobs)

- **Workspace Dot Desk (`22px × 22px`, strictly for interactive folder/board canvases like `glass-folder-cards`, NEVER behind marketing hero copy):**
  ```css
  background-image: radial-gradient(currentColor 1.1px, transparent 1.4px);
  background-size: 22px 22px;
  opacity: 0.13;
  pointer-events: none;
  ```
- **Compact HIG Dot Desk (`20px × 13px`, interactive workspace panels only):** over `#F2F2F7` light / `#0A0A0A` matte dark.
- **Architectural Flat Ground (Default Hero Standard):** Solid clean plaster/white (`#FFFFFF`, `#F4F4F5`, `#EDECE8`) or matte dark (`#101114`) with **zero radial glow clouds, zero faint vertical stripe/square grids, and zero blurred orbs**.
- **Fixed Film Grain:** Optional single `position: fixed; inset: 0; pointer-events: none; opacity: 0.025;` SVG fractalNoise layer (never attached to scrolling containers).
- **Opt-In Shaders:** `@paper-design/shaders-react` or `threejs-webgl` ONLY when the brief explicitly requests a shader surface (`<= 1` active WebGL canvas per viewport).

## 6. Bounded Print & Card Gradients (Opt-In Only — Never Unrequested Hero Glows)

> **Strict Anti-AI-Aura Rule:** Never place radial spotlight clouds, aurora washes, or purple/blue gradient blobs behind marketing hero headlines or dark-mode sections unless the user explicitly asks for them (see [`zero-ai-slop-manifesto.md`](zero-ai-slop-manifesto.md)). Use the bounded families below **only** inside framed print cards, peeking folder artwork, or explicit shader briefs:

| Family | Archetypes | Allowed Bounded Role |
| :--- | :--- | :--- |
| **Print Artwork** | `Bloom Field`, `Silk Blend`, `Layered Tide` | Bounded peeking print cards inside frosted glass folders (never full-page hero aura) |
| **Editorial Bands** | `Axis Blend`, `Ribbon Field`, `Repeat Bands` | Bounded album/poster/card media when explicitly art-directed |
| **Technical Pattern** | `Pulse Bars`, `Dither Grid` | Retro/hardware micro-panels when paired with explicit monochrome terminal identity |

---

## 7. Adjustable Glass Material & Adaptive Color-Mix Engine (26 Production Glass Bundles)

Synthesized from live inspection of `@troyjlorents-gh/adjustable-glass-dashboard`, `@automateflows/liquid-glass-dashboard-v2`, `@automate_flows/liquid-glass-expandable-sidebar`, `@ravikatiyar162/glass-calendar`, `@ravikatiyar162/liquid-glass-timer`, `@deepraj21/glass-date-picker`, `@deepraj21/glass-player`, `@uilayout.contact/liquid-weather-glass`, `@jahed/apple-tahoe-liquid-glass-button`, and `@pedro21062014/liquid-glass-button`:

### A. Continuous Material Controls (`--glass-*` / `--gw-*` / `--gn-*` Tokens)
Drive every bounded glass panel, sidebar, and dock from a shared token API rather than hardcoding scattered opacity values:
- `--g-blur`: `0px..24px` (default Frosted `14px`–`18px`, Clear `6px`–`10px`, Solid `0px` opaque fallback) — remember **<= 14px** on static surfaces, **0px** on sticky full-width chrome!
- `--g-opacity`: `0.08..0.95` (Clear `0.14`, Frosted `0.42`, Solid `0.92`)
- `--g-sat`: `1.0..1.9` (`saturate(var(--g-sat))` — enriches underlying print/photography colors without neon glow)
- `--g-edge`: `0.0..1.0` specular bevel intensity
- `--g-tint`: adaptive chromatic hue blended via CSS Color Level 4 `color-mix()` rather than muddy gray overlays.

```css
.glass-adaptive {
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--g-light, #ffffff) calc(var(--g-edge, 0.75) * 16%), transparent),
      transparent 44%,
      color-mix(in srgb, var(--g-light, #ffffff) calc(var(--g-edge, 0.75) * 6%), transparent)
    ),
    color-mix(in srgb, var(--g-tint, var(--surface-card)) calc(var(--g-opacity, 0.42) * 100%), transparent);
  backdrop-filter: blur(var(--g-blur, 14px)) saturate(var(--g-sat, 1.5)) brightness(1.04);
  -webkit-backdrop-filter: blur(var(--g-blur, 14px)) saturate(var(--g-sat, 1.5)) brightness(1.04);
  box-shadow:
    inset 0 1px 1px color-mix(in srgb, var(--g-light, #ffffff) calc(var(--g-edge, 0.75) * 90%), transparent),
    inset 0 -1px 1px color-mix(in srgb, var(--g-light, #ffffff) calc(var(--g-edge, 0.75) * 28%), transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--g-light, #ffffff) calc(var(--g-edge, 0.75) * 26%), transparent),
    0 18px 44px -22px color-mix(in oklch, var(--g-shadow, #0b1622) 48%, transparent);
}
```

### B. Verified OKLCH / Light-Dark Chromatic Glass Palettes
Never tint glass blindly with raw purple/neon; pair architectural neutral grounds with calibrated optical tints:
1. **Sage Linen & Emerald Dark (`@troyjlorents-gh`):**
   - Light base `--tint: #eadbc7` / `#f1ede5` -> accent `--brand: #274b39`, positive `--pos: #cadcc688`, ink `#17291b`.
   - Dark base `--tint: #15261b` -> accent `#d8ebd7`, positive `#91d5b024`.
2. **Atlas Spruce & Coral/Mint Telemetry (`@automateflows/dashboard-v2`):**
   - Light ground `#cfe5f8` / `#f2f8fd`, ink `#0e1f2a`, frosted `--glass: rgba(255,255,255,0.42)`, `--edge-hi: rgba(255,255,255,0.95)`, series `#257de0`, `#f47230`, `#00b894`, `#f2a600`.
   - Dark ground `#0b1622`, frosted `--glass: rgba(16,30,28,0.38)`, `--edge-hi: rgba(255,255,255,0.32)`, coral `#ff8d6e`, mint `#6fe3c6`.
3. **Opaline Crystal (`@deepraj21`):**
   - Light tint `oklch(100% 0 0 / 0.14)` (Clear) / `0.42` (Frosted), highlight `oklch(100% 0 0 / 0.62)`, foreground `oklch(18% 0.004 286)`.
   - Dark tint `oklch(20% 0.004 286 / 0.22)` (Clear) / `0.50` (Frosted), highlight `oklch(100% 0 0 / 0.16)`, active date/tab lens `oklch(0.62 0.19 255 / 0.85)`.
4. **Tahoe Chromatic Rim Fringe (`@pedro21062014`):**
   - Subtle horizontal prism dispersion without `<feDisplacementMap>`: overlay a `mask-composite: exclude` border ring with `linear-gradient(90deg, rgba(56,189,248,0.55) 0%, transparent 18%, transparent 82%, rgba(251,146,60,0.45) 100%)`!

---

## 8. Glass UI Archetypes Catalogue (Bottom Bars, Sidebars, Heroes & Widgets)

| Archetype | Verified Reference Pattern | Chromium-Safe Production Mechanics |
| :--- | :--- | :--- |
| **Squash-Stretch Bottom Tab Bar** | `@pedro21062014/liquid-glass-tab-bar` | 2nd-order damped spring (`k=280/d=20.5` rest, `k=540/d=31` drag), velocity deformation (`scaleX = 1 + velNorm * 0.28 * lift`, `scaleY = 1 - velNorm * 0.14 * lift`), **`clipPath: path(evenodd, ...)` lens hole** punching out monochrome icons beneath a duplicated `1.16x`-magnified accent icon layer + cyan/amber chromatic rim |
| **Notched & WebGL Water Navbar** | `@gughigug/liquid-glass-navbar`, `@automateflows/liquid-glass-notched-dock` | Either a single-canvas 2D SDF metaball shader (`smin` + ripples + caustics) OR a cubic-Bézier SVG top rim + glow path opening cleanly beneath a floating circular active pill |
| **Expandable Glass Sidebar** | `@automate_flows/liquid-glass-expandable-sidebar`, `@deepraj21/glass-sidebar` | Collapsible width transition (`60px <-> 240px`, `400ms cubic-bezier(0.32, 0.72, 0, 1)`), spring-tracked active highlight pill (`cubic-bezier(0.34, 1.25, 0.64, 1)`), collapsible section labels, badge counters, and keyboard-accessible toggle |
| **Refractive Glass Hero** | `@kedhareswer/glass-headline-hero`, `@gughigug/liquid-sculpture-hero`, `@themeocean/animated-3d-perspective-hero` | Architectural stage + pointer-lit directional specular rim (or bounded demand-driven WebGL Sobel-bevel prism pass that sleeps when hidden/offscreen), **zero radial AI glow clouds or full-page grids** |
| **Glass Music Player** | `@deepraj21/glass-player` | `rounded-[32px]` frosted frame, `scale-90` <-> `scale-100` bounce artwork (`cubic-bezier(0.34, 1.56, 0.64, 1)`), pointer-captured accessible `role="slider"` scrub bar widening on hover (`h-1.5 -> h-2.5`), `tabular-nums` elapsed/remaining timer (`0:48` / `-2:30`), `active:scale-85` transport buttons |
| **Liquid Weather Mosaic** | `@uilayout.contact/liquid-weather-glass` | 2-col asymmetric bento over atmospheric scenery: hourly forecast strip (`col-span-2`), large `tabular-nums` temp card + condition meta, live clock + pill location badge (`bg-black/10`), and 5-day high/low forecast list with semantic sun/cloud/rain strokes |
| **Glass Calendar & Date Picker** | `@deepraj21/glass-date-picker` | Trigger pill opening an opaline-spring popover (`[opaline-glass-in 360ms cubic-bezier(0.34,1.35,0.64,1)]`), `role="grid"` 42-day matrix (`7×6`), **sliding accent glass pill** glinting behind the selected day (`transition: left, top 500ms cubic-bezier(0.34, 1.3, 0.64, 1)`), today crimson indicator, and full arrow/`PageUp`/`PageDown` keyboard support |
| **Liquid Glass Button & Theme Toggle** | `@jahed/apple-tahoe-liquid-glass-button`, `@pedro21062014/liquid-glass-button`, `liquid-glass-theme-toggle` | `Clear` / `Frosted` / `Tinted` modes, cursor-tracking radial specular gleam (`--mx`, `--my`), `lg-squish` click feedback, and drag-scrubbed binary switch pill (`scale(1.24, 1.3)` lens lift during active drag) |

### Production Pitfalls Prevented (Verified Empirically)
- **Zero-Jump Liquid Dock:** Capture pointers on `pointerdown` (`setPointerCapture`), immediately anchor `targetX = slotCenter(hitIdx)` (never leave `targetX` at the old tab), keep rest magnification at `1.000` (magnify to `1.16x` only while lifted `C > 0`), punch the lens hole in the monochrome base row with `clipPath: path(evenodd, ...)`, and hold a `950 ms` scroll-spy lock window on tab clicks so smooth-scrolling across intermediate sections never yanks the pill backwards.
- **Zero-Clipped Weekly Glass Calendar:** Never dump all 31 days into an `overflow-x: auto` strip that slices the last visible date in half at the card border. Render Weekly view as an exact 7-column CSS grid (`grid-template-columns: repeat(7, minmax(0, 1fr))`) centered on the active week (prev/next arrows step `±7 days`), and reserve the 35/42-cell gliding-bubble grid for Monthly view.
- **Real Live Data & Portable Relative Media:** Fetch live weather (current temperature, WMO conditions, daily high/low, 6-hour forecast, real local timezone clock) from keyless CORS APIs such as `api.open-meteo.com/v1/forecast` with optional browser geolocation (`GPS`) and graceful offline fallback. Always bundle audio/cover media inside relative project asset paths (`assets/media/...`) — never embed machine-specific absolute paths.
- **Apple iOS 26 + YouTube-Grade Liquid Glass Audio Player, Commit-on-Release Scrubber & QuickLook Lightbox (WWDC25 + Video.js v10 Verified):**
  - **STRICT Commit-on-Release Scrubbing Law (ZERO Audio Speed-Up/Stutter):** NEVER assign `audio.currentTime = ...` inside `pointermove` while dragging (doing so at 60–120Hz plays rapid micro-chunks causing chipmunk/fast-forward distortion). On `pointerdown`, capture pointer (`setPointerCapture`), set `scrubbing = true`, and update ONLY the visual playhead, refractive droplet thumb, and floating timestamp preview during `pointermove`. Commit `audio.currentTime = scrubRatio * duration` **EXACTLY ONCE on `pointerup`** with a `260 ms` stale-`timeupdate` guard (`pointercancel` restores playback position without seeking).
  - **4-Layer Refractive Glass Scrubber:** Recessed grooved rail (`6px -> 9px` spring expand on hover/drag), real `audio.buffered` range fill, YouTube-style hover ghost preview fill, 60fps `rAF`-interpolated luminous played fill (`document.hidden` guarded), **Apple iOS 26 refractive liquid-glass droplet thumb** (`16px -> 24px` stretch while `data-scrubbing="true"`), floating dark-glass hover timestamp tooltip (`0:00`) tracking pointer X, and `ArrowLeft`/`ArrowRight`/`Home`/`End`/`Space` keyboard control.
  - **Play↔Pause Morph & Directional Recoil Transport (WWDC25 No Glass-on-Glass):** Ban raw ASCII (`-15`/`+15`), Unicode (`▶`/`❚❚`), and hard `innerHTML` swaps. Keep both `ph:play-fill` and `ph:pause-fill` (`viewBox="0 0 256 256"`) mounted inside `.gw-ctl-main` (`48px` sculpted specular circle) so toggling animates `scale + opacity + blur` (`280ms cubic-bezier(0.32, 0.72, 0, 1)`) + tap halo ring + album art scale (`0.9 -> 1.0`, `520ms`), without double-shifting Phosphor's already centroid-balanced `viewBox`. Keep flanking `ph:rewind-fill` / `ph:fast-forward-fill` clean borderless-at-rest (glass blooms on hover) with directional `±4px` recoil and subtle `-15s`/`+15s` floating micro-feedback.
  - **Unified Single-Speaker Elastic Liquid Glass Volume Row (`dir="ltr"`):** Never leave an isolated mute button without a volume bar, and NEVER place two redundant speaker buttons on both ends of a compact player slider. Render ONE single dynamic 4-stage morphing & scaling speaker button on the left (`ph:speaker-slash-fill` muted → `ph:speaker-none-fill` `1–25%` → `ph:speaker-low-fill` `26–65%` → `ph:speaker-high-fill` `66–100%` with smooth `--vol-scale` `0.88..1.12` optical growth as volume rises, click toggles mute restoring `lastVolume` and dropping track fill to `0%`), center continuous `role="slider"` (`flex: 1 1 0; min-width: 0;`, `dir="ltr"`) using a perceptual volume curve (`Math.pow(uiVol, 1.45)`), recessed `5px -> 8px` expanding track, refractive optical lens droplet thumb (`12px -> 22×14px` on active drag), floating `%` tooltip, elastic edge overscroll, mouse wheel (`±5%`), and full ARIA keyboard stepping (`Arrow*`, `PageUp`/`PageDown`, `Home`/`End`, `M`), paired with a crisp `tabular-nums` percentage readout (`flex-shrink: 0`) on the right.
  - **Unified Proximity Liquid Glass Lightbox & Reader HUD (WWDC25 Sessions 219/323/356 + Fitts's Law):** Never trap zoomed cover art inside a flat dark box, NEVER scatter Close (`×`) and action bars to distant `position: fixed` viewport corners (`top: 20px; right: 20px` / `bottom: 24px`) 500px away from centered desktop media, and NEVER stack bordered dark circles inside a bordered glass pill (Apple's explicit *"always avoid glass on glass"* rule). Instead, mount a separate deep blurred theater scrim (`oklch(0.06 0.01 255 / 0.88)`, `blur(16px)`), wrap the pure unfiltered `object-fit: contain` media and ONE single cohesive Liquid Glass HUD pill inside a tight centered `<figure>` column (`gap: 14–16px`), divide title/artist from actions with a delicate `1px` vertical hairline (`oklch(1 0 0 / 0.16)`), and render Zoom (`1× <-> 1.48×`), Download, and Close (`×`) as clean **borderless-at-rest** (`36×36px`) vibrancy buttons that bloom softly on hover (`oklch(1 0 0 / 0.14)`), with `Escape` + backdrop dismiss + focus restoration.
  - **Draggable Liquid Glass Theme Toggle (`@pedro21062014` Pattern — ZERO Emojis):** Ban `☀`/`🌙` text emojis. Render verified `lucide:sun` & `lucide:moon` SVGs inside both the `88×38px` recessed track and the draggable `44×32px` thumb; while dragging (`setPointerCapture`), expand the thumb into transparent refractive Liquid Glass (`scale(1.2, 1.24)`, 4-sided specular inset rims) while cross-fading and rotating (`90deg`) the amber Sun and silver Moon glyphs.
  - **No Ghost `88:88` Clock Artifacts:** Display crisp, real-time `HH:MM:SS` (`tabular-nums`) with active city & date over a clean frosted bevel — never place low-opacity ghost `88:88` digits behind modern sans/mono clocks where they read as a visual glitch.

---

## 9. Pointer-Lit Two-Light Surfaces, `linear()` Springs & Optical Texture Craft
- **Analytical Light & Per-Edge Bevel Rims (`@designesy/sill` MIT, `sachaa/caustic-light` MIT):** Avoid mismatched static blur guesswork OR speculative Canvas2D floor ovals/arcs under floating cutouts. Compute single-light projections analytically (`s = Lz / (Lz - z)` penumbra scaling, `max` overlap composition), paint 1px 45°-bevel rims (`--rt/--rr/--rb/--rl` via `mask: ... content-box exclude`) using `ResizeObserver`-cached rects with settle-to-zero `rAF` sleep, and keep wash highlights under contrast caps (`--sill-lift-max`). For real glass refraction caustics, use WebGL2 Snell ray grids with `dFdx/dFdy` Jacobian area conservation (`aS / max(aD, 1e-12)`), never fake radial blobs.
- **Compositor CSS `31-Point linear()` Springs & `@starting-style`:** Compile spring easing curves (`Vysmo .toCSSLinear()`, `Aegis`, or `31-point` sampled damped sine into `linear(...)`) for crisp compositor `scale`/`transform` transitions (`cubic-bezier(0.32, 0.72, 0, 1)` fallback), pair DOM insertion toasts/drawers with native `@starting-style`, and isolate `animation-timeline: view()` longhands away from CSS shorthand minification resets (`ZhuoQi Dev`).
- **Editorial Monochrome Halftone & Variable-Font Craft (`Quillo`, `Nakhwal`, `Lumen`):** For editorial print/product reveals, prefer GPU `8×8` Bayer ordered dithering, angled `45°` Luma halftone shaders, or scroll/cursor-reactive variable-font axes (`wght`, `opsz`, `SOFT`, paired with `ascent-override`/`size-adjust` font metric locks and `aria-hidden` split glyph nodes) over heavy looping `<video>` bloat.

---

## 10. Production Liquid Glass Dashboard Blueprints (ATLAS v3 + Weatherly visionOS)

Distilled from Exa-verified `@automateflows` Liquid Glass Dashboard v1/v2/v3 & Expandable Sidebar patterns, Apple WWDC25 Liquid Glass Sessions (`219`, `310`, `356`), Atrium/Faivra executive AI command centers, and `Weatherly` visionOS while enforcing Zero-AI-Aura and 60fps Chromium rendering compliance:

- **Backdrop Selection Discipline (Ban Cluttered Living-Room Interiors):** Anchor Liquid Glass dashboards over calm, low-frequency atmospheric landscapes (misty alpine fjords at dawn, coastal dusk horizons like `casablanca_dusk.webp`, or serene alabaster dunes mist) — **never** cluttered home furniture/living-room interiors or noisy high-frequency textures that fight frosted typography legibility.
- **WWDC25 Unified Toolbar & Structured Notification Center Popover (ZERO Flying Top-Left Dialogs):**
  - Group top-bar controls (`Language`, `Glass Lab`, `Light/Dark`, `Bell`) inside ONE cohesive Liquid Glass pill (`border-radius: 999px`) separated by subtle `1px` hairlines — never stack glass circles inside glass pills (Apple's *"always avoid glass on glass"* rule).
  - **Single Primary Navigation on Desktop (Apple HIG `Sidebars` vs `Tab Bars`):** Never render BOTH a persistent left/right sidebar AND a bottom floating dock simultaneously on desktop (`> 980px`). Use the expandable glass sidebar (with a persistent gliding active pill indicator) as the sole desktop navigation, and reserve the bottom quick dock strictly for narrow mobile/tablet viewports (`<= 980px`) where the sidebar folds into a drawer.
  - **Bell-Anchored Notification Center Anatomy (Verified: Design Lounge / Vamos UI / Wayflyer / KIKI / Master UI):** Hide the bell badge completely at `0` unread and embed the count in `aria-label` (`"Notifications, N unread"`). Anchor a `380–410px` Liquid Glass popover directly beneath the Bell (`position: absolute; top: calc(100% + 10px); inset-inline-end: 0;` or native `[popover]` + `position-area: block-end span-inline-end`) featuring: header + mono `N new`/`All read` pill + disabled-when-zero `Mark all read` (staggering unread dot exit `30ms` per row); 3 arrow-key navigable tabs (`All` / `Unread` / `Approvals`) with live counts; scrollable `Today`/`Earlier` grouped rows; `34px` tinted category icon wells (never generic faces for system events); `data-read` driving title weight + `8px` unread dot scale; inline `Approve` / `Inspect` / `Mark read` actions; per-tab empty states; and a hairline footer (`Open Inbox` / `Operations Board`). Isolate the parent toolbar pill's `backdrop-filter` onto a `::before` pseudo-element so the child popover's blur is not trapped inside an ancestor backdrop root.
  - **Re-Rendered Popover DOM-Detach Bug Guard:** Never rely solely on `container.contains(e.target)` on `document`'s outside-click listener when buttons inside a popover trigger `innerHTML` re-renders (switching tabs, marking read). Replacing `innerHTML` detaches the clicked button *before* the `click` event finishes bubbling to `document`, causing `container.contains(detachedTarget)` to return `false` and immediately close the panel! Always attach `popover.addEventListener("click", (e) => e.stopPropagation())` AND check `!e.composedPath().includes(anchor)` on `document`'s dismissal listener.
  - **Mandatory Centered `<dialog>` Reset Guard:** Universal CSS resets (`* { margin: 0; }` / Tailwind Preflight) wipe the browser UA `dialog { margin: auto; }` rule and pin `<dialog>` modals to `(0, 0)` top-left. Always declare `dialog.modal { margin: auto; inset: 0; }` explicitly on centered modals (`⌘K` Command Search, task inspectors), give `<dialog>` an opaque `>= 99%` elevated surface token (`--gd-dialog-bg`) with blurred `::backdrop` so page cards do not bleed darkly through modal headings, and enforce **`display: grid; gap: 14px; align-content: start; min-width: 0; overflow-wrap: anywhere;`** on `#dialog-body` plus a separated `.modal-actions` footer (`padding-top: 12px; border-top: 1px solid ...`) so primary CTA buttons never collide with zero-margin `<dl>`/`<p>` blocks (`0px` contact + `-1px` hover lift overlap).
- **Dashboard Entrance & Live Chart Choreography (`flow.donta.io` + Emil Kowalski Spec):**
  - Keep final formatted values in DOM text from initial render (zero blank screens, instant `prefers-reduced-motion: reduce` parity, accessible snapshots) and cancel any in-flight Web Animations/`rAF` cleanly on route or period change.
  - Sequence by importance: cards stagger `45ms` (`360ms cubic-bezier(0.2, 0.8, 0.2, 1)`), KPI numbers count up smoothly over `680ms` with `ease-out-quart` (`Intl.NumberFormat` in `tabular-nums`, `document.hidden` guarded), stacked bars grow via `scaleY(0 -> 1)` from baseline (`520ms`, `42ms` stagger), line/area series reveal horizontally via matching-unit `clipPath: "inset(-8% 104% -8% -4%)" -> "inset(-8% -4% -8% -4%)"` across layered SVGs (see SVG Line Guardrail below), donut rings draw `stroke-dasharray` (`700ms`), progress meters grow via logical `scaleX` (`transform-origin: left` LTR / `right` RTL), radar `<g>` wrapper (`<polygon>` + vertex `<circle>`s) blooms together around exact `(cx, cy)` (`560ms`), Sankey ribbons draw (`720ms`, removing temporary `pathLength` on `finish`), and cohort matrix cells cascade diagonally (`(row + col) * 26ms`) using exact target opacity per cell.
  - **WAAPI Target-Opacity Snap Guard (`web-animations-1` §4.6):** Never hardcode `{ opacity: 1 }` as the ending keyframe on collections containing intentionally dimmed or empty cells (`opacity: 0.34`, `data-empty="true"`, or muted calendar/legend items) — when WAAPI with `fill: "backwards"` completes, the element snaps abruptly from `1.0` back to `0.34`. Always read each element's target resting opacity (`const endOp = el.dataset.empty === "true" ? 0.34 : 1`) and use a clean `data-empty` semantic attribute instead of scattered inline `opacity` overrides.
  - **SVG Dashed-Line & `non-scaling-stroke` Reveal Guardrail (Verified: `0spoon/seamless`, `MotionTricks`, Recharts `AreaRevealShape`):** **NEVER** set `pathLength="1"` and animate `strokeDasharray: "1"` + `strokeDashoffset` on `<svg preserveAspectRatio="none">` paths carrying `vector-effect="non-scaling-stroke"` OR dashed `stroke-dasharray: 5 4` rules — `non-scaling-stroke` puts dash geometry into screen space causing tail clipping, and persistent `pathLength="1"` turns a `5 4` dash pattern into `5×` the total path length. Always separate grid lines, solid/area series, and dashed series into stacked `<svg class="gd-line-layer">` layers and animate homogeneous percentage `clipPath` rectangles (`inset(-8% 104% -8% -4%)` → `inset(-8% -4% -8% -4%)`), locking the entire `.line-wrap` container (Y-axis, plot, AND X-axis labels) to `direction: ltr` so Arabic RTL never reverses X-axis dates against the plotted curve.
- **ATLAS v3 Expandable Bilingual Glass Workspace (`12` Views, AR RTL + EN LTR):**
  - **Expandable Floating Glass Sidebar (`66px <-> 244px`, `[` shortcut):** Collapsible grouped icon rail (`Workspace`, `Operations`, `Platform & Lab`) with live view-filter input, numeric approval/inbox counters, keyboard tooltips, and mobile drawer restoration (never leave desktop-collapsed hidden labels inside a 260px mobile drawer).
  - **Live Glass Material Lab (`@automateflows` Adjustable Glass Pattern):** Expose real-time `--gd-frost` (`0–20px`), `--gd-alpha` (`38–90%`), `--gd-sat` (`1.0–1.75×`), `--gd-edge` (`20–100%`), 4 OKLCH chromatic tints (`neutral`, `alpine`, `amber`, `cobalt`), and swappable atmospheric photography backdrops.
  - **Rich Executive Modules:** Pair one deep pine-teal anchor KPI card (`data-tone="teal"`) with neutral crystal cards; include consolidated budgets + toggleable data table, 6-axis performance radar, draggable Canvas2D orthographic regional globe (`IntersectionObserver` + `document.hidden` + `stopGlobe()` cleanup on route switch), SVG Sankey acquisition flow, 6×6 OKLCH cohort retention heatmap, 4-lane Operations Kanban, interactive Calendar + agenda, AI Approvals Inbox with confidence scores, live-traced 4-step Workflow Studio, Team/Access, and Billing ledger.
  - **Full Arabic RTL Parity:** Switch `document.documentElement.dir = "rtl"` + `lang = "ar"` with `Cairo`, enforce `html[dir="rtl"] * { letter-spacing: 0 !important; }`, mirror directional arrows (`.gd-ico-flip { transform: scaleX(-1); }`), and use logical `padding-inline` / `inset-inline-end` / `border-inline-start` across every surface.
- **Weatherly visionOS Atmospheric Dashboard Pattern:**
  - Layer translucent frosted weather cards over a live twilight horizon (`casablanca_dusk.webp`), combining Recharts hourly/temperature curves, interactive Leaflet map cards, multi-city Compare & Favorites views, Calendar planning, and a glass Settings modal.
- **Mandatory Reduced-Transparency & Reduced-Motion Parity:**
  - Inside `@media (prefers-reduced-transparency: reduce)`, disable `backdrop-filter` (`--gd-frost: 0px`) and raise `--gd-alpha` to `>= 0.95`.
  - Keep fixed mobile drawers and bottom docks opaque satin (`backdrop-filter: none` on `position: fixed` elements).
