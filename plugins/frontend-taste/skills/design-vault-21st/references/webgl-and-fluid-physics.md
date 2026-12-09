# WebGL Shaders, Real-Time Fluid Physics & Physical Realism Standards

Zero-dependency WebGL/Canvas shaders, coupled multi-body rail physics, procedural fBm optical backing canvases, and dual-shader liquid-glass checkout blueprints verified through live REA runtime dissection (`product-rail-gallery`, `glass-folder-cards`, `liquid-glass-checkout`) and MIT `ham7a311/Vitrine`.

---

## 1. Anti-Cartoon Physical Realism Mandate

Never draw flat 1-path polygon cartoons or naive single-transform approximations when the brief asks for **apparel rails, tactile folders, refractive liquid checkouts, hardware, or physical retail products**.

| Subject | Banned Naive Slop | Verified Production Engineering Standard |
| :--- | :--- | :--- |
| **Clothing / Product Rail** | Flat 1-color SVG T-shirts, **horizontally squashed front images pretending to be side profiles**, or `rotateY` applied to a button containing text labels underneath | **True 3-angle studio asset trio (`front`, `back`, asymmetric single-sleeve `side`)** with sub-pixel hook alignment (`y = 12/775`) looping physically over a **ribbed brushed-steel bar + 2-screw wall brackets**, dark or daylight studio stage, **zero text inside hangers**, coupled **2-substep 1D collision & momentum-sharing solver** (`footprint(turn, sideWidth)` with per-garment `0.23–0.33` resting widths), entrance cascade swing wave (`46 - i * 2.5`), anti-jitter hover hysteresis, mobile swipe carousel with indicator pills, dangling price-tag pendulum (`-12deg`, `14px` thread, eyelet hole), compositor-only wall shadow, and **FLIP parabolic arc lift** into a 360° drag-spin modal |
| **3D Glass Folder Cards** | Two separate stacked rectangles (`folder-tab` glued atop `folder-back`), or `innerHTML = ""` repainting CPU fBm canvases on every click | Exact continuous curved SVG folder silhouette (`340×272` back + `340×198` front pocket) paired with **dedicated SVG specular rim strokes** (`linearGradient` `0.95 → 0.35 → 0.12` white), **one-time painted/cached domain-warped fBm silk/marble `<canvas>`** (never re-rendered on click; mutate `dataset.open` in-place `< 0.5ms`) bleeding through `blur(14px) saturate(1.4)` milk-frosted pocket (`0.16 → 0.50 → 0.93` vertical tint + pointer soft-light sheen), bottom pocket clip (`inset(-400px -400px 10px -400px)`), `gf-drop` sheet insertion + `gf-bump` pocket squish, `gf-roll` blurred item counter update, `gf-turn` key rotation, machined hardware `+` / `···` squircle keys |
| **Liquid Glass Checkout & Wallet** | Static flat CSS card gradient in Wallet mode, keeping Card Form inputs visible in Wallet mode, `5+` simultaneous WebGL contexts, or `getBoundingClientRect()` inside `rAF` | **Exact Dual-WebGL Liquid Checkout & Wallet Parity (`<= 2` active WebGL contexts total, `0fps` idle sleep, cached box rects):** **(A) `WaterCard` Caustic Shader** across **both** Form and Wallet cards (rear wallet cards hold 1-shot offscreen WebGL-rendered 2D canvas snapshots; clicking any card promotes the single live interactive WebGL canvas + `splash()`, ZERO flat CSS gradient substitutes!). **(B) `LiquidPanel` Metaball SDF Shader** (`smin` blending 2 stretched/tapered `Bt` boxes + `uFront` wavy advancing edge + `3` satellite pinch droplets + internal refracted `caus` caustics + bottom-right `cres` meniscus crescent + `shake()` on Luhn/expiry error → blue water fill across `lc-pay` pill → animated `lc-check` stroke checkmark). **(C) Wallet Mode Layout Switch:** hides form inputs cleanly and renders **`.lc-rows` (`Card` mini-swatch row + `Total` row)** + Pay pill + `"Tap a card to switch, then pay"` / green `.lc-ok-ico` `"Paid ..."` status! |
| **Hero & Section Ground** | Faint CSS repeating grids (`repeating-linear-gradient`), radial blue/purple hero glows, or blurred dark-mode orbs | Flat architectural daylight/matte surface or authentic editorial photography as default; opt-in bounded WebGL `FlutedGlass` reed specimen inside a framed hardware card ONLY when the brief explicitly asks for a shader (`<= 1` active canvas per viewport, `dpr <= 1.25–1.5`, `IntersectionObserver` + `document.hidden` sleep, static frame under `prefers-reduced-motion`) |

