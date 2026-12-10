const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function buildVaporSprites(rgb, isLight) {
  const sprites = [];
  for (let s = 0; s < 4; s += 1) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const g = c.getContext("2d");
    const cx = 64, cy = 64;
    for (let k = 0; k < 15; k += 1) {
      const a = (k / 15) * Math.PI * 2 + s * 1.13 + (k % 3) * 0.41;
      const dist = k === 0 ? 0 : 7 + ((k * 17 + s * 11) % 24);
      const lx = cx + Math.cos(a) * dist;
      const ly = cy + Math.sin(a) * dist * 0.84;
      const r = 20 + ((k * 13 + s * 7) % 24);
      const grad = g.createRadialGradient(lx, ly, r * 0.08, lx, ly, r);
      const tone = isLight ? (k % 3 === 0 ? "255, 255, 255" : rgb) : (k % 3 === 0 ? rgb : "255, 252, 248");
      const alpha = isLight ? 0.135 : 0.115;
      grad.addColorStop(0, `rgba(${tone}, ${alpha})`);
      grad.addColorStop(0.52, `rgba(${tone}, ${(alpha * 0.42).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${tone}, 0)`);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(lx, ly, r, 0, Math.PI * 2);
      g.fill();
    }
    sprites.push(c);
  }
  return sprites;
}

