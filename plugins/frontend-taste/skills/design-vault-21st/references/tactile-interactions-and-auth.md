# Tactile Interaction Blueprints & Auth UI Systems

Architectural blueprints distilled from live hover/click testing on `https://21st.dev` flagship interactive components. Implement cleanly with React, Tailwind v4, CSS transforms, or `motion` — never paste opaque third-party code verbatim.

## 1. 3D Frosted Glass Folder Cards (`@kedhareswer/glass-folder-cards` — 6.5K)

A pure React + Tailwind tactile container (zero external images or extra fonts required) rendered on a `22px × 22px` radial dot desk.

### Layer Stack (Back → Front, shared `perspective: 900px`)
1. **Back Plate + Folder Tab:** Rounded silhouette (`rounded-2xl`) with an asymmetric top-right or top-left tab notch (SVG `<clipPath>` or overlapping rounded shoulder tab). Houses subtle inner drop shadow so inserted cards appear physically inside a pocket.
2. **Peeking File Cards (`2–4` items):**
   - Procedural artwork prints (`aurora`, `dusk`, `ember`, `ink`) built from layered CSS gradients + noise — zero network image latency.
   - Crisp document card (`bg-white`, hairline border, top-right mono metadata `PDF · 1.2 MB`, `38 images`, `RAW · 2.1 GB`).
   - Rest state: tight vertical stagger (`translateY(0..-14px)`, subtle rotations `-3deg / 0deg / +2.5deg`).
   - **Hover state:** front flap opens (`transform-origin: bottom center; rotateX(-16deg.. -22deg)`) and leans subtly toward pointer (`rotateY(±6deg)`), while inner cards lift `translateY(-10px..-24px)` with `30–50ms` stagger.
   - **Open / Clicked state:** cards fan cleanly into clickable rows/arcs with `aria-expanded="true"`, keyboard navigation (`Enter`/`Space`/`Escape`), and optional new-file drop-in transition (`translateY(-40px) scale(0.94) opacity-0` → settled slot).
3. **Frosted Glass Front Flap:**
   - **Light milk glass** (`bg-white/75 backdrop-blur-md`, bright `1px` top inset highlight), **plain archive** (neutral satin), or **smoked dark glass** (`bg-neutral-950/65 backdrop-blur-lg` over high-chroma red/cobalt ink card).
   - Folder title (`font-medium text-sm/base tracking-tight`) + muted item counter (`3 items`, `tabular-nums`).
   - **Floating Hardware Corner Key (`+` or `...`):** Dark machined squircle (`size-10 rounded-xl bg-neutral-950 text-white`, inset top highlight `inset 0 1px 0 #ffffff33`, crisp ambient shadow) positioned bottom-right with `aria-label="Add a file to My Files"`.
4. **Hit-Area Stability Rule:** Bind pointer tilt/hover listeners on the **outer non-rotating wrapper** — never on the tilted `rotateX` flap itself — preventing rapid enter/leave flicker along the bottom/top edge.

---

## 2. 1D Physics Clothing / Product Rail (`@dhxwhy/product-rail-gallery` — 4.2K)

Physical e-commerce showcase replacing static 4-column product grids with a horizontal rack shoppers handle directly.

### Core Architecture (Zero Dependencies Beyond React)
- **Stage:** Airy studio canvas (`#fafafa` light / `#0a0a0c` dark), subtle micro-eyebrow (`NEW SEASON · TEN PIECES ON THE RAIL`), concise medium display headline (`text-balance`), horizontal metallic rail bar with left/right mounting brackets.
- **Garment Units:** Wooden hanger SVG/PNG + transparent-background garment cutout (PNG/WebP with `front`, `back`, `side` views, plus crisp fallback vector silhouettes for tees, knits, hoodies, shirts, jackets, coats) + **tilted angled paper price tag** (`$48`, `$74`, `rotate(-8deg)` white card with `tabular-nums`, pinhole dot, soft shadow).
- **1D Physics Simulation (`requestAnimationFrame`):**
  - Track position `x[i]`, velocity `v[i]`, and swing angle `theta[i]` per hanger along the rail width.
  - **Rest state:** garments hang angled slightly edge-on (`rotateY(52deg..62deg)`) so 8–10 pieces pack cleanly along one viewport width.
  - **Hover / Focus state:** active garment smoothly turns face-forward (`rotateY(0deg) scale(1.06) z-20`) while exerting soft spring repulsion on neighbors (`x[i-1]` pushed left, `x[i+1]` pushed right, creating natural viewing space).
  - **Drag / Release:** dragging a hanger pushes contiguous neighbors along the rail; releasing applies damped pendulum settle (`theta` decays via stiffness + damping until rest threshold `< 0.001`, then stops `rAF` to save CPU/battery).
- **Touch & Keyboard Parity (Non-Negotiable):**
  - Keyboard: **roving `tabindex`** (`ArrowLeft`/`ArrowRight` step items, `Home`/`End` jump ends, `Enter`/`Space` lift piece off rail).
  - Touch (`pointerType === 'touch'`): first tap turns piece face-forward; second tap lifts into detail modal.
  - `prefers-reduced-motion: reduce`: instant/fade expansion and `0` pendulum sway.