---

## 2. Coupled 2-Substep 1D Apparel Rail Physics Engine

Key invariants extracted verbatim from `product-rail-gallery`:

1. **Dynamic Angular Footprint (`smoothstep`):**
   ```ts
   function footprint(h: number, turnDeg: number, sideWidth = 0.28, restAngle = 76): number {
     const t = Math.max(0, Math.min(1, 1 - turnDeg / restAngle));
     const u = t * t * (3 - 2 * t);
     return h * 0.645 * (sideWidth + (0.94 - sideWidth) * u);
   }
   ```
2. **4 Coupled State Vectors (`2 substeps` per frame, `dt = Math.min(0.034, elapsed) / 2`):**
   - **Horizontal rail position (`x`, `vx`):** spring `k = 130`, critical damping `2 * sqrt(130) * 0.86` when free, drag coasting release grace `700ms`.
   - **Yaw turn (`turn`, `vturn`):** spring `k = 150`, damping `2 * sqrt(150) * 0.78` between `76°` (resting side profile) and `0°` (hovered/active full front).
   - **Hanger pendulum swing (`swing`, `vswing`):** `a_swing = -24 * swing - 2.1 * vswing - clamp(ax, -6000, 6000) * 0.0045` (clamped `±12°`), plus fabric shear `--drape = clamp(-vswing * 0.016, -5, 5)deg`.
   - **Secondary price-tag pendulum (`tag`, `vtag`):** `a_tag = -46 * (tag - swing * 0.6) - 3.4 * vtag - vswing * 0.9` (clamped `±30°`) hanging from `-12deg` rest angle on a `14px` vertical thread with a `3px` eyelet hole.
3. **2-Pass Pairwise Collision & Momentum Transfer:**
   - For adjacent indices `(i, i + 1)`: compute `overlap = (foot[i] + foot[i + 1]) / 2 + h * 0.012 - (x[i + 1] - x[i])`. If `overlap > 0`, push both apart (or push only the non-dragged neighbor) and equalize closing velocities `v_avg = (vx[i] + vx[i + 1]) / 2` so dragging one garment physically shoves the whole chain smoothly!
4. **True 3-Angle Crossfade, Machined Steel Rod & Hysteresis:**
   - **NEVER fake a side profile by horizontally squashing a front-facing garment image.** Pair authentic **side**, **front**, and **back** studio views aligned to the brushed steel rod (`repeating-linear-gradient` horizontal ribbing + twin-screw wall brackets).
   - Around `G = 1 - turn / 76` in `[0.42, 0.58]`, crossfade cleanly between side-drape (`rotateY(0 -> -82deg)`) and front cutout (`rotateY(76 -> 0deg)`). Hold `footprint(h, 0) / 2 + 10px` hover hysteresis around the currently expanded garment.
   - **Interactive Hitbox:** Size each hanger button dynamically to `foot = footprint(itemH, turn, sideWidth)` (never fixed wide `w` overlapping neighbors!), with `.rail-swing { left: 50%; margin-left: -w/2; pointer-events: none; }` centered visually inside it — zero `ELEMENT_OCCLUDED` hover blocks!
5. **FLIP Arc Lift into 360° Drag-Spin Inspector:**
   - Measure source garment `getBoundingClientRect()` vs modal target rect and run a 3-keyframe Web Animations parabolic arc (`560–680ms cubic-bezier(0.22, 0.85, 0.3, 1)`), hanging the enlarged garment from a vertical brushed steel rod with pointer-drag 3D `rotateY` spin + spring snap (`k = 90, ζ = 0.82`) between true **Front** and **Back** views.

---

## 3. Continuous Bézier Folder Pocket + Domain-Warped fBm Optical Backing

1. **Continuous Paths (`340×272` back shell + `340×198` front glass pocket at `top: 74px`):**
   - **Back shell:** `M0 56 A22 22 0 0 1 22 34 L146 34 C170 34 172 0 198 0 L318 0 A22 22 0 0 1 340 22 L340 250 A22 22 0 0 1 318 272 L22 272 A22 22 0 0 1 0 250 Z`
   - **Front pocket:** `M0 22 A22 22 0 0 1 22 0 L118 0 C144 0 146 32 172 32 L318 32 A22 22 0 0 1 340 54 L340 176 A22 22 0 0 1 318 198 L22 198 A22 22 0 0 1 0 176 Z`
