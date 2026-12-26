# Commerce, Checkout Flows, Credit Cards, Slide-to-Confirm & Receipts

End-to-end production architecture for high-trust payment experiences: interactive 3D credit card forms, translucent payment selectors, accessible checkout carts, integer-cent order summaries, physics slide-to-confirm commits, perforated confirmation tickets, tactile thermal receipt printers, and structured post-purchase invoices.

---

## 1. Interactive 3D Credit Card Form

### 1.1 Card Preview Mechanics & Security Masking
- **True 3D CVV Flip:** Wrap front and back faces inside `.card { transform-style: preserve-3d; perspective: 1000px; transition: transform 0.8s; }` with `.card__front, .card__back { backface-visibility: hidden; }` and `.card__back, .card.flip { transform: rotateY(180deg); }`. Flip automatically when `focusedField === "cvv"` and return on blur.
- **Vertical Odometer 16-Slot Number Display:** Render 16 individual `.slot` containers (adding `margin-right: 10px` on `:nth-child(4n)` for 4-4-4-4 visual grouping). Each slot clips height to `33px` (`overflow: hidden`) containing a two-row `.digit` flex column (`#` placeholder above, live character below) that slides via `transform: translateY(-33px)` (`0.2s`) when filled.
- **Middle-Digit Privacy Mask (`maskMiddle = true`):** For indices `4..11` (digits 5 through 12), display `*` on the visual card preview while keeping digits `0..3` and `12..15` readable for instant user verification.
- **Gliding Focus Highlight Frame (`#highlight`):** Position an absolute white `1px` rounded reticle (`transition: 0.3s`) that smoothly morphs its `top`, `left`, `width`, and `height` onto the active region (`number`, `holder`, `expire`, `cvv`) and hides on blur.
- **Autofill & Mobile Keyboard Hygiene:**
  - Card number: `inputMode="numeric"`, `autoComplete="cc-number"`, strip non-digits clamped to 19, format display with `replace(/(\d{4})(?=\d)/g, "$1 ")`.
  - Holder: `autoComplete="cc-name"`, normalize `.toUpperCase()`.
  - Expiry: 12 padded months (`01`–`12`) + rolling 10-year array from `new Date().getFullYear()`.
  - CVV: `inputMode="numeric"`, `autoComplete="cc-csc"`, validate `/^\d{3,4}$/`, render `"*".repeat(cvv.length)` on the card back.
  - Set `noValidate` on `<form>`, expose `aria-invalid` per field, and gate submit visually & semantically (`disabled={!allValid}`, `aria-disabled={!allValid}`).

---

## 2. Payment Method Selector & Glass Checkout Card

- **Compact Payment Method Tabs:** Render payment methods (`Card`, `Digital Wallet`, `Express Pay`) in a balanced `grid-cols-3 gap-2` row of `h-12` tactile tiles highlighting the active selection with `border-primary bg-primary/10 text-primary` and explicit `role="radiogroup"` / `role="radio"` / `aria-checked`.
- **Frosted Card Restraint:** Keep card glass clean (`rounded-2xl border-border/50 bg-card/30 backdrop-blur-md`) with crisp leading field icons (`pl-10`, icon at `left-3 top-2.5 size-4 text-muted-foreground`), a single high-contrast primary CTA (`Pay $XX.XX`), and an understated lock-icon encryption note beneath.

---

## 3. Accessible Checkout Cart, Interactive Product Drawer & Order Summary

### 3.1 Full Checkout Cart (`CheckoutCart`)
- **Responsive Two-Column Split:** `grid gap-4 lg:grid-cols-[minmax(0,1fr)_290px]` — cart items + delivery radiogroup on the left, sticky `lg:sticky lg:top-4` Order Summary `<aside>` on the right.
- **Quantity Stepper Contract:** Clamped `[1..9]`, explicit `aria-label="Decrease quantity of ${name}"` / `"Increase quantity of ${name}"`, and `<span className="min-w-6 text-center tabular-nums" aria-live="polite">{qty}</span>` so assistive tech announces updated quantities immediately.
- **Keyboard Roving-Tabindex Delivery Radiogroup:**
  - Container: `role="radiogroup" aria-label="Delivery method"`.
  - Options: `role="radio"`, `aria-checked={selected}`, `tabIndex={selected ? 0 : -1}`, with `ArrowLeft/Up` and `ArrowRight/Down` cycling modulo `options.length` and moving DOM focus via a `Map<id, HTMLButtonElement>` ref.
- **Post-Order Focus Management:** On stage transition `idle -> processing -> complete`, move focus programmatically to the confirmation panel (`ref={confirmRef} tabIndex={-1}`) and announce `<p className="sr-only" role="status">Order {id} confirmed for {total}.</p>`.
- **Empty Cart Recovery:** Replace the list cleanly with an icon, `"Your cart is empty"`, and a one-click restore/browse CTA — never leave an empty broken border box.

### 3.2 Interactive Split Catalog + Animated Cart (`popLayout`)
- Wrap live cart items inside `<AnimatePresence initial={false} mode="popLayout">` with `layout` + `{ opacity: 0, scale: 0.96 }` enter/exit transitions (`0.2s`) so adding, incrementing, and removing items smoothly compresses remaining rows without abrupt vertical jumps.
- Animate the cart total with a tabular numeric transition whenever subtotal changes.