- **Lifted Detail Modal:** Accessible dialog (`role="dialog" aria-modal="true"`, `Escape` close, focus trap + focus return to originating hanger), index counter (`03/10`), **material/spec pills** (`240 gsm`, `Regular fit`, `Tonal embroidery`), **`Front` / `Back` view segmented toggle**, and price + add-to-bag CTA.

### 4 Additional High-Craft Product Hover Card Patterns
1. **Secondary-Angle Crossfade:** Primary front cutout (`aspect-[3/4] object-cover`) fades/swaps to on-model or back photo on hover (`200ms ease-out`); preload second image on pointer-enter only.
2. **Precision Magnifier Lens:** Circular `140–180px` glass lens tracking cursor with `background-position` / `scale(2)` transform inside `overflow-hidden` frame for fabric weave / hardware inspection; disable on touch devices.
3. **Quick-Size & Color Swatch Drawer:** Compact translucent drawer slides up along bottom inside card (`translateY(100%) -> 0`, `180ms cubic-bezier(0.16, 1, 0.3, 1)`) revealing `XS S M L XL` hit targets (`>= 32px`) without shifting card height (zero CLS).
4. **3D Tilt + Diagonal Specular Glare:** Pointer-normalized `rotateX/Y` capped at `±6deg` with radial highlight mask tracking cursor; reserved for featured cards/collectibles, never every grid tile.

---

## 3. Authentication UI Systems (`/s/sign-in` [103] & `/s/sign-up` [58])

Synthesized from 7 inspected components (`Auth Section 1`, `AuthFuse`, `Sign Up Flow`, `Pro Sign-in Animation`, `Modern & Stunning sign in`, `SignInPage`, `Liquid Glass Sign-in`):

| Archetype | Reference Example | Proportions & Surface | Best For |
| :--- | :--- | :--- | :--- |
| **1. Split-Screen Grain Shader** | `@solaceui/auth-section-1` (`534`) | `50/50` or `45/55` desktop split (`100%` form on mobile); clean white/dark form left + animated `@paper-design/shaders-react` grain-gradient panel right | AI apps, developer SaaS, modern web platforms |
| **2. In-Place Mode Toggle** | `@jahed/auth-fuse` (`680`) | Single split card toggling `Sign in` ↔ `Sign up` smoothly in place (revealing `Full Name` field without route reload) + social proof quote panel | Low-friction SaaS onboarding |
| **3. Apple HIG Progressive Wizard** | `@romanvasnev/sign-up-flow` (`57`) | Centered compact card on `20×13px` radial dot grid (`#F2F2F7` / `#000`), stepped flow: Identifier (email/phone mask) → 6-digit OTP (`input-otp` autofill + resend countdown) → live password checklist | Consumer fintech, security-sensitive apps |
| **4. Editorial Photo Split** | `@bhomikproductivitylab/sign-in-page` (`824`) | `50/50` split with art-directed real photography left (1 subtle caption), generous whitespace form right | Fashion, hospitality, clinics, agencies |
| **5. Liquid Glass Magic-Link Card** | `@ham7a311/liquid-glass-sign-in` (`38`) | Refractive card over moody dusk backdrop with pointer-reactive rim highlight + spring segmented pill (`Password` ↔ `Magic Link`) | Premium product portals, invite-only betas |

### Hard Rules for Auth & Login Craft (Fixing Real Observed Flaws)
- **Clear CTA hierarchy:** Primary submit button MUST be solid high-contrast (`bg-primary text-primary-foreground h-10`); OAuth buttons (`Google`, `GitHub`, `Apple`) MUST be secondary `outline` (`h-10`) — never give both identical white-outline weight.
- **Explicit accessible `<label>` above every field:** Never rely on placeholder-only or inside-right floating text (fails accessibility and overlaps autofill).
- **Password & OTP UX (Orbital Spinner Merge Choreography — Exa-verified `Dynamic OTP` + `Step-Up OTP Gate`):**
  - Include accessible `Show/Hide password` icon toggle (`aria-pressed` / `aria-label`), `autocomplete="email" / "current-password" / "one-time-code"`, and single-input overlaid OTP architecture (`opacity: 0` real `<input inputmode="numeric" autocomplete="one-time-code" maxlength="6">` driving 6 visual `.otp-cell` layers so paste, mobile SMS autofill, and Backspace work natively with zero caret glitches).
  - **4-Stage Orbital Verification Choreography (Pure GPU Compositor `translate3d + scale`, fixed stage height `>= 112px` for `CLS = 0`):**
    1. **Digit Entry (`idle`):** Each entered digit pops cleanly (`translate3d(0, 10px, 0) scale(0.62) → scale(1)`, `220ms` spring) with active cell ring + blinking hairline caret.
    2. **Orbital Spinner Morph (`orbit`):** Upon completing the 6th digit, all 6 cells lift out of the horizontal row via a damped spring (`stiffness = 175, damping = 19`) into a 6-node polar ring (`R = 32px`, `θ_i = -π/2 + i·2π/6 + spinAngle`), morphing into pills/circles (`border-radius: 999px; scale(0.66)`) while keeping digits upright and orbiting inside a chasing SVG arc (`transform-box: fill-box; transform-origin: center;`).
    3. **Vortex Center Merge (`merge → success`):** On valid code, accelerate spin speed while contracting radius `R → 0` (`R * (1 - merge)^1.22`), tinting cells emerald and fading digits as they spiral into `(0, 0)`, then hiding all 6 cells (`opacity: 0; visibility: hidden`) as one central `48×48px` emerald verification circle pops with a pulse halo + `pathLength="100"` SVG ring closure + stroke-drawn checkmark (`d="M16 27l7 7 14-15"`).
    4. **Error Recoil (`error`):** On invalid code, spring `morph` back `1 → 0` into the horizontal row, flash crimson borders, run a damped horizontal shake, clear, and refocus slot 0. Auto-sleep `rAF` at `0fps` when settled and honor `prefers-reduced-motion: reduce`.
