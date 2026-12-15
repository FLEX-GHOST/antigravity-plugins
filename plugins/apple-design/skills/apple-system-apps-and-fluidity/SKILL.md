---
name: apple-system-apps-and-fluidity
description: Verbatim Apple iOS/macOS 27.2.1 (24B156 / 26B131) system-wide 120 Hz ProMotion fluidity, WebKit/Safari 120 Hz & k=109/c=20 scroll spring, UIKit Secret Curve 7 Keyboard Spring (m=3,k=1000,d=500) & Private Curve 4, SwiftUI Spring(duration:bounce:), UIScrollView 0.96682 paging & 6-mode rubber-banding, _UIFluidSlider stretch/haptics & 25 Hz selection haptic ceiling, QuartzCore Bezier solver & CAHighFrameRateReason domains, SpringBoardHome 40-class Launch/Folder/Widget/30 Hz rim-light atlas, Dynamic Island ('Jindo'), Photos ('Lemonade') 0.8x delete, Now Playing 6-bar waveform & 12/7 scrubber, Notes/PencilKit 6-channel ink, Weather.app 6-card VFX colliders, Control Center, Notification Stack, Lock Screen, Safari Capsule, Camera ShutterLiquidFragment, and macOS AppKit Glass.
---

# Apple System Fluidity & Stock App Binary Architecture (`iOS/macOS 27.2.1`)

> **Zero-Guesswork Law:** Never approximate iOS spring constants, rubber-band stiffness, Dynamic Island mitosis timings, photo deletion transforms, waveform bar counts, or GPU metaball math. Query `apple-design` MCP (`query_apple_docs`, `compute_apple_math`, `get_apple_recipe`, `inspect_apple_class`) directly.

## 1. Hardware-to-Glass 120 Hz ProMotion Fluidity (`/apple/fluidity-hardware-engine` & `/apple/system-fluidity`)

- **ProMotion Velocity-to-Hz LTPO Engine (`QuartzCore :: CA_VFD_TABLE @ 0x18467de04`, `compute_apple_math(mode="vrr-velocity")`):**
  - iPhone Pro (`DeviceClassNumber == 1`): `>= 4,560 pt/s` → **`80 Hz`** (exact-only motion-blur power step-down), `960–4,560 pt/s` → **`120 Hz`** (locked peak judder band), `480–960 pt/s` → **`80 Hz`**, `240–480 pt/s` → **`60 Hz`**, `< 240 pt/s` → **`48 Hz`** (iPad Pro uses `5,160 / 1,080` top cutoffs).
  - `IOMFBDisplay::work_interval_deadline`: `vbl - 0.125·frame - 1.4/1.0 ms` (`100 µs` floor); `MaxEarlyWakeupOffset` `4.0 / 1.0 ms`; `significant_change_next_time` `1/120 s` step & `0.5 pt` / `1/255` 1-LSB significance gate.
- **Single-Frame Choreography (`_UIUpdateScheduler @ 0x1848092e4`) & 5-Axis Touch Prediction (`_UITouchPredictorConfiguration`):**
  - `480 Hz` (`2.083 ms`) & `2320 Hz` (`431 µs`) quantums driving the **7-stage `_UIUpdateSequence`** (`HIDEvents → Scheduled → CADisplayLinks → Animations → CATransactionCommit → LowLatencyHIDEvents+Commit → Done`).
  - Calibrated iPhone Pro 5-axis predictor (`2.46913, 0.976629, 0.466786, 0.557262, 0.644722, 1.2935, 2.13629, 1.46091`) + `_UIVelocityIntegrator` (`20` samples, `5.0 pt` min) + `IOHIDScrollAccelerator` (9-sample ring buffer, `500 ms` reset).
- **Out-of-Process Spring ODE (`CA::Render::SpringAnimation @ 0x1842fa624`), $C^1$ Additive Superposition & Mid-Frame Scroll Bounce:**
  - Exact `bounce → ζ` (`1 - b` for `b >= 0`; `1 / (1 + b)` for `b < 0`) + `_UIViewAdditiveAnimationAction` (`additive = YES`, `fromValue = old - new`, `toValue = 0`) preserving $C^1$ velocity on mid-flight retargeting.
  - **Verbatim Hyperbolic Rubber-Banding (`__UIScrollViewRubberBandOffsetWithoutDecorationForOffset @ 0x184d4b80c`):** `banded = dim * (1 - 1 / ((c * abs(x - limit)) / dim + 1))` across all **6 modes** (`0.55 / 0.715 / 0.17 / 0.40 / 0.17 / 0.50`).
  - **Mid-Frame Scroll Bounce-Back (`_getBouncingDecelerationOffset @ 0x184dfaee4`):** 2nd-order Taylor `exp(x)` hot-loop (`x >= -0.5`), exact fractional boundary impact split `dt_in`, and **`e^(-0.01005·dt_ms)`** bounce-back decay (`±3.0 pt/ms` clamp).
