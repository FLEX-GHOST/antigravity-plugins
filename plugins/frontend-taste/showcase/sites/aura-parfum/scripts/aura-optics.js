const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const MAX_EDGE_OP = 0.24;

function updateSill(nodes, nx, ny) {
  const vx = -nx * 0.9;
  const vy = -ny * 0.9;
  for (let i = 0; i < nodes.length; i += 1) {
    const rim = nodes[i].querySelector(".sl-bevel");
    if (!rim) continue;
    const rt = Math.min(MAX_EDGE_OP, Math.max(0, -vy) * MAX_EDGE_OP);
    const rr = Math.min(MAX_EDGE_OP, Math.max(0, vx) * MAX_EDGE_OP);
    const rb = Math.min(MAX_EDGE_OP, Math.max(0, vy) * MAX_EDGE_OP);
    const rl = Math.min(MAX_EDGE_OP, Math.max(0, -vx) * MAX_EDGE_OP);
    rim.style.setProperty("--rt", rt.toFixed(3));
    rim.style.setProperty("--rr", rr.toFixed(3));
    rim.style.setProperty("--rb", rb.toFixed(3));
    rim.style.setProperty("--rl", rl.toFixed(3));
  }
}

export function createAuraOptics({ stageEl, bodyLitEl, opticsEl }) {
  let tx = -0.34;
  let ty = -0.38;
  let lx = tx;
  let ly = ty;
  let raf = 0;
  let lastT = 0;
  let sweepT = 0;
  let visible = false;
  let scrollHold = 0;
  const sillNodes = [];

  if (stageEl) {
    stageEl.querySelectorAll("[data-sill]").forEach((el) => {
      if (!el.querySelector(".sl-bevel")) {
        const rim = document.createElement("span");
        rim.className = "sl-bevel";
        rim.setAttribute("aria-hidden", "true");
        el.appendChild(rim);
      }
      sillNodes.push(el);
    });
  }

  function applyOptics() {
    const beamPos = Math.max(6, Math.min(94, 50 + lx * 36));
    const sheenA = Math.max(12, Math.min(88, 34 + lx * 26));
    const sheenB = Math.max(12, Math.min(88, 66 - lx * 20));
    if (opticsEl) {
      opticsEl.style.setProperty("--beam-pos", `${beamPos.toFixed(1)}%`);
      opticsEl.style.setProperty("--glint-a-x", `${sheenA.toFixed(1)}%`);
      opticsEl.style.setProperty("--glint-b-x", `${sheenB.toFixed(1)}%`);
    }
    if (bodyLitEl) {
      const rx = 50 + lx * 14;
      const ry = 36 + ly * 10;
      bodyLitEl.style.setProperty("--rx", `${rx.toFixed(1)}%`);
      bodyLitEl.style.setProperty("--ry", `${ry.toFixed(1)}%`);
    }
    updateSill(sillNodes, lx, ly);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastT = 0;
  }

  function wake() {
    if (!REDUCED && visible && !document.hidden && !raf) raf = requestAnimationFrame(step);
  }

  function step(now) {
    raf = 0;
    if (REDUCED || !visible || document.hidden) { lastT = 0; return; }
    if (now < scrollHold) {
      raf = requestAnimationFrame(step);
      return;
    }
    const dt = lastT ? Math.min(0.034, (now - lastT) / 1000) : 1 / 60;
    lastT = now;

    if (sweepT > 0) {
      sweepT = Math.max(0, sweepT - dt);
      const ease = Math.sin(Math.min(1, sweepT / 1.1) * Math.PI);
      lx += ((tx + Math.cos(sweepT * 3.1) * 0.28 * ease) - lx) * Math.min(1, dt * 8);
      ly += ((ty + Math.sin(sweepT * 2.2) * 0.14 * ease) - ly) * Math.min(1, dt * 8);
    } else {
      const k = 1 - Math.exp(-8.5 * dt);
      lx += (tx - lx) * k;
      ly += (ty - ly) * k;
    }

    applyOptics();
    const err = Math.abs(tx - lx) + Math.abs(ty - ly);
    if (err > 0.004 || sweepT > 0) raf = requestAnimationFrame(step);
    else { lx = tx; ly = ty; applyOptics(); lastT = 0; }
  }

  if (stageEl && !REDUCED) {
    new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
      if (visible) wake(); else stop();
    }, { threshold: 0.01 }).observe(stageEl);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : wake()));
    window.addEventListener("scroll", () => { scrollHold = performance.now() + 120; }, { passive: true });
  }

  applyOptics();

  return {
    setCursor(nx, ny) {
      tx = Math.max(-1, Math.min(1, nx));
      ty = Math.max(-1, Math.min(1, ny));
      if (REDUCED) { lx = tx; ly = ty; applyOptics(); return; }
      wake();
    },
    setScene(world, sweep = true) {
      const resolvedUrl = new URL(world.body, document.baseURI).href;
      const maskVal = `url("${resolvedUrl}")`;
      if (opticsEl) { opticsEl.style.webkitMaskImage = maskVal; opticsEl.style.maskImage = maskVal; }
      if (sweep && !REDUCED) { sweepT = 1.1; wake(); } else applyOptics();
    },
  };
}
