---
name: apple-dock-keyboard-charts-spatial-watch
description: Verbatim Apple iOS/macOS 27.2.1 (24B156 / 26B131) specialized platform subsystems: macOS Dock.app Genie sinusoidal funnel (0.5-0.5*cos(pi*u)), Suck vortex (70.0), WASpringTimingFunction 2-regime ODE, Dock magnification (128pt max), Fan Stack (3000pt arc, 0.4s), ModernFloorLayer CASDF Liquid Glass & Cartouche pills (13/26pt), SkyLight separable window shadows (12..712px + blue noise) & 53-tap Lanczos, UIKeyboard paddle bezier geometry (-19/-26pt lift, 10pt neck, 5/12pt radii, 30/20pt blur), SwiftUI Charts (catmullRom alpha=0.5, Chart3DPose -30/+15 deg clamped +/-89.9 deg, 3 RealityKit surface shaders), RealityKit/CoreRE/CoreRE3DGSFoundation 3D Gaussian Splatting & ARCoachingOverlayView springs, and watchOS NanoTimeKit/ClockKitUI OLED APL governor, analog hands (7/33/63pt, 1.25pt smooth), NTKUltraBezel Display-P3 palette & NTKWarlock Navier-Stokes fluid solver.
---

# Apple 27.2.1 macOS Dock, SkyLight, UIKeyboard, Charts, RealityKit 3DGS & watchOS Faces

> **Zero-Guesswork Law:** Never approximate Genie funnel math, Dock magnification curves, SkyLight window shadow blur tiers, UIKeyboard pop-up paddle geometry, SwiftUI `Chart3DPose` clamps, `CoreRE` PBR/3DGS constants, or Apple Watch OLED APL dimming. Query the offline `apple-design` MCP server (`v8.0.0`) first.

## 1. macOS `Dock.app` & `SkyLight` (`/apple/macos-dock-skylight`)

- **Genie Sinusoidal Funnel (`WAGenieAnimation` @ `0x10006933c`):** `s(u) = 0.5 - 0.5 * cos(pi * u)`, submitted via `_SLSTransactionSetWindowWarp` / `_CGSSetWindowWarp` to `SkyLight`'s `UberCompositeFragment` (`enable_mesh=true`). Verify any width/row profile with `compute_apple_math(mode="dock-genie")`.
- **Suck & Spring ODE (`WASuckAnimation` @ `0x100070aa4`, `WASpringTimingFunction` @ `0x10003c5ec`):** Suck radial reference `70.0`; 2-regime analytical spring (`zeta < 1`: `1 - exp(-zeta*w0*t)*(A*cos(wd*t) + B*sin(wd*t))`; `zeta >= 1`: `1 - (A + B*t)*exp(-w0*t)`).
- **Dock Magnification, Bounce & Fan Stack:** Max `largesize = 128.0 pt`, reference tile `50.0 pt`, raised-cosine bell `0.5 + 0.5 * cos(pi * d / span)`, bounce `350 ms` base (`bounce-secondary-duration = 60 s`, `bounce-secondary-interval = 3 s`), Fan Stack arc radius `3000.0 pt` (`0.4 s` expand).
- **Liquid Glass Dock Floor & Cartouche:** `DockCore.ModernFloorLayer` + `DockGlassMaterialLayerController` (`CASDFGlassDisplacementEffect`, `CASDFKeyFillHighlightEffect`, `effect.curvature`, `effect.maskOffset`, `effect.diffuseHeightScale`); `ECCartoucheGlassLayerController` Small (`r=13 pt`, side `16 pt`, beak `2.5 pt`, dy `4 pt`) & Large (`r=26 pt`, side `24 pt`, beak `5 pt`, dy `5 pt`).
- **`SkyLightShaders` (`33` AIR 2.9):** Separable Gaussian window shadows (`10` unrolled fast-paths `12..112 px`, tiered up to `712 px`, `4` rim modes, `BlueNoise_FragmentArgs` dithering), `53`-tap Lanczos resampling, and `RippleFragment` (`32°` light vector `(0.848048, 0.529919)`, `200.0` LUT base).

