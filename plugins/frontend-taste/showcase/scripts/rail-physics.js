const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function triggerRailCurtain(canvas, host, colors, onPeak) {
  if (!canvas || !host || REDUCED) { onPeak?.(); return; }
  const ctx = canvas.getContext("2d");
  if (!ctx) { onPeak?.(); return; }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(320, host.clientWidth);
  const h = Math.max(320, host.clientHeight);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cols = 8;
  const colW = w / cols + 2;
  const dur = 480;
  let start = 0;
  let swapped = false;

  function draw(now) {
    if (!start) start = now;
    const p = Math.min(1, (now - start) / dur);
    ctx.clearRect(0, 0, w, h);

    if (p >= 0.44 && !swapped) {
      swapped = true;
      onPeak?.();
    }

    for (let i = 0; i < cols; i += 1) {
      const delay = (i / cols) * 0.16;
      const u = Math.max(0, Math.min(1, (p - delay) / 0.84));
      const openIn = u < 0.5 ? 1 - Math.pow(1 - u * 2, 3) : 1;
      const openOut = u < 0.5 ? 0 : Math.pow((u - 0.5) * 2, 2.4);
      const yTop = h * openOut;
      const rectH = h * openIn - yTop;
      if (rectH <= 0.5) continue;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(Math.floor(i * (w / cols)), yTop, Math.ceil(colW), rectH);
    }

    if (p < 1) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, w, h);
  }

  requestAnimationFrame(draw);
}

export function createRailEngine(onFrame) {
  let scroll = 0;
  let target = 0;
  let vel = 0;
  let minScroll = 0;
  let maxScroll = 0;
  let swing = 0;
  let vswing = 0;
  let raf = 0;
  let lastT = 0;
  let dragging = false;
  let visible = true;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function step(now) {
    raf = 0;
    if (!visible || document.hidden) { lastT = 0; return; }
    const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;

    const prevV = vel;
    if (!dragging) {
      const clampedT = clamp(target, minScroll, maxScroll);
      target += (clampedT - target) * Math.min(1, dt * 12);
      vel += ((target - scroll) * 95 - vel * 15.5) * dt;
      scroll += vel * dt;
    }

    const ax = clamp((vel - prevV) / Math.max(0.008, dt), -4800, 4800);
    vswing += (-26 * swing - 3.6 * vswing - ax * 0.0028) * dt;
    swing = clamp(swing + vswing * dt, -11, 11);

    onFrame(scroll, swing);

    const moving = dragging || Math.abs(target - scroll) > 0.35 || Math.abs(vel) > 0.8 || Math.abs(swing) > 0.06 || Math.abs(vswing) > 0.14;
    if (moving) raf = requestAnimationFrame(step);
    else {
      scroll = clamp(target, minScroll, maxScroll);
      vel = 0;
      swing = 0;
      vswing = 0;
      onFrame(scroll, 0);
      lastT = 0;
    }
  }

  function wake() {
    if (REDUCED) { scroll = clamp(target, minScroll, maxScroll); onFrame(scroll, 0); return; }
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(step);
  }

  return {
    setVisible(v) {
      visible = v;
      if (!v && raf) { cancelAnimationFrame(raf); raf = 0; lastT = 0; }
      else if (v) wake();
    },
    setBounds(lo, hi) {
      minScroll = lo;
      maxScroll = Math.max(lo, hi);
      target = clamp(target, minScroll, maxScroll);
      scroll = clamp(scroll, minScroll, maxScroll);
      onFrame(scroll, swing);
    },
    startDrag() { dragging = true; vel = 0; wake(); },
    dragBy(dx, dtSec) {
      const raw = scroll - dx;
      const damp = raw < minScroll || raw > maxScroll ? 0.34 : 1;
      scroll -= dx * damp;
      target = scroll;
      vel = clamp((-dx * damp) / Math.max(0.008, dtSec), -2600, 2600);
      onFrame(scroll, swing);
      wake();
    },
    endDrag() {
      dragging = false;
      target = clamp(scroll + vel * 0.18, minScroll, maxScroll);
      wake();
    },
    nudge(delta) { target = clamp(target + delta, minScroll, maxScroll); wake(); },
    scrollTo(x) { target = clamp(x, minScroll, maxScroll); wake(); },
    getScroll() { return scroll; },
    getBounds() { return [minScroll, maxScroll]; },
    kick(impulse) { vswing += impulse; wake(); },
  };
}

