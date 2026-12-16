<p align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Apple Design Plugin Logo" />
</p>

# Apple Design & iOS/macOS 27 Complete-OS Binary Intelligence (`v9.6.0`)

An offline, zero-dependency Antigravity **MCP `2025-11-25`** plugin providing the complete binary-extracted **Apple `iOS 27.2.1` (`24B156` `Calistoga`)**, **`macOS 27.2.1` (`26B131`)**, **`tvOS`**, **`watchOS`**, **`CarPlay`**, and **`visionOS`** optical, hardware-to-glass & WebKit/SpringBoardHome fluidity, `Weather.app` ("Parasol") UI/charts/gauges/compass, `WeatherMaps` compositor/shaders/basemap/Liquid Glass controls, macOS Dock/SkyLight, UIKeyboard, SwiftUI Charts, RealityKit 3DGS, watchOS faces, stock-app, Apple Intelligence, Wallet, creative GPU shader, ObjC runtime, and Swift5 ABI engineering intelligence suite.

Zero external API keys, zero `npm install`, **`3 ms` cold boot**, zero local host paths, and **zero guesswork** — backed by a **`1.99 MB` 7-shard lazy-loaded Brotli-11 vault** distilled verbatim from **`110` shipped Apple ARM64e frameworks, `WeatherAppSupport`, `WeatherMaps`, `MapKit`, `VectorKit`, WebKit/WebCore, CoreMotion, SpringBoardServices, UIKitServices, GraphicsServices, HID/Display daemons, stock apps & macOS `Dock.app` (`2,186,037` REA-verified functions)**, **`79` `.metallib` containers (`4,100` IEEE-754 decoded AIR 2.9 shaders + `197` verbatim `.ll` modules)**, **`5,986` ObjC class dumps (`106,173` methods · `40,680` ivars with exact hex byte offsets)**, **`4,426` resolved Swift5 `__swift5_fieldmd` layouts**, **`96` ARM64e `.asm` disassemblies (`182` functions)**, **`543` structured binary recipes**, **`44` `.car` color catalogs (`838` semantic RGBA8 colors across all `5` Apple OSes + stock apps)**, **`34` `BoundingPathData` hardware bezel contours**, and **`221` REA evidence records (`0` open unknowns)**.

---

## What's New in `v9.6.0` (Wave-11 `WeatherMapAnnotationManager` `ZoomLevelCategory` Thresholds, Multi-City `displayPriority`, `MapKit` `101/102→109/110` & `VectorKit` `GridLogic`/`LabelManager`)

- **Verbatim `WeatherMapAnnotationManager` `ZoomLevelCategory` Switch (`WeatherMaps @ 0x228bce734..0x228bce784`, `0x228bcddbc`, `0x228c36e7c`, `0x228b159a0`):** `zoom < 4.0` → `.farOut (2)` (`12 pt` / `8 pt` dot, `1 pt` gap), `4.0 <= zoom < 16.0` → `.normal (1)` (`28 pt` live temperature circle, `2 pt` gap), `zoom >= 16.0` → `.farIn (0)` (`-3 pt` offset, `56 pt` selected callout); `displayPriority = 750.0` (sibling saved cities) vs `1000.0` (selected city); `1/240 s` & `1/60 s` view-model frame coalescing; `543` structured recipes.
- **Verbatim `MapKit` `101/102 → 109/110` (`0x1a77e0500`) & `VectorKit` `md::GridLogic::defaultBackgroundColor` (`0x1b674d934`) + `md::LabelManager::setEmphasis` (`0x1b702ae64`):** Static RGBA float4 grid colors (`#F9F5ED` light, `#2B2D2F` dark, `#515151` muted dark, `#959490 @ 0.50` / `#384044 @ 0.40` strokes), plus MVT per-feature `nonzero` water rendering, `waterway` rivers, `admin_level=4` regional borders, subtle `z >= 9` major roads (no road labels/shields), full `town`/`suburb` hierarchy, and Arabic-first name resolution (`name:ar → Arabic name → name:en`).

---

## What's New in `v9.5.0` (Wave-10 Deep `Weather.app` Map Chrome, `WeatherMapBackground`, `BackgroundEffectViewStyle` Jump Table, `MapKit` `CGBlendMode→VKBlendMode` LUT & `VectorKit` `texture_blend_fragment` Metal Shader)

