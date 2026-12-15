---
name: apple-assets-typography-haptics
description: Offline lookup and engineering discipline for Apple 27.2.1 SF Symbols (10,398 public+private names/versions/categories/keywords & 4 rendering modes), 531 unique CoreUI/DesignLibrary RGBA8 semantic colors across 32 catalogs on all 5 Apple OS platforms (iOS, macOS, tvOS, watchOS, CarPlay), 264 system fonts & 28 variable fvar axes, Dynamic Type optical sizing/tracking, SF Arabic RTL zero-tracking/zero-italic rules, 277 CoreHaptics .ahap JSON waveforms, W3C DTCG/CSS/SwiftUI token export, and HIG accessibility.
---

# Apple Assets, Optical Typography, Semantic Colors & CoreHaptics

Use this skill whenever selecting authentic **SF Symbols**, **CoreUI semantic colors**, **SF Pro / SF Arabic / SF Mono / New York typography**, **CoreHaptics `.ahap` waveforms**, or auditing **Apple HIG accessibility & Arabic RTL** polish.

## Mandatory MCP Lookups Before Coding

- **SF Symbols (`10,398` indexed — zero invented symbol names!)**:
  `lookup_apple_asset(kind="sf-symbol", query="<concept>", category?, includePrivate?, limit?)`
  Returns exact verified Apple symbol names, release availability (`2019..2026`), categories, and keywords.
- **Semantic Colors (`531` unique decoded BGRA8/RGBA8 tokens across `32` `.car` catalogs on all 5 Apple OS platforms)**:
  `lookup_apple_asset(kind="color", query="<token>", category="iOSRepositories/DarkStandard | macOS-27.2.1 | tvOSRepositories | watchOSRepositories | CarPlayRepositories")`
- **Production Design Token Export (`W3C DTCG 2025.10`, CSS `light-dark()`, Tailwind v4, SwiftUI)**:
  `export_apple_tokens(format="css-vars|w3c-dtcg|tailwind-v4|swiftui", platform="ios|macos|tvos|watchos|carplay")`
- **System Fonts & Variable `fvar` Axes (`264` fonts / `28` variable)**:
  `lookup_apple_asset(kind="font", query="SF Pro | SF Arabic | SF Mono | New York")`
- **CoreHaptics Waveforms (`277` official `.ahap` JSON patterns)**:
  `lookup_apple_asset(kind="haptic", query="<interaction>", category="ui-interactions")`
- **QuartzCore Static CA Atoms (`805` keys)**:
  `lookup_apple_asset(kind="ca-atom", query="<filter>")`

## Non-Negotiable Apple Asset & Typography Laws

### 1. SF Symbols Rendering Discipline
- Always verify symbol names via `lookup_apple_asset(kind="sf-symbol")` before writing `Image(systemName:)` or `UIImage(systemName:)` — never hallucinate non-existent SF Symbol identifiers.
- Choose the intentional rendering mode:
  - `.monochrome` — single accent/label color.
  - `.hierarchical` — automatic multi-opacity depth hierarchy from one hue (ideal over Liquid Glass).
  - `.palette` — explicit 2–3 semantic layer colors.
  - `.multicolor` — intrinsic Apple colors (e.g. weather symbols, badges).
- Match symbol weight directly to adjacent SF text weight (`font(.body.weight(.medium))`).

### 2. Optical Typography, Dynamic Type & SF Arabic RTL
- **Variable Optical Sizing**: Enable `font-optical-sizing: auto` and size-dependent tracking for Latin (`-0.02em` to `-0.03em` display, `0` body, `+0.01em` micro captions).
- **Dynamic Type Floors**: iOS `17pt` default / `11pt` min (`LargeTitle 34`, `Title1 28`, `Title2 22`, `Title3 20`, `Headline 17 SemiBold`, `Body 17`, `Callout 16`, `Subhead 15`, `Footnote 13`, `Caption1 12`, `Caption2 11`); macOS `13pt / 10pt`; watchOS `16pt / 12pt`.
- **CRITICAL SF Arabic / RTL Invariant**:
  - Set `dir="rtl" lang="ar"` and logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`).
  - Strictly enforce **`letter-spacing: 0`** on all Arabic text (non-zero tracking breaks cursive connections in `SF Arabic` and Naskh!).
  - Never italicize Arabic text.
  - Wrap embedded Latin/numbers/usernames (`@handle`, `12 vCPU`, `iOS 27.2.1`) in `<bdi dir="ltr">`.
  - Give calligraphic/display Arabic headings comfortable leading (`line-height: 1.45–1.55`) so diacritics never clip.

### 3. CoreHaptics `.ahap` & Multimodal Harmony
- Inspect real Apple patterns via `lookup_apple_asset(kind="haptic")` instead of guessing intensity/sharpness curves.
- Enforce **Causality** (fire on exact commit/snap event), **Harmony** (same frame as visual spring/glass response), and **Utility** (zero hover beeps or spam feedback).

### 4. Mandatory Accessibility Matrix
- `prefers-reduced-transparency: reduce` / `UIAccessibility.isReduceTransparencyEnabled` → opaque high-contrast surface.
- `prefers-reduced-motion: reduce` / `UIAccessibility.isReduceMotionEnabled` → static/cross-fade replacement for springs & weather motion.
- `prefers-contrast: more` / `UIAccessibility.isDarkerSystemColorsEnabled` → reinforced stroke borders and elevated label contrast.
