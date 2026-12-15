---
name: apple-weather-vfx
description: Authentic Apple iOS 27.2.1 WeatherUI VFX136 engine: all 38->15 x 25 = 375 SkyElevationGradientStop RGB tables, verbatim WeatherCore 9-stop thermal gradient (-84.44C..48.9C), WeatherUI 12-stop UV spectrum, Assets.car wind/sunrise vectors, moon atlas cropping, volumetric clouds (brightenDarks), droplets_fragment, frost_fragment, weather_material_match_fragment, aegir_* starfield/moon/sun shaders, 15 decoded Weather SVGs, preferred FPS caps, and OLED AOD dimming.
---

# Apple WeatherUI VFX & Celestial Engine (`iOS 27.2.1` `24B156`)

Use this skill whenever building Apple-authentic live weather cards, atmospheric sky backgrounds, volumetric cloud layers, rain droplets on glass, frost overlays, solar/lunar celestial renders, 10-day thermal bars, UV/wind/sunrise/moon platters, or weather status badges.

## Mandatory MCP Lookups Before Coding

1. **Sky Elevation Gradients (`375` exact RGB stops)**: `lookup_apple_asset(kind="weather-gradient", query="<condition>")` (`clear`, `rain`, `rainheavy`, `snow`, `haze`, `overcast_low`, `default_low`, `storm`, etc.).
2. **Verbatim Weather Recipes**: `get_apple_recipe(query="WeatherCoreTemperatureScale")` · `get_apple_recipe(query="WeatherUIUVColorSpectrum")` · `get_apple_recipe(query="WeatherUIAssetsCarVectors")` · `get_apple_recipe(query="WeatherV136CardColliders")`.
3. **Production WebGL2 Weather Shaders**:
   - `get_apple_shader(query="weather sky celestial moon stars sun", platform="webgl2")`
   - `get_apple_shader(query="weather volumetric clouds droplets rain snow", platform="webgl2")`
   - `get_apple_shader(query="solar scene resolver", platform="typescript")`
4. **Decoded Official Apple Weather SVGs (`15` icons)**: `lookup_apple_asset(kind="weather-svg", query="<condition>")` — NEVER render raw OS emojis (`☀️`, `🌧️`) for weather status chrome!

## Core Verbatim `WeatherUI` + `WeatherCore` Architecture

- **Condition → Table Dispatch (`38 → 15`)**: `WeatherConditionGradientManager` maps all `38` WMO/WeatherKit conditions onto `15` sky elevation LUTs (`25` stops each from `-90°` midnight through sunrise/noon/sunset back to `-90°`), interpolating smoothly by true solar elevation angle and AM/PM phase.
- **Verbatim 9-Stop Thermal Bar (`WeatherCore` `0x1cb3619bc`, `-84.44°C .. +48.90°C`)**: `#30004D@0`, `#5856D6@0.25`, `#007AFF@0.50`, `#5AC8FA@0.625`, `#66D4CF@0.708333`, `#FFCC00@0.791667`, `#FF9500@0.833333`, `#FF3B30@0.916667`, `#770700@1.0`. Always color each day's `[dayLow..dayHigh]` segment by its REAL absolute temperature slice along `[-84.44°C..+48.90°C]` — never stretch a fake blue-to-red rainbow over a narrow week!
- **Verbatim 12-Stop UV Spectrum (`WeatherUI` `0x205281d08`, `UV 0..11`)**: `#34C759`, `#34C759`, `#ACE35F`, `#FFCC00`, `#FFCB15`, `#FFB00B`, `#FF9500`, `#FF602B`, `#FF3B30`, `#E31E8E`, `#C60FC6`, `#AA00FF`.
- **Moon Atlas Cropping & Blend (`WeatherUI.MoonImage` `0x204e85f90`)**: Each `96×96px` cell in `moon-phases.webp` (`7×4`, Frame `14` = Full Moon) contains a `67×70px` moon disc surrounded by `~15px` transparent margin. Scale the sprite `1.42×` inside a circular `overflow: hidden` container with `mix-blend-mode: screen` over a subtle lunar shadow disc so no empty padding ring or harsh black mask appears.
- **Verbatim `Assets.car` Vectors & Module Tints**: Use `Wind-Direction Arrow` (notched swept chevron + `2pt` shaft + hollow tail ring), `Wind-North Arrow` (`5×4` rounded triangle), `Sunrise_Sunset-Day` (glowing orb) vs `Sunrise_Sunset-Night` (dark orb with `1pt` white stroke), `lightModuleTintOpacity = 0.04` / `heavyModuleTintOpacity = 0.07`, and NEVER invent fake condition-switcher demo bars on top of live Weather UIs.
- **Volumetric Clouds, Droplets, Frost & Frame-Rate Budget**:
  - `WeatherV136` dual-hemisphere clouds (`pos/neg` lightmaps + `dontKillBlacks` `[0.01, 0.35]` + `brightenDarks`), `droplets_fragment` (`-0.45 * sin(tt + sin(tt + 0.5*sin(tt)))`, `(-3.5, -6.0)` specular), `frost_fragment` (`2.0×/1.25×/0.75×` dendritic crystals), `±0.002` hash dither, and `preferred_fps_by_condition` (`25 / 30 / 48 fps`) pausing when hidden, off-screen, or `prefers-reduced-motion: reduce`.