- **Gesture Hysteresis, Swipe-Back Parallax & Home Bar (`SBHomeGestureSettings`):**
  - Pan hysteresis `10 pt`, edge-pan `15 pt` (`13/11 pt` regions, `155°` cone, `75°` corner, `266 ms` dwell, `shouldUseGrapeFlags = 1`), swipe-back `-30%` parallax (`0.35 s`), Home Bar `-204 pt/s` unconditional flick (`32%` dist), `51/27 pt/s` pause-to-switcher + acceleration-dip snap, 4th-power latch rubber-band (`98/24 pt` V, `24/16 pt` H), and velocity injection (`100% X`, `30–50% Y`, `1.4–1.5× Y/H` scale).
- **Dual-Phase Tracking vs Settling Springs (`SpringBoard`):**
  - Fluid Switcher tracking: `ζ = 0.577, r = 0.145 s, impulse = 0.008`; Home scale `ζ = 0.88, r = 0.70 s`; App squish `ζ = 0.975, r = 0.35 s`; Medusa drag tracking `ζ = 0.92, r = 0.10 s` (settle `ζ = 0.92, r = 0.457 s`); Pull-to-Search `75 pt` travel (`37.5 pt` trigger, `ζ = 1.0, r = 0.54 s`).
  - Always tag interactive springs with `highFrameRateReason` (`1` Switcher/CC/Notifications, `13` CoverSheet, `25` Dynamic Island) for immediate 120 Hz ProMotion ramp.

## 2. Dynamic Island "Jindo" (`/apple/dynamic-island`)

Compute any preset via `compute_apple_math(mode="dynamic-island", preset="expand|contract|tracking|mitosis|recombine|bump|auth-shake|prominent|acceptance|ejection|swoop")`:
- **Expand / Contract / Tracking:** `expand (ζ=0.85, r=0.525 s, impulse=0.02)` · `contract (ζ=1.0, r=0.80 s)` · `default (ζ=0.816, r=0.512 s)` · `tracking (ζ=0.456, r=0.35 s)` — all `highFrameRateReason = 25`.
- **Mitosis Split & Recombine:** `mitosisSecondaryBounds (ζ=0.141, r=0.222 s)` with **`130 ms` headstart delay**; `recombinationY (ζ=0.60, r=0.222 s)`.
- **Inert Tap Bump:** `1.015×` X / `1.03×` Y via `scaleUp (ζ=0.40, r=0.40 s)` → `scaleDown (ζ=1.0, r=0.85 s)`.
- **Face ID Error Shake:** `8.0 pt` displacement, `22.0 pt` sensor expand (`3.0 pt` offset), kick `ζ=0.141, r=0.222 s`, stretchOut `ζ=1.0, r=0.23 s`, stretchSettle `ζ=1.0, r=0.732 s`, milestones `0.923 / 0.756`.
- **Adaptive Dark Keyline:** `alpha = 0.35`, `thickness = 1.666667 pt` (`5 px @3x`), triggers when luma `< 0.05` (`appearForSwoop r=0.75 s`).

## 3. Photos / Studio "Lemonade" & Photo Deletion (`/apple/photos-studio`)

- **Exact Photo Deletion Disappearance (`PUDefaultTileTransitionCoordinator @ 0x1a8ef1b94 / 0x1a8ef1cc8`):**
  - Deleted photo animates to **`scale = 0.80`** (`0.8000000119`) and **`alpha = 0.0`** (`rotateDisappearingTiles = false` by default).
  - Neighbor tiles do **not** cross-fade (`shouldCrossFadeTiles = 0`); they reflow via `PUTilingViewSettings` (`useSpringAnimations = true`, `useOvershootingSpringAnimations = true`, `carryOverVelocities = true`, `springAnimationDuration = 0.30 s`).
- **Lemonade Studio Chrome (`PXLemonadeSettings` / `PXLemonadeOneUpSettings` / `PUScrubberSettings`):**
  - Expansion spring stiffnesses: Gesture **`150.0`**, Toggle **`110.0`**, Fast Toggle **`250.0`**.
  - Curated grid: `spacingBetweenDays = 5 pt`, `interitemSpacing = 2 pt`, Months/Years `cornerRadius = 10 pt`, Zoom transition `0.58 s`.
  - 1-Up EDR boost: buttons `2.0`, title/video controls `3.0`; inset frame `5 pt` radius + `1 pt` border (`0.10` dark / `0.05` light); Scrubber slit ratio `0.666`, spacing `3 pt`, corner radius `3 pt`.

