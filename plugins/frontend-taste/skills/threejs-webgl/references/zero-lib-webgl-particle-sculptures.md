# Zero-Library WebGL 3D Particle Sculptures & Agent State Machines (`@movin/particle-agent`, MIT · REA Verified)

Reverse-engineered GPU shader and WebGL architecture from [`@movin/particle-agent`](https://21st.dev/@movin/components/particle-agent) (MIT License) — demonstrating how to build photorealistic, sculptural 3D particle figures and AI/telemetry orbs in **plain WebGL with ZERO 3D libraries** (`~8 KB` vs `~600 KB` Three.js) at locked `60/120fps`.

---

## 1. The 5 Optical Laws That Make a Point Cloud Read as a Solid Glossy 3D Object

Naive WebGL point clouds look like noisy, flat, transparent TV static. `@movin/particle-agent` solves this with five deterministic optical laws in the vertex & fragment shaders:

### Law 1 — Back-Face Attenuation (Pseudo-Solid Occlusion Without Z-Fighting)
Particles on the far side of the sculpture are attenuated to `10%` luminance via a smooth dot-product gate against `toCamera`:
```glsl
vec3 toCamera = normalize(vec3(-p.xy, CAMERA - p.z));
float facing = dot(n, toCamera);
// Surfaces facing away from the camera are almost culled, making points read as a solid.
light *= mix(0.1, 1.0, smoothstep(-0.2, 0.15, facing));
```

### Law 2 — Dark Glossy Interior + Bright Fresnel Grazing Rim + Key & Chin Bounce
Instead of flat diffuse shading (which washes out point clouds), shade the volume like glossy black obsidian catching a bright rim light, one directional above-left key light, and a subtle upward underside bounce (separating features like chin/neck or equatorial shelves):
```glsl
float rim    = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 2.4);
float key    = max(dot(n, normalize(vec3(-0.5, 0.8, 0.55))), 0.0);
float bounce = max(dot(n, normalize(vec3(0.0, -0.85, 0.5))), 0.0);
float light  = 0.07 + 0.45 * key * key + 1.1 * rim + 0.7 * pow(bounce, 3.0);
```

### Law 3 — Opacity Carries Luminance; Size Stays Tight + Scale Density Compensation
Never blow up `gl_PointSize` on bright particles (which creates muddy overlapping discs). Keep point size subtle and compensate alpha by render scale so small avatars/mobile widgets never burn into a solid white disc:
```glsl
// CPU uniform: uDensity = clamp((unitPx / 150.0) ** 0.9, 0.16, 1.0)
light *= uDensity;
gl_PointSize = max(1.0, uSize * (0.8 + 0.7 * light) * persp * (0.75 + 0.5 * aSeed.y));
vAlpha = clamp(light, 0.0, 1.0);
```

### Law 4 — Premultiplied Soft-Disc Fragment Shader (Zero Dark Fringing)
Use premultiplied alpha (`gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)`) with an anti-aliased `smoothstep(0.5, 0.25, d)` circular kernel:
```glsl
precision mediump float;
varying float vAlpha;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.25, d) * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}
```

### Law 5 — Organic Hem Dissolution (Zero Hard Bottom Cut)
Dissolve the base of a bust or floating 3D object smoothly into the canvas via vertical `smoothstep`:
```glsl
float hem = smoothstep(-1.0, -0.3, hemY);
light *= hem;
```

---

## 2. Uniform Area-Weighted Parametric Superellipse Geometry (`buildBust`, Zero Mesh Assets)

Instead of loading multi-megabyte `.glb`/`.obj` files, define the 3D volume analytically as a height-indexed superellipse cross-section `section(y) -> { rx, rz, cz, n }` using polynomial `smoothMax(a, b, k)` to blend distinct anatomical/geometric sections seamlessly:

```js
function smoothMax(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

// Superellipse point at height y and azimuth theta
function superellipsePoint(sectionFn, y, theta) {
  const { rx, rz, cz, n } = sectionFn(y);
  const c = Math.cos(theta), s = Math.sin(theta), exp = 2 / n;
  return [rx * Math.sign(c) * Math.abs(c) ** exp, y, cz + rz * Math.sign(s) * Math.abs(s) ** exp];
}
```

### Area-Uniform Sampling & Analytic Normals
1. **Height CDF (600 slices):** Integrate perimeter × slant-arc-length along `y` into a `Float32Array` CDF and binary-search per particle so shoulders, neck, and crown have identical surface density.
2. **Azimuth Rejection Sampling:** For each sampled height `y`, run up to 12 rejection trials weighted by `hypot(rx * sin(theta), rz * cos(theta)) / max(rx, rz)` to prevent clumping at high-curvature corners.
3. **Finite-Difference Surface Normals (`p = 0.004`):** Compute `dTheta = pt(y, theta+p) - pt(y, theta-p)` and `dY = pt(y+p, theta) - pt(y-p, theta)`, take `normalize(cross(dTheta, dY))`, and flip outward if pointing inward.
4. **Vertex Attributes (Compact GPU Footprint):** `aPos (vec3)`, `aNor (vec3)`, `aSeed (vec3 deterministic hash)`, `aKind (float: 0=surface, 1=eye, 2=halo, 3=arm, 4=hand)`.

---

## 3. Procedural 12-State GPU State Machine & Expressive Interactions

Drive all state transitions via smooth damped scalar uniforms (`0..1`) rather than switching shader programs:

| State | Uniform / Behavior | Exact GPU Visual Technique |
| :--- | :--- | :--- |
| **`idle`** | Cursor look + parting | Head yaw/pitch/roll bends across neck (`bend = smoothstep(-0.05, 0.3, hy)`); particles part around pointer: `near = exp(-dot(away, away) * 14.0) * uPointer.z; screen += normalize(away + 1e-4) * near * 0.09;` |
| **`listening`** | `uListen`, `uRipple` | Head leans slightly forward; face warms (`+0.16 * head * front`); keystrokes emit an expanding damped spherical ring: `exp(-pow((reach - uRipple.x * 1.7) * 8.0, 2.0)) * exp(-uRipple.x * 2.2)` |
| **`thinking`** | `uThink` | Head splits into 10 horizontal bands (`floor(hy * 10.0)`) carrying counter-rotating hashed light streaks while vertical waves climb the spine (`pow(0.5 + 0.5 * sin(aPos.y * 7.0 - uTime * 4.5), 10.0)`) |
| **`research`** | `uGrid` | Rotating latitude/longitude wireframe lines projected onto the surface (`smoothstep(0.9, 1.0, abs(sin(hy * 22.0)))` / `sin(around * 4.0 + uTime * 0.5)`) |
| **`review`** | `uRows` | Downward scanning beam leaving crisp wrapped text lines (`14` rows/unit, `30%` inked band height, cylindrical angle wrap on skull so turning reveals continued lines) |
| **`voice` / `speaking`** | `uVoice`, `uLevel`, `uMouth` | Concentric ear rings pulsing with live audio `level` (`0..1`) or dynamic mouth waveform |
| **`analyse`** | `uBars` | Animated vertical equalizer columns rising and falling through the chest |
| **`reading`** | `uEyes` | Dedicated `aKind == 1` eye particles illuminate (`0.8 * open * core`), blink, and saccade horizontally |
| **`streaming`** | `uShed` | Particles detach laterally from both sides of the head and fade out |
| **`error`** | `uGlitch` | Horizontal slices slip sideways with crisp luminance flares |
| **`asleep`** | `uSleep` | Head drops, light attenuates to slow breathing (`0.3 + 0.14 * sin(uTime * 1.2)`) |
| **`hug` / `occlude`** | `uHug`, `uHugOn`, `uOcc` | Bust fillets smoothly into an adjacent UI card's top edge (`FILLET_X = 0.4, FILLET_Y = 0.26`) and streams perimeter grains around the rounded card rectangle (`roundRect`) with an optional reading scanline |

---

## 4. Production Rules for 60/120fps WebGL Integration

1. **Zero 3D Library Overhead:** Use native `canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true })` with `gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);`.
2. **DPR Cap & Backing-Store Sizing:** Cap `dpr = Math.min(window.devicePixelRatio || 1, 2)` and size canvas in a `ResizeObserver` callback — never call `getBoundingClientRect()` inside `requestAnimationFrame`.
3. **Sleep When Hidden/Offscreen:** Pause `rAF` immediately via `IntersectionObserver` + `document.hidden`, and render a calm static frame under `prefers-reduced-motion: reduce`.
4. **Dim Scene When Patterns Activate:** Multiply base sculptural lighting by `1.0 - 0.3 * max(uGrid, uRows, uBars, uThink, uVoice, uEyes)` so active state signals pop cleanly without clipping to white.
