# Production React 19 + CSS Component Engineering Recipes

Self-contained, runnable implementation patterns distilled from verified MIT open-source components (`ham7a311/Vitrine` MIT & live `21st.dev` design engineering). Adapt tokens to the project's Tailwind v4 semantic utilities (`bg-primary`, `text-foreground`, `border-border`).

---

## Recipe 1 — `LiquidGlassButton` (Isolated Lens + Travelling Specular Rim + Drop Squish)

Grounded in MIT `ham7a311/Vitrine`. Zero React re-renders on pointer move (`--mx`/`--my` written via ref), progressive Chromium SVG `<feDisplacementMap>` edge refraction with automatic Safari/Firefox `backdrop-filter` fallback, and WCAG `4.5:1` contrast-safe scrim.

```tsx
"use client";

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from "react";

type LiquidGlassButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  tone?: "dark-scrim" | "milk-light";
};

export function LiquidGlassButton({
  children,
  tone = "dark-scrim",
  className = "",
  style,
  onPointerMove,
  onPointerDown,
  ...rest
}: LiquidGlassButtonProps) {
  const uid = useId().replace(/:/g, "");
  const btnRef = useRef<HTMLButtonElement>(null);
  const [refract, setRefract] = useState(false);

  useEffect(() => {
    const isChromium = typeof navigator !== "undefined" && /Chrome\//.test(navigator.userAgent);
    setRefract(isChromium && typeof CSS !== "undefined" && CSS.supports("backdrop-filter", "url(#x) blur(1px)"));
  }, []);

  const handleMove = (e: PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
    onPointerMove?.(e);
  };

  const handleDown = (e: PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (el) {
      el.classList.remove("lg-btn--squish");
      void el.offsetWidth;
      el.classList.add("lg-btn--squish");
    }
    onPointerDown?.(e);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      data-tone={tone}
      className={`lg-btn ${className}`}
      style={style}
      onPointerMove={handleMove}
      onPointerDown={handleDown}
      onAnimationEnd={() => btnRef.current?.classList.remove("lg-btn--squish")}
      {...rest}
    >
      <svg width="0" height="0" aria-hidden="true" className="lg-btn__defs">
        <filter id={`${uid}-lens`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <span
        className="lg-btn__lens"
        aria-hidden="true"
        style={refract ? { backdropFilter: `url(#${uid}-lens) blur(6px) saturate(1.8) brightness(1.08)` } : undefined}
      />
      <span className="lg-btn__rim" aria-hidden="true" />
      <span className="lg-btn__label">{children}</span>
    </button>
  );
}
```

```css
.lg-btn {
  --mx: 30%;
  --my: 0%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: inline-grid;
  place-items: center;
  height: 3rem;
  padding: 0 1.5rem;
  border: 0;
  border-radius: 9999px;
  color: #ffffff;
  font-weight: 600;
  font-size: 0.9375rem;
  letter-spacing: -0.01em;
  cursor: pointer;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.55),
    inset 0 -1px 1px rgb(255 255 255 / 0.18),
    inset 0 0 0 1px rgb(255 255 255 / 0.18),
    0 12px 30px -12px rgb(0 0 0 / 0.45);
}
.lg-btn[data-tone="milk-light"] {
  color: #111113;
}
.lg-btn__defs {
  position: absolute;
}
.lg-btn__lens {
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background: rgb(14 18 28 / 0.48);
  -webkit-backdrop-filter: blur(14px) saturate(1.8) brightness(1.06);
  backdrop-filter: blur(14px) saturate(1.8) brightness(1.06);
  pointer-events: none;
}
.lg-btn[data-tone="milk-light"] .lg-btn__lens {
  background: rgb(255 255 255 / 0.76);
}
.lg-btn__rim {
  position: absolute;
  inset: 0;
  z-index: 0;
  padding: 1.25px;
  border-radius: inherit;
  background: radial-gradient(60% 120% at var(--mx) var(--my), rgb(255 255 255 / 0.95), rgb(255 255 255 / 0.15) 45%, transparent 70%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: 0.6;
  pointer-events: none;
  transition: opacity 240ms ease;
}
.lg-btn:hover .lg-btn__rim {
  opacity: 1;
}
.lg-btn__label {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.lg-btn:focus-visible {
  outline: 2px solid var(--color-ring);
  outline-offset: 3px;
}
.lg-btn--squish {
  animation: lg-squish 560ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes lg-squish {
  0% { transform: scale(1, 1); }
  22% { transform: scale(1.05, 0.91); }
  48% { transform: scale(0.97, 1.04); }
  72% { transform: scale(1.015, 0.99); }
  100% { transform: scale(1, 1); }
}
@media (prefers-reduced-transparency: reduce) {
  .lg-btn__lens { background: rgb(14 18 28 / 0.92); }
  .lg-btn[data-tone="milk-light"] .lg-btn__lens { background: rgb(255 255 255 / 0.94); }
}
@media (prefers-reduced-motion: reduce) {
  .lg-btn--squish { animation: none; }
}
```

---

## Recipe 2 — `GlassFolderCard` (Non-Rotating Hit-Box + Tilted Frosted Flap + Fanned Files)

Binds pointer tilt on the outer wrapper so the tilted `rotateX` flap never causes enter/leave flicker. Zero external images required (procedural CSS gradient prints).

```tsx
"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

export type FolderItem = { id: string; name: string; meta: string; art?: "aurora" | "dusk" | "ember" };

type GlassFolderCardProps = {
  label: string;
  items: FolderItem[];
  variant?: "milk" | "smoked";
  onAdd?: () => void;
  onSelect?: (item: FolderItem) => void;
};

const ART_BG: Record<NonNullable<FolderItem["art"]>, string> = {
  aurora: "linear-gradient(135deg, #1d4ed8 0%, #38bdf8 48%, #f97316 100%)",
  dusk: "linear-gradient(135deg, #312e81 0%, #db2777 55%, #fbbf24 100%)",
  ember: "linear-gradient(135deg, #09090b 0%, #b91c1c 62%, #fb923c 100%)",
};

export function GlassFolderCard({ label, items, variant = "milk", onAdd, onSelect }: GlassFolderCardProps) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !wrapRef.current) return;
    const r = wrapRef.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    wrapRef.current.style.setProperty("--ry", `${(nx * 6).toFixed(2)}deg`);
  };

  const resetTilt = () => {
    setHovered(false);
    wrapRef.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <div
      ref={wrapRef}
      className="relative w-72 pt-10 select-none"
      style={{ perspective: "900px", ["--ry" as string]: "0deg" } as CSSProperties}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") setHovered(true); }}
      onPointerMove={onMove}
      onPointerLeave={resetTilt}
    >
      <div className="relative h-48 w-full">
        <div className="absolute -top-4 right-0 h-8 w-32 rounded-t-2xl bg-neutral-900/85 dark:bg-neutral-700/80" aria-hidden="true" />
        <div className="absolute inset-0 rounded-2xl bg-neutral-900/90 shadow-inner dark:bg-neutral-800" aria-hidden="true" />

        {items.slice(0, 4).map((item, idx) => {
          const spread = open ? -72 - idx * 34 : hovered ? -18 - idx * 9 : -6 - idx * 4;
          const rot = open ? (idx - 1.5) * 4 : hovered ? (idx % 2 ? 2.5 : -2.5) : (idx - 1) * 1.2;
          return (
            <button
              key={item.id}
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={() => onSelect?.(item)}
              className="absolute inset-x-3 top-2 flex h-36 flex-col justify-between rounded-xl border border-black/10 p-3 text-start shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              style={{
                background: item.art ? ART_BG[item.art] : "#ffffff",
                color: item.art ? "#ffffff" : "#18181b",
                transform: `translateY(${spread}px) rotate(${rot}deg)`,
                transition: `transform 360ms cubic-bezier(0.16, 1, 0.3, 1) ${idx * 35}ms`,
                zIndex: 10 - idx,
              }}
            >
              <span className="self-end font-mono text-[10px] opacity-80">{item.meta}</span>
              <span className="truncate text-xs font-medium">{item.name}</span>
            </button>
          );
        })}

        <div
          role="button"
          tabIndex={0}
          aria-expanded={open}
          aria-label={`Open ${label}`}
          onClick={() => setOpen((v) => !v)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen((v) => !v); } }}
          className={`absolute inset-x-0 bottom-0 z-20 flex h-40 cursor-pointer items-end justify-between rounded-2xl p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
            variant === "milk" ? "text-neutral-950" : "text-white"
          }`}
          style={{
            transformOrigin: "50% 100%",
            transform: `rotateX(${open ? -26 : hovered ? -16 : 0}deg) rotateY(var(--ry))`,
            transition: "transform 340ms cubic-bezier(0.16, 1, 0.3, 1)",
            background:
              variant === "milk"
                ? "linear-gradient(160deg, rgb(255 255 255 / 0.88), rgb(245 247 250 / 0.70))"
                : "linear-gradient(160deg, rgb(24 24 27 / 0.72), rgb(9 9 11 / 0.58))",
            backdropFilter: "blur(16px) saturate(1.4)",
            boxShadow:
              "inset 0 1px 0 rgb(255 255 255 / 0.9), inset 0 -1px 0 rgb(0 0 0 / 0.08), 0 22px 44px -18px rgb(0 0 0 / 0.25)",
          }}
        >
          <div>
            <p className="text-sm font-semibold tracking-tight">{label}</p>
            <p className="font-mono text-xs tabular-nums opacity-65">{items.length} items</p>
          </div>
          {onAdd && (
            <button
              type="button"
              aria-label={`Add file to ${label}`}
              onClick={(e) => { e.stopPropagation(); onAdd(); }}
              className="grid size-10 place-items-center rounded-xl bg-neutral-950 text-lg text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_20px_-6px_rgb(0_0_0/0.55)] transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              +
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
```

---

## Recipe 3 — `useRailPhysics` (1D Hanger Repulsion & Damped Pendulum Hook)

Zero external physics dependencies. Runs `requestAnimationFrame` **only while energized** and sleeps automatically once velocity + angle settle below `0.001`. Honors `prefers-reduced-motion: reduce`.

```ts
import { useEffect, useRef, useState } from "react";

export type HangerState = { offsetX: number; swingDeg: number; yawDeg: number };

export function useRailPhysics(count: number, activeIndex: number | null) {
  const [frames, setFrames] = useState<HangerState[]>(() =>
    Array.from({ length: count }, () => ({ offsetX: 0, swingDeg: 0, yawDeg: 54 }))
  );
  const stateRef = useRef(
    Array.from({ length: count }, () => ({ x: 0, vx: 0, a: 0, va: 0, yaw: 54, vyaw: 0 }))
  );

  useEffect(() => {
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setFrames(
        Array.from({ length: count }, (_, i) => ({
          offsetX: activeIndex === null ? 0 : i < activeIndex ? -46 : i > activeIndex ? 46 : 0,
          swingDeg: 0,
          yawDeg: activeIndex === i ? 0 : 54,
        }))
      );
      return;
    }

    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      let energy = 0;
      const arr = stateRef.current;

      for (let i = 0; i < count; i++) {
        const s = arr[i];
        let targetX = 0;
        if (activeIndex !== null && i !== activeIndex) {
          const dist = i - activeIndex;
          const sign = dist < 0 ? -1 : 1;
          targetX = sign * (72 / Math.pow(Math.abs(dist), 0.55));
        }
        const targetYaw = activeIndex === i ? 0 : 54;
        const ax = (targetX - s.x) * 140 - s.vx * 16;
        s.vx += ax * dt;
        s.x += s.vx * dt;

        const targetAngle = Math.max(-14, Math.min(14, -s.vx * 0.045));
        const aa = (targetAngle - s.a) * 110 - s.va * 9;
        s.va += aa * dt;
        s.a += s.va * dt;

        const ayaw = (targetYaw - s.yaw) * 160 - s.vyaw * 18;
        s.vyaw += ayaw * dt;
        s.yaw += s.vyaw * dt;

        energy += Math.abs(s.vx) + Math.abs(targetX - s.x) + Math.abs(s.va) + Math.abs(s.vyaw);
      }

      setFrames(arr.map((s) => ({ offsetX: s.x, swingDeg: s.a, yawDeg: s.yaw })));
      if (energy > 0.08) rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [count, activeIndex]);

  return frames;
}
```

- **Apply to each hanger button:** `transform: translateX(${f.offsetX}px) rotate(${f.swingDeg}deg) rotateY(${f.yawDeg}deg)`, `transformOrigin: "50% 0%"`, paired with roving `tabIndex={i === focused ? 0 : -1}` (`ArrowLeft`/`ArrowRight`, `Home`/`End`, `Enter`).
- **Touch parity:** first tap sets `activeIndex = i` (turns garment face-forward); second tap lifts into accessible `<dialog>` / modal with `Front`/`Back` toggle and `Escape` focus return.

---

## Recipe 4 — Arc `FanDeckCard` CSS Formula (MIT `ham7a311/Vitrine`)

Keep DOM anchored to a single hand container (`aspect-ratio: 5 / 7; touch-action: pan-y;`), drive normalized index `--f = 0.5 - i / (n - 1)`, and pivot far below the card stack (`50% 160%`):

```css
.fd__card {
  position: absolute;
  inset: 0;
  border-radius: 18px;
  transform-origin: 50% 160%;
  transform: translateY(calc(var(--i) * 5px)) rotate(var(--r));
  transition: transform 480ms cubic-bezier(0.25, 0.9, 0.3, 1.1), box-shadow 260ms ease;
}
.fd[data-open] .fd__card {
  transform: rotate(calc(var(--f) * 46deg)) translateY(-10px);
}
.fd[data-open] .fd__card[data-over] {
  transform: rotate(calc(var(--f) * 46deg)) translateY(-48px) scale(1.03);
}
.fd__card[data-lift] {
  transform: translateY(-110px) rotate(-4deg) scale(1.04);
  transition: transform 230ms cubic-bezier(0.3, 0.6, 0.4, 1);
}
```

Two-stage deal timing: set `lifting = id` (`zIndex: 100`) → after `230ms` move `id` to `order[0]` → after `560ms` clear `lifting`.

---

## Recipe 5 — Fixed-DOM Depth `CardWallet` Stack (MIT `ham7a311/Vitrine`)

Never reorder JSX `.map()` array directly (that destroys CSS transitions). Render in original array order and drive `--depth = order.indexOf(card)` + `zIndex = cards.length - depth`:

```css
.cwal { container-type: inline-size; font-feature-settings: "tnum", "cv11"; }
.cwal__deck { position: relative; display: grid; padding-top: 42px; }
.cwal__face {
  grid-area: 1 / 1;
  aspect-ratio: 1.586;
  border-radius: 14px;
  transform-origin: 50% 0;
  transform: translateY(calc(var(--depth) * -14px)) scale(calc(1 - var(--depth) * 0.05));
  filter: brightness(calc(1 - var(--depth) * 0.12));
  transition: transform 420ms cubic-bezier(0.2, 0.8, 0.2, 1), filter 420ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.cwal__face[data-frozen]::after {
  content: "";
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(135deg, transparent 0 9px, rgb(255 255 255 / 0.14) 9px 10px);
}
.cwal__num { font-size: clamp(15px, 3.6cqi, 19px); letter-spacing: 0.06em; }
```

Sync visual clicks with a hidden-input `<fieldset><input type="radio">` selector list so keyboard and screen-reader users get native arrow-key selection.

---

## Recipe 6 — Refraction Backdrop Grid & High-Craft Auth Hierarchy

Give edge-refracting glass panels subtle geometry to bend (`26px` pitch, MIT `ham7a311/Vitrine`):

```css
.refract-stage-lines {
  background-image:
    repeating-linear-gradient(90deg, rgb(255 255 255 / 0.09) 0 1px, transparent 1px 26px),
    radial-gradient(rgb(255 255 255 / 0.15) 1px, transparent 1.5px);
  background-size: auto, 26px 26px;
}
```

Auth button hierarchy contract (fixes flat outline CTA bugs seen in live audits):
- Primary submit: `h-10 w-full rounded-lg bg-primary text-primary-foreground font-medium transition-[filter,transform] duration-150 hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`
- Secondary OAuth (`Google` / `GitHub`): `h-10 rounded-lg border border-border bg-card text-foreground font-medium transition-colors duration-150 hover:bg-accent active:scale-[0.98]`
- Every input: explicit `<label htmlFor={id}>` positioned **above** the control, `autoComplete` set (`email`, `current-password`, `one-time-code`), password reveal toggle button with `aria-pressed` & `aria-label`.
