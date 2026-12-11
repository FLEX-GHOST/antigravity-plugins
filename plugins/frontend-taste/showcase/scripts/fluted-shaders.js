export const HERO_VERT = `attribute vec2 a;varying vec2 v;void main(){v=a*0.5+0.5;gl_Position=vec4(a,0.0,1.0);}`;

export const HERO_FRAG = `precision highp float;
varying vec2 v;
uniform vec2 uRes;
uniform float uTime, uN, uMode;
uniform vec3 uBase, uC1, uC2, uC3, uWarm, uPtr;

float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float s = 0.0, amp = 0.52;
  for (int i = 0; i < 3; i++) { s += amp * vnoise(p); p = p * 2.04 + vec2(1.7, 9.2); amp *= 0.5; }
  return s;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float caus(vec2 p, float t) {
  vec2 q = p;
  float c = 0.0;
  for (int i = 0; i < 3; i++) {
    q += vec2(sin(q.y * 1.1 + t), cos(q.x * 1.3 - t * 0.7)) * 0.55;
    c += 1.0 / (1.0 + 14.0 * abs(sin(q.x) * sin(q.y)));
  }
  return c * 0.34;
}

vec3 mixBlob(vec3 col, inout vec3 gx, vec2 p, vec2 c, float r, vec3 target, float strength) {
  vec2 d = p - c;
  float invR2 = 1.0 / (r * r);
  float w = clamp(strength * exp(-dot(d, d) * invR2), 0.0, 1.0);
  float dw = -2.0 * d.x * invR2 * w;
  gx = mix(gx, vec3(0.0), w) + (target - col) * dw;
  return mix(col, target, w);
}

void main() {
  float a = uRes.x / max(1.0, uRes.y);
  float t = uTime;
  float x = v.x * uN;
  float cell = floor(x);
  float s = fract(x) - 0.5;
  vec2 p = vec2(((cell + 0.5 - s * 1.8) / uN) * a, v.y + s * s * 0.05);
  float ch = s * 0.007 * a;
  float fx = 0.0;
  float rim = 0.0;

  if (uMode > 0.5 && uMode < 1.5) {
    vec2 dp = v - 0.5;
    float r = length(dp * vec2(1.0, 1.35));
    float dom = smoothstep(0.42, 0.06, r);
    vec2 n = -dp * dom * 2.2;
    p = vec2((v.x - n.x * 0.1) * a, v.y - n.y * 0.1);
    ch = dom * 0.014;
  } else if (uMode >= 1.5 && uMode < 2.5) {
    float wave = sin(v.x * 9.0 + t * 1.6) * 0.045 + cos(v.y * 11.0 - t * 1.3) * 0.032;
    p = vec2((v.x + wave) * a, v.y - wave * 0.85);
    ch = 0.01;
  } else if (uMode >= 2.5 && uMode < 3.5) {
    vec2 q = vec2(fbm(v * 3.1 + vec2(t * 0.18, -t * 0.12)), fbm(v * 3.1 + vec2(5.2, 1.3) - t * 0.14));
    float f = fbm(v * 3.2 + q * 2.4);
    p = vec2((v.x + (q.x - 0.5) * 0.24) * a, v.y + (q.y - 0.5) * 0.24);
    ch = (f - 0.5) * 0.016;
    fx = f;
  } else if (uMode >= 3.5 && uMode < 4.5) {
    vec2 uv = vec2(v.x * a, v.y);
    vec2 c1 = vec2(a * (0.35 + 0.12 * sin(t * 0.7)), 0.52 + 0.14 * cos(t * 0.6));
    vec2 c2 = vec2(a * (0.65 + 0.12 * cos(t * 0.55)), 0.48 + 0.14 * sin(t * 0.75));
    vec2 cp = uPtr.z > 0.02 ? vec2(uPtr.x * a, uPtr.y) : vec2(a * 0.5, 0.5 + 0.08 * sin(t));
    float d = smin(length(uv - c1) - 0.19, length(uv - c2) - 0.17, 0.22);
    d = smin(d, length(uv - cp) - (0.12 + 0.05 * uPtr.z), 0.18);
    float inside = smoothstep(0.02, -0.14, d);
    vec2 n = normalize(uv - mix(c1, cp, 0.5) + 0.001) * inside;
    p = uv - n * 0.12;
    ch = inside * 0.018;
    rim = smoothstep(0.025, 0.0, abs(d)) * 0.75;
    fx = inside;
  } else if (uMode >= 4.5 && uMode < 5.5) {
    vec2 grid = vec2(10.0, 7.0);
    vec2 gc = floor(v * grid);
    vec2 gf = fract(v * grid) - 0.5;
    float tilt = (hash21(gc) - 0.5) * 0.22;
    p = vec2(((gc.x + 0.5 + gf.x * 0.65 + tilt) / grid.x) * a, (gc.y + 0.5 + gf.y * 0.65 - tilt) / grid.y);
    ch = (gf.x + gf.y) * 0.014;
    float bev = max(abs(gf.x), abs(gf.y));
    rim = smoothstep(0.41, 0.49, bev) * 0.42;
    fx = smoothstep(0.08, 0.0, abs(gf.x + 0.34)) * 0.22;
  } else if (uMode >= 5.5 && uMode < 6.5) {
    vec2 uv = vec2(v.x * a, v.y);
    float w1 = sin(uv.x * 6.5 + t * 0.9 + fbm(uv * 2.8) * 3.4);
    float w2 = cos(uv.y * 7.2 - t * 0.8 - fbm(uv * 2.4 + 3.1) * 3.2);
    float ridge = sin((w1 + w2) * 3.14159);
    p = uv + vec2(w1, w2) * 0.14;
    ch = 0.018;
    fx = ridge * 0.5 + 0.5;
    rim = smoothstep(0.76, 0.99, abs(w1 * w2));
  } else if (uMode >= 6.5) {
    vec2 g = v * vec2(a * 4.0, 4.0);
    float f = fbm(g + vec2(t * 0.12, -t * 0.09));
    p = vec2((v.x + (f - 0.5) * 0.16) * a, v.y + (f - 0.5) * 0.14);
    ch = 0.012;
    fx = f;
  }

  vec3 col = uBase;
  vec3 gx = vec3(0.0);
  col = mixBlob(col, gx, p, vec2(a * (0.28 + 0.15 * sin(t * 0.31)), 0.68 + 0.15 * cos(t * 0.23)), 0.44, uC1, 0.92);
  col = mixBlob(col, gx, p, vec2(a * (0.72 + 0.14 * cos(t * 0.27)), 0.42 + 0.18 * sin(t * 0.19)), 0.46, uC2, 0.88);
  col = mixBlob(col, gx, p, vec2(a * (0.50 + 0.28 * sin(t * 0.17 + 2.0)), 0.14 + 0.12 * sin(t * 0.29)), 0.40, uC3, 0.78);
  if (uPtr.z > 0.01) col = mixBlob(col, gx, p, vec2(uPtr.x * a, uPtr.y), 0.28, uWarm, uPtr.z * 0.94);

  col.r = clamp(col.r + gx.r * ch, 0.0, 1.0);
  col.b = clamp(col.b - gx.b * ch, 0.0, 1.0);

  if (uMode < 0.5) {
    col *= 0.80 + 0.20 * cos(s * 3.14159);
    col += 0.16 * smoothstep(0.07, 0.0, abs(s + 0.31)) * (0.6 + 0.4 * v.y);
    col += 0.05 * smoothstep(0.22, 0.0, abs(s - 0.26));
    col *= mix(1.0, 0.62, smoothstep(0.44, 0.50, abs(s)));
  } else if (uMode < 1.5) {
    vec2 lp = vec2(uPtr.z > 0.05 ? uPtr.x : 0.32, uPtr.z > 0.05 ? uPtr.y : 0.72) - 0.5;
    float edge = smoothstep(0.40, 0.37, length((v - 0.5) * vec2(1.0, 1.35))) - smoothstep(0.36, 0.33, length((v - 0.5) * vec2(1.0, 1.35)));
    float glint = pow(max(0.0, 1.0 - length((v - 0.5) - lp * 0.45) * 2.1), 5.0);
    col += vec3(0.48, 0.56, 0.68) * edge * 0.55 + vec3(0.85, 0.92, 1.0) * glint * 0.28;
  } else if (uMode < 2.5) {
    float c = caus(v * vec2(5.2 * a, 5.2), t * 0.85);
    col += mix(uWarm, vec3(0.75, 0.9, 1.0), 0.5) * smoothstep(0.22, 0.72, c) * 0.36;
  } else if (uMode < 3.5) {
    col += mix(uWarm, vec3(1.0), 0.35) * smoothstep(0.56, 0.88, fx) * 0.24;
  } else if (uMode < 4.5) {
    float c = caus(p * 4.5, t * 0.7);
    col += vec3(0.92, 0.96, 1.0) * rim * 0.55 + uWarm * fx * smoothstep(0.25, 0.75, c) * 0.22;
  } else if (uMode < 5.5) {
    col = col * (1.0 - rim * 0.45) + vec3(0.95, 0.97, 1.0) * (fx + rim * 0.42);
  } else if (uMode < 6.5) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 metal = mix(vec3(0.14, 0.16, 0.2), vec3(0.94, 0.96, 0.99), smoothstep(0.18, 0.84, fx * 0.78 + lum * 0.36));
    col = mix(col, metal, 0.68) + uWarm * rim * 0.44;
  } else {
    vec2 cellPt = floor(gl_FragCoord.xy / 3.0);
    float bayer = mod(cellPt.x * 3.0 + cellPt.y * 5.0, 4.0) * 0.25;
    float lum = clamp(dot(col, vec3(0.299, 0.587, 0.114)) + (fx - 0.5) * 0.22, 0.0, 1.0);
    float q = step(bayer, lum);
    col = mix(uBase * 0.85, mix(col, uWarm, 0.32), 0.38 + 0.62 * q);
  }

  col *= smoothstep(1.38, 0.34, length((v - 0.5) * vec2(a * 0.75, 1.0)));
  col += (fract(sin(dot(v * uRes, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0 * 2.0;
  gl_FragColor = vec4(col, 1.0);
}`;