2. **Specular SVG Rim & Milk Glass:** Overlay an inline `<svg>` using the exact same `d` path stroked (`stroke-width: 2.2`) with a vertical white `<linearGradient>` (`0% 0.95 → 35% 0.35 → 100% 0.12`), plus linear top sheen `.gf-back-sheen` (`180deg, rgba(255,255,255,.22) -> transparent 22%`) and `backdrop-filter: blur(14px) saturate(1.4)`.
3. **Cached Domain-Warped fBm Art (`<canvas>`):** Compute 2-step domain-warped gradient-noise (`fBm`) silk (`aurora`) / marble (`ember`, `dusk`, `verdant`) artwork **once per seed** (or yield in `<= 7ms` rAF slices; NEVER wipe & repaint canvases on folder click — update `dataset.open` and `--gf-slot`/`--gf-depth` CSS vars in `< 0.5ms`).
4. **Micro-Motion:** `gf-drop` sheet drop (`-170px -> +8px -> 0`), `gf-bump` pocket squish (`1.018 0.975`), `gf-turn` `-90deg -> 0deg` key spin, and `gf-roll` blurred item-count swap. Keep hidden `.gf-menu` free of `backdrop-filter` until `[data-open="true"]`.

---

## 4. Exact Dual-WebGL Liquid Glass Checkout & Wallet Architecture (`<= 2` Contexts)

Extracted verbatim from `@gughigug/liquid-glass-checkout`:

1. **Card Caustic-Water Fragment Shader (`CARD_FS` + `WaterCard`):**
   - Themes: `sky` (`a:[.2,.62,1], b:[0,.3,.82], w:[.5,.92,1]`), `glass` (`a:[.93,.97,1], b:[.72,.87,.99], w:[.2,.74,1], fg:#0B132B`), `deep` (`a:[.09,.15,.32], b:[.02,.04,.12], w:[0,.6,1]`).
   - Exact tilted water wave + impact ripple surface:
     ```glsl
     float surfY(float x){
       float rip=0.;
       for(int i=0;i<4;i++){vec4 R=uRip[i];if(R.w>0.){float dx=abs(x-R.x)-R.z*240.;rip+=R.w*exp(-R.z*1.8)*sin(dx*.13)*exp(-dx*dx/700.);}}
       return uRes.y*(1.-uLevel)+uSlope*(x-uRes.x*.5)+uWave*sin(x*.045+uTime*2.6)+(.9+uWave*.25)*sin(x*.11-uTime*1.7)+rip*4.;
     }
     ```
   - 3-iteration sinusoidal `caus(p*.042+vec2(uSlope*3.,uTime*.05), uTime*.9)` underwater caustics + crisp white meniscus band + 7 rising processing bubbles (`uBub`) + diagonal tilt-coupled iridescent foil sheen + fine dithering noise + `translateZ(-2.5px)` frosted edge + SVG EMV gold chip + 3D spring flip (`k = 150, d = 17`) on CVC focus.
2. **Checkout Panel Metaball Liquid-Lens Shader (`PANEL_FS` + `LiquidPanel`):**
   - Smooth-minimum (`smin(a, b, 12.0)`) blending two spring-tracked rounded rectangles (`lead` `k=210,d=25`, `trail` `k=60,d=13`) stretched/tapered mid-flight via `Bt(box, s)` (`W = w*(1 - s*ut)`, `H = h*(1 - s*0.4*ut)`), **wavy advancing edge** `uFront` (`q.x += exp(-pow(q.x-uFront.x,2.)/200.) * uFront.y * (sin(q.y*.2+uTime*7.)+.5*sin(q.y*.37-uTime*5.))`), and **3** satellite pinch droplets (`[.3, .55, .8]`).
   - Internal glass heightfield caustics & lighting: primary + grazing secondary specular (`spec`, `spec2`), Fresnel iridescence, interior refracted `caus((p + n.xy * th * 18.) * .085, uTime*.9)`, dark sapphire `rim` edge (`dm*(1.-smoothstep(0.,8.,-dd))`), bright bottom-right caustic crescent `cres`, and blue water fill (`uBlue -> 1`) flooding across the Pay pill into an animated SVG stroke-draw checkmark (`lc-check`).
   - Validation + Shake: Real Luhn checksum, brand auto-grouping (`AMEX [4,6,5]`, `VISA/MC [4,4,4,4]`), expiry month/year check, `.lc-tag` badge, inline `.lc-err`, and `liquid.shake()` impulse (`lead.vx += 420; lead.vw -= 160`) on invalid submit.
