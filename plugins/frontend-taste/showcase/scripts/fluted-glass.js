const VERT = `attribute vec2 a;varying vec2 v;void main(){v=a*0.5+0.5;gl_Position=vec4(a,0.0,1.0);}`;

const FRAG = `precision highp float;
varying vec2 v;
uniform vec2 uRes;
uniform float uTime, uN;
uniform vec3 uBase, uC1, uC2, uC3, uWarm, uPtr;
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
  float x = v.x * uN;
  float cell = floor(x);
  float s = fract(x) - 0.5;
  float xs = (cell + 0.5 - s * 1.8) / uN;
  vec2 p = vec2(xs * a, v.y + s * s * 0.05);
  vec3 col = uBase;
  vec3 gx = vec3(0.0);
  float t = uTime;
  col = mixBlob(col, gx, p, vec2(a * (0.28 + 0.15 * sin(t * 0.31)), 0.68 + 0.15 * cos(t * 0.23)), 0.42, uC1, 0.90);
  col = mixBlob(col, gx, p, vec2(a * (0.72 + 0.14 * cos(t * 0.27)), 0.42 + 0.18 * sin(t * 0.19)), 0.45, uC2, 0.85);
  col = mixBlob(col, gx, p, vec2(a * (0.50 + 0.28 * sin(t * 0.17 + 2.0)), 0.14 + 0.12 * sin(t * 0.29)), 0.38, uC3, 0.75);
  if (uPtr.z > 0.01) col = mixBlob(col, gx, p, vec2(uPtr.x * a, uPtr.y), 0.26, uWarm, uPtr.z * 0.92);
  float ch = s * 0.006 * a;
  col.r = clamp(col.r + gx.r * ch, 0.0, 1.0);
  col.b = clamp(col.b - gx.b * ch, 0.0, 1.0);
  col *= 0.80 + 0.20 * cos(s * 3.14159);
  col += 0.16 * smoothstep(0.07, 0.0, abs(s + 0.31)) * (0.6 + 0.4 * v.y);
  col += 0.05 * smoothstep(0.22, 0.0, abs(s - 0.26));
  col *= mix(1.0, 0.62, smoothstep(0.44, 0.50, abs(s)));
  col *= smoothstep(1.38, 0.34, length((v - 0.5) * vec2(a * 0.75, 1.0)));
  col += (fract(sin(dot(v * uRes, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0 * 2.0;
  gl_FragColor = vec4(col, 1.0);
}`;

export function mountFlutedGlass(canvas) {
  if (!canvas) return { syncTheme() {} };
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return { syncTheme() {} };

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return { syncTheme() {} };
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = {};
  ["uRes", "uTime", "uN", "uBase", "uC1", "uC2", "uC3", "uWarm", "uPtr"].forEach((k) => {
    u[k] = gl.getUniformLocation(prog, k);
  });

  const ptr = { x: 0.5, y: 0.5, z: 0, on: false };
  const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = rm.matches;
  rm.addEventListener("change", () => { reduced = rm.matches; drawOnce(performance.now()); });
  let visible = true;
  let dark = false;
  let raf = 0;
  let lastDraw = 0;
  let rect = null;
  const t0 = performance.now();

  const palettes = {
    light: { base: [0.09, 0.13, 0.22], c1: [0.16, 0.42, 0.88], c2: [0.88, 0.42, 0.22], c3: [0.14, 0.62, 0.54], warm: [0.98, 0.82, 0.58] },
    dark: { base: [0.05, 0.06, 0.09], c1: [0.22, 0.48, 0.94], c2: [0.76, 0.34, 0.2], c3: [0.16, 0.56, 0.48], warm: [0.95, 0.72, 0.45] },
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    rect = null;
    drawOnce(performance.now());
  }

  function drawOnce(now) {
    const elapsed = reduced ? 1.2 : (now - t0) / 1000;
    const pal = dark ? palettes.dark : palettes.light;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, elapsed);
    gl.uniform1f(u.uN, 28);
    gl.uniform3fv(u.uBase, pal.base);
    gl.uniform3fv(u.uC1, pal.c1);
    gl.uniform3fv(u.uC2, pal.c2);
    gl.uniform3fv(u.uC3, pal.c3);
    gl.uniform3fv(u.uWarm, pal.warm);
    gl.uniform3f(u.uPtr, ptr.x, ptr.y, ptr.z);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function wake() {
    if (!raf && visible && !document.hidden && !reduced) raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden || reduced) return;
    const interval = ptr.on || ptr.z > 0.02 ? 16 : 45;
    if (now - lastDraw >= interval) {
      lastDraw = now;
      ptr.z += ((ptr.on ? 1 : 0) - ptr.z) * 0.14;
      drawOnce(now);
    }
    raf = requestAnimationFrame(frame);
  }

  const stage = canvas.parentElement;
  stage?.addEventListener("pointerenter", () => { rect = canvas.getBoundingClientRect(); wake(); });
  stage?.addEventListener("pointermove", (e) => {
    const r = rect || canvas.getBoundingClientRect();
    ptr.x = (e.clientX - r.left) / r.width;
    ptr.y = 1 - (e.clientY - r.top) / r.height;
    ptr.on = true;
    wake();
  });
  stage?.addEventListener("pointerleave", () => { ptr.on = false; rect = null; });

  new ResizeObserver(() => requestAnimationFrame(resize)).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    visible ? wake() : stop();
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : wake()));

  resize();
  wake();

  return {
    syncTheme(isDark) {
      dark = isDark;
      drawOnce(performance.now());
    },
  };
}