- **Verbatim `WeatherMapBackground.backgroundColor(for:)` (`WeatherMaps @ 0x228be68f8..0x228be69cc`):** Dark slate `#535559` (`0.325, 0.333, 0.349`), Light `#F4FAFF` (`0.957, 0.980, 1.0`), Wind ocean `#1260A0` (`0.0706, 0.3765, 0.6275`).
- **Verbatim `MapKit` 27-Entry `CGBlendMode → VKBlendMode` LUT (`0x1a7a932d0`) & `VectorKit` `Textured::texture_blend_fragment` Metal AIR 2.9 Shader (`Textured_texture_blend_fragment.ll`):** `overlay 3→3`, `softLight 8→11`, `hardLight 9→10`, `plusDarker 26→16`, `plusLighter 27→17`; unpremultiplies `src.rgb / src.a`, converts Linear→sRGB (`0.0031308`), evaluates `Blending::blend` case 10 `hardLight`, composites `B * effAlpha + dst * (1 - effAlpha)`, and calibrates precipitation LUT channels (`#84E0FF..#EA66D4`) over `#535559`/`#3E4045` to prevent dark-navy multiply crush.
- **Exact `BackgroundEffectViewStyle` 5-Tag Jump Table (`0x228abcd18`) & Shipped `Weather.app` Map Chrome (`0x10043a430`, `0x100a201b0..0x100a20798`) (`542` structured recipes, `240` semantic chunks):**
  - `tag 0 = UIBlurEffect(.systemUltraThinMaterial)` (`ScaleView @ 0x228bcaeec`, `r = 16.0 pt` — frosted card, NOT refractive `UIGlassEffect`), `tag 1 = .systemMaterial`, `tag 2/3 = UIVibrancyEffect`, **`tag 4 = UIGlassEffect` (`ScrubberView @ 0x228bc53b4`, `r = 40.0 pt` full stadium capsule pill + `ButtonGroupView` `r = 0.5 * minDim`)**.
  - Leading dismiss button is a **`44 × 44 pt` round Liquid Glass circle with SF Symbol `"xmark"`** (`0x10043a430`, `useSingleRoundButtonStyle = true`), trailing group orders **1) `overlayMenu` (`square.3.stack.3d` @ `0x100a20610`) → 2) `currentLocation` (`location.fill` @ `0x100a206e0`)**, plus `MapScrubberOverlayBar` `nowTickMark` + hour tick labels below track (`labelColor @ 0.65`), `ScrubberOverlayViewController` `30 pt` hint pill (`@ 0.95`), `VariableBlurView` (`2.0 pt`), and `RadialBlurView` (`8.0 pt`, `black @ 0.35`, `sat 2.0`).

---

## What's New in `v9.4.0` (Wave-9 Deep `WeatherMaps` `OverlayRenderSettings` Blend Modes, `MKMapView(Weather)` Basemap & `ScaleView`/`ButtonGroupView` ARM64e Disassembly)

- **Verbatim `OverlayRenderSettings` v1 (`0x228b35a90`) & v2 Enhanced Compositor (`0x228c0c3f8`, arrays `0x26bc49170..0x26bc49410`):**
  - `labelPositions = 0 (.aboveOverlay)` (`0x228c0c5a4`) — map labels ALWAYS render ABOVE every weather layer.
  - Wind unconditionally forces `baseMapUserInterfaceStyle = .dark (2)` (`0x228c0c524`).
  - Exact dark-mode blend table: **Precipitation** `CGBlendMode.hardLight (9) @ 0.75` (`hash: plusDarker @ 0.50`), **Temperature** `hardLight (9) @ 0.75`, **Wind** intensity `overlay (3) @ 0.88` + streamlines `plusLighter (27) @ 0.90`, **Air Quality** `hardLight (9) @ 0.75` (Light mode uses `plusDarker (26) @ 0.75`).
- **Exact `MKMapView(Weather)` Basemap, `ScaleView`, `ButtonGroupView` & `WeatherMapAnnotationPinView` ARM64e Disassembly (`540` structured recipes, `239` semantic chunks):**
  - `_MKStandardMapEmphasisStyleWeatherStandard = 101`, `_MKStandardMapEmphasisStyleWeatherWind = 102`, `MKMapSnapshotOptions` `mapType = 109 / 110`, `InteractiveViewController` basemap stripping (`showsBuildings = false`, `_showsRoadLabels = false`, `pointOfInterestFilter = .excludingAll`, `showsHillshade = false`), `VectorKit` dark background `#2B2D2F` (`0x1b772f358`).
  - `ScaleView._setContinuousCornerRadius:` verbatim **`16.0 pt`** (`0x4030000000000000` @ `0x228bcaf38`), `ButtonGroupView.layoutSubviews` verbatim `cornerRadius = min(w, h) * 0.5` capsule (`0x228b3b7fc`), `BackgroundEffectView` `.glass` (`UIGlassEffect` + `GlassTint` `0.56`), and `WeatherMapAnnotationPinView` `28.0 pt` live sky-gradient circle with `15.0 pt` digits **without `°`**.

---

## What's New in `v9.3.0` (Wave-8 Deep `WeatherMaps` GPU Shaders, ColorMaps, Frame Tweening, Wind Streamlines, Radar Hash Coverage & `VectorKit` Compositing)

