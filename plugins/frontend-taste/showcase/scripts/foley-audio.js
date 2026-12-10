const CLIPS = {
  "page-1": "assets/sfx/page-turn-1.mp3",
  "page-2": "assets/sfx/page-turn-2.mp3",
  "page-3": "assets/sfx/page-turn-3.mp3",
  "book-pull": "assets/sfx/book-pull.mp3",
  "book-shelve": "assets/sfx/book-shelve.mp3",
  "pen-click": "assets/sfx/pen-click.mp3",
};

const PAGE_KEYS = ["page-1", "page-2", "page-3"];
let ctx = null;
const buffers = new Map();
const pending = new Map();
let lastPageIdx = -1;
let lastPlayAt = 0;

function getCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

async function loadBuffer(key) {
  if (buffers.has(key)) return buffers.get(key);
  if (pending.has(key)) return pending.get(key);
  const ac = getCtx();
  if (!ac || !CLIPS[key]) return null;
  const task = fetch(CLIPS[key])
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((ab) => (ab ? ac.decodeAudioData(ab) : null))
    .then((buf) => { if (buf) buffers.set(key, buf); pending.delete(key); return buf; })
    .catch(() => { pending.delete(key); return null; });
  pending.set(key, task);
  return task;
}

export function warmFoley(keys = Object.keys(CLIPS)) {
  keys.forEach((k) => { if (CLIPS[k]) loadBuffer(k); });
}

export async function playFoley(kind, vel = 1) {
  const now = performance.now();
  if (now - lastPlayAt < 55) return;
  lastPlayAt = now;
  const ac = getCtx();
  if (!ac) return;

  let key = kind;
  if (kind === "page") {
    let idx = Math.floor(Math.random() * PAGE_KEYS.length);
    if (idx === lastPageIdx) idx = (idx + 1) % PAGE_KEYS.length;
    lastPageIdx = idx;
    key = PAGE_KEYS[idx];
  }

  const buf = await loadBuffer(key);
  if (!buf) return;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const jitter = 0.965 + Math.random() * 0.07;
  const speedBias = kind === "page" ? Math.min(1.06, Math.max(0.95, 0.96 + vel * 0.04)) : 1;
  src.playbackRate.value = jitter * speedBias;
  const gain = ac.createGain();
  gain.gain.value = kind === "pen-click" ? 0.42 : kind === "page" ? 0.56 : 0.48;
  src.connect(gain).connect(ac.destination);
  src.start();
}
