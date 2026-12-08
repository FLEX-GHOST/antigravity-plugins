import { isScrolling, onScrollEnd } from "./scroll-guard.js";

export function createRailMediaLoader(nodes) {
  let idx = 0;
  let started = false;
  let timer = 0;

  function stepDecode() {
    timer = 0;
    if (idx >= nodes.length || document.hidden || isScrolling()) return;
    const node = nodes[idx];
    idx += 1;
    const run = (img) => (img && typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve());
    Promise.all([run(node.sideImg), run(node.frontImg)]).then(() => {
      if (idx < nodes.length && !timer) timer = window.setTimeout(stepDecode, 20);
    });
  }

  function arm() {
    if (started) return;
    started = true;
    stepDecode();
  }

  onScrollEnd(() => {
    if (started && idx < nodes.length && !timer && !document.hidden) stepDecode();
  });

  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(arm, { timeout: 600 });
  } else {
    window.setTimeout(arm, 260);
  }

  return { ensureSide() { arm(); }, ensureFront() { arm(); } };
}