## 4. Now Playing Media Card & Fluid Artwork (`/apple/now-playing`)

- **6-Bar Waveform (`MRUWaveformData` = `6` bars; `MRUWaveformSettings @ 0x1bdd0f94c`):**
  - `amplitudeGain = 0.6`, `exponentialGain = 0.4`, `frequencyExponent = -0.15`, `samplingRefreshRate = 20 Hz`, `animationDuration = 0.325 s`, `springDamping = 0.8`, `pausedDuration = 1.0 s`, `pausedDamping = 1.0`, `xScaleMultiplier = 0.66`, `maxFPS = 48` (`30 Hz` in Dynamic Island & Low Power, `5 Hz` min), `artworkBlur = 6.0 pt`, `artworkSaturation = 1.25`, luminance clamp `[0.4, 0.5]`.
- **Elastic Timeline Scrubber (`MRUNowPlayingTimeControlsView @ 0x1bdbafbec`):**
  - Resting `7.0 pt` → expands by **`12 / 7` (`1.714286×`)** to **`12.0 pt`** while dragging; `8.0 pt` elastic end-stretch; **strictly `ForceLeftToRight` (`3`)** even in Arabic RTL.
- **Swirling Fluid Artwork (`MediaCoreUI/material_treated_fragment`):** BT.709 saturation matrix + `clamp(rgb, colorRange.x, colorRange.y)` + `mix(..., 0.0, blackScrimAlpha)`.

## 5. Notes/PencilKit, Full Weather.app & System Surfaces (`/apple/notes-pencilkit`, `/apple/weather-app-complete`, `/apple/system-surfaces-apps`)

- **Apple Notes & PencilKit:** `ICNotesEditorSettings` (`5/30 pt` PDF snap, `66 pt` rubber-band, `0.15 s` catch-up, `maxShadowOpacity = 0.105`, `shadowLength = 4.0 pt`); `PencilKit` 6-channel ink compositing (`35` AIR 2.9 shaders incl. `sixChannelBlend_fragment`, `paper_fragment`, `pencilShadowPyramidFragment`).
- **Real Weather.app:** `WeatherV136_Default_Collision.vfx` uploads **6 live rounded-box card colliders (`iColliderA..F` + `colliderCornerRadius`)** so rain/snow physically splash off scrolling cards; 4-layer parallax clouds (`CloudBBG..FFG`), lens-flare & procedural branching lightning; `WeatherMaps` wind streamlines (`0.095` alpha ghost cutoff).
- **Control Center, Notifications, Lock Screen, Camera, Safari & AppKit:**
  - Control Center: paging `0.7/0.4 s` (tracking `1.0/0.1 s`), velocity stretch `+3%` pages / `+5%` modules at `1000 pt/s`, module spread `5 pt` (overscroll `15 pt`).
  - Notifications Stack: `spacing = 8 pt`, `overlap = 8 pt`, anisotropic pop `scaleX (0.698 / 0.728 s)` vs `scaleY (0.623 / 0.487 s)`, roll-under `minScale = 0.65`, `maxY = 150 pt`, glass transition at `-3 pt`.
  - Camera `ShutterLiquidFragment`: L2 metaball `sqrt(a1² + a2²)` of two superellipse SDFs (`edge = max(blur/halfSize, 0.05)`) with `fwidth(m)` Hermite smoothstep AA.
  - Safari `SFCapsuleNavigationBar`: `0.33 / 0.67` two-phase button-fade + capsule-compress choreography.
  - macOS `AppKit`: `NSGlassEffectView.contentView`, `NSGlassEffectContainerView`, `_NSLiquidMorphingContainerView`, `NSScrollPocket`, `_NSSolarium`.

## 6. Wave-5 Deep Fluidity: WebKit 120 Hz, SwiftUI/UIKit Curves, `_UIFluidSlider`, `CAHighFrameRateReason` & `SpringBoardHome`

Compute any timing curve or scroll/paging step deterministically via `compute_apple_math(mode="fluid-curve")` and `compute_apple_math(mode="scroll-paging")`, or inspect all `45` system springs via `compute_apple_math(mode="spring-presets")`.

