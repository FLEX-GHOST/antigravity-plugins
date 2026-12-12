window.ATLAS_MOTION = (() => {
  const { formatters } = window.ATLAS_DATA;
  const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
  let activeAnims = [];
  let activeRafs = [];

  const cancelAll = () => {
    activeAnims.forEach((a) => { try { a.cancel(); } catch (_) {} });
    activeAnims = [];
    activeRafs.forEach((id) => cancelAnimationFrame(id));
    activeRafs = [];
  };

  const track = (el, keyframes, opts) => {
    if (!el || typeof el.animate !== "function") return;
    const anim = el.animate(keyframes, { fill: "backwards", ...opts });
    activeAnims.push(anim);
  };

  const animateCounters = (root) => {
    const nodes = root.querySelectorAll("[data-count]");
    const duration = 680;
    nodes.forEach((el, idx) => {
      const target = Number(el.dataset.count);
      const fmt = el.dataset.format || "number";
      if (!Number.isFinite(target) || !formatters[fmt]) return;
      const delay = idx * 45;
      const t0 = performance.now() + delay;
      const step = (now) => {
        if (document.hidden) { el.textContent = formatters[fmt](target); return; }
        if (now < t0) { activeRafs.push(requestAnimationFrame(step)); return; }
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = formatters[fmt](target * eased);
        if (p < 1) activeRafs.push(requestAnimationFrame(step));
        else el.textContent = formatters[fmt](target);
      };
      el.textContent = formatters[fmt](0);
      activeRafs.push(requestAnimationFrame(step));
    });
  };

  const choreograph = (root) => {
    cancelAll();
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    root.querySelectorAll(".gd-panel, .gd-metric").forEach((card, i) => {
      track(card, [
        { opacity: 0, transform: "translate3d(0, 12px, 0) scale(0.992)" },
        { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
      ], { duration: 360, delay: Math.min(i * 45, 280), easing: EASE });
    });

    animateCounters(root);

    root.querySelectorAll(".gd-stack-bar").forEach((bar, i) => {
      track(bar, [
        { transform: "scaleY(0)", opacity: 0.45 },
        { transform: "scaleY(1)", opacity: 1 }
      ], { duration: 520, delay: 90 + i * 42, easing: EASE });
    });

    root.querySelectorAll("[data-line-reveal]").forEach((layer, i) => {
      track(layer, [
        { clipPath: "inset(-8% 104% -8% -4%)" },
        { clipPath: "inset(-8% -4% -8% -4%)" }
      ], { duration: 820, delay: 90 + i * 140, easing: EASE });
    });

    root.querySelectorAll("[data-area-fill]").forEach((area) => {
      track(area, [{ opacity: 0 }, { opacity: 1 }], { duration: 540, delay: 240, easing: "ease-out" });
    });

    root.querySelectorAll(".gd-device-segment").forEach((seg, i) => {
      const targetDash = seg.getAttribute("stroke-dasharray") || "0 100";
      track(seg, [
        { strokeDasharray: "0 100", opacity: 0.3 },
        { strokeDasharray: targetDash, opacity: 1 }
      ], { duration: 700, delay: 140 + i * 95, easing: EASE });
    });

    root.querySelectorAll(".gd-fill").forEach((fill, i) => {
      track(fill, [
        { transform: "scaleX(0)" },
        { transform: "scaleX(1)" }
      ], { duration: 620, delay: 140 + i * 55, easing: EASE });
    });

    root.querySelectorAll("[data-radar-poly]").forEach((poly) => {
      track(poly, [
        { transform: "scale(0.18)", opacity: 0 },
        { transform: "scale(1)", opacity: 1 }
      ], { duration: 560, delay: 160, easing: EASE });
    });

    root.querySelectorAll(".gd-sankey-link").forEach((rib, i) => {
      rib.setAttribute("pathLength", "1");
      const anim = rib.animate([
        { strokeDasharray: "1", strokeDashoffset: 1, opacity: 0.1 },
        { strokeDasharray: "1", strokeDashoffset: 0, opacity: 1 }
      ], { duration: 720, delay: 100 + i * 36, easing: EASE, fill: "backwards" });
      anim.addEventListener("finish", () => rib.removeAttribute("pathLength"), { once: true });
      activeAnims.push(anim);
    });

    root.querySelectorAll(".gd-cohort-cell").forEach((cell) => {
      const [ri, ci] = (cell.dataset.rc || "0-0").split("-").map(Number);
      const endOp = cell.dataset.empty === "true" ? 0.34 : 1;
      track(cell, [
        { opacity: 0, transform: "scale(0.84)" },
        { opacity: endOp, transform: "scale(1)" }
      ], { duration: 280, delay: 70 + (ri + ci) * 26, easing: "cubic-bezier(0.22, 1.12, 0.36, 1)" });
    });
  };

  return { choreograph, cancelAll };
})();
