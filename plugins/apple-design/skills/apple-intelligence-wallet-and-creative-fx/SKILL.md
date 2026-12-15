---
name: apple-intelligence-wallet-and-creative-fx
description: Verbatim Apple iOS 27.2.1 (24B156) Wave-2 UI, Wallet & Creative GPU Shaders: UIKit Sheets/Context Menus/Alerts/UISwitch springs, Apple Wallet PassKit gyroscope holographic foil (ISO-7810 1.586, 4-lobe spectral interference) & Apple Pay .caar springs, Apple Intelligence Edge Light (3D noise + 11-pt mesh) & SiriBlur 5-tap Gaussian + Siri Glass Orb, Lift Subject dual-pass glow (VKCImageSubjectGlowLayer), Live Stickers, Activity Rings analytical SDF + Move colors, Health State of Mind 3D refractive mood sculpture (62 shaders, F0=0.04), Picture-in-Picture PGStashView blur/downscale ramp, Maps 3D VectorKit (353 shaders), Contact Posters noisyGradient & Analog Clock hand ratios.
---

# Apple iOS 27.2.1 Wave-2 UI, Wallet, Apple Intelligence & Creative GPU Shaders (`v7.0.0`)

All constants below were extracted verbatim from `iOS 27.2.1` (`24B156`, `iPhone17,1`) ARM64e binaries, `.caar`/`.caml` archives, and decompiled Metal AIR 2.9 `.ll` shaders (`0` guesswork). Query live via `query_apple_docs`, `get_apple_recipe`, `get_apple_shader`, `inspect_apple_class`, and `compute_apple_math`.

## 1. UIKit Sheets, Context Menus, Alerts & `UISwitch` (`/apple/uikit-sheets-menus-controls`)
- **Bottom / Modal Sheets (`_UISheetPresentationMetrics` & `_UISheetInteraction`):** `cornerRadius = 10.0 pt`, `topOffset = 10.0 pt` (`8.0 pt` compact), `minimumSidePadding = 25.0 pt`, `maximumSheetDepthLevel = 2`, `preferredShadowOpacity = 0.50`, fast flick deceleration `0.990`.
- **Context Menus (`_UIContextMenuPlatformMetrics @ 0x1848a6508`):** `menuCornerRadius = 13.0 pt`, `defaultMenuWidth = 250.0 pt`, horizontal inset `16.0 pt`, vertical baselines `28 / 15.667 / 20 pt`, `sectionSeparatorHeight = 8.0 pt`, `dynamicImageBoxWidth = 24.0 pt`, `itemPrimaryAlpha = 0.96`, `headerPadding = (10, 16, 11, 16) pt`, cascaded submenu tuck `(-11, 1) / (-5, 1) pt`.
- **Alerts, Switch & Loupe:** `UIAlertController` baselines `18 / 24 / 20 / 24 pt`; `UISwitchModernVisualElement` dual TouchDown & TouchUp `CASpringAnimation` quartets; `UITextLoupeSession` damping `0.5` & dismissal gate `0.85`; `UIRefreshControl` midpoint `0.5`.

## 2. Apple Wallet Holographic Foil & Apple Pay Springs (`/apple/wallet-passkit-foil`)
- **Verbatim Gyroscope Holographic Foil (`PassKitUIFoundation :: texturedCard_fragment_cash.ll`):**
  - Card-space ray `vec4((uv - 0.5) * vec2(1.586, -1.0), 10.0, 0.0)` transformed by gyroscope `mat4`, `t = smoothstep(0, 1, (dot(L, n) - 0.8) * 5.0)`, 4-lobe quadratic spectral bands at `[0.279, 0.500, 0.721, 0.8735]` with widths `[3.6, 3.6, 3.6, 8.0]`, red-violet harmonic `+ 0.35 * b.w`, silver desat `mix(irid, 0.30, length(irid) * 0.577)`, output `diffuse * 0.45 + foil * metalness`. Verify via `compute_apple_math(mode="holographic-foil")`.