export function createAuraMist(canvas, host) {
  if (!canvas || !host || REDUCED) return { spritz() {}, clear() {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { spritz() {}, clear() {} };

  let w = 0, h = 0, raf = 0, lastT = 0, clock = 0;
  const emitters = [], clouds = [], streaks = [], glints = [];
  const spriteCache = new Map();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(320, host.clientWidth);
    h = Math.max(420, host.clientHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getSprites(rgb, isLight) {
    const key = `${rgb}|${isLight ? 1 : 0}`;
    if (!spriteCache.has(key)) spriteCache.set(key, buildVaporSprites(rgb, isLight));
    return spriteCache.get(key);
  }

  function trimPool(arr, max) {
    if (arr.length > max) arr.splice(0, arr.length - max);
  }

  function emitSlice(em, dt) {
    const t = 1 - em.rem / em.dur;
    const pressure = Math.sin(Math.min(1, t) * Math.PI);
    const sprites = getSprites(em.rgb, em.isLight);

    const nStreaks = Math.max(4, Math.round((11 + pressure * 13) * (dt * 60)));
    for (let i = 0; i < nStreaks; i += 1) {
      const ang = em.baseAng + (Math.random() - 0.5) * 0.4;
      const spd = (580 + Math.random() * 540) * (0.68 + 0.42 * pressure);
      const life = 0.14 + Math.random() * 0.2;
      streaks.push({
        x: em.x + Math.cos(ang) * 2, y: em.y + Math.sin(ang) * 2, px: em.x, py: em.y,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, w: 0.65 + Math.random() * 0.9,
        rgb: i % 3 === 0 ? em.rgb : "255, 253, 250", life, maxLife: life,
      });
    }

    const nClouds = Math.max(2, Math.round((3.2 + pressure * 3.4) * (dt * 60)));
    for (let i = 0; i < nClouds; i += 1) {
      const ang = em.baseAng + (Math.random() - 0.5) * 0.52;
      const spd = (340 + Math.random() * 420) * (0.68 + 0.42 * pressure);
      const life = 1.2 + Math.random() * 1.05;
      clouds.push({
        sprite: sprites[Math.floor(Math.random() * sprites.length)],
        x: em.x + Math.cos(ang) * (6 + Math.random() * 14), y: em.y + Math.sin(ang) * (6 + Math.random() * 14),
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, dir: em.dir, seed: Math.random() * 6.28,
        size: 24 + Math.random() * 22, grow: 62 + Math.random() * 64,
        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 1.35,
        alpha: (em.isLight ? 0.58 : 0.46) + Math.random() * 0.2, isLight: em.isLight, life, maxLife: life,
      });
    }

    const nGlints = Math.max(4, Math.round((7 + pressure * 9) * (dt * 60)));
    for (let i = 0; i < nGlints; i += 1) {
      const ang = em.baseAng + (Math.random() - 0.5) * 0.54;
      const spd = 310 + Math.random() * 480;
      const life = 0.85 + Math.random() * 1.25;
      glints.push({
        x: em.x + Math.cos(ang) * 4, y: em.y + Math.sin(ang) * 4,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, dir: em.dir, seed: Math.random() * 6.28,
        r: 0.65 + Math.random() * 1.3, phase: Math.random() * Math.PI * 2,
        rgb: em.isLight ? (i % 2 === 0 ? "178, 130, 52" : "255, 255, 255") : (i % 2 === 0 ? "255, 253, 248" : em.rgb),
        life, maxLife: life,
      });
    }

    trimPool(streaks, 260);
    trimPool(clouds, 145);
    trimPool(glints, 240);
  }

  function drawNozzleCone(em) {
    const t = 1 - em.rem / em.dur;
    const p = Math.sin(Math.min(1, t) * Math.PI);
    const len = 115 + p * 125;
    const spread = 0.25 + t * 0.07;
    ctx.save();
    ctx.globalCompositeOperation = em.isLight ? "source-over" : "screen";
    ctx.translate(em.x, em.y);
    ctx.rotate(em.baseAng);
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, `rgba(255, 255, 255, ${(0.52 * p).toFixed(3)})`);
    g.addColorStop(0.24, `rgba(${em.rgb}, ${(0.24 * p).toFixed(3)})`);
    g.addColorStop(0.62, `rgba(255, 252, 248, ${(0.08 * p).toFixed(3)})`);
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(len, -len * Math.tan(spread));
    ctx.arc(0, 0, len, -spread, spread);
    ctx.lineTo(0, 1);
    ctx.closePath();
    ctx.fill();
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 12);
    core.addColorStop(0, `rgba(255, 255, 255, ${(0.88 * p).toFixed(3)})`);
    core.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function step(now) {
    raf = 0;
    if (document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.033, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    clock += dt;
    ctx.clearRect(0, 0, w, h);

    for (let i = emitters.length - 1; i >= 0; i -= 1) {
      const em = emitters[i];
      emitSlice(em, dt);
      drawNozzleCone(em);
      em.rem -= dt;
      if (em.rem <= 0) emitters.splice(i, 1);
    }

    const dragCloud = Math.exp(-dt * 3.6);
    for (let i = clouds.length - 1; i >= 0; i -= 1) {
      const p = clouds[i];
      p.life -= dt;
      if (p.life <= 0) { clouds.splice(i, 1); continue; }
      const waveX = Math.sin(p.y * 0.014 + clock * 1.4 + p.seed) * 18;
      const waveY = Math.cos(p.x * 0.013 + clock * 1.2 + p.seed) * 16;
      p.vx = p.vx * dragCloud + p.dir * (36 + waveX) * dt;
      p.vy = p.vy * dragCloud + (-38 + waveY) * dt;
      if (p.vx * p.dir < 12) p.vx = p.dir * 12;
      if (p.vy > -8) p.vy = -8;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const age = 1 - p.life / p.maxLife;
      const fadeIn = Math.min(1, age * 7.5);
      const fadeOut = Math.pow(Math.max(0, 1 - age), 1.45);
      const sz = p.size + p.grow * Math.pow(age, 0.62);
      ctx.save();
      ctx.globalCompositeOperation = p.isLight ? "source-over" : "screen";
      ctx.globalAlpha = p.alpha * fadeIn * fadeOut;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.drawImage(p.sprite, -sz * 0.5, -sz * 0.5, sz, sz);
      ctx.restore();
    }

    const dragStreak = Math.exp(-dt * 6.2);
    ctx.lineCap = "round";
    for (let i = streaks.length - 1; i >= 0; i -= 1) {
      const s = streaks[i];
      s.life -= dt;
      if (s.life <= 0) { streaks.splice(i, 1); continue; }
      s.px = s.x;
      s.py = s.y;
      s.vx *= dragStreak;
      s.vy *= dragStreak;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const a = Math.max(0, s.life / s.maxLife) * 0.68;
      ctx.strokeStyle = `rgba(${s.rgb}, ${a.toFixed(3)})`;
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(s.px, s.py);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }

    const dragGlint = Math.exp(-dt * 4.1);
    for (let i = glints.length - 1; i >= 0; i -= 1) {
      const d = glints[i];
      d.life -= dt;
      if (d.life <= 0) { glints.splice(i, 1); continue; }
      const wX = Math.sin(d.y * 0.015 + clock * 1.5 + d.seed) * 14;
      const wY = Math.cos(d.x * 0.014 + clock * 1.3 + d.seed) * 12;
      d.vx = d.vx * dragGlint + d.dir * (26 + wX) * dt;
      d.vy = d.vy * dragGlint + (-26 + wY) * dt;
      if (d.vx * d.dir < 8) d.vx = d.dir * 8;
      if (d.vy > -6) d.vy = -6;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const a = Math.pow(Math.max(0, d.life / d.maxLife), 0.9);
      const twinkle = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(clock * 11 + d.phase), 2);
      ctx.fillStyle = `rgba(${d.rgb}, ${(a * twinkle * 0.82).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (emitters.length || clouds.length || streaks.length || glints.length) {
      raf = requestAnimationFrame(step);
    } else {
      lastT = 0;
    }
  }

  new ResizeObserver(resize).observe(host);
  resize();

  return {
    spritz(ox, oy, rgb, sprayDir, isLight) {
      const dir = sprayDir < 0 ? -1 : 1;
      const baseAng = dir < 0 ? -Math.PI * 0.82 : -Math.PI * 0.18;
      emitters.push({ x: ox, y: oy, rgb, dir, baseAng, isLight, rem: 0.22, dur: 0.22 });
      trimPool(emitters, 3);
      if (!raf) raf = requestAnimationFrame(step);
    },
    clear() {
      emitters.length = 0; clouds.length = 0; streaks.length = 0; glints.length = 0;
      ctx.clearRect(0, 0, w, h);
    },
  };
}