3. **Wallet Stack Mode Parity (Within `<= 2` Live WebGL Context Budget):**
   - Clicking `Wallet Stack` MUST swap both sides cleanly:
     - Left/Top: 3 stacked cards (`Sky`, `Milk/Glass`, `Deep`) stacked vertically by `Ja = Math.round(cardH * 0.24)` (`zIndex = front ? 3 : idx`, `aria-checked`, arrow-key navigation). **Every card displays authentic `WaterCard` WebGL shader pixels** — paint the 2 inactive rear cards via a 1-shot offscreen WebGL snapshot into 2D `<canvas>` bitmaps (0 active GL contexts!) and attach the single live interactive `WaterCard` WebGL canvas to the active front card (`<= 2` active GL contexts total: `1` card + `1` panel).
     - Right/Bottom panel: hide the 4 card inputs cleanly (`hidden`) and display **`.lc-rows`** (`Card` mini-swatch + card label/last4, `Total` currency row) + `Pay` liquid pill + `"Tap a card to switch, then pay"` (or green `.lc-ok-ico` `"Paid ..."` on success), keeping `ch = Math.ceil((h + 28) / 96) * 96` to avoid canvas reallocation stutter.

---

## 5. Opt-In WebGL Cylindrical-Reed `FlutedGlass` & Cutout Pipeline

- **FlutedGlass (bounded specimen only):** Fullscreen triangle, `dpr <= 1.25`, auto-pause via `IntersectionObserver` + `document.hidden`, static frame under `prefers-reduced-motion: reduce`.
- **Studio Cutouts:** Always use `OpenCV GrabCut` + morphological close + largest-component contour fill + feather (`MinFilter` / `GaussianBlur`), inspect on a dual `#F4F4F5` / `#121316` zoom sheet, and reject any frayed cuff/sleeve edge before shipping.

---

## 6. WebGL Metaball Navbar & Multi-Pass Sobel-Bevel Glass Shaders

Extracted verbatim via `REA` from `@gughigug/liquid-glass-navbar` and `@kedhareswer/glass-headline-hero`:

1. **2D SDF Metaball & Ripple Navbar Fragment Math (`@gughigug/liquid-glass-navbar`):**
   - Blend capsule pill `sdRB(p - uPill.xy - h, h, h.y)` and 6 moving velocity-stretched capsule droplets `sdCap(p, uBlob[i], uSy[i])` via quadratic polynomial smooth-minimum:
     ```glsl
     float smin(float a, float b, float k) {
       float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
       return mix(b, a, h) - k * h * (1.0 - h);
     }
     ```
   - Layer up to 6 expanding pointer ripples `uRip[i]` (`sin(x * 0.3) * exp(-x * x / 700.0) * exp(-R.z * 1.7)`) + ambient sine waves over a convex lens height profile `lens(d, w) = sqrt(1.0 - (1.0 - clamp(-d / w, 0.0, 1.0))^2)`.
2. **Multi-Pass WebGL Sobel-Bevel Prism Shader (`@kedhareswer/glass-headline-hero`):**
   - Pipeline (`<= 1` WebGL context per hero viewport, adaptive octave drop on frame drops, full sleep via `IntersectionObserver` + `document.hidden`):
     - **Pass 1 (`field`):** Domain-warped 5-octave `fbm` mixing 5 calibrated palette stops (`smoothstep` thresholds inside `[0.25, 0.9]` so bands stay vibrant).
     - **Pass 2 (`blur` × 4):** Separable Gaussian heightmap smoothing (`radius` & `radius * 3.0`) storing sharp edge bevel (`R`) + dome body (`B`).
     - **Pass 3 (`glass`):** Combine `edge * 0.8 + dome * 0.45`, sample **2-texel wide Sobel gradient** (`dx = vec2(u_htexel.x * 2.0, 0.0)` — prevents bilinear texel-boundary dot grids), compute dual Blinn-Phong lobes (`pin = pow(facing, 160.0)` + `sheen = pow(facing, 24.0)` + `rim = pow(1.0 - n.z, 2.0)` + `studio = smoothstep(-0.7, 0.7, n.y)`), and apply RGB per-channel chromatic dispersion `-n.xy * 0.05 * vec2(1.0 / u_aspect, 1.0)`.
   - Never run `getBoundingClientRect()` inside `rAF` and never exceed `dpr = 1.25` when driving live shaders.
