# Steppers, Error Steps, Progressive Loaders, Live Notifications & Social Cards

Production interaction architectures for 3D perspective flux loaders, tactile error-aware steppers, real-time live notification feeds, rich social cards, and core app primitives (AI model flywheel, calendar, 3D wheel date picker, compound empty states, liquid confirmation modals, debounced search, tabs, accordions, and profile cards).

---

## 1. Progressive Flux Loader (`ProgressiveFluxLoader` + `FluxLabel`)

Upgrade generic spinning circles on multi-stage async jobs (`uploading -> processing -> finalizing -> complete`) into a fluid, accessible, reduced-motion-safe phase loader:

### 1.1 3D Perspective Phase Morph & Staggered Character Entrance
- Wrap the animated phase headline in a fixed-height `h-16` container with `perspective: "1000px"` (omitted when `prefers-reduced-motion: reduce`).
- Use `<AnimatePresence mode="wait">` keyed by current phase label:
  - Enter: `initial={{ opacity: 0, z: -380, scale: 0.65, filter: "blur(14px)" }}` → `animate={{ opacity: [0, 1, 1, 1], z: [-380, 60, -8, 0], scale: [0.65, 1.08, 0.985, 1], filter: ["blur(14px)", "blur(0px)", "blur(0px)", "blur(0px)"] }}` (`duration: 0.9, ease: [0.22, 1, 0.36, 1]`).
  - Exit: `exit={{ opacity: 0, z: 220, scale: 1.35, filter: "blur(10px)" }}` (`duration: 0.45, ease: [0.7, 0, 0.84, 0]`).
  - Per-character lift: split label characters (preserving spaces as `\u00A0`), each rising from `{ opacity: 0, y: 12, filter: "blur(8px)" }` with `delay: 0.18 + idx * 0.035`.
  - Under `prefers-reduced-motion: reduce`: swap text instantly with zero 3D transform or blur.

### 1.2 Tactile Pill Track, OKLAB Mix Gradient & Screen-Blended Specular Sweep
- **Recessed Track:** `h-5 rounded-full bg-muted shadow-[inset_0_2px_3px_rgba(0,0,0,0.09),inset_0_-1px_2px_rgba(255,255,255,0.7)]` (dark: `rgba(0,0,0,0.45)` / `rgba(255,255,255,0.05)`).
- **OKLAB Midpoint Gradient:** Compute midpoint dynamically via `color-mix(in oklab, var(--flux-from, #1d6ffb), var(--flux-to, #74e1ff))` so custom brand colors never produce muddy grey mid-stops.
- **Specular Highlight Sweep:** Child span `w-1/2` with `mixBlendMode: "screen"` translating `x: ["-110%", "210%"]` over `1.6s linear` (removed entirely when `reduced === true`).
- **Accessible Progress Contract:** `role="progressbar"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow={rounded}`, `aria-valuetext={`${rounded}% – ${phaseLabel}`}`, and `aria-hidden="true"` on the decorative character-split label so screen readers never read letters individually.

---

## 2. Error-Aware Steps & Semantic Vertical Stepper

### 2.1 Tactile Sliding-Thumb Steps With Explicit Error State (`Steps`)
- **Four Canonical Step States (`data-status`):** `"complete" | "current" | "upcoming" | "error"`.
  - `complete`: SVG checkmark revealed via `@keyframes may-step-check { to { stroke-dashoffset: 0; } }`.
  - `error`: Exclamation alert glyph in semantic danger/red (`--color-destructive`), explicit recovery hint description (`"Verification failed. Tap to retry."`), clickable so the user can retry immediately.
  - `current`: Marked with `aria-current="step"`.
  - `upcoming`: Disabled when `clickable` (`disabled={!clickable || status === "upcoming"}`).
- **Rubber-Band Sliding Thumb (`useSlidingThumb`):**
  - Hyperbolic rubber-band clamping past track edges: `rubber(d, max = 56) = Math.sign(d) * (Math.abs(d) * max) / (Math.abs(d) + max)`.
  - Full RTL awareness (`getComputedStyle(el).direction === "rtl"`) mirroring `x` geometry and `transformOrigin` (`"100% 50%"` in RTL vs `"0 50%"` in LTR).
  - Manage window `pointermove`/`pointerup`/`pointercancel`/`lostpointercapture` listeners via a single `AbortController` cleaned up on release or unmount.
  - Enforce `90ms` minimum press visibility (`usePressFeedback`) so rapid finger taps still register tactile confirmation.
  - Pair with a 28-stop CSS `linear()` spring (`--spring-bouncy`) and `useSyncExternalStore` reduced-motion listener.

### 2.2 Semantic Vertical Stepper (`Stepper`)
- Wrap inside `<nav aria-label={label}>` + `<ol>` with a continuous CSS-variable progress rail (`--n: steps.length`, `--fill: current / (n - 1)`).
- **Rich Screen-Reader Status Parity:** Render a single clean `sr-only` sentence per step (`Step 3 of 5: Paper and ink, current, needs attention: The paper order was returned.`) and set `aria-hidden="true"` on duplicate visual text pieces so assistive technologies read each step fluently without stuttering.
- Render completed steps as `<button type="button" onClick={() => onStep(i)}>` for effortless backward navigation, and non-clickable current/upcoming steps as `<span>`.

---

## 3. Live Notification Feed (`LiveNotificationFeed`)