- **All `11/11` `WeatherMapsMetalLib.metallib` AIR `2.9` Shaders + ARM64e ColorMaps & `VectorKit` (`59,028` REA-Verified Functions) (`/apple/weathermaps-gpu-shaders-colormaps-wind`):** `41` canonical bibles (`42` MCP resources), `238` semantic chunks, `537` structured binary recipes, `197` bundled `.ll` AIR modules, `387` virtual files.
- **Verbatim GPU Tweening, 2D LUT Unpacking & Radar Hash Masking (`sample_composed_tweening_overlay`, `sample_tweening_overlay`, `sample_static_overlay`):** Sub-tile UV overzoom `clip_rect.min + (clip_rect.max - clip_rect.min) * uv`, continuous `mix(tex0.r, tex1.r, tween_factor)`, `256×1`/`256×256` 2D LUT index `idx = floor((W*H - 1)*v)`, exact `mask.r > 0.02` (`0x3F947AE140000000`) radar-coverage hatch switch (`HashOverlayRenderer` Light `rgba(0,0,0,0.15)` / Dark `rgba(0,0,0,0.10)`, fill `#767676/#3A3A3C @ 0.20`, `Assets.car` `GlassTint` `0.56`, mipmapped `RadarHashMap256/512`).
- **Verbatim Hardcoded `WeatherMaps` ColorMaps & `WindParticleSimulator` Physics:**
  - **14-Stop Temperature Map ColorMap (`-40.0 .. +55.0 °C`, `0x228b78f8c`/`0x228b78edc`):** `#30004D → #5856D6 → #3E61E2 → #007AFF → #5AC8FA → #5BC9F6 → #66D4CF → #F0CD15 → #FFCC00 → #FF9500 → #FF5F1D → #FF3B30 → #770700`.
  - **13-Stop Beaufort Wind Map Legend (`0x228bab518`, `0.0..32.5 m/s`):** `#0078BD → #009DE0` + **9-Stop Cyan Streamline Ramp (`0x228bab2dc`):** `#66BEF0 → #CCF6FF`.
  - **`WindOverlayRenderConfiguration` (`0x228b2f2fc`) & `TrailEffectRenderer` (`0x228ad29e4`):** `particleSpeed = 0.075`, `particleLifespan = 175.0` ticks, variance `0.5..1.1`, `baseTrailFactor = 0.97` (`1 - 0.03*dt`), `wind_particle_blend_fragment_shader` tail cutoff `prev.a < 0.095` (`0x3FB851EB80000000`), `1.70/1.60 pt` line widths, `11` verbatim smart zoom levels (`noRain = 5.0`, `wind = 7.0`, `temp = 8.5`, `radarThreshold = 9.0`, `isRaining = 9.5`), SF Symbol `square.3.stack.3d`, plus `VectorKit` `SDFGlyph::sdfGlyphHalo_fragment`, `DaVinci::globe_texture_fragment` & `TileBaseSurface::tileBaseSurface_fragment`.

---

## What's New in `v9.2.0` (Wave-7 Deep `WeatherMaps` & `MapKit` Liquid Glass Annotations, Scrubber, Controls & Scales)

- **Deep ARM64e Disassembly of `WeatherMaps.framework` (`11,665` funcs, `52` UI classes) & `MapKit.framework` (`15,080` funcs) (`/apple/weathermaps-and-mapkit-ui`):** `40` canonical bibles (`41` MCP resources), `232` semantic chunks, `532` structured binary recipes, `383` virtual files.
- **Exact `WeatherMapAnnotationPinView` & `WeatherMapAnnotationView` Anchor Law (`0x228c85cb8`, `0x228ad33d8..0x228c373c8`):** Verbatim diameter table `verySmall = 8.0 pt`, `small = 12.0 pt`, `normal = 28.0 pt`, expanded `56.0 pt`; `1.0 pt` stroke; `15.0 pt` title (`minScale 0.5`, `-4.0 pt` text / `-8.0 pt` icon inset); outer shadow `black @ 0.2`, offset `(0, 4.0) pt`, radius `3.0 pt`; exact circle-center `(lat, lon)` anchoring (`pinOffset 0 / -3.0 pt`) with `WeatherMapAnnotationLocationLabel` placed **`2.0 pt` (`1.0 pt` small) strictly below** via two-pass stroke-halo (`0.9` label / `0.5` halo, ZERO pill box).
- **Verbatim `MapScrubberOverlayBar`, `ScrubberView`, `ButtonView`, `ButtonGroupView`, `MapScaleOverlayUIView` & `MapKit` `isGlassEnabled` Controls:** `6.0 pt` track (`r=3.0 pt`), white `labelColor` elapsed fill, `2×6 pt` `r=0.5 pt` ticks, `12.0 pt` knob (`z=10`), `18.0 pt` `ScrubberView` radius (`550 / 640 / 938 pt` breakpoints), `ButtonView` `clamp(title+24, 44, 120) pt` (`17.0 pt` SF Symbol), `ButtonGroupView` `16.0 pt` / capsule radius, `MapScaleOverlayUIView` `85..144 pt` (`4.0 pt` continuous gradient bar), `WeatherMaps/Assets.car` `GlassTint`, `59`-locale Arabic `Localizable.loctable`, and `MapKit` `MKCompassView`/`MKPitchButton`/`MKUserTrackingButton` `isGlassEnabled` `36 / 44 (48 glass) / 60 pt` circular controls.

