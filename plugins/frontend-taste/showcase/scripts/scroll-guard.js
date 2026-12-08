let busyUntil = 0;
let timer = 0;
const listeners = new Set();

function notifyIdle() {
  timer = 0;
  listeners.forEach((fn) => fn());
}

window.addEventListener("scroll", () => {
  busyUntil = performance.now() + 140;
  if (timer) clearTimeout(timer);
  timer = window.setTimeout(notifyIdle, 145);
}, { passive: true });

export function isScrolling() {
  return performance.now() < busyUntil;
}

export function onScrollEnd(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
