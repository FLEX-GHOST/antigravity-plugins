# Scroll Architecture Gate & Lenis `v1.3.30+` Engineering Manual

Deep single-source manual for choosing and implementing smooth scrolling cleanly without INP regressions, double-ticker jank, broken sticky sections, or library sprawl. Verified against `darkroomengineering/lenis` (`v1.3.30`) source & skill spec.

---

## 1. Mandatory 3-Tier Scroll Decision Gate (Never Stack Two Smoothers)

Choose **exactly one** scrolling architecture based on product kind — never default to JS smooth scrolling on every project, and **never mount Lenis and GSAP `ScrollSmoother` on the same scroller**.

| Tier | Architecture | Bundle / Thread | When to Use | When to Reject |
| :--- | :--- | :--- | :--- | :--- |
| **1 (Default)** | **Native Compositor Scroll + CSS Scroll-Driven Animations** (`animation-timeline: scroll()` / `view()`) + `IntersectionObserver` | `0 KB` JS · **Off main thread** (`0` INP tax) | SaaS web apps, dashboards, docs, stores, tables, mobile-first reading pages, any `design-taste-frontend` template page | Only when you need uniform custom desktop trackpad inertia, pinned WebGL scenes (`useFrame`), or complex scrubbed GSAP timelines |
| **2 (Creative & Agnostic)** | **Lenis `v1.3.30+`** (standalone or synced to **GSAP `ScrollTrigger`**, **Motion**, or **Three.js / R3F**) | `~4 KB` gzip · MIT · Native DOM container (`position: sticky` works) | Creative studios, sensory brand showcases, WebGL/R3F scrollytelling, horizontal/snap sections, Next.js App Router sites wanting zero `#smooth-wrapper` lock-in | High-frequency data apps, SaaS forms/tables, mobile-heavy reading pages (keep `syncTouch: false` so iOS/Android keep native touch momentum) |
| **3 (Full GSAP Lock)** | **GSAP `ScrollSmoother` + `ScrollTrigger`** (`gsap-plugins` SKILL.md) | Heavier GSAP runtime · Free via Webflow license | Sites already committed 100% to GSAP needing `#smooth-wrapper` + `#smooth-content` + `data-speed`/`data-lag` attributes | Next.js dynamic nested layouts where `#smooth-wrapper` blocks portals/sticky chrome, or non-GSAP Three.js/Motion stacks |

---

## 2. Lenis `v1.3.30+` Setup & Mandatory CSS Contract

Always load `lenis/dist/lenis.css` (leaving it out causes runaway height bugs, modal bleed-through, broken `autoToggle`, and wheel-swallowing iframes). Never set `scroll-behavior: smooth` on `html` when Lenis controls root scroll — keep `html { scroll-behavior: auto; }` so Lenis's internal `wrapper.scrollTo({ behavior: 'instant' })` does not fight browser CSS transitions.

### Required Stylesheet Behaviors (`import 'lenis/dist/lenis.css'`)
- Keeps `html.lenis, html.lenis body { height: auto; }` so document dimensions track real content.
- Clips root scrolling when stopped via `.lenis:not(.lenis-autoToggle).lenis-stopped { overflow: clip; }` (preserving `position: sticky` better than `overflow: hidden`).
- Contains scroll chaining inside nested opt-outs (`[data-lenis-prevent]`) and disables `.lenis.lenis-smooth iframe { pointer-events: none; }` during active smooth scroll so embedded maps/videos cannot steal wheel momentum.

### Vanilla JS (Standalone, Idle-Sleeping Loop)
```js
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const lenis = new Lenis({
  autoRaf: true,
  anchors: true,
  stopInertiaOnNavigate: true,
});

lenis.on('scroll', ({ scroll, velocity, direction, progress, isScrolling }) => {
  void scroll; void velocity; void direction; void progress; void isScrolling;
});
```

---

## 3. Single `rAF` Driver Invariant (Prevent Double-Tick Stutter)

