import { HERO_VERT, HERO_FRAG, OPTICAL_PALETTES } from "./fluted-shaders.js";

function parseCssToRgb(cssColor, fallback) {
  try {
    const c = parseCssToRgb.cv || (parseCssToRgb.cv = document.createElement("canvas"));
    c.width = 1; c.height = 1;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000000";
    ctx.fillStyle = cssColor;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  } catch {
    return fallback;
  }
}

function buildThemePalette(isDark) {
  const cs = getComputedStyle(document.documentElement);
  const bg = parseCssToRgb(cs.getPropertyValue("--background").trim(), [0.08, 0.11, 0.18]);
  const pri = parseCssToRgb(cs.getPropertyValue("--primary").trim(), [0.22, 0.48, 0.92]);
  const acc = parseCssToRgb(cs.getPropertyValue("--accent").trim(), [0.76, 0.44, 0.26]);
  const ring = parseCssToRgb(cs.getPropertyValue("--ring").trim(), [0.2, 0.64, 0.56]);
  const satPri = pri[0] === pri[1] && pri[1] === pri[2] ? [0.24, 0.5, 0.9] : pri;
  const satAcc = acc[0] === acc[1] && acc[1] === acc[2] ? [0.82, 0.44, 0.24] : acc;
  const satRing = ring[0] === ring[1] && ring[1] === ring[2] ? [0.16, 0.62, 0.54] : ring;
  const baseScale = isDark ? 0.55 : 0.16;
  return {
    base: [bg[0] * baseScale + 0.04, bg[1] * baseScale + 0.05, bg[2] * baseScale + 0.08],
    c1: satPri,
    c2: satAcc,
    c3: satRing,
    warm: [Math.min(1, satPri[0] * 0.5 + 0.52), Math.min(1, satPri[1] * 0.45 + 0.48), Math.min(1, satPri[2] * 0.4 + 0.45)],
  };
}

function clonePal(p) {
  return { base: [...p.base], c1: [...p.c1], c2: [...p.c2], c3: [...p.c3], warm: [...p.warm] };
}

function lerpVec(a, b, t) {
  let diff = 0;
  for (let i = 0; i < 3; i++) {
    a[i] += (b[i] - a[i]) * t;
    diff += Math.abs(b[i] - a[i]);
  }
  return diff;
}

export function mountFlutedGlass(canvas) {
  if (!canvas) return { syncTheme() {}, setMode() {}, setPalette() {} };
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return { syncTheme() {}, setMode() {}, setPalette() {} };

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, HERO_VERT);
  const fs = compile(gl.FRAGMENT_SHADER, HERO_FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return { syncTheme() {}, setMode() {}, setPalette() {} };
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
  ["uRes", "uTime", "uN", "uMode", "uBase", "uC1", "uC2", "uC3", "uWarm", "uPtr"].forEach((k) => {
    u[k] = gl.getUniformLocation(prog, k);
  });

  const ptr = { x: 0.5, y: 0.5, z: 0, on: false };
  const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = rm.matches;
  rm.addEventListener("change", () => { reduced = rm.matches; drawOnce(performance.now()); });
  let visible = true;
  let dark = false;
  let mode = 0;
  let paletteKey = "cobalt";
  let curPal = clonePal(OPTICAL_PALETTES.cobalt);
  let targetPal = clonePal(OPTICAL_PALETTES.cobalt);
  let raf = 0;
  let lastDraw = 0;
  let rect = null;
  const t0 = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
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
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, elapsed);
    gl.uniform1f(u.uN, 28);
    gl.uniform1f(u.uMode, mode);
    gl.uniform3fv(u.uBase, curPal.base);
    gl.uniform3fv(u.uC1, curPal.c1);
    gl.uniform3fv(u.uC2, curPal.c2);
    gl.uniform3fv(u.uC3, curPal.c3);
    gl.uniform3fv(u.uWarm, curPal.warm);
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
    const interval = ptr.on || ptr.z > 0.02 ? 16 : 36;
    if (now - lastDraw >= interval) {
      lastDraw = now;
      ptr.z += ((ptr.on ? 1 : 0) - ptr.z) * 0.14;
      lerpVec(curPal.base, targetPal.base, 0.16);
      lerpVec(curPal.c1, targetPal.c1, 0.16);
      lerpVec(curPal.c2, targetPal.c2, 0.16);
      lerpVec(curPal.c3, targetPal.c3, 0.16);
      lerpVec(curPal.warm, targetPal.warm, 0.16);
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
    syncTheme(isDark, forceThemePalette = false) {
      dark = isDark;
      if (forceThemePalette) paletteKey = "theme";
      if (paletteKey === "theme") {
        targetPal = buildThemePalette(dark);
        if (reduced) curPal = clonePal(targetPal);
      }
      drawOnce(performance.now());
      wake();
    },
    setMode(next) {
      mode = Number(next) || 0;
      drawOnce(performance.now());
      wake();
    },
    setPalette(key) {
      paletteKey = key;
      targetPal = key === "theme" ? buildThemePalette(dark) : clonePal(OPTICAL_PALETTES[key] || OPTICAL_PALETTES.cobalt);
      if (reduced) curPal = clonePal(targetPal);
      drawOnce(performance.now());
      wake();
    },
    getPaletteKey() {
      return paletteKey;
    },
  };
}