---

## What's New in `v9.1.0` (Wave-6 Deep `Weather.app` "Parasol" UI, Gauges, Compass & `WeatherAppSupport`)

- **`WeatherAppSupport.framework` (`14,868` funcs, `733` Swift5 types, `4,987` exports) & Deep `Weather.app` Swift5 Witness Disassembly (`/apple/weather-app-parasol-ui`):** Total corpus reaches **`110` binaries / `2,186,037` REA-verified functions** (`39` canonical bibles, `40` MCP resources, `527` structured recipes).
- **"Parasol" Unified 3-Mode Forecast Switcher (`0x1001cb7f4` / `0x204d2a80c`):** Synchronized Liquid Glass segmented switcher (`26 pt` height, `22 pt` icon, `10 pt` spacing) across `Conditions` / `Precipitation` / `Wind` for BOTH Hourly and 10-Day cards: hourly 3-tier intensity stacks (`0.363 / 0.28 / 0.2`), 10-day `12` two-hour rain timeline bins (`0x100776384`), `>= 10%` display rule (`0x204be4d74`), `5%` rounding, `< 1 mm` trace text (`0x20530f5ac`), `#4AAEF6`/`#8B89F7` rain colors (`0x204cf8dd4`), and 24h daily wind+gust sparklines (`0.7` opacity).
- **Verbatim 13-Stop Beaufort Wind Hex Spectrum (`WeatherUI @ 0x204eb4b54`):** Exact jump-table hex palette from `#22b9d2` (Calm) through `#07c3c0`, `#00bc8b`, `#00b556`, `#24b426`, `#90b400`, `#d5b300`, `#dda500`, `#df9500`, `#e28400`, `#e65305`, `#e72d2e` to `#e81854` (Hurricane, `0..73 mph`).
- **Verbatim Barometric Pressure Gauge (`0x100583598`) & Wind Compass (`0x204da8940..0x204da8b3c`):** `60`-slot / `43` visible ticks (`130°..230°` bottom cutout = `260°` sweep, `8 pt` tick / `11 pt` needle, `950..1075 hPa` bounds, RTL mirrored); Wind Compass with `108` (inline) / `168` (inside) ticks (`1.0 / 0.5 pt` widths, `9 / 7 pt` lengths, downwind `windDirDeg + 180°` arrow), `18.0 pt` card corner radii (`0x204c9a5cc`), and 3-pill floating Liquid Glass bottom toolbar.

---

## What's New in `v9.0.0` (Wave-5 Deep System Fluidity: WebKit 120 Hz, SwiftUI/UIKit Curves, QuartzCore Reasons & SpringBoardHome Launch Atlas)