**Exactly ONE system may call `lenis.raf(timeMs)`.** Remember: vanilla `new Lenis()` defaults `autoRaf: false`, while **`<ReactLenis>` and `<VueLenis>` default `autoRaf: true`** — always pass `options={{ autoRaf: false }}` whenever GSAP, Tempus, Motion, or R3F drives the loop!

| Page Stack | Exact Configuration | Critical Detail |
| :--- | :--- | :--- |
| **Vanilla / Standalone** | `new Lenis({ autoRaf: true })` | Built-in loop sleeps automatically at idle (`0fps` CPU) |
| **GSAP `ScrollTrigger`** | `autoRaf: false` + `gsap.ticker` | Multiply `time * 1000` (GSAP passes seconds, Lenis needs ms) and set `gsap.ticker.lagSmoothing(0)` |
| **WebGL / Three.js + DOM (Tempus)** | `autoRaf: false` + `Tempus` at **`order: -1`** | Lenis MUST update scroll **before** Three.js/GSAP draws, or WebGL trails the DOM by 1 full frame |
| **Motion (`motion/react` / `framer-motion`)** | `autoRaf: false` + `frame.update(fn, true)` | Pass `data.timestamp` directly into `lenis.raf(timestamp)` |
| **Own `rAF` Loop** | `autoRaf: false` + call `lenis.raf(time)` first | Never call both `autoRaf: true` and manual `lenis.raf()` |

### Canonical Vanilla + GSAP `ScrollTrigger` Wiring
```js
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({
  autoRaf: false,
  anchors: true,
  stopInertiaOnNavigate: true,
});

lenis.on('scroll', ScrollTrigger.update);

const tick = (time) => lenis.raf(time * 1000);
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);

export function teardownSmoothScroll() {
  gsap.ticker.remove(tick);
  lenis.destroy();
}
```

### Canonical Next.js App Router + React (`lenis/react`) + GSAP
```tsx
'use client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { type LenisRef, ReactLenis, useLenis } from 'lenis/react';
import { useEffect, useRef } from 'react';

gsap.registerPlugin(ScrollTrigger);

function ScrollTriggerSync() {
  useLenis(ScrollTrigger.update);
  return null;
}

export function SmoothScroll() {
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    const update = (time: number) => lenisRef.current?.lenis?.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(update); };
  }, []);

  return (
    <ReactLenis root options={{ autoRaf: false, anchors: true, stopInertiaOnNavigate: true }} ref={lenisRef}>
      <ScrollTriggerSync />
    </ReactLenis>
  );
}
```
- Mount `import 'lenis/dist/lenis.css'` and `<SmoothScroll />` once in root layout; avoid recreating the `options` object reference on every render unless memoized (`options` changes recreate the Lenis instance).

### Motion (`framer-motion` / `motion/react`) Sync
```tsx
import { ReactLenis, type LenisRef } from 'lenis/react';
import { cancelFrame, frame } from 'framer-motion';
import { useEffect, useRef } from 'react';

export function MotionSmoothScroll() {
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    const update = (data: { timestamp: number }) => {
      lenisRef.current?.lenis?.raf(data.timestamp);
    };
    frame.update(update, true);
    return () => cancelFrame(update);
  }, []);

  return <ReactLenis root options={{ autoRaf: false }} ref={lenisRef} />;
}
```

### Tempus + WebGL Zero-Lag Order (`order: -1`)
```tsx
import { type LenisRef, ReactLenis } from 'lenis/react';
import { useRef } from 'react';
import { useTempus } from 'tempus/react';

export function WebGLSmoothScroll() {
  const lenisRef = useRef<LenisRef>(null);
  useTempus(({ time }) => { lenisRef.current?.lenis?.raf(time); }, { order: -1 });
  return <ReactLenis root options={{ autoRaf: false }} ref={lenisRef} />;
}
```
- When pinning DOM + WebGL elements together, compute both positions from **`Math.round(lenis.scroll)`** in the same callback so they do not drift by `1px` on settle.