- **WebKit & Safari 120 Hz Fluidity (`/apple/webkit-safari-fluidity`):**
  - `WKDisplayLinkHandler::updateFrameRate @ 0x19ccaa45c`: `CAFrameRateRange(80.0, 120.0, 120.0)`; `preferPageRenderingUpdatesNear60FPSEnabledKey` selects `CAHighFrameRateReason = 0x002c0001` (near-60 default) vs `0x002c0003` (unlocked 120 Hz).
  - `WKKeyboardScrollingAnimator::displayLinkFired: @ 0x19d7a76b0`: symplectic Euler spring-damper **`k = 109.0`, `c = 20.0`** (`ζ = 0.9578`), `stopAnimatedScroll` `1/109 = 0.0091743115`, `incrementMultiplier = 25.0`, stop threshold `|v|² < 1.0`, `CAHighFrameRateReason = 0x002c0002`.
  - `WebCore::ScrollAnimationKinetic`: `λ = -4.0 s⁻¹`, `τ = 0.25 s` (`Δx = 0.25 · v0`); `ScrollAnimationSmooth` `0.2 s` base; `preferredFramesPerSecondFromInterval` cutoffs `0.015 s` (120→60) & `0.030 s` (60→30); `WKScrollView` `0.01 pt` rubberband reflow guard.
- **SwiftUI Curves, UIKit Secret Curve 7, Scroll Paging, Fluid Sliders & Haptics (`/apple/swiftui-uikit-fluid-controls`):**
  - **All 8 `UIViewAnimationCurve` slots (`__UIGetAnimationCurveSpline @ 0x1847c2f18`):** Private Curve 4 `(0.66, 0.0, 0.33, 1.0)` (`EaseInOutStrong`) & **Secret Keyboard Curve 7 (`0x1847f4038`)**: overdamped spring **`m = 3.0, k = 1000.0, d = 500.0`** (`ζ = 4.5644`, `duration = 0.3833 s` @ `0x184b5bc18`).
  - **SwiftUI `Spring(duration:bounce:) @ 0x1884d5688`:** `bounce < 0 ⇒ ζ = 1 / (1 + bounce)`, `bounce >= 0 ⇒ ζ = 1 - min(bounce, 1)`, `settlingDuration` clamped `[0.01, 10.0] s`, default `0.35 s`; `UnitCurve` Horner cubics.
  - **Paging, Navigation Pop & Sheets:** `UIScrollView` `_defaultPagingFriction = 0.96682` (`0x185ddc5e0`), `_touchDelayForScrollDetection = 0.15 s` (`0x184e671dc`); `_UINavigationInteractiveTransitionBase` commits at **`50%` progress or `187.5 pt/s`** (`0.35 s` parallax); `_UISheetPresentationMetrics` `20 pt` modern corner radius.
  - **`_UIFluidSlider*Settings` & Haptic Sync:** `0.27` drift factor, `16` discrete steps, `0.92` edge squish, `24 Hz` (`0.041667 s`) hardware volume repeat, anisotropic stretch `0.92 / 1.06` V & `0.96 / 1.03` H, haptic tiers `[0.3, 0.4, 0.6]`; selection feedback ceiling **`25 Hz` (`0.04 s`)**.
- **QuartzCore Builtin Bezier, `CAHighFrameRateReason` Domains & `SpringBoardHome` Launch Atlas (`/apple/quartzcore-springboard-launch-fluidity`):**
  - `CAMediaTimingFunctionBuiltin` float32 table @ `0x1846e788c`, `_solveForInput: @ 0x1842e3810` (`8` Newton-Raphson iterations, `1e-5` deriv guard, `1e-6` eps); `CADynamicFrameRateSource` clamp `[0.0005, 0.5]`.
  - **`CAHighFrameRateReason = (domain << 16) | sub`:** `0x11` SpringBoard (`0x0011000b` icon zoom), `0x1f` ControlCenterUI, `0x28` UserNotificationsUIKit, `0x2c` WebKit (`0x002c0001..0003`).
  - **`SpringBoardHome` (`40` decoded classes):** `SBHIconAnimationSettings` Bézier warp `(0.3825, 0.091) → (0.98, 0.785)`; `SBHFolderOpen/Close` **`m = 1, k = 341.51, d = 36.96`** (`ζ = 1.0, r = 0.340 s`); `SBHLibraryWaveOpen` **`m = 1, k = 323.401, d = 28.78, v0 = 10`**; `SBHIconEditingSettings` nudge `0.6 s / ζ = 1.1`; `SBHIconSettings` **`lightAngleRefreshRate = 30.0 Hz`**, `10 pt` hitbox, `±8 px` badge parallax; `SBHHomePullToSearchSettings` `150 pt` blur/fade (`75 pt` max offset); `SBHWidgetSettings` dropInsertion `ζ = 0.7 / 0.36 s`, impact `0.8× @ 0.0333 s`, perspective `-1000 pt`; `SBHReducedMotionFadeSettings` **`m = 8, k = 1560, d = 600`**.