- **6 Brand-New ARM64e Binaries Disassembled (`+222,134` functions → `109` binaries / `2,171,169` verified functions):** `WebCore` (`126,820`), `WebKit` (`76,946`), `CoreMotion` (`12,788`), `SpringBoardServices` (`4,367`), `UIKitServices` (`1,018`), and `GraphicsServices` (`195`) — zero double-counting.
- **WebKit & Safari 120 Hz Fluidity (`/apple/webkit-safari-fluidity`):** Verbatim `WKDisplayLinkHandler::updateFrameRate @ 0x19ccaa45c` (`CAFrameRateRange(80.0, 120.0, 120.0)`, `preferPageRenderingUpdatesNear60FPSEnabledKey`, `CAHighFrameRateReason` `0x002c0001` vs `0x002c0003`), `WKKeyboardScrollingAnimator::displayLinkFired: @ 0x19d7a76b0` symplectic Euler spring-damper (**`k = 109.0, c = 20.0`**, `ζ = 0.9578`, `1/109 = 0.0091743115`, `incrementMultiplier = 25.0`, `|v|² < 1.0`, `0x002c0002`), `WebCore::ScrollAnimationKinetic` (`λ = -4.0 s⁻¹ / τ = 0.25 s`), `ScrollAnimationSmooth` (`0.2 s`), `0.015 / 0.030 s` FPS cutoffs, and `WKScrollView` `0.01 pt` rubberband guard.
- **SwiftUI Animation Curves, UIKit Secret Curve 7, Scroll Paging, Fluid Sliders & Micro-Haptic Sync (`/apple/swiftui-uikit-fluid-controls`):** All 8 `UIViewAnimationCurve` slots (`__UIGetAnimationCurveSpline @ 0x1847c2f18`) incl. Private Curve 4 `(0.66, 0.0, 0.33, 1.0)` & **Secret Keyboard Curve 7 (`0x1847f4038`: `m = 3.0, k = 1000.0, d = 500.0`, `ζ = 4.5644`, `0.3833 s`)**; `SwiftUICore` `Spring(duration:bounce:) @ 0x1884d5688` exact piecewise `bounce ↔ ζ` & `[0.01, 10.0] s` clamp; `UIScrollView` `_defaultPagingFriction = 0.96682` & `_touchDelayForScrollDetection = 0.15 s`; `_UINavigationInteractiveTransitionBase` `50% / 187.5 pt/s`; all 4 `_UIFluidSlider*Settings` classes (`0.27` drift, `16` steps, `0.92` squish, `24 Hz` volume repeat, `0.92/1.06` V & `0.96/1.03` H stretch, `[0.3, 0.4, 0.6]` haptics); and `25 Hz` (`0.04 s`) selection haptic ceiling.
- **QuartzCore Builtin Bezier Solver, `CAHighFrameRateReason` Binary Registry & `SpringBoardHome` 40-Class Launch Atlas (`/apple/quartzcore-springboard-launch-fluidity`):** Verbatim `CAMediaTimingFunctionBuiltin` table @ `0x1846e788c`, `_solveForInput: @ 0x1842e3810` (`8` Newton-Raphson iterations, `1e-5` deriv guard, `1e-6` eps), `CADynamicFrameRateSource` `[0.0005, 0.5]`, `(domain << 16) | sub` high-frame-rate registry (`0x11` SpringBoard, `0x1f` ControlCenterUI, `0x28` UserNotificationsUIKit, `0x2c` WebKit), plus `40` `SpringBoardHome` settings classes (`SBHIconAnimationSettings` Bézier `(0.3825, 0.091)→(0.98, 0.785)` `0x0011000b`, `SBHFolderOpen/Close` `m=1, k=341.51, d=36.96, ζ=1.0`, `SBHLibraryWaveOpen` `k=323.401, d=28.78, v0=10`, `SBHIconSettings` `30 Hz` rim-light & `±8 px` badge parallax, `SBHHomePullToSearchSettings` `150/75 pt`, `SBHWidgetSettings` `ζ=0.7/0.36s`, `0.8× @ 0.0333s`, `-1000 pt`, `SBHReducedMotionFadeSettings` `m=8, k=1560, d=600`). Also includes decoded `WeatherCore` thermal/UV ramps & `Assets.car` recipes (`521` total recipes).
- **14-Mode Deterministic Math Engine & `45` System Springs:** Added `fluid-curve` (exact QuartzCore Newton-Raphson Bezier solver, UIKit Curve 7/4, SwiftUI `bounce ↔ ζ` & 32-stop CSS `linear()` generator) and `scroll-paging` (`UIScrollView`, `WKKeyboardScrollingAnimator`, `WebCore`, `UINavigation` pop, `SBHAppLibrary` & Home Bar), plus expanded `spring-presets` from `27` to **`45`** verified Apple springs.

---

## What's New in `v8.0.0` (Wave-4 Final Specialized Apple 27.2.1 Subsystems)

