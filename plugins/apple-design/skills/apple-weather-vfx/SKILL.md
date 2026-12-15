---
name: apple-weather-vfx
description: Authentic Apple iOS 27.2.1 WeatherUI VFX136 engine: all 38->15 x 25 = 375 SkyElevationGradientStop RGB tables, solar elevation & lunar phase math, volumetric clouds (brightenDarks), droplets_fragment, frost_fragment, weather_material_match_fragment, aegir_* starfield/moon/sun shaders, 15 decoded Weather SVGs, preferred FPS caps, and OLED AOD dimming.
---

# Apple WeatherUI VFX & Celestial Engine (`iOS 27.2.1` `24B156`)

Use this skill whenever building Apple-authentic live weather cards, atmospheric sky backgrounds, volumetric cloud layers, rain droplets on glass, frost overlays, solar/lunar celestial renders, or weather status badges.

## Mandatory MCP Lookups Before Coding

1. **Sky Elevation Gradients (`375` exact RGB stops)**: `lookup_apple_asset(kind="weather-gradient", query="<condition>")` (`clear`, `rain`, `rainheavy`, `snow`, `haze`, `overcast_low`, `default_low`, `storm`, etc.).
2. **Production WebGL2 Weather Shaders**:
   - `get_apple_shader(query="weather sky celestial moon stars sun", platform="webgl2")`
   - `get_apple_shader(query="weather volumetric clouds droplets rain snow", platform="webgl2")`
   - `get_apple_shader(query="solar scene resolver", platform="typescript")`
3. **Verbatim Apple AIR 2.9 Weather Shaders (Optional Deep Inspection)**:
   - `get_apple_shader(query="droplets_fragment", platform="air-ir")`
   - `get_apple_shader(query="frost_fragment", platform="air-ir")`
   - `get_apple_shader(query="weather_material_match_fragment", platform="air-ir")`
4. **Decoded Official Apple Weather SVGs (`15` icons)**: `lookup_apple_asset(kind="weather-svg", query="<condition>")` — NEVER render raw OS emojis (`☀️`, `🌧️`) for weather status chrome!

## Core Verbatim `WeatherUI` Architecture

- **Condition → Table Dispatch (`38 → 15`)**: `WeatherConditionGradientManager` maps all `38` WMO/WeatherKit conditions onto `15` sky elevation LUTs (`25` stops each from `-90°` midnight through sunrise/noon/sunset back to `-90°`), interpolating smoothly by true solar elevation angle and AM/PM phase.
- **Celestial Layer (`aegir_*`)**:
  - `3`-layer parallax starfield with per-cell hash twinkle, horizon fade, moon exclusion halo, and periodic shooting star (`screenBlend`).
  - `28`-phase lunar atlas interpolated continuously from real synodic moon phase (`29.530588853` days).
  - Solar spikes, angled atmospheric god-rays, and opposing lens flare scaled by daytime clear-sky visibility.
- **Volumetric Clouds (`WeatherV136`)**:
  - Dual-hemisphere directional lighting (`pos.rgb · max(sunDir, 0) + neg.rgb · max(-sunDir, 0)`), Apple `dontKillBlacks` smoothstep `[0.01, 0.35]`, `brightenDarks` lift + `0.333` attenuation, and storm lightning double-pulse flash.
- **Foreground Precipitation & Glass Optics (`ForegroundEffectShaders.metallib`)**:
  - `droplets_fragment`: gravity-modulated sliding droplets (`-0.45 * sin(tt + sin(tt + 0.5*sin(tt)))`), wobble frequency `30.0` / amp `0.45`, `8`-bead micro-trail, refracting sky LUT + directional specular `(-3.5, -6.0)`.
  - `frost_fragment`: `3`-octave crystalline edge frost (`scales [2.0, 1.25, 0.75]`).
  - Blue-noise/hash dither (`±0.002`) eliminating 8-bit sky gradient banding.
- **Apple Battery & Frame-Rate Budget**:
  - Throttle to Apple's exact `preferred_fps_by_condition`: `25 fps` clear sky, `30 fps` clouds/fog, `48 fps` active rain/snow/storm.
  - Pause WebGL render loop automatically when `document.hidden`, off-screen (`IntersectionObserver`), or `prefers-reduced-motion: reduce` (render crisp static atmospheric frame).