- **Tap to Cash (`PassKitUI`):** `20` `NearbyPeerPaymentVFX` GPU compute shaders.
- **Decoded `.caar` Apple Pay Springs:** `01-DefaultCard` (`m=2, k=877.3, d=251.33` snap / `k=219.33, d=50` settle), `02-TransitExpress` (`k=184.38, d=27.16` ring / `k=112.65, d=21.23` glide), `03-DoubleClick` (`k=157.91, d=35.90`), `AutoFillHero` (`m=2.5, k=300, d=35`). Query via `compute_apple_math(mode="spring-presets", system="PassKitUI")`.

## 3. Apple Intelligence Edge Light, Siri Orb & Image Playground (`/apple/apple-intelligence-siri`)
- **`SiriUICore` (`32` AIR 2.9 shaders):**
  - `EdgeLightFragment` / `EdgeLightFragment2`: bezel distance mask + `texture3d<half>` noise (`[-0.3045, 0.11, 2.407]`).
  - `IntelligentLightFrag`: `[11 x float2]` animated rainbow mesh control points + `0.9` noise grain damping.
  - **`SiriBlur` 5-Tap Bilinear Gaussian:** center `0.22703`, offsets `±1.38462` (`0.31622`) and `±3.23077` (`0.07027`).
  - **`compositeSphere` Siri Glass Orb:** `siriChipFrag` → `shadowFrag` → Fresnel shell `[0.333, 1.0, 1.333, 3.95]` + `SUICStreamingTextView` stops `[0.18, 0.60, 0.82, 1.0]`.
  - **`ImagePlaygroundInternal`:** `VoxelDataUniforms` 3D cloud VFX + `LoadingBlobAsset.ca` (`k=4.38649, d=0.837758`).

## 4. Lift Subject Glow, Live Stickers, Activity Rings & State of Mind (`/apple/stickers-rings-state-of-mind`)
- **Lift Subject (`VKCImageSubjectGlowLayer`):** Dual-pass traveling contour (`thin: 0.3..1.5×s, blur 1.5×s, 6/8/12 strokes @1x/2x/3x` + `thick: 4..16×s, blur 20×s, 3 strokes, opacity 0.1..0.2`), `strokeLength = 0.25`, `taper = 200×s`, `lift = 0.325 s`, `hide = 0.35 s`.
- **Live Stickers (`StickerKit` `20` shaders):** Bilateral blur → edge ink → Gaussian express → halftone LUT → color stroke + 3D puffy/shiny effects.
- **Activity Rings (`ActivityRingsUI` `10` shaders):** Analytical sub-pixel SDF + overlap cap shadow (`0.2..0.7` above `90%`), `1.10 s` default animation, Move Ring `#FF3287 → #E10014` (`#FA114F` text); `FitnessUI` 20-petal Breathe shader.
- **Health "State of Mind" (`MentalHealthUI` `62` shaders):** Instanced 3D valence-morphing discs (`valence ∈ [-1, +1]`), Fresnel `F0 = 0.04`, cubemap reflection + background refraction + separable mip-blur pyramid.

## 5. PiP (`Pegasus`), Maps 3D (`VectorKit`), Posters, Phone & Clock (`/apple/pip-maps-phone-clock-spotlight`)
- **PiP Stash (`PGStashView @ 0x1c4dc05d0`):** `t = clamp((p - 0.2)/0.3, 0, 1)` → `blur = 15t pt`, `backdropScale = clamp(1 - 0.75t, 0.25, 1.0)`, chevron `±18 / ±30 pt`. Verify via `compute_apple_math(mode="pip-stash")`.
- **Maps 3D (`VectorKit`):** `353` AIR 2.9 shaders across `121` categories (`DaVinci`, `Flyover`, `RouteLine`, `SDFGlyph`, `ARMesh`).
- **Contact Posters, Keypad & Clock:** `ContactsUICore :: noisyGradient` (`952L` blue-noise dithered sRGB), `MonogramPosterExtension` (`6` embossed normal-map shaders), `TPNumberPadButton` (`83.3 pt`, alpha `0.20 → 0.35`), and `MTUIAnalogClockView` hand ratios (`hour 0.533R`, `minute 0.938R / 0.036R`, `second 0.880R + 0.112R / 0.010R`).
