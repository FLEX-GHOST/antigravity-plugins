# Unslop Directive (`v1.0.0` — CC BY 4.0 by Damir Sokolovsky `@heydamir`)

> **Scope Guard:** This directive applies whenever the user invokes `/unslop`, asks to unslop or redline-review an AI-generated/vibecoded UI screen, captures a live page with `scripts/snapshot.mjs`, or creates a morphing unslop story video with `scripts/story.mjs`. Do not override unrelated non-UI tasks or SAQL C++17-only constraints.

## 1. Skill Routing

| Workflow | Load Skill | Key Assets |
| :--- | :--- | :--- |
| **UI Redline Audit, 9-Pass Redesign & Story Video** | `unslop` | `references/{signs,tokens,visuals,effects,refs,rtl,cjk}.md`, `references/refs/*.webp`, `scripts/{snapshot,story,story-path,story-letters}.mjs`, `examples/{dashboard,hero,store}.html` |

## 2. Non-Negotiable Unslop Invariants

1. **Audit & Direction Checkpoint Before Editing:** Always inspect the target screen first, audit against `references/signs.md` (reading `references/rtl.md` or `references/cjk.md` first when applicable), judge severity honestly (`Heavy slop` / `Light slop` / `No slop`), and present the 5-line **Direction** (`Product`, `Character`, `World`, `Moments`, `Signature`) for user confirmation before modifying code — unless the user explicitly instructed to execute immediately without pausing. Never redesign an already-good screen just to make it different.
2. **Strict 9-Pass Redline Sequence:** Execute passes in order — **1. Spacing** (4px scale, uniform list/card rhythm) → **2. Color** (one world-tinted neutral ramp, 3 text roles, 1 accent, zero hue gradients/glows/blobs) → **3. Icons** (single line icon set, 16–18px 1.5 stroke, zero emoji chrome) → **4. Copy** (specific, zero hype/exclamation/greeting headlines, zero invented proof/testimonials) → **5. Type** (400–600 weights, sentence case, `tabular-nums`, zero negative tracking on small text) → **6. Layout** → **7. Details** (nested radius `inner = outer - padding >= 4`, chart hierarchy) → **8. Visuals** (product-specific moment; ask before any paid image generation) → **9. Motion** (single `cubic-bezier(0.22, 1, 0.36, 1)`, composite-only properties, zero `transition-all` or decorative loops).
3. **RTL & CJK Precedence:** On Arabic, Persian, Urdu, or Hebrew interfaces, `references/rtl.md` takes precedence (`dir="rtl"` + `lang`, CSS logical properties, zero `letter-spacing` on Arabic, zero faux italics, `<bdi dir="ltr">` for signed deltas, single digit system, verified verbatim scripture). On Korean, Japanese, or Chinese interfaces, `references/cjk.md` takes precedence.
4. **Truthful Before-State & Story Video Rules:** Only generate `unslop-story/story.html` / `.mp4` when requested. Keep Step 0 faithful to the real original (never fabricate an exaggerated "before" unless asked), limit text `.swap` elements to `<= 8`, use explicit pill radii (`height/2`, not `9999px`) so corners tween smoothly, and preserve the CC BY 4.0 `unslop by @heydamir` attribution.
5. **Tooling Honesty (`snapshot.mjs` / `story.mjs`):** Only run Playwright/Chromium or `ffmpeg` when snapshotting a live URL or rendering a story video. If Playwright/Chromium or `ffmpeg` is unavailable in the environment, report the exact missing dependency and install command cleanly instead of claiming a render succeeded.
