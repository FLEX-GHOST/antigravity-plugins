---
name: motion-craft
description: Unified web motion, choreography, physics gestures, 60/120fps composite-only animation performance, and motion critique/audit suite grounded in Emil Kowalski design engineering. Use for building, choreographing, reviewing, or optimizing UI animations and drag/sheet gestures.
version: 4.0.0
license: MIT
---
# Motion Craft Hub (`v4.0.0`)

Single zero-shadowing motion hub consolidating animation authoring, multi-element choreography, interruptible gestures, 60/120fps frame budgeting, vocabulary, and senior audits via progressive disclosure.

## Load On Demand

| Task | Reference |
| :--- | :--- |
| Decide whether to animate, curves, enter/exit | [`references/animate/GUIDE.md`](references/animate/GUIDE.md) & [`RECIPES.md`](references/animate/RECIPES.md) |
| Staggers, hero entrances, view swaps | [`references/choreograph/GUIDE.md`](references/choreograph/GUIDE.md) & [`RECIPES.md`](references/choreograph/RECIPES.md) |
| 1:1 drag, swipe, fling, snap sheets, rubber-band | [`references/gestures/GUIDE.md`](references/gestures/GUIDE.md) |
| 60/120fps composite-only & GPU layer budgeting | [`references/animation-performance/GUIDE.md`](references/animation-performance/GUIDE.md) |
| Translate vague motion words to exact terms | [`references/animation-vocabulary/GUIDE.md`](references/animation-vocabulary/GUIDE.md) |
| Strict craft critique of animation code | [`references/review-animations/GUIDE.md`](references/review-animations/GUIDE.md) & [`STANDARDS.md`](references/review-animations/STANDARDS.md) |
| Full codebase motion audit & roadmap | [`references/improve-animations/GUIDE.md`](references/improve-animations/GUIDE.md) & [`AUDIT.md`](references/improve-animations/AUDIT.md) |
| Spot static UI moments worth animating | [`references/find-animation-opportunities/GUIDE.md`](references/find-animation-opportunities/GUIDE.md) |

## Non-Negotiable Motion Guardrails
- Animate compositor properties (`transform`, `opacity`, `clip-path`) only; never animate layout geometry or `box-shadow`.
- Keep interactive UI responses snappy (`140–280ms`, `cubic-bezier(0.22, 1, 0.36, 1)` or interruptible springs); zero motion on multi-user live table updates.
- Always honor `@media (prefers-reduced-motion: reduce)`.