export const HERO_MODES = [
  { id: 0, label: "Reeds", code: "WEBGL · 28 REEDS", title: "Fluted Glass Optics" },
  { id: 1, label: "Prism", code: "WEBGL · SOBEL BEVEL", title: "Prism Bevel Dome" },
  { id: 2, label: "Wave", code: "WEBGL · CAUSTIC FIELD", title: "Sculpted Water Wave" },
  { id: 3, label: "Silk", code: "WEBGL · 3-OCTAVE FBM", title: "Domain-Warped Silk" },
  { id: 4, label: "Lens", code: "WEBGL · SMIN METABALL", title: "Metaball Liquid Lens" },
  { id: 5, label: "Mosaic", code: "WEBGL · 10×7 CRYSTAL", title: "Frosted Crystal Mosaic" },
  { id: 6, label: "Metal", code: "PAPER · LIQUID METAL", title: "Anisotropic Liquid Metal" },
  { id: 7, label: "Dither", code: "PAPER · BAYER DITHER", title: "Ordered Dither Mesh" },
];

export const OPTICAL_PALETTES = {
  cobalt: { base: [0.08, 0.12, 0.22], c1: [0.16, 0.46, 0.94], c2: [0.9, 0.44, 0.22], c3: [0.12, 0.66, 0.58], warm: [0.98, 0.84, 0.6] },
  amber: { base: [0.14, 0.09, 0.06], c1: [0.92, 0.52, 0.16], c2: [0.76, 0.26, 0.14], c3: [0.94, 0.76, 0.34], warm: [1.0, 0.92, 0.74] },
  emerald: { base: [0.05, 0.14, 0.11], c1: [0.08, 0.66, 0.48], c2: [0.14, 0.46, 0.72], c3: [0.56, 0.84, 0.44], warm: [0.88, 0.98, 0.82] },
  crimson: { base: [0.14, 0.05, 0.08], c1: [0.86, 0.18, 0.3], c2: [0.94, 0.5, 0.26], c3: [0.46, 0.16, 0.38], warm: [1.0, 0.86, 0.72] },
  violet: { base: [0.09, 0.07, 0.18], c1: [0.48, 0.28, 0.92], c2: [0.16, 0.68, 0.86], c3: [0.82, 0.32, 0.62], warm: [0.94, 0.84, 1.0] },
};