- **macOS `Dock.app` & `SkyLight` Compositor (`/apple/macos-dock-skylight`):** Verbatim `macOS 27.2.1` `Dock.arm64e` (`17,177` functions) & `SkyLightShaders.air64.metallib` (`33` AIR 2.9 shaders): `WAGenieAnimation` sinusoidal S-curve funnel (`0.5 - 0.5 * cos(πu)` via `_SLSTransactionSetWindowWarp`), `WASuckAnimation` (`70.0`), `WASpringTimingFunction` 2-regime analytical ODE, Dock magnification (`128 pt` max, `50 pt` base), bounce (`350 ms`, `60 s / 3 s`), Fan Stack (`3000 pt` arc, `0.4 s`), `ModernFloorLayer` CASDF Liquid Glass floor, `ECCartoucheGlassLayerController` (`13/26 pt` pills), and SkyLight separable window shadow blur (`12..712 px` + blue noise), `53`-tap Lanczos & `RippleFragment`.
- **`UIKeyboard` Tactile Keycap Paddle Geometry (`/apple/uikit-keyboard-geometry`):** Verbatim `UIKBRenderer :: defaultPathForRenderGeometry:` (`-19/-26 pt` lift, `15 pt` head, `10 pt` concave neck, `±20 pt` overhang, `24 pt` shoulder, `±10.5 pt` edge shift, `12 pt` popup radius), flick paddle (`8 pt`, `±0.6` handle), `UIKBRenderFactoryiPhone` / `Truffle` (`5/6/8 pt` key radius, `22/20 pt` font, `(18,6,28,6)` / `(18,6,29,4)` wide shadow insets), and `UIKBRenderConfig` Light/Dark (`30/20 pt` blur, `0.90/0.50` sat, `0.96/1.0` opacity).
- **`SwiftUI Charts` (`Chart3D`/Splines), `RealityKit`/`CoreRE` 3DGS & `ARKitUI` (`/apple/charts-and-realitykit-spatial`):** `Charts.framework` (`843` Swift5 types, centripetal `catmullRom alpha=0.5`, `Chart3DPose.default (-30°, +15°)` clamped `[-89.9°, +89.9°]`, `3` RealityKit 3D surface shaders `heightBased`/`normalBased -100°`/`positionBased`), `CoreRE` (`954` AIR 2.9 shaders: GGX `1/4π=0.0795775`, visionOS spatial gaze hover, DoF bokeh, `SUOcclusion`), `CoreRE3DGSFoundation` (`82` 3D Gaussian Splatting SVD + RadixSort + 4-layer atomic OIT shaders), and `ARKitUI` `ARCoachingOverlayView` (`0.3/0.75 s` fade, `friction=22`, `dampingRatio=0.7/0.9`).
- **`watchOS` Watch Faces, OLED APL Governor & `NTKUltraBezel` (`/apple/watchos-faces-nanotimekit`):** `NanoTimeKit` + `ClockKitUI` + `ClockKit` + `NTKUltraBezel` + `WatchFacesWallpaperSupport` + **16 Native Watch Face Bundles (`141` AIR 2.9 shaders)**: Tritium OLED APL power governor (`compute_apl`, `compute_apply_dimming`), verbatim xrsRGB→Display-P3 3×3 matrix, `CLKUIAnalogHandConfiguration` (`7/33/63/0.5/13/22.25 pt`, `smoothingRadius 1.25 pt`), `NTKUltraBezel` Display-P3 palette (`-0.149, 0.697, 1.027`), `NTKWarlock` Eulerian Navier-Stokes GPU fluid solver, and `NTKSolars` 13-tap Gaussian glow.
- **12th Deterministic Math Mode (`compute_apple_math(mode="dock-genie")`):** Evaluates verbatim `WAGenieAnimation` funnel profiles, Dock magnification bell curves, and Cartouche glass dimensions.

---

## What's New in `v7.1.0` (Hardware-to-Glass Fluidity Engine Deep Dissection)

- **ProMotion 120 Hz Velocity-to-Hz LTPO Engine (`/apple/fluidity-hardware-engine`):** Verbatim `QuartzCore :: CA_VFD_TABLE` (`CAFrameRateRangeForVelocity` @ `0x1844a1050`, iPhone `4560/960/480/240/0` & iPad `5160/1080/480/240/0` `pt/s` → `80/120/80/60/48 Hz` incl. saccadic motion-blur power step-down!), `IOMFBDisplay::work_interval_deadline` (`vbl - 0.125·frame - 1.4/1.0 ms`, `100 µs` floor), `MaxEarlyWakeupOffset` (`4/1 ms`), and `significant_change_next_time` (`1/120 s` & `1/255` 1-LSB cutoff).
- **Single-Frame VSync Choreography & 5-Axis Touch Prediction:** Verbatim `UIKitCore :: __UIUpdateSchedulerStart` (`2.083 ms` `480 Hz` & `431 µs` quantums + 7-stage `_UIUpdateSequence` + Ultra-Low-Latency second pass), calibrated iPhone Pro 5-axis `_UITouchPredictorConfiguration` (`2.46913 / 0.976629 / 0.466786 / 0.557262 / 0.644722 / 1.2935 / 2.13629 / 1.46091`), `_UIVelocityIntegrator` (`20` samples, `5 pt`), and `IOHIDScrollAccelerator` (9-sample ring buffer).
- **Out-of-Process Spring ODE, $C^1$ Additive Superposition & Mid-Frame Scroll Bounce:** Verbatim 3-regime `CA::Render::SpringAnimation` ODE (`0x1842fa624`), exact `bounce → ζ` (`1-b` vs `1/(1+b)`), `_UIViewAdditiveAnimationAction` $C^1$ additive stacking, `UIScrollView` Taylor `exp(x)` hot-loop + exact sub-frame boundary split + `e^(-0.01005·dt_ms)` bounce-back (`±3.0 pt/ms` clamp), `155°` edge-pan, `-30%` swipe-back parallax (`0.35 s`), and `SBHomeGestureSettings` acceleration-dip switcher + 4th-power latch + velocity injection.
- **11th Deterministic Math Mode (`compute_apple_math(mode="vrr-velocity")`):** Evaluates verbatim `CA_VFD_TABLE` ProMotion Hz & VBlank deadlines for any velocity & device tier.

---

## What's New in `v7.0.0` (Wave-2 Complete-OS, Wallet, Apple Intelligence & Creative FX)

