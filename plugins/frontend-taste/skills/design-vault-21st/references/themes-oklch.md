# Verified OKLCH Theme System (47 Complete Light + Dark Themes)

Contains **47 complete Light + Dark themes** inside [`data/themes.json`](../data/themes.json): **17** extracted verbatim from live `https://21st.dev` CSS bundles & `/community/themes/editor` plus **30** exact CSS Color 4 OKLCH-converted presets from open-source [`jnsahaj/tweakcn`](https://github.com/jnsahaj/tweakcn) (`Apache-2.0`, cross-checked against live `21st.dev` presets within `max ΔL = 0.0000, max ΔC = 0.0000`).

> Generate drop-in Tailwind v4 `globals.css` with zero dependencies:
> `python scripts/theme_vault.py --export <slug> --format v4`
> Search by mood/color/font: `python scripts/theme_vault.py --search "warm editorial"`

## 1. Portability Rule (Verified from `@21st-dev/cli` `v1.18.1`)

- **In `globals.css` (`@theme inline` bridge):** wrap raw OKLCH triplets using `--color-primary: oklch(var(--primary));` so Tailwind opacity modifiers (`bg-primary/15`, `border-border/60`) work cleanly across Light and Dark.
- **Inside `.tsx/.jsx` component markup:** ALWAYS use semantic Tailwind utilities (`bg-primary`, `text-muted-foreground`, `border-border`) or `var(--color-primary)` — **never** hardcode `oklch(var(--primary))` directly inside inline styles or JSX (`21st publish` rejects non-portable theme expressions, enforced by `scripts/ui_review.py`).

## 2. Complete Selector Matrix (47 Light + Dark Pairs)

| # | Slug | Theme | Origin | Best For | Sans / Serif Font | Radius | Primary OKLCH (L → D) |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `21st-platform` | **21st Platform** | 21st.dev | developer-tools, ai-platforms | `General Sans` / `ui-serif` | `0.5rem` | `0.485 0.291 264.121` → `0.485 0.291 264.121` |
| 2 | `vercel` | **Vercel** | 21st.dev | developer-tools, infrastructure | `Geist` / `Georgia` | `0.5rem` | `0 0 0` → `1 0 0` |
| 3 | `zen-linen` | **Zen Linen** | 21st.dev | editorial, architecture | `Inter` / `Playfair Display` | `0.5rem` | `0.301 0 0` → `0.852 0.02 100.631` |
| 4 | `claude-amber` | **Claude Amber** | 21st.dev | ai-chat, writing-apps | `Outfit` / `ui-serif` | `1rem` | `0.617 0.138 39.043` → `0.672 0.131 38.756` |
| 5 | `neo-brutalism` | **Neo Brutalism** | 21st.dev | creative-agencies, indie-products | `DM Sans` / `ui-serif` | `0px` | `0.649 0.237 26.973` → `0.704 0.187 23.186` |
| 6 | `sage-garden` | **Sage Garden** | 21st.dev | health, sustainability | `Antic` / `Signifier` | `0.35rem` | `0.633 0.031 154.904` → `0.633 0.031 154.904` |
| 7 | `elegant-luxury` | **Elegant Luxury** | 21st.dev | luxury, hospitality | `Poppins` / `Libre Baskerville` | `0.375rem` | `0.465 0.147 24.938` → `0.505 0.19 27.518` |
| 8 | `vintage-paper` | **Vintage Paper** | 21st.dev | publishing, newsletters | `Libre Baskerville` / `Lora` | `0.25rem` | `0.618 0.078 65.544` → `0.726 0.058 66.697` |
| 9 | `supabase` | **Supabase** | 21st.dev | databases, backend-platforms | `Outfit` / `ui-serif` | `0.5rem` | `0.835 0.13 160.908` → `0.437 0.104 156.756` |
| 10 | `catppuccin` | **Catppuccin** | 21st.dev | code-editors, dev-portfolios | `Montserrat` / `Georgia` | `0.35rem` | `0.555 0.25 297.016` → `0.787 0.119 304.769` |
| 11 | `ocean-breeze` | **Ocean Breeze** | 21st.dev | fintech, travel | `DM Sans` / `Lora` | `0.5rem` | `0.723 0.192 149.579` → `0.773 0.153 163.223` |
| 12 | `solar-dusk` | **Solar Dusk** | 21st.dev | creative-tools, music | `Oxanium` / `Merriweather` | `0.3rem` | `0.555 0.146 48.998` → `0.705 0.187 47.604` |
| 13 | `cyberpunk` | **Cyberpunk** | 21st.dev | gaming, esports | `Outfit` / `ui-serif` | `0.5rem` | `0.673 0.29 341.408` → `0.673 0.29 341.408` |
| 14 | `matrix-green` | **Matrix Green** | 21st.dev | security-tools, ctf-sites | `VT323` / `Georgia` | `0rem` | `0.869 0.278 144.466` → `0.869 0.278 144.466` |
| 15 | `quantum-rose` | **Quantum Rose** | 21st.dev | beauty, creator-economy | `Poppins` / `Playfair Display` | `0.5rem` | `0.6 0.241 0.135` → `0.754 0.232 332.021` |
| 16 | `midnight-bloom` | **Midnight Bloom** | 21st.dev | audio-apps, creative-ai | `Montserrat` / `Playfair Display` | `0.5rem` | `0.568 0.202 283.084` → `0.568 0.202 283.084` |
| 17 | `swiss-red` | **Swiss Red** | 21st.dev | design-agencies, architecture | `'Inter'` / `'Georgia'` | `0px` | `0.56 0.23 29.234` → `0.628 0.258 29.234` |
| 18 | `modern-minimal` | **Modern Minimal** | tweakcn | saas, dashboards | `Inter` / `Source Serif 4` | `0.375rem` | `0.623 0.188 259.815` → `0.623 0.188 259.815` |
| 19 | `violet-bloom` | **Violet Bloom** | tweakcn | ai-products, creative-saas | `Plus Jakarta Sans` / `Lora` | `1.4rem` | `0.539 0.271 286.746` → `0.613 0.229 291.744` |
| 20 | `t3-chat` | **T3 Chat** | tweakcn | ai-chat, messaging | `Inter` / `Georgia` | `0.5rem` | `0.532 0.141 355.2` → `0.461 0.185 4.099` |
| 21 | `twitter` | **Twitter** | tweakcn | social-apps, feeds | `Open Sans` / `Georgia` | `1.3rem` | `0.672 0.161 244.995` → `0.669 0.161 245.011` |
| 22 | `mocha-mousse` | **Mocha Mousse** | tweakcn | coffee, fashion | `DM Sans` / `Georgia` | `0.5rem` | `0.608 0.062 44.359` → `0.727 0.054 52.332` |
| 23 | `bubblegum` | **Bubblegum** | tweakcn | consumer-apps, youth-brands | `Poppins` / `Lora` | `0.4rem` | `0.621 0.18 348.139` → `0.919 0.08 87.667` |
| 24 | `amethyst-haze` | **Amethyst Haze** | tweakcn | music, wellness | `Geist` / `Lora` | `0.5rem` | `0.61 0.077 299.733` → `0.706 0.078 302.049` |
| 25 | `notebook` | **Notebook** | tweakcn | note-taking, docs | `Architects Daughter` / `Times New Roman` | `0.625rem` | `0.489 0 0` → `0.757 0 0` |
| 26 | `doom-64` | **Doom 64** | tweakcn | gaming, retro-apps | `Oxanium` / `ui-serif` | `0px` | `0.502 0.189 27.482` → `0.608 0.209 27.028` |
| 27 | `graphite` | **Graphite** | tweakcn | enterprise-saas, finance | `Montserrat` / `Georgia` | `0.35rem` | `0.489 0 0` → `0.706 0 0` |
| 28 | `perpetuity` | **Perpetuity** | tweakcn | analytics, devtools | `Courier New` / `Courier New` | `0.125rem` | `0.562 0.095 203.276` → `0.852 0.127 195.035` |
| 29 | `kodama-grove` | **Kodama Grove** | tweakcn | eco-tech, gardens | `Merriweather` / `Source Serif 4` | `0.425rem` | `0.666 0.105 118.908` → `0.676 0.057 132.448` |
| 30 | `cosmic-night` | **Cosmic Night** | tweakcn | developer-tools, astronomy | `Inter` / `Georgia` | `0.5rem` | `0.542 0.179 288.033` → `0.716 0.16 290.396` |
| 31 | `tangerine` | **Tangerine** | tweakcn | ecommerce, food-delivery | `Inter` / `Source Serif 4` | `0.75rem` | `0.64 0.172 36.442` → `0.64 0.172 36.442` |
| 32 | `nature` | **Nature** | tweakcn | sustainability, agriculture | `Montserrat` / `Merriweather` | `0.5rem` | `0.523 0.135 144.167` → `0.673 0.162 144.208` |
| 33 | `bold-tech` | **Bold Tech** | tweakcn | cloud-infra, enterprise-ai | `Roboto` / `Playfair Display` | `0.625rem` | `0.606 0.219 292.717` → `0.606 0.219 292.717` |
| 34 | `amber-minimal` | **Amber Minimal** | tweakcn | fintech, dashboards | `Inter` / `Source Serif 4` | `0.375rem` | `0.769 0.165 70.08` → `0.769 0.165 70.08` |
| 35 | `claymorphism` | **Claymorphism** | tweakcn | consumer-mobile, onboarding | `Plus Jakarta Sans` / `Lora` | `1.25rem` | `0.585 0.204 277.117` → `0.68 0.158 276.935` |
| 36 | `pastel-dreams` | **Pastel Dreams** | tweakcn | education, lifestyle | `Open Sans` / `Source Serif 4` | `1.5rem` | `0.709 0.159 293.541` → `0.787 0.118 295.754` |
| 37 | `clean-slate` | **Clean Slate** | tweakcn | admin-panels, crm | `Inter` / `Merriweather` | `0.5rem` | `0.585 0.204 277.117` → `0.68 0.158 276.935` |
| 38 | `caffeine` | **Caffeine** | tweakcn | coffee-shops, food | `Inter` / `Georgia` | `0.5rem` | `0.434 0.039 41.994` → `0.925 0.052 66.173` |
| 39 | `retro-arcade` | **Retro Arcade** | tweakcn | gaming, events | `Outfit` / `Georgia` | `0.25rem` | `0.592 0.202 355.894` → `0.592 0.202 355.894` |
| 40 | `candyland` | **Candyland** | tweakcn | kids-apps, events | `Poppins` / `Georgia` | `0.5rem` | `0.868 0.074 7.086` → `0.803 0.135 349.235` |
| 41 | `northern-lights` | **Northern Lights** | tweakcn | travel, ai-platforms | `Plus Jakarta Sans` / `Source Serif 4` | `0.5rem` | `0.649 0.154 150.307` → `0.649 0.154 150.307` |
| 42 | `sunset-horizon` | **Sunset Horizon** | tweakcn | travel, hospitality | `Montserrat` / `Merriweather` | `0.625rem` | `0.736 0.164 34.709` → `0.736 0.164 34.709` |
| 43 | `starry-night` | **Starry Night** | tweakcn | luxury-tech, museums | `Libre Baskerville` / `Georgia` | `0.5rem` | `0.481 0.118 263.376` → `0.481 0.118 263.376` |
| 44 | `claude` | **Claude** | tweakcn | ai-assistants, writing | `Inter` / `Georgia` | `0.5rem` | `0.617 0.138 39.043` → `0.672 0.131 38.756` |
| 45 | `darkmatter` | **Darkmatter** | tweakcn | devtools, observability | `Geist Mono` / `serif` | `0.75rem` | `0.672 0.137 48.513` → `0.721 0.134 49.98` |
| 46 | `mono` | **Mono** | tweakcn | cli-tools, documentation | `Geist Mono` / `Geist Mono` | `0rem` | `0.556 0 0` → `0.556 0 0` |
| 47 | `soft-pop` | **Soft Pop** | tweakcn | consumer-saas, startups | `DM Sans` / `DM Sans` | `1rem` | `0.511 0.23 276.966` → `0.68 0.158 276.935` |

## 3. Canonical Tailwind v4 `@theme inline` Bridge

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --color-background: oklch(var(--background));
  --color-foreground: oklch(var(--foreground));
  --color-card: oklch(var(--card));
  --color-card-foreground: oklch(var(--card-foreground));
  --color-popover: oklch(var(--popover));
  --color-popover-foreground: oklch(var(--popover-foreground));
  --color-primary: oklch(var(--primary));
  --color-primary-foreground: oklch(var(--primary-foreground));
  --color-secondary: oklch(var(--secondary));
  --color-secondary-foreground: oklch(var(--secondary-foreground));
  --color-muted: oklch(var(--muted));
  --color-muted-foreground: oklch(var(--muted-foreground));
  --color-accent: oklch(var(--accent));
  --color-accent-foreground: oklch(var(--accent-foreground));
  --color-destructive: oklch(var(--destructive));
  --color-destructive-foreground: oklch(var(--destructive-foreground));
  --color-border: oklch(var(--border));
  --color-input: oklch(var(--input));
  --color-ring: oklch(var(--ring));
  --color-chart-1: oklch(var(--chart-1));
  --color-chart-2: oklch(var(--chart-2));
  --color-chart-3: oklch(var(--chart-3));
  --color-chart-4: oklch(var(--chart-4));
  --color-chart-5: oklch(var(--chart-5));
  --color-sidebar: oklch(var(--sidebar));
  --color-sidebar-foreground: oklch(var(--sidebar-foreground));
  --color-sidebar-primary: oklch(var(--sidebar-primary));
  --color-sidebar-primary-foreground: oklch(var(--sidebar-primary-foreground));
  --color-sidebar-accent: oklch(var(--sidebar-accent));
  --color-sidebar-accent-foreground: oklch(var(--sidebar-accent-foreground));
  --color-sidebar-border: oklch(var(--sidebar-border));
  --color-sidebar-ring: oklch(var(--sidebar-ring));
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --font-sans: var(--font-sans);
  --font-serif: var(--font-serif);
  --font-mono: var(--font-mono);
}
```

## 4. Complete 100 Built-In `21st.dev` Editor Presets Index

`Vercel`, `Modern Minimal`, `Zen Linen`, `Claude Amber`, `Sage Garden`, `Claude`, `Lime Frost`, `Elegant Luxury`, `Twitter`, `Supabase`, `Vintage Paper`, `Graphite Mono`, `Amber Slate`, `Catppuccin`, `Solar Dusk`, `Azure Mono`, `T3 Chat`, `Indigo Mono`, `Nature`, `Amber Hearth`, `Doom 64`, `Candyland`, `Ocean Breeze`, `Graphite`, `Claude Azure`, `Cyberpunk`, `Mono`, `Kodama Grove`, `Mint Signal`, `Neo Brutalism`, `Clean Slate`, `Notebook`, `Amber Minimal`, `Bubblegum`, `Sage Mist`, `Amethyst Haze`, `Darkmatter`, `Retro Arcade`, `Perpetuity`, `Sunset Horizon`, `Caffeine`, `WhatsApp`, `Indigo Harbor`, `Matrix Green`, `Camel Linen`, `Cosmic Night`, `Mocha Mousse`, `Indigo Frost`, `Cobalt Mono`, `Tangerine`, `Northern Lights`, `Violet Dusk`, `Neon Block`, `Harbor Steel`, `Bold Tech`, `Starry Night`, `Soft Pop`, `Quantum Rose`, `Chalk Slate`, `Swiss Red`, `Ember Dawn`, `baroworks`, `Wikipedia`, `Claymorphism`, `Violet Disco`, `Cobalt Mist`, `ProMotor Wow`, `Supabase Sage`, `Neon Onyx`, `Coral Noir`, `Pastel Dreams`, `Scarlet Snow`, `Azure Pro`, `Midnight Bloom`, `Slate Haze`, `Emerald Spring`, `Claude Crimson`, `Bain`, `Rosewood Clay`, `Verdant Sky`, `Sage Moss`, `Rose Quartz`, `Violet Dusk Linen`, `Amber Mono`, `Azure Flow`, `Slate Linen`, `Twitter Azure`, `Mint Slate`, `Copper Clay`, `Rosé Pine`, `Crimson Terminal`, `Amber Mono Linen`, `Cobalt Field`, `Sakura Dawn`, `OpenProfile`, `Emerald Sun`, `Cyan Dawn`, `Slate Minimal`, `Shopify`, `Inkwell Mono`

## 5. Anti-Slop Theme Selection Rules

1. **Avoid cold `#0a0a0a` + generic purple orbs** unless the domain is audio/gaming (`cyberpunk`, `midnight-bloom`, `cosmic-night`).
2. **Match radius + shadow physics to brand voice:** `0px` + hard offset (`neo-brutalism`, `swiss-red`, `doom-64`) for editorial/agency/retro authority; `0.375–0.5rem` + hairline (`vercel`, `21st-platform`, `supabase`, `darkmatter`, `graphite`) for dev/enterprise SaaS; `0.5–1rem` + warm cream/obsidian (`zen-linen`, `claude-amber`, `claude`, `mocha-mousse`, `caffeine`) for AI & human-first tools.
3. **Arabic / RTL safety:** always force `letter-spacing: 0` on Arabic text elements regardless of preset `--letter-spacing` so cursive ligatures never fracture.
