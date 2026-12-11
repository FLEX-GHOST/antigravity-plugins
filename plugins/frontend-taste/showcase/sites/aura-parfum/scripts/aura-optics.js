const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const RAYS_VS = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const RAYS_FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrigin;
uniform vec3 uTint;
uniform float uGain;
out vec4 o;
float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p){ vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(float x){ float i = floor(x), f = fract(x); return mix(hash11(i), hash11(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main(){
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(uv.x * aspect, 1.0 - uv.y);
  vec2 ctr = vec2(0.5 * aspect, 0.52);
  vec2 org = uOrigin * vec2(aspect, 1.0);
  vec2 ax = normalize(ctr - org + vec2(0.0, 1e-4));
  vec2 d = p - org;
  float dist = length(d);
  float ang = atan(ax.x * d.y - ax.y * d.x, dot(ax, d));
  float t = uTime;
  float s = 0.5 * noise(ang * 11.0 + t * 0.21) + 0.3 * noise(ang * 23.0 - t * 0.33 + 7.0) + 0.2 * noise(ang * 47.0 + dist * 1.4 - t * 0.45);
  float shafts = smoothstep(0.26, 0.84, s) * (0.35 + 0.65 * noise(ang * 5.0 - t * 0.12 + 3.0));
  float win = exp(-ang * ang / 0.15);
  float fall = exp(-dist / 0.88) * smoothstep(0.0, 0.14, dist);
  float focus = smoothstep(0.30, 0.09, abs(uv.x - 0.5)) * smoothstep(0.04, 0.24, uv.y) * smoothstep(0.92, 0.64, uv.y);
  float light = uGain * focus * win * fall * (0.22 + 0.78 * shafts);
  vec3 col = uTint * (1.0 - exp(-1.25 * light));
  col = mix(col * 12.92, 1.055 * pow(max(col, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.002, max(col.r, max(col.g, col.b)));
  o = vec4(col, clamp(max(col.r, max(col.g, col.b)), 0.0, 0.68));
}`;

function createStudioRaysGL(canvas) {
  if (!canvas) return null;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const mk = (t, src) => {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("shader");
    return s;
  };
  let prog;
  try {
    prog = gl.createProgram(); gl.attachShader(prog, mk(gl.VERTEX_SHADER, RAYS_VS)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, RAYS_FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
  } catch { return null; }
  const vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(posLoc); gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  const L = (n) => gl.getUniformLocation(prog, n);
  const uRes = L("uRes"), uTime = L("uTime"), uOrigin = L("uOrigin"), uTint = L("uTint"), uGain = L("uGain");
  let lost = false;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; });
  return {
    resize(w, h) {
      const bw = Math.max(64, Math.round(w * 0.5)), bh = Math.max(64, Math.round(h * 0.5));
      if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    },
    draw(lx, ly, time, tint, lightMode) {
      if (lost || canvas.width < 2 || canvas.height < 2) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform2f(uOrigin, 0.5 + lx * 0.24, -0.22 + ly * 0.08);
      gl.uniform3f(uTint, tint[0], tint[1], tint[2]);
      gl.uniform1f(uGain, lightMode ? 0.16 : 0.34);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

export function createAuraOptics({ stageEl, flaconRig, bodyLitEl, opticsEl, causticCanvas }) {
  const glEngine = REDUCED ? null : createStudioRaysGL(causticCanvas);
  const litItems = [];
  document.querySelectorAll("[data-sill]").forEach((el) => {
    const bevel = document.createElement("span");
    bevel.className = "sl-bevel";
    bevel.setAttribute("aria-hidden", "true");
    el.appendChild(bevel);
    litItems.push({ el, bevel, cx: 0, cy: 0, left: 0, top: 0, w: 0, h: 0 });
  });

  let vw = window.innerWidth || 1280, vh = window.innerHeight || 800;
  let stageVis = true, lightMode = false, sweepT = 0, phase = 0, lastT = 0, raf = 0;
  let tx = -0.34, ty = -0.38, lx = -0.34, ly = -0.38, vx = 0, vy = 0;
  let tint = [0.93, 0.76, 0.44];

  function refreshLayout() {
    vw = window.innerWidth || 1280;
    vh = window.innerHeight || 800;
    if (glEngine && stageEl) glEngine.resize(stageEl.clientWidth || vw, stageEl.clientHeight || vh);
    for (const it of litItems) {
      const r = it.el.getBoundingClientRect();
      it.left = r.left; it.top = r.top; it.w = r.width; it.h = r.height;
      it.cx = r.left + r.width * 0.5; it.cy = r.top + r.height * 0.5;
    }
  }

  function applyOptics() {
    if (flaconRig) {
      const across = clamp(lx * 0.88, -1, 1);
      const along = clamp(ly * 0.78, -1, 1);
      flaconRig.style.setProperty("--across", across.toFixed(3));
      flaconRig.style.setProperty("--along", along.toFixed(3));
      flaconRig.style.setProperty("--beam-ang", `${(112 + across * 32).toFixed(1)}deg`);
      flaconRig.style.setProperty("--beam-pos", `${(50 + across * 24).toFixed(1)}%`);
      flaconRig.style.setProperty("--glint-a-x", `${(50 + across * 42).toFixed(2)}%`);
      flaconRig.style.setProperty("--glint-b-x", `${(50 - across * 26).toFixed(2)}%`);
      flaconRig.style.setProperty("--sh-x", `${(-lx * 13).toFixed(1)}px`);
      flaconRig.style.setProperty("--sh-y", `${(22 - ly * 7).toFixed(1)}px`);
    }
    const Lx = (0.5 + lx * 0.46) * vw, Ly = (0.5 + ly * 0.46) * vh, Lz = 660, gain = lightMode ? 0.56 : 0.78;
    for (const it of litItems) {
      if (it.w < 2 || it.h < 2) continue;
      const edges = [[it.cx, it.top, 0, -1], [it.left + it.w, it.cy, 1, 0], [it.cx, it.top + it.h, 0, 1], [it.left, it.cy, -1, 0]];
      const r = edges.map(([ex, ey, nx, ny]) => {
        const len = Math.hypot(Lx - ex, Ly - ey, Lz) || 1;
        const b = Math.max(0, (nx * (Lx - ex) + ny * (Ly - ey)) / len * 0.7071 + Lz / len * 0.7071);
        return clamp(gain * (0.12 + 0.88 * b * b), 0, 0.85).toFixed(3);
      });
      it.bevel.style.setProperty("--rt", r[0]); it.bevel.style.setProperty("--rr", r[1]);
      it.bevel.style.setProperty("--rb", r[2]); it.bevel.style.setProperty("--rl", r[3]);
    }
    glEngine?.draw(lx, ly, phase, tint, lightMode);
  }

  function frame(now) {
    raf = 0;
    if (REDUCED || document.hidden || !stageVis) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    if (sweepT > 0) {
      sweepT = Math.max(0, sweepT - dt);
      const u = 1 - sweepT / 1.35;
      tx = -0.68 + u * 0.34;
      ty = -0.58 + Math.sin(u * Math.PI) * 0.24 + u * 0.2;
    }
    const h = dt * 0.5;
    for (let s = 0; s < 2; s += 1) {
      vx += ((tx - lx) * 95 - vx * 13) * h;
      vy += ((ty - ly) * 95 - vy * 13) * h;
      lx += vx * h;
      ly += vy * h;
    }
    phase += dt * 0.7;
    applyOptics();
    const settled = sweepT <= 0 && Math.hypot(tx - lx, ty - ly) < 0.002 && Math.hypot(vx, vy) < 0.004;
    if (!settled) raf = requestAnimationFrame(frame);
    else lastT = 0;
  }

  function wake() { if (!REDUCED && !document.hidden && stageVis && !raf) raf = requestAnimationFrame(frame); }

  if (stageEl) {
    new ResizeObserver(refreshLayout).observe(stageEl);
    new IntersectionObserver((e) => { stageVis = Boolean(e[0]?.isIntersecting); if (stageVis) wake(); }, { threshold: 0.02 }).observe(stageEl);
  }
  window.addEventListener("scroll", refreshLayout, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  refreshLayout();
  applyOptics();

  return {
    setScene(world, sweep = true) {
      lightMode = Boolean(world.nozzle && world.nozzle.light);
      const p = String(world.mistRgb || "238,194,112").split(",").map((v) => clamp(Number(v.trim()) / 255, 0.1, 1));
      if (p.length >= 3) tint = [p[0], p[1], p[2]];
      const abs = new URL(world.body, document.baseURI).href;
      const maskVal = `url("${abs}")`;
      if (bodyLitEl) { bodyLitEl.src = abs; }
      if (opticsEl) { opticsEl.style.webkitMaskImage = maskVal; opticsEl.style.maskImage = maskVal; }
      if (sweep && !REDUCED) { sweepT = 1.35; wake(); } else applyOptics();
    },
    setCursor(nx, ny) { sweepT = 0; tx = clamp(nx, -1, 1); ty = clamp(ny, -1, 1); wake(); },
    refreshLayout,
  };
}
