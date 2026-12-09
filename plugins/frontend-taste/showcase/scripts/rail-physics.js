export const REST_TURN = 76;
export const ASPECT = 480 / 744;
export const GAP_RATIO = 0.04;

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function footprint(h, turn, sideWidth = 0.26) {
  const t = clamp(1 - turn / REST_TURN, 0, 1);
  const u = t * t * (3 - 2 * t);
  return h * ASPECT * (sideWidth + (0.94 - sideWidth) * u);
}

export function createRailSim(count) {
  return {
    x: new Float64Array(count),
    vx: new Float64Array(count),
    tx: new Float64Array(count),
    turn: new Float64Array(count).fill(REST_TURN),
    vturn: new Float64Array(count),
    tturn: new Float64Array(count).fill(REST_TURN),
    swing: new Float64Array(count),
    vswing: new Float64Array(count),
    tag: new Float64Array(count),
    vtag: new Float64Array(count),
    drag: -1,
    grab: 0,
    free: 0,
    last: 0,
    raf: 0,
  };
}

export function computeRailTargets(sideWidths, stageW, itemH, active, carousel) {
  const widths = sideWidths.map((sw, i) => footprint(itemH, i === active ? 0 : REST_TURN, sw) + itemH * GAP_RATIO);
  if (carousel) {
    const focus = active ?? 0;
    const out = new Array(widths.length).fill(0);
    out[focus] = stageW / 2;
    for (let i = focus + 1; i < widths.length; i += 1) out[i] = out[i - 1] + (widths[i - 1] + widths[i]) / 2;
    for (let i = focus - 1; i >= 0; i -= 1) out[i] = out[i + 1] - (widths[i + 1] + widths[i]) / 2;
    return out;
  }
  const total = widths.reduce((a, b) => a + b, 0);
  let cursor = (stageW - total) / 2;
  return widths.map((w) => {
    const cx = cursor + w / 2;
    cursor += w;
    return cx;
  });
}

export function stepRailPhysics(sim, sideWidths, stageW, itemH, carousel, now) {
  const count = sideWidths.length;
  const dtFull = sim.last ? Math.min(0.034, (now - sim.last) / 1000) : 1 / 60;
  sim.last = now;
  const dt = dtFull / 2;

  for (let sub = 0; sub < 2; sub += 1) {
    for (let i = 0; i < count; i += 1) {
      const vx0 = sim.vx[i];
      if (i !== sim.drag) {
        const free = now > sim.free;
        const k = free ? 130 : 0;
        const d = free ? 2 * Math.sqrt(130) * 0.86 : 3.2;
        sim.vx[i] = vx0 + (-k * (sim.x[i] - sim.tx[i]) - d * vx0) * dt;
        sim.x[i] += sim.vx[i] * dt;
      }
      const ax = (sim.vx[i] - vx0) / dt;
      const at = -150 * (sim.turn[i] - sim.tturn[i]) - 2 * Math.sqrt(150) * 0.78 * sim.vturn[i];
      sim.vturn[i] += at * dt;
      sim.turn[i] += sim.vturn[i] * dt;

      const as = -24 * sim.swing[i] - 2.85 * sim.vswing[i] - clamp(ax, -6000, 6000) * 0.0042;
      sim.vswing[i] += as * dt;
      sim.swing[i] = clamp(sim.swing[i] + sim.vswing[i] * dt, -12, 12);

      const atag = -46 * (sim.tag[i] - sim.swing[i] * 0.6) - 4.2 * sim.vtag[i] - sim.vswing[i] * 0.85;
      sim.vtag[i] += atag * dt;
      sim.tag[i] = clamp(sim.tag[i] + sim.vtag[i] * dt, -28, 28);
    }

    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < count - 1; i += 1) {
        const overlap = (footprint(itemH, sim.turn[i], sideWidths[i]) + footprint(itemH, sim.turn[i + 1], sideWidths[i + 1])) / 2 + itemH * 0.012 - (sim.x[i + 1] - sim.x[i]);
        if (overlap <= 0) continue;
        if (i === sim.drag) sim.x[i + 1] += overlap;
        else if (i + 1 === sim.drag) sim.x[i] -= overlap;
        else { sim.x[i] -= overlap / 2; sim.x[i + 1] += overlap / 2; }
        if (sim.vx[i] > sim.vx[i + 1]) {
          const avg = (sim.vx[i] + sim.vx[i + 1]) / 2;
          if (i !== sim.drag) sim.vx[i] = avg;
          if (i + 1 !== sim.drag) sim.vx[i + 1] = avg;
        }
      }
    }

    if (!carousel && count > 0) {
      const pad = itemH * 0.06;
      const minX = pad + footprint(itemH, sim.turn[0], sideWidths[0]) / 2;
      const maxX = stageW - pad - footprint(itemH, sim.turn[count - 1], sideWidths[count - 1]) / 2;
      if (sim.x[0] < minX) { sim.x[0] = minX; sim.vx[0] = Math.abs(sim.vx[0]) * 0.3; }
      if (sim.x[count - 1] > maxX) { sim.x[count - 1] = maxX; sim.vx[count - 1] = -Math.abs(sim.vx[count - 1]) * 0.3; }
    }
  }

  for (let i = 0; i < count; i += 1) {
    if (Math.abs(sim.vx[i]) > 0.5 || Math.abs(sim.x[i] - sim.tx[i]) > 0.3 || Math.abs(sim.turn[i] - sim.tturn[i]) > 0.1 || Math.abs(sim.vturn[i]) > 0.12 || Math.abs(sim.swing[i]) > 0.05 || Math.abs(sim.vswing[i]) > 0.15 || Math.abs(sim.tag[i]) > 0.08) {
      return true;
    }
  }
  for (let i = 0; i < count; i += 1) {
    sim.x[i] = sim.tx[i];
    sim.vx[i] = 0;
    sim.turn[i] = sim.tturn[i];
    sim.vturn[i] = 0;
    sim.swing[i] = 0;
    sim.vswing[i] = 0;
    sim.tag[i] = 0;
    sim.vtag[i] = 0;
  }
  return false;
}