- **UIKit Sheets, Context Menus, Alerts, `UISwitch`, Loupe & CoreHaptics (`/apple/uikit-sheets-menus-controls`):** Verbatim `_UISheetPresentationMetrics` (`10 pt` radius, `10/8 pt` top offset, `25 pt` side padding, `maxDepth=2`, `0.50` shadow, `0.990` flick decel), `_UIContextMenuPlatformMetrics` (`13 pt` radius, `250 pt` width, `16 pt` padding, `28/15.67/20 pt` baselines, `8 pt` section separator, `(-11,1)/(-5,1)` submenu tuck), `UIAlertController` baselines (`18/24/20/24 pt`), `UISwitchModernVisualElement` dual TouchDown/TouchUp `CASpringAnimation` quartets, `UITextLoupeSession`, `UIRefreshControl`, and `CoreHaptics`.
- **Apple Wallet Holographic Foil, Tap-to-Cash VFX & Apple Pay Springs (`/apple/wallet-passkit-foil`):** Verbatim `PassKitUIFoundation :: texturedCard_fragment_cash` gyroscope 4-lobe spectral iridescence shader (`1.586` ISO-7810 aspect, `z=10`, `[0.279, 0.500, 0.721, 0.8735]` centers, `0.35` violet harmonic, `0.577` silver desat, `diffuse*0.45 + foil*metalness`), `20` `NearbyPeerPaymentVFX` Tap-to-Cash GPU compute shaders, and `22` decoded `.caar` Apple Pay springs (`DefaultCard`, `TransitExpress`, `DoubleClick`, `AutoFillHero`).
- **Apple Intelligence Edge Light, 11-Pt Mesh, Siri Orb & Image Playground (`/apple/apple-intelligence-siri`):** All `32` `SiriUICore` AIR 2.9 shaders (`EdgeLightFragment`/`2` with `texture3d<half>` noise `[-0.3045, 0.11, 2.407]`, `IntelligentLightFrag` `11`-point rainbow mesh, `SiriBlur` exact 5-tap bilinear Gaussian `[0.22703, 0.31622, 0.07027]` @ offsets `[1.38462, 3.23077]`, `compositeSphere` Fresnel glass Orb), `WritingToolsUI` RTL/LTR shimmer, and `ImagePlaygroundInternal` voxel cloud VFX + `LoadingBlobAsset.ca` (`k=4.386, d=0.838`).
- **Lift Subject Glow, Live Stickers, Activity Rings & Health "State of Mind" 3D (`/apple/stickers-rings-state-of-mind`):** Verbatim `VKCImageSubjectGlowLayer` dual-pass traveling halo (`thin 0.3..1.5pt blur=1.5 6/8/12 strokes` + `thick 4..16pt blur=20`, `200pt` taper), `StickerKit` `20` comic/puffy/shiny shaders, `ActivityRingsUI` `10` analytical SDF & overlap cap-shadow shaders + Move Ring `#FF3287 → #E10014`, `FitnessUI` 20-petal Breathe shader, and **`MentalHealthUI` "State of Mind" `62` 3D valence-morphing refractive sculpture shaders (`F0=0.04`)**.
- **Picture-in-Picture (`Pegasus`), Maps 3D (`VectorKit`), Contact Posters, Phone & Clock (`/apple/pip-maps-phone-clock-spotlight`):** Verbatim `PGStashView` blur/downscale ramp (`0.2→0.5` ⇒ `0→15 pt` blur & `1.0×→0.25×` backdrop scale), `VectorKit` `353` Maps 3D shaders across `121` categories (`DaVinci`/`Flyover`/`ARMesh`/`RouteLine`/`SDFGlyph`), `ContactsUICore :: noisyGradient` (`952L` blue-noise dithered) & `MonogramPosterExtension` embossed shaders, `TPNumberPadButton` (`83.3 pt`, `0.20→0.35` alpha), and `MTUIAnalogClockView` hand ratios (`0.533 / 0.938 / 0.880 / 0.112R`).
- **10-Mode Deterministic Math Engine:** Added `holographic-foil` & `pip-stash` calculators + `7` decoded Apple Pay / Image Playground spring presets (`27` total system springs).

---

## 7-Shard 4-Plane Hybrid-RRF MCP `2025-11-25` Architecture (`15` Tools · `40` Resources + `6` URI Templates · `10` Prompts)