- **Dual OAuth divider:** Hairline `border-border` with `or continue with` (`text-xs text-muted-foreground`).
- **Zero typos / proofread microcopy:** Always check heading, subheading, error state, and terms copy before shipping.
- **Form height changes:** When toggling `Sign in` ↔ `Sign up` or advancing wizard steps, interpolate smoothly and preserve keyboard focus on the first relevant field.

---

## 4. High-Craft Marketing & App Micro-Patterns

| Pattern | Observed Reference | Exact Mechanic |
| :--- | :--- | :--- |
| **Editorial Serif-Sans Hero** | `@shadcnspace/hero-01` (`1.2K`) | Clean `#ffffff` canvas; geometric sans H1 mixing *italic serif* for 1–2 emphasis words; dark pill CTA + trailing circular arrow icon; overlapping avatar trust stack + 5 stars; monochrome client logo strip |
| **Floating Proximity Dock** | `@manuarora700/floating-dock` (`641`) | Fixed bottom pill with circular icon wells (`bg-neutral-100 dark:bg-neutral-800`); pointer X distance mapped via `useTransform` + `useSpring` to icon scale (`40px -> 64px`); collapses to toggle menu on mobile |
| **Infinite Logo Marquee** | `@ibelick/infinite-slider` (`1.7K`) | Duplicated seamless track moving via GPU `translateX`, CSS edge-fade `mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent)`, slows/pauses on hover & stops under `prefers-reduced-motion` |
| **AI Text Shimmer** | `@ibelick/text-shimmer` (`1.4K`) | Mono `text-sm` (`"Generating code..."`) using `background-clip: text` linear gradient sweep driven by `--base-color` and `--base-gradient-color` for streaming states |
| **KPI Stats Card + Footer Link** | `@ephraimduncan/stats-cards-with-links` (`39`) | 3-col hairline card grid (`rounded-xl border bg-card`), `tabular-nums` big figure, semantic emerald/red delta badge, separated full-width `View more` footer row |
| **Segmented Button Group** | `@shadcn/button/button-group` | Adjacent outline buttons joined via `-space-x-px`, middle `rounded-none`, ends clipped, and `focus-visible:z-10` so focus ring never hides behind sibling borders |
| **Restrained AI Chat Composer** | `@serafimcloud/agent-chat` | `bg-neutral-50 dark:bg-neutral-950` stage, `bg-white dark:bg-neutral-900` elevated composer (`border rounded-xl`), centered empty prompt + quick-suggestion chips + attachment pills |
| **ASCII / Dither / CRT Hero** | `/community/ascii` | Low-chroma monochrome ASCII matrix / Bayer-dithered silhouette rendered on `<canvas>` paired with tight mono eyebrow & high-contrast geometric CTA for dev/security brands |
| **Full-Page Glass Portfolio** | `@larsen66/templates/glass-portfolio` (`245`) | Pure `#ffffff` canvas with ring of refractive WebGL spheres framing a delicate script/serif title + floating dark capsule bottom dock + 2-column CV/work rows |
| **Linear-Style AI CRM** | `@larsen66/templates/ai-crm-dashboard` (`195`) | `#ffffff` / `#fafafa` sidebar, `1px` `#e5e7eb` dividers, 5-column Kanban pipeline (`Qualification -> Discovery -> Proposal -> Negotiation -> Won`), compact metric chips, inline `@mention` AI drawer |
| **Warm Clinical-Luxury Studio** | `@larsen66/templates/dental-studio` (`136`) | Pure white canvas, sunlit ceramic photography, sharp rectangular dark CTA (no pill gimmick), muted secondary text link; cadence: `Hero -> Treatments -> Team -> Reviews -> Pricing -> FAQs -> Contact Dialog` |

---

## 5. Books, Fountain Pens & Stationery Stores

For bookstore shelves, interactive page-flip spread viewers, tangent-tracking ink signature pens, inline highlighter/circle annotations, torn desk pads, and physical stationery commerce cards, load [`editorial-books-and-stationery.md`](editorial-books-and-stationery.md).
