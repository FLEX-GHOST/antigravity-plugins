# Single-Owner Navigation Chrome, Zero Control Duplication & Apple iOS 26/27 Back Button Standard

Authoritative governance manual eliminating duplicated UI chrome ("doubled buttons", doubled headers, redundant local refresh controls, and competing back buttons) across shell + sub-view architectures, paired with the official Apple iOS 26 / iOS 27 icon-only circular navigation bar Back button standard.

---

## 1. The Single-Owner Chrome Matrix (Shell vs. Page Body)

Every navigation control and global action MUST have **exactly ONE canonical owner** on screen at any given time (NN/g Usability Heuristic #4, WCAG 2.2 SC 3.2.3 & 3.2.4, Elastic `AppHeader` Governance, Tilo HIG, Shellui, MemberJunction `#44a3629`, Nubisco App-Frame):

| Control / Chrome Element | Single Canonical Owner | Strictly Forbidden in Child Views / Cards / Tables |
| :--- | :--- | :--- |
| **Back Button (`chevron.backward`)** | **Global Sticky `TopBar` / `NavigationBar`** (active only on sub-views / drill-downs) | Never render a second Back button inside a page card header (`variant="card"`), form header, or sub-view body when `TopBar` already renders Back. |
| **Global Refresh (`تحديث` / Refresh)** | **Global `TopBar`** + silent visibility-gated background auto-sync | Never add local `"تحديث"` / `"تحديث السجل"` / `"Refresh"` buttons inside tables, audit logs, telemetry panels, or empty states while the topbar already owns Refresh. |
| **Error Retry (`إعادة المحاولة`)** | **Mutually exclusive per screen state** (`error && !isEmptyAfterError` banner OR empty state — NEVER both simultaneously) | Never render an error-banner Retry button and an empty-state Retry button at the same time (`Gen-V1 #1137`). |
| **Primary CTA (`إنشاء` / `Create`)** | **One prominent primary action per view** (Header on desktop, Center FAB on mobile, or Form Submit footer on creation views) | Never repeat the exact same primary CTA simultaneously in the header, an inline toolbar, and an empty state (`Noust FM-2`). |
| **Close (`×`) Control** | **Single modal/drawer header corner** (or Escape key + backdrop click) | Never place two visible Close buttons (`×` + topbar Close + duplicate card button) on the same sheet or modal. |
| **Page Title & Breadcrumb** | **One coherent hierarchy** — `TopBar` displays concise location/crumb while the page body shows the single `<h1>` | Never stack two identical header bars (shell header + redundant page-layout header repeating the same title + back button + actions). |
| **Theme, Language, Search (`⌘K`), Account** | **Global App Shell (`TopBar` / `Sidebar`)** | Never rebuild theme switchers, search bars, or account chrome inside embedded sub-views. |

---

## 2. One-Action-One-Look-One-Place Invariant

1. **Same Action = Same Place & Same Look Everywhere:** A user returning from any sub-view (`Create`, `Edit`, `Renew`, `Delete`, `Account`) must find the **exact same single Back control** in the **exact same sticky TopBar position** with the **exact same geometry and motion**.
2. **Pre-Flight Parent-Shell Audit (Mandatory Before Adding Any Control):**
   - Before adding **any** `Back`, `Refresh`, `Close`, `Create`, `Search`, or `Reset` button inside a child component (`*View.tsx`, `*Section.tsx`, `*Card.tsx`, `*Table.tsx`, `*Modal.tsx`):
   - Inspect the parent layout shell (`DashboardApp`, `TopBar`, `Header`, `Layout`, `MobileBottomNav`) first.
   - If the shell already renders that control on the active route, **DO NOT render a second copy** in the child view — wire the child's callback to the shell's single control instead.
3. **Mutually Exclusive Conditional States (`kind` / Guard):**
   - When multiple states can render a recovery action (e.g., error banner + empty fallback card), enforce mutual exclusion (`error && !isEmptyAfterError` vs `isEmptyAfterError`) so the rendered DOM never holds two identical action buttons simultaneously.
4. **Form Footers Stay Task-Scoped:**
   - Inside a form or creation view, the sticky `TopBar` owns hierarchical **Back** navigation, while the form footer owns strictly task-level commit/abort actions (`Submit` + `Cancel`), never a second Back arrow at the top of the card.

---

## 3. Authentic Apple iOS 26 / iOS 27 Icon-Only Circular Back Button

Verified directly against **Apple Human Interface Guidelines — Toolbars (iOS 26 / iOS 27)** and **iOS 27.2.1 (`24B156`) Binary REA** (`Weather.app @ 0x10043a430`, `ButtonGroupView.layoutSubviews @ 0x228b3b7fc`, `MapKit @ 0x1a794fc7c`, `CoreMaterial/toolbarButtonBackground`, `WWDC22 Get it right (to left)`):

> **Apple HIG Verbatim Doctrine:** *"Prefer the standard symbols for Back and Close, and **don’t use a text label that says Back or Close**."*

### Exact Engineering Specification

1. **Zero Visible `"Back"` / `"رجوع"` Text Label:**
   - Render **ONLY** the `chevron.backward` glyph inside a crisp circular Liquid Glass platter.
   - Provide the localized accessible name strictly via `aria-label="رجوع"` (Arabic) / `aria-label="Back"` (English) and `title` — never render a visible `<span>رجوع</span>` or `<span>Back</span>` beside the chevron.
2. **Perfect Circle Geometry + Guaranteed `44×44px` Touch Target:**
   - Visual circle: `36×36px` (in `58–64px` compact web/desktop topbars matching sibling `36px` icon buttons) or `44×44px` (on standalone iOS-height toolbars), always `border-radius: 50%` (`cornerRadius = 0.5 * min(w, h)`).
   - Expand touch hit area to **`>= 44×44px`** cleanly via `::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; }` so visual density stays balanced while meeting Apple HIG & WCAG 2.2 touch standards.
3. **High-Contrast Glass Platter (Dark & Light Parity):**
   - Dark: `background: color-mix(in oklch, var(--foreground) 9%, var(--card))`, `1px` specular ring (`color-mix(in oklch, var(--foreground) 16%, transparent)`), top inner specular sheen (`inset 0 1px 0 0 rgba(255, 255, 255, 0.14)`), subtle drop shadow, high-contrast `var(--foreground)` glyph (`#f6f7f9`).
   - Light: `background: var(--card)`, `1px` hairline (`color-mix(in oklch, var(--foreground) 14%, transparent)`), crisp `var(--foreground)` glyph (`#121212`).
4. **Optical Centering & Automatic RTL Mirroring (`chevron.backward`):**
   - A chevron's visual mass sits slightly away from its vertex; nudge it `0.75px` toward its pointing edge (`translateX(-0.75px)` in LTR pointing left `<`; `translateX(0.75px) scaleX(-1)` in Arabic RTL pointing right `>`).
   - Animate hover glide (`1.25px` toward the back direction) with `UIKit Curve 7` (`240ms`) and press feedback (`scale(0.91)`) with `spring-snappy` (`260ms`), disabling motion under `prefers-reduced-motion: reduce`.

### Canonical Reference Implementation (React + CSS)

```tsx
export const AppleBackButton: React.FC<{
  onClick: () => void;
  label?: string;
  lang?: 'ar' | 'en';
}> = ({ onClick, label, lang = 'ar' }) => {
  const accessibleName = label ?? (lang === 'en' ? 'Back' : 'رجوع');
  return (
    <button
      type="button"
      onClick={onClick}
      className="apple-back-btn"
      aria-label={accessibleName}
      title={accessibleName}
    >
      <svg className="apple-back-chevron" width="10" height="17" viewBox="2 6.5 29.5 49.75" fill="none" aria-hidden="true">
        <g fillRule="nonzero" transform="scale(1,-1) translate(0,-62.734375)">
          <path fill="currentColor" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" d={APPLE_CHEVRON_BACKWARD_PATH} />
        </g>
      </svg>
    </button>
  );
};
```

```css
.apple-back-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid color-mix(in oklch, var(--foreground) 16%, transparent);
  background: color-mix(in oklch, var(--foreground) 9%, var(--card));
  box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.14), 0 1px 3px rgba(0, 0, 0, 0.34);
  color: var(--foreground);
  cursor: pointer;
  flex-shrink: 0;
  touch-action: manipulation;
  transition: background-color 180ms var(--apple-curve-7), border-color 180ms var(--apple-curve-7), transform 260ms var(--apple-spring-snappy);
}
.apple-back-btn::after {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 50%;
}
.apple-back-btn:active {
  transform: scale(0.91);
}
.apple-back-chevron {
  width: 17px;
  height: 17px;
  transform: translateX(-0.75px);
  transition: transform 240ms var(--apple-curve-7);
}
[dir="rtl"] .apple-back-chevron {
  transform: translateX(0.75px) scaleX(-1);
}
```
