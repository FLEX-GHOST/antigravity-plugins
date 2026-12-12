---
name: gsap-suite
description: Unified GSAP 3.13+ (all Club plugins 100% free commercially: SplitText, MorphSVG, DrawSVG, Flip, ScrollSmoother, Draggable, Inertia), React useGSAP cleanup, ScrollTrigger, and the 3-tier Smooth Scroll Gate with Lenis v1.3.30+.
version: 4.0.0
license: MIT
---
# GSAP 3.13+ & Lenis Smooth Scroll Hub (`v4.0.0`)

Progressive-disclosure hub for GSAP core, React integration, free commercial Club plugins, ScrollTrigger, and the 3-tier scroll architecture gate.

## Load On Demand

| Task | Reference |
| :--- | :--- |
| Core tweens, timelines, easing, `matchMedia()` | [`references/gsap-core/GUIDE.md`](references/gsap-core/GUIDE.md) |
| React / Next.js `useGSAP`, refs, unmount cleanup | [`references/gsap-react/GUIDE.md`](references/gsap-react/GUIDE.md) |
| ScrollTrigger pinning, scrub, batch reveals | [`references/gsap-scrolltrigger/GUIDE.md`](references/gsap-scrolltrigger/GUIDE.md) |
| **3-Tier Scroll Gate & Lenis v1.3.30+ Manual** | [`references/gsap-scrolltrigger/references/smooth-scroll-and-lenis.md`](references/gsap-scrolltrigger/references/smooth-scroll-and-lenis.md) |
| Free Club Plugins (`SplitText`, `MorphSVG`, `DrawSVG`, `Flip`, `ScrollSmoother`) | [`references/gsap-plugins/GUIDE.md`](references/gsap-plugins/GUIDE.md) |

## Guardrails
- Default to Native Compositor Scroll + CSS `scroll()`/`view()` for apps, dashboards, and docs; reserve Lenis or `ScrollSmoother` strictly for creative/WebGL showcases and never mount both.
- Under React, wrap all GSAP instances inside `useGSAP()` or `gsap.context()` so unmount reverts cleanly.
