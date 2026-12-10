export const DOT = 9;
export const R = DOT / 2;
export const STRIDE = 14;
export const PAD = 12;
export const DT = 1 / 240;
export const CORNER_R = 14;

export function fpNoise(n) {
  const a = Math.sin(n * 12.9898) * 43758.5453;
  return a - Math.floor(a);
}

export function applyCursorFlick(dots, prev, px, py, now) {
  const dt = Math.max(0.008, (now - prev.at) / 1000);
  const vx = (px - prev.x) / dt;
  const vy = (py - prev.y) / dt;
  const seg = (px - prev.x) ** 2 + (py - prev.y) ** 2;
  if (!seg) return false;
  const spd = Math.hypot(vx, vy);
  const cap = Math.min(1, 620 / Math.max(1, spd));
  let woke = false;
  for (const d of dots) {
    if (d.mode !== "free" || d.t < 0) continue;
    const t = Math.min(1, Math.max(0, ((d.x - prev.x) * (px - prev.x) + (d.y - prev.y) * (py - prev.y)) / seg));
    if (Math.hypot(d.x - prev.x - t * (px - prev.x), d.y - prev.y - t * (py - prev.y)) > R + 10) continue;
    const f = 0.55 + fpNoise(d.id + 3) * 0.45;
    d.vx = vx * cap * f;
    d.vy = vy * cap * f - spd * cap * (0.35 + fpNoise(d.id + 7) * 0.4);
    woke = true;
  }
  return woke;
}

export function fallingPasswordMarkup(passKey, eyeOff) {
  return `
    <div class="fp-shell" data-unlocked="false">
      <div class="fp-vault-bg">
        <div class="fp-vault-head">
          <div><div class="fp-vault-sub">Received last 30 days</div><div class="fp-vault-kpi">$10,095</div></div>
          <button type="button" class="icon-btn" id="fp-lock-btn">Lock &amp; retry</button>
        </div>
        <ul class="fp-vault-list">
          <li><span>Marlow Studio · #1042</span><strong>$1,840</strong></li>
          <li><span>Hale Architects · #1038</span><span class="fp-badge-paid">Paid · $2,900</span></li>
          <li><span>Oakline Dental · #1040</span><span class="fp-badge-paid">Paid · $2,150</span></li>
          <li><span>Sable Records · #1034</span><span class="fp-badge-paid">Paid · $1,675</span></li>
        </ul>
      </div>
      <form class="fp-card" id="fp-form" novalidate>
        <div class="fp-head">
          <span class="fp-vault-sub">240 Hz rigid-body physics</span>
          <span class="fp-hint">Pass: ${passKey}</span>
        </div>
        <div class="auth-form">
          <div class="field"><label for="fp-email">Work email</label><input id="fp-email" type="email" autocomplete="username" value="mina@kova.studio" /></div>
          <div class="field">
            <label for="fp-pw">Password (try wrong first!)</label>
            <div class="fp-pw-box" id="fp-pw-box">
              <input id="fp-pw" class="fp-pw-input" type="password" autocomplete="current-password" data-masked="true" data-state="idle" aria-describedby="fp-err" />
              <button type="button" id="fp-eye" class="fp-eye-btn" aria-label="Show password" aria-pressed="false">${eyeOff}</button>
              <span class="fp-check-wrap" id="fp-check" data-show="false" aria-hidden="true">
                <span class="fp-check-ring"></span>
                <span class="fp-check-badge"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path class="fp-check-path" pathLength="1" d="M3.4 8.4l3 3.1 6.2-6.8"/></svg></span>
              </span>
            </div>
            <p class="fp-error" id="fp-err" role="alert"></p>
          </div>
          <button type="submit" class="btn-primary" id="fp-submit" data-solid="true">Sign in</button>
        </div>
        <div class="oauth-divider"><span>or continue with</span></div>
        <div class="oauth-grid">
          <button type="button" class="btn-outline" data-solid="true" data-fp-oauth="Google">Google</button>
          <button type="button" class="btn-outline" data-solid="true" data-fp-oauth="GitHub">GitHub</button>
        </div>
        <div class="fp-stage" id="fp-stage" aria-hidden="true"><span class="fp-caret" id="fp-caret" hidden></span></div>
      </form>
    </div>
  `;
}

export function stepFallingPhysics(freeList, geo, gravity, bounce) {
  const hit = (d, nx, ny, pen) => {
    d.x += nx * pen;
    d.y += ny * pen;
    const vn = d.vx * nx + d.vy * ny;
    if (vn >= 0) return;
    const j = -vn * (vn < -60 ? 1 + bounce : 1);
    d.vx += nx * j;
    d.vy += ny * j;
  };
  const roll = (d, fric) => {
    d.vx = Math.sign(d.vx) * Math.max(0, Math.abs(d.vx) - fric * DT);
  };
  for (const d of freeList) {
    d.vy += gravity * DT;
    d.x += d.vx * DT;
    d.y += d.vy * DT;
    if (d.x < R) hit(d, 1, 0, R - d.x);
    if (d.x > geo.w - R) hit(d, -1, 0, d.x - geo.w + R);
    if (d.y > geo.h - R) { hit(d, 0, -1, d.y - geo.h + R); roll(d, 200); }
    const cx = d.x < CORNER_R ? CORNER_R : d.x > geo.w - CORNER_R ? geo.w - CORNER_R : d.x;
    const cy = geo.h - CORNER_R;
    const cd = Math.hypot(d.x - cx, d.y - cy);
    if (cx !== d.x && d.y > cy && cd > CORNER_R - R) hit(d, (cx - d.x) / cd, (cy - d.y) / cd, cd - CORNER_R + R);
    for (const s of geo.solid) {
      const sx = Math.min(s.right - 8, Math.max(s.left + 8, d.x));
      const sy = Math.min(s.bottom - 8, Math.max(s.top + 8, d.y));
      const sd = Math.hypot(d.x - sx, d.y - sy);
      if (sd === 0 || sd >= 8 + R) continue;
      const ny = (d.y - sy) / sd;
      hit(d, (d.x - sx) / sd, ny, 8 + R - sd);
      if (ny < -0.99) roll(d, 24);
    }
  }
  for (let i = 0; i < freeList.length; i += 1) {
    for (let j = i + 1; j < freeList.length; j += 1) {
      const a = freeList[i];
      const b = freeList[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= DOT) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const sep = (DOT - dist) / 2;
      a.x -= nx * sep;
      a.y -= ny * sep;
      b.x += nx * sep;
      b.y += ny * sep;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn >= 0) continue;
      const imp = (-vn * (1 + bounce)) / 2;
      a.vx -= nx * imp;
      a.vy -= ny * imp;
      b.vx += nx * imp;
      b.vy += ny * imp;
    }
  }
}
