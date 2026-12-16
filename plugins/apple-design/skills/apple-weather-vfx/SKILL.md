---
name: apple-weather-vfx
description: Authentic Apple iOS 27.2.1 Weather.app ("Parasol"), WeatherAppSupport & WeatherUI VFX136 engine: 3-mode Hourly/10-Day forecast switcher (Conditions/Precipitation/Wind), 12 two-hour daily precip bars, >=10%/5%/<1mm precip rules, #4AAEF6/#8B89F7 rain colors, 13-stop Beaufort wind hex spectrum (0x204eb4b54), PressureComponentGaugeView (60 slots / 43 ticks / 130..230 cutout / 950..1075 hPa), WindComponentCompassView (108/168 ticks, downwind arrow), 18.0pt card corner radii, 375 SkyElevationGradientStop RGB tables, 9-stop thermal gradient (-84.44C..48.9C), 12-stop UV spectrum, Assets.car vectors, moon atlas cropping, volumetric clouds, droplets_fragment, frost_fragment, 15 Weather SVGs, and 3-pill floating Liquid Glass toolbar.
---

# Apple Weather.app ("Parasol") UI, Charts, Gauges & VFX136 Engine (`iOS 27.2.1` `24B156`)

Use this skill whenever building Apple-authentic live weather experiences, atmospheric sky backgrounds, volumetric clouds, rain/frost effects, Parasol 3-mode Hourly/10-Day forecast cards, wind compass dials, pressure gauges, sunrise sinusoids, UV/thermal bars, averages/moon platters, or floating Liquid Glass weather toolbars.

## Mandatory MCP Lookups Before Coding

1. **Full Weather.app Parasol & WeatherMaps UI Bibles**: `query_apple_docs(topicId="/apple/weather-app-parasol-ui", query="<component>")` and `query_apple_docs(topicId="/apple/weathermaps-and-mapkit-ui", query="<pin|scrubber|scale|controls>")`
2. **Sky Elevation Gradients (`375` exact RGB stops)**: `lookup_apple_asset(kind="weather-gradient", query="<condition>")` (`clear`, `rain`, `rainheavy`, `snow`, `haze`, `overcast_low`, `default_low`, `storm`, etc.).
3. **Verbatim Weather & WeatherMaps Recipes**: `get_apple_recipe(name="WeatherParasolSegmentedForecastSwitcher")` · `WeatherMapsAnnotationPinAndCalloutGeometry` · `WeatherMapsScrubberOverlayAndBarGeometry` · `WeatherMapsControlsButtonsAndScaleOverlays` · `WeatherMapsWindThresholdsAndArabicLocalization` · `MapKitLiquidGlassControlsAndMarkers` · `WeatherParasolPrecipitationCharts` · `WeatherUIBeaufortWindSpectrum` · `WeatherAppPressureComponentGauge` · `WeatherAppSupportWindCompassDial` · `WeatherAppSupportCardContainerAndHeader` · `WeatherCoreTemperatureScale` · `WeatherUIUVColorSpectrum` · `WeatherUIAssetsCarVectors` · `WeatherV136CardColliders`.
4. **Production WebGL2 Weather Shaders & SVGs**:
   - `get_apple_shader(query="weather sky celestial moon stars sun", platform="webgl2")`
   - `get_apple_shader(query="weather volumetric clouds droplets rain snow", platform="webgl2")`
   - `lookup_apple_asset(kind="weather-svg", query="<condition>")` (`15` decoded official icons — NEVER use raw emojis!).

## 1. Real iOS 27.2.1 `Weather.app` ("Parasol") + `WeatherAppSupport` UI & Charts

- **Platter Container & Chrome (`WeatherAppSupport @ 0x204c9a5cc` & `WeatherUI`):**
  - Exact card corner radius: **`18.0 pt`** continuous (`LocationComponentContainerStyle.cornerRadii`).
  - Module tint opacity: `lightModuleTintOpacity = 0.04` / `heavyModuleTintOpacity = 0.07`; bar track opacity: day `0.05..0.08`, night `0.10..0.16`.
  - Scroll-collapse header (`LocationHeaderView`): transitions smoothly from hero (`Home` pin, City, huge ultra-light temp, Condition, `H:/L:`) to pinned compact `"Temp | Condition"` (`194 pt` backdrop gradient) while cards scroll underneath.
  - Bottom chrome (`LocationViewerToolbarModifier`): **3 floating Liquid Glass pills** hovering over scrolling cards — circular Map button, centered Page Indicator capsule (dots + location arrow), and circular List button.
- **"Parasol" Unified 3-Mode Forecast Switcher (`Weather.app @ 0x1001cb7f4`):**
  - Top segmented Liquid Glass pill (`26 pt` height, `22 pt` icons, `4 pt` padding, `10 pt` spacing) switches **BOTH** the Hourly and 10-Day forecast platters synchronously across **`temperature` (Conditions)**, **`precipitation` (Precipitation)**, and **`wind` (Wind)**:
    - **Conditions:** Hourly icons + chronologically interleaved `Sunrise / Sunset` event slot + temps; 10-day `WeatherCore` 9-stop thermal bar (`-84.44°C..+48.90°C`: `#30004D@0`, `#5856D6@0.25`, `#007AFF@0.50`, `#5AC8FA@0.625`, `#66D4CF@0.708333`, `#FFCC00@0.791667`, `#FF9500@0.833333`, `#FF3B30@0.916667`, `#770700@1.0`) + white current-temp dot.
    - **Precipitation:** Hourly 3-tier dashed intensity stacks (`0.363 / 0.28 / 0.2` @ `0x100562bfc`, `6 pt` radius, `8 pt` / `5 pt` spacing) + `%`; 10-day **`12` two-hour timeline bars per day** (`0x100776384`, white bordered outline on current slot) + total `mm` + droplet & `%`. Thresholds: show `%` at **`>= 10%`** (`0x204be4d74`), round to **`5%`** (`0x204e9e678`), display `< 1 mm` / `أقل من ١ مم` for `0 < mm < 1.0` (`0x20530f5ac`), rain `#4AAEF6` / heavy `#8B89F7` (`0x204cf8dd4`).
    - **Wind:** Hourly speeds with dashed vertical hour dividers + bottom Beaufort-colored speed line & translucent gust area (`0.7` opacity); 10-day `24`-hour mini wind+gust sparklines (`0x100975ec0`) + daytime highlight band + current-hour white dot + min-max speed range.
