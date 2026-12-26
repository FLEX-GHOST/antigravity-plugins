# Forms, Real-Time Validation, Password Strength, Accessible Radios & Semantic Alerts

Production engineering architecture for frictionless, WCAG 2.2 AA/AAA form controls: debounced password strength meters, zero-shift input feedback, CSS `:has()` self-aligning alerts, accessible radio groups with error binding, auth split screens, multi-step onboarding, grouped selects, and stacked variable-driven toasts.

---

## 1. Real-Time Password Strength Meter (`PasswordStrength`)

### 1.1 Anti-Guessable Scoring & Debounced Screen-Reader Announcements
Simple regex counters falsely label `"Password123!"` or `"111111Aa!"` as strong. Enforce a guessability cap alongside rule checks:
```ts
const COMMON_PASSWORDS = /^(?:password|passw0rd|qwerty|letmein|welcome|admin|iloveyou|monkey|dragon|abc123|111111|123123|123456)/i;
const FOUR_REPEAT = /(.)\1{3,}/;
const SEQUENTIAL = /(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|defg|qwer|wert|erty|asdf)/i;
const HAS_SYMBOL = /[!-/:-@[-`{-~]/;

export const DEFAULT_RULES = [
  { id: "length", label: "12 characters or more", test: (v: string) => v.length >= 12 },
  { id: "case",   label: "Upper and lower case",  test: (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { id: "digit",  label: "A number",              test: (v: string) => /\d/.test(v) },
  { id: "symbol", label: "A symbol",              test: (v: string) => HAS_SYMBOL.test(v) },
];
```
- **Guessability Cap:** If `v.length > 0` and any of `COMMON_PASSWORDS`, `FOUR_REPEAT`, or `SEQUENTIAL` matches, force `score = 1` (`"Weak"`) and display the muted amber `"Commonly guessed"` pill — even if length/case/digit rules are satisfied.
- **Debounced `aria-live="polite"` (`700ms`):** Never update the live region on every keystroke; debounce announcements by `700ms` so screen-reader users hear one crisp summary (`"Password strength fair. Still needed: 12 characters or more, a symbol."`) once they pause typing.
- **Semantic Meter (`role="meter"`):**
  - Bind `role="meter"`, `aria-label="Password strength"`, `aria-valuemin={0}`, `aria-valuemax={rules.length}`, `aria-valuenow={score}`, and `aria-valuetext={label}`.
  - Animate each segment's fill strictly via compositor `scaleX: idx < score ? 1 : 0` (`origin-left`) with staggered delay `idx * 0.03s` and crisp spring `{ type: "spring", stiffness: 520, damping: 34, mass: 0.45 }` (`duration: 0` when `prefers-reduced-motion`).
- **Zero-Shift Stacked Label Cross-Fade:** Render all strength labels (`Empty`, `Weak`, `Fair`, `Good`, `Strong`) inside `inline-grid` with `col-start-1 row-start-1` so opacity cross-fades never shift neighboring controls horizontally.
- **Tactile Input Tokens:** Use `autoComplete="new-password"`, `spellCheck={false}`, soft recessed light surface (`bg-stone-100/70 shadow-[inset_0_1px_2px_rgba(28,25,23,0.07)]`) elevating to pure crisp focus (`focus:bg-white focus:border-[#4568FF] focus:shadow-none`, dark `dark:bg-[#1D1D1A] dark:focus:bg-[#252522] dark:focus:border-[#93B0FF]`).

---

## 2. Zero-Layout-Shift Input With Feedback (`InputWithFeedback`)

When inline validation messages appear or swap with helper text, naive conditional rendering shifts every form field below downward (`CLS > 0`). Prevent layout jump completely:
- Reserve deterministic space beneath each field (either `pb-6` + `absolute -bottom-6 text-xs` or a fixed `min-h-5` feedback slot beneath the input).
- Switch input border & focus ring synchronously on error: `isError && "border-destructive focus-visible:ring-destructive"`.
- Bind `aria-invalid={isError || undefined}` and `aria-describedby` to the feedback element ID, placing `role="alert"` strictly on the error `<p>` (never on idle helper text).
- Keep disabled state unambiguous (`disabled:cursor-not-allowed disabled:opacity-50`) without hiding the explanatory helper text underneath.

---

## 3. CSS `:has()` Self-Aligning Semantic Alert (`Alert`)

Eliminate wrapper hacks and JavaScript layout checks for alerts with optional icons, titles, descriptions, and action buttons using modern CSS `:has()` grid choreography:

```tsx
const alertVariants = cva(
  [
    "relative w-full grid items-center gap-y-0.5 rounded-lg border px-3 py-2.5 text-sm",
    "grid-cols-[0_1fr] has-[>svg]:grid-cols-[calc(var(--spacing)*3)_1fr] has-[>svg]:gap-x-2.5",
    "[&>svg:not([class*=size-])]:size-4",
    "has-[>[data-slot=alert-title]+[data-slot=alert-description]]:items-start",
    "has-[>[data-slot=alert-title]+[data-slot=alert-description]]:[&_svg]:translate-y-0.5",
    "has-[>[data-slot=alert-title]+[data-slot=alert-description]]:[&_[data-slot=alert-action]]:sm:row-end-3",
  ],
  {
    variants: {
      variant: {
        default:     "bg-card text-card-foreground",
        destructive: "border-destructive/30 bg-destructive/4 [&>svg]:text-destructive",
        info:        "border-info/30 bg-info/4 [&>svg]:text-info",
        success:     "border-success/30 bg-success/4 [&>svg]:text-success",
        warning:     "border-warning/30 bg-warning/4 [&>svg]:text-warning",
        invert:      "border-invert bg-invert text-invert-foreground [&_[data-slot=alert-description]]:text-invert-foreground/70",
      },
    },
    defaultVariants: { variant: "default" },
  }
);
```
- **Why This Pattern Excels:**
  1. Single-line alert (icon + title only) centers the icon vertically (`items-center`).
  2. Multi-line alert (title + description + bulleted checklist) automatically switches to `items-start` and optically nudges the icon down `translate-y-0.5` to align with cap-height of the title!
  3. Subtle tinted surface (`bg-<tone>/4` + `border-<tone>/30`) keeps body text contrast rock-solid in both light and dark modes while the icon carries the vibrant semantic hue.
  4. Always include `role="alert"` on urgent destructive/validation alerts and `data-slot="alert-title"` / `data-slot="alert-description"` in `col-start-2`.

---

## 4. WCAG 2.2 Accessible Radio Group With Error (`Radio`)

```tsx
function combineAriaDescribedBy(...ids: Array<string | undefined>): string | undefined {
  const valid = ids.filter(Boolean);
  return valid.length > 0 ? valid.join(" ") : undefined;
}
```
- **Exact Accessibility Wiring:**
  1. Generate stable unique IDs with `useId()`: `labelId = "radio-label-" + id`, `errorId = error ? "radio-" + id + "-error" : undefined`, `helperId = helperText ? "radio-" + id + "-helper" : undefined`.
  2. Merge caller-supplied `aria-describedby` with `errorId` and `helperId` via `combineAriaDescribedBy`.
  3. Set `role="radiogroup"`, `aria-labelledby={label ? labelId : undefined}`, `aria-describedby={describedBy}`, and `aria-invalid={error ? true : undefined}` on the group container.
  4. Mark visual required asterisks with `aria-hidden="true"` so screen readers announce the native `required` property rather than reading `"star"`.
  5. Forward `ref` to the first `<input type="radio">` (`ref={idx === 0 ? forwardedRef : undefined}`) so form validation error-focus libraries jump straight into the group.
  6. Conditionally replace muted helper text (`helperText && !error`) with `<span id={errorId} role="alert">{error}</span>` when an error is active.

---

## 5. Auth Split Screen, Multi-Step Onboarding, Grouped Select & Stacked Toasts

### 5.1 Split-Screen Auth (`SignInPage`)
- `h-[100dvh] flex flex-col md:flex-row`: Left column centers a `max-w-md` form (`Email`, `Password` with show/hide eye toggle button `type="button"`, `Keep me signed in` + `Reset password`, full-width primary submit, subtle `Or continue with` divider, OAuth CTA); right column (`hidden md:block flex-1 p-4`) renders a rounded `rounded-3xl` editorial visual frame with 1–3 progressively revealed testimonial cards (`xl:flex`, `2xl:flex`) rather than cluttering mobile viewports.

### 5.2 Multi-Step Onboarding Stepper (`OnboardingStepper`)
- Compose focused single-concern steps (`Account -> Workspace -> Team Invites -> Complete`) with optional `"Skip"` on non-blocking invite steps, `whileTap={{ scale: 0.96 }}` submit button with arrow micro-nudge (`group-hover:translate-x-0.5`), and snappy springs (`stiffness: 400, damping: 30` for panel slide, `stiffness: 500, damping: 24` for step completion badges).

### 5.3 Grouped Filter Select (`CategoryFilter`)
- Width-locked popover (`min-w-(--reference-width) max-h-60 overflow-auto`), uppercase muted category section headers (`Technology`, `Design`, `Business`), `data-highlighted` keyboard focus highlight, right-aligned checkmark on `data-[state=checked]`, explicit `"Clear"` button, and full combobox/listbox ARIA wiring (`aria-controls`, `aria-expanded`, `aria-haspopup`, `aria-selected`).

### 5.4 CSS-Variable Stacked Toasts (`ToastTypes`)
- Drive toast stacking geometry purely through CSS custom properties (`h-(--height) opacity-(--opacity) translate-x-(--x) translate-y-(--y) scale-(--scale) z-(--z-index) will-change-transform`) with `duration-300`, semantic icon+color maps (`info`, `success`, `warning`, `error`, `loading`), dismiss button, and proper `aria-live` politeness per severity.