### 3.1 Smart Pause, Scroll-Fade Mask & Eight Live Card Archetypes
- **Hover + Keyboard Focus Auto-Pause:** Pause incoming stream whenever hovered OR when any descendant holds focus (`onPointerLeave` checks `el.contains(document.activeElement)`; `onBlur` checks `el.matches(":hover")`). Users never lose a button mid-click!
- **Scroll-Fade Mask:** Apply `maskImage: "linear-gradient(to bottom, black calc(100% - 28px), transparent)"` and `overscroll-contain` to the scrollable `role="list"` feed so overflowing cards feather softly at the bottom edge.
- **Pendulum Bell & Unread Badge:** Anchor bell SVG at `transformOrigin: "50% 12%"` for subtle arrival swing; hide unread count smoothly via `opacity-0` when `0` (`tabular-nums`), flanked by `"Read all"` and `"Clear"` controls (`disabled` when empty).
- **Click-to-Replay & Staged Dismissal:** Clicking a card marks it read and increments a `play` counter to replay its domain micro-animation; dismissing sets `leaving: true` before pruning after transition duration (`0ms` under reduced motion).
- **8 High-Craft Domain Notification Archetypes:**
  1. **Payment:** Currency amount badge + sender confirmation (`emerald` accent).
  2. **Calendar:** Date/time + attendee avatars + inline `Accept` / `Decline` action buttons transitioning cleanly to `"Accepted"` / `"Declined"`.
  3. **Fitness:** Progress ring (`value / goal`) + streak counter.
  4. **Delivery:** 4-stage horizontal parcel tracker (`Packed -> Shipped -> On the way -> Delivered`).
  5. **Message:** Compact sender bubble with quoted preview text.
  6. **OTP / Auth Code:** Monospace 6-digit code with expiry countdown & copy guard (`"Never share it"`).
  7. **Ride / Dispatch:** Live ETA minutes + vehicle description + license plate chip.
  8. **Flight / Gate Change:** Strikethrough previous gate (`B12`) → highlighted new gate (`C4`) + route code (`ICN → NRT`).
- **Actionable Empty State & Live Region:** When cleared, center `"You're all caught up"` inside the feed height (`pointer-events-none`) and emit concise announcements in `<p aria-live="polite" className="sr-only">`.

---

## 4. Rich Social Card & Core Interactive App Primitives

### 4.1 Social Post Card (`SocialCard`)
- Clean `rounded-3xl border shadow-xl` surface with:
  - Author bar (`w-10 h-10 rounded-full ring-2`, name, `@handle · timeAgo`, overflow menu button).
  - Body text + optional nested link preview card (`rounded-2xl border bg-muted/50` with icon badge, title, description).
  - Engagement bar with optimistic state toggles: Heart (`text-rose-600`, `fill-current scale-110` when liked), Comment (`hover:text-blue-500`), Share (`hover:text-green-500`), and Bookmark (`text-yellow-500 bg-yellow-500/10`, `fill-current scale-110`).

### 4.2 Essential Interactive App Primitives (REA-Verified Patterns)
- **AI Model Flywheel & Prompt Composer (`AIFlywheel`):** Rotational inertia model selector (`stiffness: 9, damping: 0.8`) synchronized with a clean `focus-within:ring-2` prompt bar whose `aria-label` and `placeholder` dynamically mirror the selected model (`"Message ${model.label}"`).
- **Multi-View Calendar (`Calendar`):** Seamless `days -> months -> years` drill-down grid (`grid-cols-3` for 12-month/12-year pickers), `tabular-nums`, active solid primary pill, and delayed hover tooltip (`delay-300` on hover, instant `!opacity-0 !duration-0` on active press so tooltips never linger after clicking!).
- **3D Drum Date Wheel Picker (`DateWheelPicker`):** 3 synchronized `perspective: 1000px` spinbutton wheels (`day`, `month`, `year`) with `{ type: "spring", stiffness: 300, damping: 30 }`, automatic month-length day clamping, and full `aria-valuenow`/`aria-valuemin`/`aria-valuemax`/`aria-valuetext`.
- **Compound Empty State (`Empty` / `EmptyHeader` / `EmptyMedia` / `EmptyTitle` / `EmptyDescription` / `EmptyContent`):** Reusable zero-state grammar supporting grayscale avatar or subtle icon media, balanced `max-w-sm text-balance` guidance copy, and a single crisp recovery CTA.
- **Liquid Confirmation Modal (`Modal` + `InviteModal`):** Role radio pill switcher (`role="radio"`, `aria-checked`, roving `tabIndex`, sliding card pill `duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]`), `aria-modal="true"`, `aria-labelledby`, and tactile liquid fill/check feedback on submit.
- **Debounced Global Search (`SearchWithLoader`):** Leading icon swaps cleanly between magnifier and `animate-spin` loader while debounced search is in flight (`type="search"`, `aria-live` results summary, trailing shortcut/clear affordance).
- **Accessible Tabs & Rotate-45 Accordion:** `role="tablist"` / `aria-orientation` / `aria-controls` for Tabs; `[&[data-state=open]>svg]:rotate-45` smooth `+` → `×` icon morph for single/collapsible Accordions.
- **Structured Profile Card (`ProfileCard`):** Banner cover + overlapping Avatar + name/role/bio + 3-column `tabular-nums` stats strip + balanced dual pill CTAs (`Message` outline + `Follow` solid accent).