## 2. `UIKeyboard` Keycap Paddle Geometry (`/apple/uikit-keyboard-geometry`)

- **Pop-Up Paddle Bezier (`UIKBRenderer defaultPathForRenderGeometry:` @ `0x184e33e28`):** Standard lift `-19.0 pt`, tall lift `-26.0 pt`, head top margin `15.0 pt`, concave neck radius `10.0 pt`, overhang `±20.0 pt`, shoulder span `24.0 pt`, edge-column bias `±10.5 pt`, popup corner radius `12.0 pt`; flick paddle radius `8.0 pt` & `±0.6` handle ratio (`0x1856cc530`).
- **iPhone / Pro Max (`Truffle`) Keycap Metrics:** `keyCornerRadius = 5.0 pt` (`6/8 pt` adaptive), `popupFontSize = 22.0 pt` (`20.0 pt` Truffle), `wideShadowPaddleInsets = (18, 6, 28, 6)` (`(18, 6, 29, 4)` Truffle), `UIKBRenderConfig` Light (`blur 30 pt`, `sat 0.90`, `opacity 0.96`) vs Dark (`blur 20 pt`, `sat 0.50`, `opacity 1.0`).

## 3. `SwiftUI Charts`, `RealityKit` / `CoreRE` 3DGS & `ARKitUI` (`/apple/charts-and-realitykit-spatial`)

- **SwiftUI Charts (`843` Swift5 types):** `InterpolationMethod` defaults (`cardinal tension=0.0`, centripetal `catmullRom alpha=0.5`, `stepStart/Center/End = 0/0.5/1.0`, Fritsch-Carlson `monotone`); `Chart3DPose.default` (`azimuth = -30°`, `inclination = +15°`, hard clamp `[-89.9°, +89.9°]`); `3` RealityKit surface shaders (`heightBased` `0.01/0.02`, `normalBased` `-100°` rotation, `positionBased`).
- **`CoreRE` (`954` AIR 2.9) & `CoreRE3DGSFoundation` (`82` AIR 2.9):** GGX `1/(4π) = 0.0795775`, `roughness >= 0.01`, fp16 clamp `65504.0`, visionOS gaze hover stitching (`hover_intensity`, `hover_position`, `hover_state`, `time_since_hover_start`), `SUOcclusion` 4-pass occlusion, and native 3D Gaussian Splatting (`TransformGaussians` 3×3 Symmetric SVD + GPU Radix Sort + 4-layer atomic OIT `SortedFS`).
- **`ARKitUI` `ARCoachingOverlayView`:** Fade `0.3 s` / `0.75 s` (with button), `ARCoachingBasicSpring` `friction = 22.0`, glyph `dampingRatio = 0.7`, `ARCoachingStateSpring` `dampingRatio = 0.9`, `response = 0.08`.

## 4. `watchOS` Watch Faces, OLED APL & `NTKUltraBezel` (`/apple/watchos-faces-nanotimekit`)

- **Tritium OLED APL Power Governor (`ClockKitUI`):** `compute_apl` → `compute_apply_dimming` (`apl = sum / (W * H * 255.0)`) + verbatim xrsRGB→Display-P3 3×3 matrix (`[0.8225, 0.1774, 0]`, `[0.0332, 0.9669, 0]`, `[0.0171, 0.0724, 0.9108]`).
- **Analog Hands (`CLKUIAnalogHandConfiguration` `312 B` metrics):** Hour (`7 × 33 pt`, peg `5/5.25 pt`, arm `1.5 × 2.5 pt`), Minute (`7 × 63 pt`), Second (`0.5 pt`, peg `0.75 pt`, tail `13.0 pt`), Subdial (`1.5 × 22.25 pt`, peg `1.75 pt`), uniform `smoothingRadius = 1.25 pt`.
- **Ultra Bezel & Native GPU Faces (`141` AIR 2.9):** `NTKFoghornFaceBezelView` P3 palette incl. wide-gamut deep blue `(-0.149, 0.697, 1.027)`; `NTKWarlock` Eulerian Navier-Stokes fluid solver (`eps = 0.0001`); `NTKSolars` 13-tap Gaussian glow (`offsets 1.4974..13.476 px`).