### 3.3 Integer-Cent Order Summary (`CheckoutSummary`)
- **Zero Floating-Point Drift:** Store and sum all monetary values in integer minor units (cents/pence) and format strictly via `new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minorUnits / 100)` with `tabular-nums`.
- **Semantic Definition List (`<dl>` / `<dt>` / `<dd>`):**
  - Each line item uses `flex items-baseline gap-3` with `min-w-0 flex-1` label + optional sub-note and `shrink-0 tabular-nums` right-aligned value.
  - Discounts (`amount < 0` or `discount: true`) highlight in semantic positive/green foreground text.
  - **Pending / Address-Dependent Lines (`amount: null`):** Display `"calculated at next step"` in muted text, append a muted `+` suffix next to the provisional total, and render a concise disclaimer note beneath (`"Final total confirmed once delivery details are entered."`).

---

## 4. Physics Slide-to-Confirm Commit Rail

Use a horizontal slide-to-confirm rail for high-stakes financial actions (transfers, one-click checkout, destructive confirmations) where accidental clicks are costly:

### 4.1 Interaction Physics & Accessibility Contract
1. **Dual Commit Trigger (Position OR Velocity Flick):**
   - Commit on `pointerup` if normalized travel `progress = x / maxX >= 0.78` **OR** flick velocity exceeds threshold (`velocity > 420 && progress > 0.35`).
   - Otherwise spring smoothly back to `x = 0` carrying release velocity.
2. **Silent Click-Nudge Affordance:**
   - If a pointer user clicks the handle without dragging (`!moved` and `e.detail > 0`), animate a quick `28px` right nudge (`duration: 0.18s`) and spring back to `0` — teaching the swipe gesture visually without nagging tooltips.
3. **First-Class Keyboard Commit (`e.detail === 0`):**
   - Give the handle button `aria-label="${label}. Press Enter to confirm."`. When activated via keyboard (`e.detail === 0`), skip drag and transition directly to `"confirming"` → `"done"`, announcing state transitions via `<span aria-live="polite" className="sr-only">`.
4. **Clip-Path Synced Contrast Reveal:**
   - Bind the filled progress overlay (`bg-zinc-900` → `bg-emerald-600` on `"done"`) to `clipPath` driven directly by the handle's `MotionValue` `x`, morphing centered label text (`"Slide to confirm"` → `"Confirming…"` → `"Confirmed"`) via `AnimatePresence mode="popLayout"`.
5. **Zero-Idle Spinner Hygiene:** Keep the confirmation spinner paused via `[animation-play-state:paused]` when hidden (`phase !== "confirming"`) so idle buttons consume zero compositor cycles.

---

## 5. Purchase Confirmations, Perforated Tickets & Tactile Thermal Receipts

### 5.1 Perforated Ticket Confirmation Card
- **Physical Ticket Silhouette:** Place matching circular notches (`absolute -left-4` and `-right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background`) over a dashed perforation divider (`border-t-2 border-dashed border-border`).
- **Deterministic Inline SVG Barcode:** Hash the ticket ID string into a seeded PRNG to generate 60 crisp `<rect>` bars (`width: 1.5 | 2.5`, `gap: 1.5`, `fill="currentColor"`) with `aria-label="Barcode for value ..."` and spaced monospace digits beneath (`tracking-[0.3em]`).
- **Celebration Discipline:** Gate confetti bursts on `!prefersReducedMotion`, mount for a bounded window (`100ms..6000ms`), and always unmount cleanly on timer cleanup (`pointer-events-none aria-hidden="true"`).

### 5.2 Tactile Thermal Receipt Printer (Drag-to-Tear Physics)
- **Hardware-to-Paper State Machine:** `idle -> printing -> printed -> torn -> leaving -> idle`.
- **Chassis & Slot Masking:**
  - Deep emerald metallic housing (`linear-gradient(180deg, #2f6b52, #1d4a38 46%, #143427)`), recessed dark LCD (`#0c1712`) displaying `tabular-nums` total + pulsing amber/green `role="status"` LED, and an accessible `role="radiogroup"` tip selector (`None`, `10%`, `15%`, `20%`) locked once printing begins.
  - Paper exits through a dark slot clipped by `clipPath: "inset(0 -80px -260px -80px)"` with a soft downward slot-shadow gradient (`rgba(40,32,16,0.42) -> transparent`) that vanishes the instant the receipt tears free.
  - Micro-jitter chassis during printing (`y: [0, 0.7, 0, 0.5, 0]`, `0.22s linear`, disabled under `prefers-reduced-motion`).
- **Serrated Zigzag Paper Edge & Tear Physics:**
  - Apply repeating SVG triangle CSS masks (`mask: top/9px 51% repeat-x, bottom/9px 51% repeat-x`) to the torn receipt AND leave a tiny `8px` serrated paper stub visible inside the printer slot once torn!
  - Dragging downward past the tear threshold snaps `free = true` with a crisp tension release spring (`{ type: "spring", duration: 0.32, bounce: 0.2 }`) and flings the torn paper using release pointer velocity `(vx, vy)`. If released before tearing, springs back smoothly (`{ type: "spring", duration: 0.4, bounce: 0.3 }`).

### 5.3 Structured Post-Purchase Invoice & Pricing Comparison
- **Structured Digital Invoice (`Receipt04`):** Pair an itemized product list + financial breakdown (Subtotal, Shipping, Discount pill badge in tinted accent, Estimated Tax, bold Total) alongside a right-rail `lg:w-80` column housing the masked Payment Method card (`Visa · •••• 4242`), billing address, and quick-action links (`Download PDF`, `Track Order`, `Contact Support`) plus an email-tracking footer.
- **Pricing Section Tiers:** Highlight the recommended tier (`popular: true`) with primary CTA vs `outline` on sibling tiers, large baseline-aligned price + frequency (`text-3xl lg:text-5xl font-bold tabular-nums`), checkmarked feature lists, and explicit `aria-label="Get started with ${plan.name} plan"`.
