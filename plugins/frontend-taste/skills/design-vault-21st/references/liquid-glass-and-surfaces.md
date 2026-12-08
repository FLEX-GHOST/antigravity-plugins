# Liquid Glass, Surface Elevation & Studio Backdrops

Optical surface recipes extracted from live `21st.dev` CSS bundles (`21st.dev` `.g3-root`), `Apple Tahoe Liquid Glass Button` (`@jahed`, `1.3K`), `Liquid Glass Button` (`@designali-in`, `7.3K`), `Liquid Glass Hover Card` (`@obaidqatan`), `Liquid Glass Checkout` (`@gughigug`, `911`), and `/community/gradients`.

## 1. Engineered Liquid Glass vs. AI-Slop Glassmorphism

| Dimension | High-Craft Liquid Glass | Muddy AI-Slop Glassmorphism |
| :--- | :--- | :--- |
| **Lens isolation** | Dedicated `z-index: 0` pseudo-element/layer holds `backdrop-filter` & distortion; text/icons sit on `z-index: 1` (zero text ghosting) | `filter` or blur placed on the text parent, smearing typography |
| **Rim lighting** | Multi-stop **inset** specular highlight (`0.25px–1px` bright top/left bevel + subtle inner sheen + crisp outer drop shadow) | Flat `border-white/20` rectangle with uniform opacity on all 4 edges |
| **Backdrop tinting** | Adaptive semi-opaque tint (`oklch` / `color-mix`) preserving `>= 4.5:1` text contrast over photography or gradients | Bare `bg-white/10` floating over busy bright/dark backgrounds causing illegible labels |
| **Usage budget** | Focal control or hero object (dock, checkout card, floating pill bar, frosted folder flap, single popover) | Every card, table row, sidebar, input, and footer blurred simultaneously |
| **GPU discipline** | Bounded elements (`backdrop-blur-md..xl`), `overflow-hidden`, never attached to giant rapid-scroll wrappers | Stacked nested `backdrop-blur-3xl` inside scrolling lists dropping frames on mobile |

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
  backdrop-filter: blur(18px) saturate(180%) brightness(1.08);
  -webkit-backdrop-filter: blur(18px) saturate(180%) brightness(1.08);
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

### Optional Chromium SVG Edge Refraction (`<feDisplacementMap>`)
- SVG `url(#glass-refract)` inside `backdrop-filter` works natively in Chromium; Safari/Firefox ignore `url(...)` inside `backdrop-filter` and fall back gracefully when declared as a progressive `@supports` enhancement:
  - Keep `<feTurbulence>` / displacement map smooth (low frequency `0.008–0.015`, subtle `scale="10..18"`) and apply **only** to the isolated `::before` lens layer so text never blurs or warps.
  - Pair with `@supports not (backdrop-filter: blur(1px))` fallback to opaque/high-alpha surface (`bg-neutral-900/92` or `bg-white/92`).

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

## 5. Studio Desk & Background Textures (Replaces Generic Blur Blobs)

- **Dotted Desk (`22px × 22px`, used in `glass-folder-cards`):**
  ```css
  background-image: radial-gradient(currentColor 1.1px, transparent 1.4px);
  background-size: 22px 22px;
  opacity: 0.13;
  pointer-events: none;
  ```
- **Compact HIG Dot Grid (`20px × 13px`, used in `sign-up-flow`):** over `#F2F2F7` light / `#000000` dark.
- **Fixed Film Grain:** single `position: fixed; inset: 0; pointer-events: none; opacity: 0.03;` SVG fractalNoise layer (never attached to scrolling containers).
- **Shader Alternatives:** `@paper-design/shaders-react` (grain gradient, mesh, waves, warp) or `threejs-webgl` — keep to hero or auth side-panel only (`<= 1` active WebGL canvas per viewport).

## 6. 12 Verified Gradient Archetypes (`/community/gradients`)

| Family | Archetypes | Best Role |
| :--- | :--- | :--- |
| **Atmosphere** | `Bloom Field`, `Silk Blend`, `Layered Tide` | Soft hero backgrounds, glass folder peeking prints |
| **Direction** | `Axis Blend`, `Ribbon Field`, `Repeat Bands` | Editorial diagonal light washes, aurora headers |
| **Pattern** | `Pulse Bars`, `Dither Grid` | Retro/tech dev-tool headers, ASCII/CRT pairings |
| **Focus** | `Core Glow`, `Echo Rings`, `Orbit Sweep`, `Horizon Glow` | Single anchored radial spotlight behind device/app mockup |