- **Verbatim 13-Stop Beaufort Wind Hex Spectrum (`WeatherUI @ 0x204eb4b54`, `0..73 mph`):**
  - B0 `#22b9d2`, B1 `#07c3c0`, B2 `#00bc8b`, B3 `#00b556`, B4 `#24b426`, B5 `#90b400`, B6 `#d5b300`, B7 `#dda500`, B8 `#df9500`, B9 `#e28400`, B10 `#e65305`, B11 `#e72d2e`, B12+ `#e81854`.
- **Verbatim Pressure Gauge (`PressureComponentGaugeView @ 0x100583598` & `PressureFormatter`):**
  - Range **`950.0 .. 1075.0 hPa`** (`0x204ec1a78`/`0x204ec274c`, center `1012.5 hPa`); `60` slots @ `6.0° (0.10472 rad)` skipping `130°..230°` bottom gap = **`43` visible ticks** across `260°`; `8 pt` tick / `11 pt` glowing needle / `2 pt` stroke; center trend (`=`/`↑`/`↓`) + value + unit; mirrored `↓ -> ↑` in Arabic RTL.
- **Verbatim Wind Compass (`WindComponentCompassViewStyle @ 0x204da8940..0x204da8b3c`):**
  - Full-width `HorizontalABWithB1x1RatioLayout` (`16 pt` gap): 3 hairline rows (`Wind`, `Gusts`, `Direction`) beside a **`108`-tick** (compact) or **`168`-tick** (inside) dial (`1.0/0.5 pt` widths, `9.0/7.0 pt` lengths, north triangle `10.18×8 / 14×11 pt`); hollow tail ring at meteorological `windDirDeg` with notched chevron pointing downwind **`(windDirDeg + 180) % 360`**.
- **Full Bento Card Set (`StandardAlgorithmicLayoutSpec`):** Hourly (Parasol) → 10-Day (Parasol) → Precipitation Map → Wind Compass (`2×1`) → Moon Phase (`2×1`, `1.42×` sprite scale + `mix-blend-mode: screen`) → `1×1` square pairs: **Sunrise/Sunset** (`SunriseSunsetChartView` sinusoid + day glow / night stroked dot), **UV Index** (`12`-stop `#34C759..#AA00FF` @ `0x205281d08`), **Feels Like**, **Averages** (`±Δ°` vs daily normal high), **Precipitation**, **Visibility**, **Humidity** (+ dew point), **Pressure** (`43`-tick arc).

- **Verbatim `WeatherMaps` & `MapKit` Interactive Radar UI (`WeatherMaps @ 0x228c85cb8`, `0x228ad33d8..0x228c64d30`):**
  - Pin circles (`WeatherMapAnnotationPinView.Size`): `verySmall = 8 pt`, `small = 12 pt`, `normal = 28 pt` (`56 pt` selected callout), `1 pt` stroke, `15 pt` title (`minScale 0.5`), outer shadow `black @ 0.2`, offset `(0, 4 pt)`, radius `3 pt`. Anchor the **circle geometric center** directly on `(lat, lon)` (`pinOffset 0 / -3 pt`) with `WeatherMapAnnotationLocationLabel` placed **`2 pt` (`1 pt` small) below** using a two-pass translucent outline halo (`0.9` text / `0.5` halo) and **NO black pill box**.
  - Radar scrubber (`ScrubberView` `18 pt` radius, `550 / 640 / 938 pt` breakpoints, `MapScrubberOverlayBar` `6 pt` track `r=3 pt`, white `labelColor` elapsed fill, `2×6 pt` `r=0.5 pt` ticks, `12 pt` knob `z=10`, `6 pt` extra vertical hit area); floating buttons `clamp(title+24, 44, 120) pt`, `17 pt` SF Symbols, `16 pt` / full-pill group radius; `MapKit` `isGlassEnabled` `36/44(48)/60 pt` oval controls.

## 2. Sky LUTs, Volumetric Clouds, Droplets, Frost & Frame-Rate Budget

- **Condition → Table Dispatch (`38 → 15` × `25` = `375` stops)**: `WeatherConditionGradientManager` interpolates by true solar elevation angle and AM/PM phase.
- **Volumetric Clouds, Droplets, Frost & Budget**: `WeatherV136` dual-hemisphere clouds (`dontKillBlacks` `[0.01, 0.35]` + `brightenDarks`), `droplets_fragment` (`-0.45 * sin(tt + sin(tt + 0.5*sin(tt)))`), `frost_fragment`, `±0.002` hash dither, and `preferred_fps_by_condition` (`25 / 30 / 48 fps`) sleeping when hidden, off-screen, or `prefers-reduced-motion: reduce`. Never add fake demo condition-switcher bars on live Weather UIs.