| MCP Tool | Category | Coverage |
| :--- | :--- | :--- |
| `resolve_apple_topic` | Discovery | Ranks `39` canonical `/apple/*` bibles via 4-Plane Hybrid RRF (`manifest.br`-only `< 1 ms`) |
| `query_apple_docs` | Documentation | Rich `6,000`-token default (up to `16,000`) chunks across `39` bibles + automatic cross-referenced recipes/classes/shaders |
| `inspect_apple_class` | Binary Class-Dump | Full reconstructed `iOS/macOS 27.2.1` ObjC `@interface` headers (`5,986` classes / `106,173` methods / `40,680` ivars with exact hex byte offsets) & `4,426` resolved Swift5 `__swift5_fieldmd` layouts |
| `grep_apple_source` | Source Nav | Shard-aware ripgrep across `382` Apple virtual source files (`194` AIR `.ll`, `96` ARM64e `.asm`, `39` bibles, CARs, symbols, WebKit) |
| `glob_apple_source` | Source Nav | Zero-shard-load (`< 1 ms`) discovery across all `382` virtual files |
| `read_apple_source` | Source Nav | Single-shard line-numbered reader (up to `250` lines) from any virtual file |
| `find_apple_symbol` | Binary Atlas | Unified lookup across `4,426` Swift5 layouts, `5,986` ObjC classes, `1,002` Swift5 schemas, `4,100` decoded AIR 2.9 shaders, `182` ARM64e `.asm` functions & `805` CA atoms |
| `diff_apple_versions` | Version Diff | Compare `Solarium (26.6.2)` → `Calistoga (iOS/macOS 27.2.1)` + `CAFilter` & `macOS` CoreMaterial parity |
| `get_apple_recipe` | Exact Data | `527` binary recipes across Core Glass, Fluidity/VRR, WebKit 120 Hz, UIKit/SwiftUI Curves & Fluid Sliders, QuartzCore/SpringBoardHome Launch Atlas, Weather.app Parasol UI/Pressure Gauge/Wind Compass/Beaufort Spectrum & WeatherCore Thermal/UV, macOS Dock/SkyLight, UIKeyboard, SwiftUI Charts, RealityKit 3DGS/ARKit, watchOS Faces, Dynamic Island, Photos, Now Playing, Notes, Weather VFX, Sheets/Menus, Wallet Foil, Apple Intelligence, Lift Subject/Rings/State-of-Mind & PiP/Maps/Clock |
| `get_apple_shader` | 1:1 & AIR 2.9 | `19` verified 1:1 kits + `194` verbatim `.ll` modules + `4,100` IEEE-754 decoded AIR index (`79` `.metallib` containers) |
| `lookup_apple_asset` | 5-OS + App Assets | `10,398` SF Symbols · `838` RGBA8 colors (`44` catalogs across 5 OSes + stock apps) · `264` fonts (`28` `fvar`) · `277` `.ahap` · `375` WeatherUI stops · `15` SVGs · `805` CA atoms |
| `compute_apple_math` | Deterministic Math | **14 modes:** `snell`, `vrr-velocity`, `dock-genie`, `fluid-curve`, `scroll-paging`, `rubber-band`, `dynamic-island`, `spring-presets` (`45` springs), `holographic-foil`, `pip-stash`, `concentric`, `momentum`, `ycc-matrix`, `contrast` |
| `export_apple_tokens` | Token Codegen | Generates **W3C DTCG `2025.10`**, CSS `light-dark()`, Tailwind v4 `@theme`, or SwiftUI tokens directly from decoded 5-OS `.car` binaries |
| `audit_apple_glass` | Verification | **`30` forensic rules (`AD01`–`AD30`)** with exact Apple code remediations |
| `get_apple_evidence` | Provenance | `221` REA records (`0` unknowns), `110`-binary (`2,186,037` functions) `LC_FUNCTION_STARTS` SHA-256 proofs, `79` `.metallib` containers, `7`-shard manifest & live telemetry |

---

## CLI Usage & Verification

```bash
# Run built-in 167-check MCP self-test across all 15 tools & 7 lazy shards
node mcp/server.mjs --self-test

# Evaluate verbatim iOS 27.2.1 Fluidity Curves (UIKit Curve 7, SwiftUI bounce->zeta CSS linear()) & Scroll/Paging Physics
node mcp/server.mjs --cli compute_apple_math '{"mode":"fluid-curve","preset":"keyboard-curve-7"}'
node mcp/server.mjs --cli compute_apple_math '{"mode":"scroll-paging","velocity":1400,"overshoot":60,"dtMs":8.3333}'

# Inspect real iOS/macOS 27.2.1 ObjC hex ivar offsets & selectors
node mcp/server.mjs --cli inspect_apple_class '{"name":"ARUIMetricColors","kind":"objc"}'
node mcp/server.mjs --cli inspect_apple_class '{"name":"VKCImageSubjectGlowLayer","kind":"objc"}'

# Compute exact Wallet holographic foil, PiP stash curve, Dynamic Island springs, or Snell optics
node mcp/server.mjs --cli compute_apple_math '{"mode":"holographic-foil","tiltXDeg":14,"tiltYDeg":-8}'
node mcp/server.mjs --cli compute_apple_math '{"mode":"pip-stash","progress":0.35}'
node mcp/server.mjs --cli compute_apple_math '{"mode":"dynamic-island","preset":"mitosis"}'

# Audit any project directory against all 30 Apple iOS/macOS 27.2.1 & HIG rules
python3 scripts/apple_audit.py /path/to/project/src --strict
```
