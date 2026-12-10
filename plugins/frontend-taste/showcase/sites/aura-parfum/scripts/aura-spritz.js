const SPRITZ_URLS = [
  "assets/sfx/spritz-1.mp3",
  "assets/sfx/spritz-2.mp3",
  "assets/sfx/spritz-3.mp3",
];
const CAP_OFF_URL = "assets/sfx/cap-off.mp3";
const CAP_ON_URL = "assets/sfx/cap-on.mp3";

export function createAuraSpritz({ stageEl, hitEl, bodyEl, capEl, atomizerEl, atomizerImg, orificeEl }) {
  let ctx = null;
  let lastTake = -1;
  let lastSprayAt = 0;
  let uncapped = false;
  let opening = false;
  let sprayTimer = 0;
  let pressTimer = 0;
  let recapTimer = 0;
  let capSoundTimer = 0;
  const buffers = new Map();
  const inflight = new Map();

  function ensureCtx() {
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) ctx = new Ctor();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function loadBuffer(url) {
    if (buffers.has(url)) return Promise.resolve(buffers.get(url));
    if (inflight.has(url)) return inflight.get(url);
    const ac = ensureCtx();
    if (!ac) return Promise.resolve(null);
    const p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? ac.decodeAudioData(ab) : null))
      .then((buf) => {
        if (buf) buffers.set(url, buf);
        inflight.delete(url);
        return buf;
      })
      .catch(() => {
        inflight.delete(url);
        return null;
      });
    inflight.set(url, p);
    return p;
  }

  function playClip(url, gainVal, rateSpread = 0.03) {
    const ac = ensureCtx();
    if (!ac) return;
    const ready = ac.state === "suspended" ? ac.resume().catch(() => {}) : Promise.resolve();
    Promise.all([ready, loadBuffer(url)]).then(([, buf]) => {
      if (!buf || ac.state !== "running") return;
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      src.buffer = buf;
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * rateSpread;
      gain.gain.value = gainVal;
      src.connect(gain);
      gain.connect(ac.destination);
      src.start(0);
    });
  }

  function playRealSpritz() {
    const now = performance.now();
    if (now - lastSprayAt < 65) return;
    lastSprayAt = now;
    let idx = Math.floor(Math.random() * SPRITZ_URLS.length);
    if (idx === lastTake) idx = (idx + 1) % SPRITZ_URLS.length;
    lastTake = idx;
    playClip(SPRITZ_URLS[idx], 0.92, 0.035);
  }

  function prime() {
    SPRITZ_URLS.forEach(loadBuffer);
    loadBuffer(CAP_OFF_URL);
    loadBuffer(CAP_ON_URL);
  }

  function applyWorld(world, lang) {
    const nz = world.nozzle;
    bodyEl.src = world.body;
    bodyEl.alt = world[lang].name;
    capEl.src = world.cap;
    atomizerImg.src = world.atomizer;
    hitEl.style.setProperty("--cap-dir", String(nz.capDir));
    hitEl.style.setProperty("--nz-x", `${nz.x}%`);
    hitEl.style.setProperty("--nz-y", `${nz.y}%`);
    atomizerEl.style.setProperty("--nz-w", `${nz.w}%`);
  }

  function clearTimers() {
    clearTimeout(sprayTimer);
    clearTimeout(pressTimer);
    clearTimeout(recapTimer);
    clearTimeout(capSoundTimer);
  }

  function scheduleRecap() {
    clearTimeout(recapTimer);
    clearTimeout(capSoundTimer);
    recapTimer = setTimeout(() => {
      uncapped = false;
      hitEl.dataset.uncapped = "false";
      hitEl.dataset.pressing = "false";
      capSoundTimer = setTimeout(() => playClip(CAP_ON_URL, 0.48, 0.02), 240);
    }, 2200);
  }

  function measureOrifice(capDir) {
    const sr = stageEl.getBoundingClientRect();
    const ar = atomizerEl.getBoundingClientRect();
    const xRatio = capDir < 0 ? 0.655 : 0.345;
    return { x: ar.left + ar.width * xRatio - sr.left, y: ar.top + ar.height * 0.455 - sr.top };
  }

  function firePress(world, onSpray) {
    clearTimeout(pressTimer);
    const pos = measureOrifice(world.nozzle.capDir);
    if (hitEl.dataset.pressing === "true") {
      hitEl.dataset.pressing = "false";
      requestAnimationFrame(() => { hitEl.dataset.pressing = "true"; });
    } else {
      hitEl.dataset.pressing = "true";
    }
    playRealSpritz();
    onSpray(pos.x, pos.y, world.mistRgb, -world.nozzle.capDir, Boolean(world.nozzle.light));
    pressTimer = setTimeout(() => {
      hitEl.dataset.pressing = "false";
    }, 185);
    scheduleRecap();
  }

  function trigger(world, onSpray) {
    prime();
    clearTimeout(capSoundTimer);
    if (!uncapped) {
      uncapped = true;
      opening = true;
      hitEl.dataset.uncapped = "true";
      playClip(CAP_OFF_URL, 0.52, 0.025);
      clearTimeout(sprayTimer);
      sprayTimer = setTimeout(() => {
        opening = false;
        firePress(world, onSpray);
      }, 320);
    } else if (!opening) {
      firePress(world, onSpray);
    }
  }

  function cancel() {
    clearTimers();
    uncapped = false;
    opening = false;
    hitEl.dataset.uncapped = "false";
    hitEl.dataset.pressing = "false";
  }

  return { applyWorld, prime, trigger, cancel };
}