---

## 4. Production Constructor Defaults, A11y, Modals, Routing & Snap

### Performance & Accessibility Defaults (`v1.3.30` Verified)
- **`syncTouch: false` (Keep Default):** Let iOS/Android keep hardware touch inertia. Only enable `syncTouch: true` if building an infinite-scroll wheel (`infinite: true`) or frame-locked WebGL curtain requiring touch interpolation.
- **`respectReducedMotion: true` (Keep Default):** Automatically forces `lerp = 1` (1:1 instant scroll tracking) and makes `scrollTo()` / anchors instant while keeping `lenis.on('scroll')` active so WebGL/ScrollTrigger positions remain valid (`lenis.prefersReducedMotion`).
- **Keep `naiveDimensions: false`:** Only toggle if dynamically troubleshooting non-standard transforms.
- **Sticky Ancestors Rule:** Replace `overflow: hidden` / `overflow: auto` on any parent wrapping a `position: sticky` section with **`overflow: clip`**.

### Modals, Drawers & Nested Scroll Containers
- **Prefer `data-lenis-prevent` over `allowNestedScroll`:** `allowNestedScroll: true` walks DOM ancestors on every wheel event. For drawers, code blocks, dropdowns, and dialogs, annotate the scrollable region with `data-lenis-prevent` (or scoped `-wheel`, `-touch`, `-vertical`, `-horizontal`), or filter dynamically via `prevent: (node) => node.closest('[role="dialog"]') !== null`.
- Only use `allowNestedScroll: 'smooth'` (`v1.3.29+`) when smooth inertia inside nested sub-containers is explicitly wanted.
- **Modal Scroll Lock:** Either enable `autoToggle: true` (with `lenis.css` loaded — Safari > 17.3, Chrome > 116, Firefox > 128) when modals toggle `overflow: hidden` on `html`, OR explicitly call `lenis.stop()` on modal open and `lenis.start()` on close.

### Anchor Offsets & Programmatic Scroll
- Pass `anchors: true` so `<a href="#section">` works cleanly (without it, anchor jumps can halt or desync). Fixed sticky header clearance: set `scroll-padding-top` / `scroll-margin-top` in CSS **or** pass `anchors: { offset: -80 }` (negative value stops above the target).
- `lenis.scrollTo(target, { offset, duration, easing, lerp, immediate, lock, force, onComplete })`.

### SPA Route Transitions (`stopInertiaOnNavigate`, `reset()`, `lock()`)
- Internal `<a>` clicks: pass `stopInertiaOnNavigate: true`.
- Code navigations / `popstate` back-forward: call **`lenis.reset()`** immediately before (or in the same synchronous task after) the router changes scroll position so active inertia does not snap the new page back to the old Y offset.
- Animated route transitions: `lenis.lock()` → run exit animation & router commit → `lenis.reset()` → `window.scrollTo(0, 0)` → `lenis.unlock()`.

### Scroll Snapping (`lenis/snap`)
Native CSS `scroll-snap` conflicts with Lenis. Use `lenis/snap` instead:
```js
import Snap from 'lenis/snap';

const snap = new Snap(lenis, { type: 'proximity', distanceThreshold: '50%', debounce: 400 });
snap.addElements(document.querySelectorAll('.snap-section'), { align: 'start' });
```
- Use `type: 'lock', distanceThreshold: '100%', debounce: 0` strictly for full-viewport slideshow presentations — never on normal reading pages.

### Scroll Callback 60/120 FPS Hygiene
- **Zero layout reads inside `lenis.on('scroll')` / `useLenis`:** Measure rects on `ResizeObserver`, cache them, and derive positions mathematically from `lenis.scroll`.
- Animate GPU compositor `transform`/`opacity` only; write scoped updates only while the element is intersecting.
