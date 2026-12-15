---
name: apple-physics-and-controls
description: Apple iOS 27.2.1 UIKitCore _UIFlexInteraction gelatin physics, _UILiquidLensView (220ms hang, 4x opacityPair), ScrollPocket v8 (33 defaults), SwiftUICore GlassEffectContainer (45 morph constants, MaterialLuminanceAggregator), official SwiftUI/UIKit/AppKit (macOS Tahoe)/WidgetKit/visionOS Liquid Glass APIs, and WWDC Fluid Interfaces interruptible springs, momentum projection, and rubber-banding.
---

# Apple Physics, Controls & Native Liquid Glass APIs

Use this skill for gesture-driven interactions, gelatin touch deformation, floating glass tab bars/segmented controls/docks, spring physics, and native **SwiftUI / UIKit / AppKit (macOS Tahoe) / WidgetKit / visionOS** Liquid Glass controls.

## Mandatory MCP Lookups Before Coding

- **UIKit Flex & LiquidLens**: `get_apple_recipe(name="_UIFlexInteraction", category="flex-master")` and `get_apple_recipe(name="UIKitPocketLensControls", category="uikit-controls")`.
- **ScrollPocket v8 (`33` defaults)**: `get_apple_recipe(name="ScrollPocketSettings_33", category="scrollpocket")`.
- **SwiftUI `GlassContainer` (`45` constants)**: `get_apple_recipe(name="GlassContainerPTSettings_45", category="swiftui-container")`.
- **Production TypeScript / Swift Kits**: `get_apple_shader(query="flex gelatin", platform="typescript")`, `get_apple_shader(query="liquid lens spring", platform="typescript")`, `get_apple_shader(query="swiftui liquid glass", platform="swift")`, `get_apple_shader(query="uikit appkit widgetkit", platform="swift")`.
- **HIG & Platform Rules**: `query_apple_docs(topicId="/apple/hig-fluid-interfaces", query="interruptibility momentum projection rubberband")`.

## Verbatim Physics & Control Invariants

### 1. `_UIFlexInteraction` Stage 1+2 Gelatin Physics (`UIKitCore`)
- Respond on `pointerdown` immediately (capture pointer via `setPointerCapture`; preserve exact grab offset).
- Track EMA pointer velocity; compute rubber-banded stretch along drag axis and orthogonal squash (`sx = lift + dxMag - dyMag`, `sy = lift - dxMag + dyMag`).
- Apply `appleRubberBandClamp(x, lo, hi)` using hyperbolic `tanh(0.55 * t)` past bounds (`margin = (hi - lo) / 3`).
- Integrate springs via `omega = 2 * PI / response`, sub-stepping whenever `omega * dt > 0.45` so 60Hz/120Hz stay numerically identical.
- Couple `LittleGlow` (pointer-tracked Gaussian) + `BigGlow` (ambient fill) with dissipation beyond `dissipDist = 50pt`.

### 2. `_UILiquidLensView` Floating Tab Bar / Segmented Pill
- **220 ms Hang Window**: When dragging ends, hold lifted clear-loupe state (`liftHoldUntil = now + 220ms`) before settling.
- **Dual-Phase Spring Timings**:
  - Position tracking: `response = 0.2, damping = 1.0` while dragging; `response = 0.416, damping = 0.75` on release.
  - Lift: `response = 0.27, damping = 0.625` ascending; `response = 0.5, damping = 0.7` descending.
  - Velocity-proportional horizontal stretch: `response = 0.444, damping = 0.56`, clamped to `[0.9, 1.1]`.
  - Optical crossfade: `opacityPair = clamp(lift * 4.0, 0, 1)` transitions from resting pill to lifted `ControlLoupeRecipe` (`bevel 0.095`, `IOR 1.7`).

### 3. WWDC Fluid Interfaces & Interruptibility
- **Always animate from the live on-screen presentation value** — never lock out input during transitions, never fight JS spring `style.transform` with CSS `transition: transform`.
- **Apple Momentum Projection (NOT `v²/(2a)`)**: `projected = current + (v / 1000) * d / (1 - d)` (`d = 0.998` normal, `0.99` snappy); pick nearest snap target from `projected`, then hand off release velocity `v` to the spring.

### 4. Native Apple Platform, Concentricity & Modern Motion Rules
- **Concentricity & Layout**: Align nested radii (`r_inner = max(0, r_outer - padding)`) using `ConcentricRectangle` / `ContainerRelativeShape`. Enforce `>= 44×44pt` touch targets on iOS (`60×60pt` visionOS) and adapt via size classes (`.compact`/`.regular`), never device-model checks.
- **SwiftUI**: Apply `.glassEffect(_:in:)` AFTER `.font()`/`.padding()`/`.frame()`. Wrap all sibling glass elements inside `GlassEffectContainer(spacing:)`. Use `@Namespace` + `.glassEffectID(_:in:)` / `.glassEffectUnion(id:namespace:)` for morphing, `.buttonStyle(.glass)` / `.buttonStyle(.glassProminent)`, `visualEffect` + `scrollTransition` for 120fps scroll physics, `MeshGradient` for ambient backdrops, `navigationTransition(.zoom(sourceID:in:))` + `matchedTransitionSource`, `phaseAnimator` / `keyframeAnimator`, and `.sensoryFeedback(_:trigger:)`.
- **UIKit**: Use `UIVisualEffectView(effect: UIGlassEffect())` with `layer.cornerCurve = .continuous` and `clipsToBounds = true`; wrap peers in `UIGlassContainerEffect`.
- **macOS Tahoe AppKit**: Let `NSToolbar` auto-group singular action buttons on shared glass; keep Mini/Small/Medium desktop controls as rounded rects and Large/X-Large emphasis controls as Capsules; set `isBordered = false` on non-interactive title/status items; support dynamic Light/Dark `NSAppearance`.
- **WidgetKit**: Adapt to `@Environment(\.widgetRenderingMode) == .accented` with `.widgetAccentable()` and `.widgetAccentedRenderingMode(.monochrome)`.
- **visionOS**: Use adaptive spatial glass (`.thin` controls, `.regular` regions, `.thick` accents), floating `.ornament`, and `.hoverEffect()`.
- **Accessibility**: Honor `prefers-reduced-motion: reduce` / `UIAccessibility.isReduceMotionEnabled` (swap springs for 180–200ms cross-fade).