export function createSpinSpring(onAngle) {
  let cur = 0, target = 0, vel = 0, raf = 0, lastT = 0;

  function step(now) {
    raf = 0;
    const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    vel += ((target - cur) * 190 - vel * 24) * dt;
    cur += vel * dt;
    if (Math.abs(target - cur) < 0.08 && Math.abs(vel) < 0.25) {
      cur = target;
      vel = 0;
      lastT = 0;
      onAngle(cur);
      return;
    }
    onAngle(cur);
    raf = requestAnimationFrame(step);
  }

  return {
    jump(deg) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      cur = target = deg;
      vel = 0;
      lastT = 0;
      onAngle(cur);
    },
    springTo(deg) {
      target = deg;
      if (REDUCED) { this.jump(deg); return; }
      if (!raf) { lastT = 0; raf = requestAnimationFrame(step); }
    },
    getAngle() { return cur; },
    stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } lastT = 0; vel = 0; },
  };
}

export function bindRailGestures(stage, engine, hooks) {
  let ptr = { down: false, id: -1, x: 0, lastX: 0, lastT: 0, moved: false };
  let spin = { down: false, id: -1, x: 0, startDeg: 0, deg: 0, moved: false };

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".rail-detail, .rail-bag-drawer")) return;
    if (hooks.getMode() === "detail") {
      if (!e.target.closest(".rail-garment-btn")) return;
      const cur = hooks.getDeg();
      spin = { down: true, id: e.pointerId, x: e.clientX, startDeg: cur, deg: cur, moved: false };
      stage.setPointerCapture(e.pointerId);
      return;
    }
    ptr = { down: true, id: e.pointerId, x: e.clientX, lastX: e.clientX, lastT: performance.now(), moved: false };
  });

  stage.addEventListener("pointermove", (e) => {
    if (spin.down && e.pointerId === spin.id) {
      if (Math.abs(e.clientX - spin.x) > 5) spin.moved = true;
      spin.deg = spin.startDeg + (e.clientX - spin.x) * 0.72;
      hooks.onSpin(spin.deg);
      return;
    }
    if (!ptr.down || e.pointerId !== ptr.id || hooks.getMode() !== "rack") return;
    const now = performance.now();
    if (!ptr.moved && Math.abs(e.clientX - ptr.x) > 7) {
      ptr.moved = true;
      stage.setPointerCapture(e.pointerId);
      engine.startDrag();
    }
    if (ptr.moved) {
      engine.dragBy(e.clientX - ptr.lastX, (now - ptr.lastT) / 1000);
      ptr.lastX = e.clientX;
      ptr.lastT = now;
    }
  });

  const finish = (e) => {
    if (spin.down && e.pointerId === spin.id) {
      const dragged = spin.moved;
      spin.down = false;
      if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
      if (dragged) {
        const snapped = Math.round(spin.deg / 180) * 180;
        const side = Math.abs(Math.round(snapped / 180)) % 2 === 1 ? "back" : "front";
        hooks.onSnapSide(side, snapped);
        setTimeout(() => { spin.moved = false; }, 40);
      }
      return;
    }
    if (!ptr.down || e.pointerId !== ptr.id) return;
    const moved = ptr.moved;
    ptr.down = false;
    if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    if (moved) { engine.endDrag(); setTimeout(() => { ptr.moved = false; }, 40); }
  };

  stage.addEventListener("pointerup", finish);
  stage.addEventListener("pointercancel", finish);
  return { wasMoved: () => ptr.moved || spin.moved };
}
