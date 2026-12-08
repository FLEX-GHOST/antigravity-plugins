---
name: design-vault-21st
description: >-
  Empirical design intelligence and token vault extracted from live browser
  analysis of 21st.dev (12,000+ components, 510 templates, 1,063 themes, 17,579
  open-source icons). Provides 17 complete Light+Dark OKLCH Tailwind v4 themes
  with a zero-dependency CSS exporter (theme_vault.py), engineered Liquid Glass
  refraction recipes, tactile 3D glass folder and 1D physics product-rail hover
  blueprints, 5 high-craft Auth/Login patterns, all 11 icon libraries (incl.
  2,111 animated hover-draw icons), 122 verified fonts, and the 78-category
  21st.dev taxonomy. Use when picking themes/palettes, building Liquid Glass UI,
  interactive folders, e-commerce product hover galleries, auth/login screens,
  shaders/gradients, or choosing open-source icon sets.
version: 1.0.0
license: MIT
---

# 21st.dev Design Intelligence & Token Vault

Verified design patterns, OKLCH themes, optical surface recipes, tactile interaction blueprints, iconography specs, and font pairings captured directly from live inspection of `https://21st.dev`. Every pattern encodes **mechanics, tokens, geometry, and accessibility** — never copy proprietary paid templates verbatim.

## 1. Progressive-Disclosure Reference Map

Load only the reference file matching the current task:

| Task | Reference File | What It Contains |
| :--- | :--- | :--- |
| **Themes, colors & Tailwind v4 `@theme inline`** | [`references/themes-oklch.md`](references/themes-oklch.md) | 17 complete Light+Dark OKLCH themes (44 tokens each), `Modern Minimal` dark ref, `@theme inline` bridge, 100 built-in editor preset index |
| **Liquid Glass, refraction, shadows & desks** | [`references/liquid-glass-and-surfaces.md`](references/liquid-glass-and-surfaces.md) | `.g3-root` dark inset sheen, Tahoe `<feDisplacementMap>` isolated lens layer, Wallet liquid-wave cards, radial dot desks, 12 gradient archetypes, WCAG 4.5:1 glass contrast guard |
| **Folders, product hover rails & Auth/Login UI** | [`references/tactile-interactions-and-auth.md`](references/tactile-interactions-and-auth.md) | 3D frosted glass folder cards, 1D physics clothing/product rail + 4 e-commerce hover cards, 5 Auth/Sign-In/OTP architectures, floating dock, text shimmer, editorial serif-sans hero |
| **Icons (17,579), fonts (122) & 78 categories** | [`references/icons-fonts-and-catalog.md`](references/icons-fonts-and-catalog.md) | 11 open-source icon sets + SVG signatures + `--icon-stroke` + hover-draw animations, 38 semantic icon categories, 51 Sans / 41 Serif / 30 Mono fonts, 78 component categories, `@21st-dev/cli` & MCP |

## 2. Instant CLI Token & Icon Generator (`theme_vault.py`)

Run the bundled zero-dependency Python utility against [`data/themes.json`](data/themes.json):

```bash
python scripts/theme_vault.py --list
python scripts/theme_vault.py --search "warm editorial"
python scripts/theme_vault.py --export claude-amber --format v4
python scripts/theme_vault.py --export vercel --format raw
python scripts/theme_vault.py --export swiss-red --format json
python scripts/theme_vault.py --icons --animated
python scripts/theme_vault.py --icons --style fill
python scripts/theme_vault.py --fonts --group serif
```

Outputs valid Tailwind v4 CSS (`@import "tailwindcss";`, `@custom-variant dark`, `:root`, `.dark`, `@theme inline`) with **raw OKLCH triplets** (`L C H`) so opacity utilities (`bg-primary/15`, `border-border/60`) work natively.

## 3. Core Platform Design Read (Why Top 21st.dev UI Feels Expensive)

1. **Perceptual OKLCH color tokens over flat hex:** Dark surfaces use nuanced zinc (`0.141 0.004 285.824`) or warm obsidian (`0.268 0.004 106.643`), paired with subtle chroma hairlines (`oklch(97.5% 0.002 286 / 0.075)`).
2. **Dark elevation uses top-edge inset highlights, not black mud:** A `0.25px–0.5px` bright `#ffffff1f` inset rim + `#ffffff08` top sheen reads like machined glass; drop shadows anchor depth underneath.
3. **Display typography tension:** Medium-weight geometric sans (`General Sans`, `Geist`, `Outfit`) set at tight display tracking (`-0.032em`, `line-height: 1.04`) — optionally contrasted with an *italic serif* accent phrase (`Playfair Display`, `Instrument Serif`, `Lora`).
4. **Tactile physicality over decorative blobs:** Replace generic floating cards with real physical metaphors that respond to cursor/touch/keyboard (`glass-folder-cards` peeking files on hover, `product-rail-gallery` 1D hanger swing, `liquid-glass-checkout` card selection & liquid confirmation).
5. **Explicit transition properties, crisp press feel:** `transition: background-color .18s, color .18s, box-shadow .18s, filter .18s, scale .12s;` + `:active { scale: .97; }` — never `transition-all`.

## 4. Real Defects Caught on Live Community Previews (Do Not Repeat)

Visual inspection of live `21st.dev` previews surfaced four recurring mistakes even in high-bookmark components:

- **Low-contrast text over transparent glass** (seen in `Apple Tahoe Liquid Glass Button` card preview: dark ink sitting over deep cobalt refraction). *Fix:* enforce `>= 4.5:1` WCAG contrast via adaptive scrim (`bg-white/70` for dark ink or `bg-neutral-950/55` + white ink over dark imagery).
- **Inside-only right-aligned labels inside inputs** (seen in `Auth Section 1` demo). *Fix:* always render a visible, programmatically associated `<label htmlFor="...">` above the field; reserve placeholder for format examples.
- **Flat outline primary CTA next to outline OAuth buttons** (seen in `AuthFuse` preview: `Sign In` and `Continue with Google` share identical visual weight). *Fix:* keep the primary submit button high-contrast solid (`bg-primary text-primary-foreground`) and secondary/OAuth triggers subtle outline.
- **Unscoped purple/fuchsia `blur-[100px]` hero blobs:** Actively mocked across modern anti-slop reviews. Reach for domain-matched WebGL shaders (`@paper-design/shaders-react`), structured CSS gradients, radial dot studio desks, or clean editorial whitespace instead.

## 5. Companion Registry Workflow (`@21st-dev/cli`)

When a project explicitly wants to pull community components or register MCP tooling:

```bash
npm i -g @21st-dev/cli
21st login
21st search "liquid glass navbar"
21st add <author>/<slug>
npx @21st-dev/cli install-skill
```

## 6. Cross-Skill Escalation

- Full anti-slop page orchestration & browser gate scripts → `design-taste-frontend` / `impeccable` / `unslop`
- Custom 24×24 inline SVG icon linting → `svg-icon-generator` (`scripts/icon_lint.py`)
- Spring/gesture drag mechanics & interruptibility → `gestures` / `animate` / `emil-design-eng`
- Custom GLSL/WebGL shaders & R3F scenes → `threejs-webgl`
- Baseline CSS `@supports` checks & Arabic RTL typography (`letter-spacing: 0`) → `modern-css-and-media`
