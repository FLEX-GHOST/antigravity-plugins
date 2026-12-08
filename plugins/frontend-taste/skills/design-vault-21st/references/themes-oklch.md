# Verified OKLCH Theme System (`21st.dev` Live Token Library)

All **17 complete Light + Dark themes** below (`data/themes.json`) were extracted verbatim from live `https://21st.dev` CSS bundles and `/community/themes/editor` (catalog total: **1,063 themes**, **100** built-in editor presets). Values are space-separated **OKLCH triplets (`L C H`)** wrapped via `oklch(var(--token))` in Tailwind v4.

> Generate drop-in Tailwind v4 `globals.css` directly with:
> `python scripts/theme_vault.py --export <slug> --format v4`

## 1. Quick Selector Matrix (17 Complete Light + Dark Pairs)

| Slug | Theme | Vibe / Best For | Font Pairing (`sans` / `serif` / `mono`) | Radius (L / D) | Primary OKLCH (Light → Dark) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `21st-platform` | **21st Platform** | developer-tools, ai-platforms, component-catalogs | `General Sans` / `ui-serif` / `ui-monospace` | `0.5rem` | `0.485 0.291 264.121` → `0.485 0.291 264.121` |
| `vercel` | **Vercel** | developer-tools, infrastructure, documentation | `Geist` / `Georgia` / `Geist Mono` | `0.5rem / 0.375rem` | `0 0 0` → `1 0 0` |
| `zen-linen` | **Zen Linen** | editorial, architecture, wellness | `Inter` / `Playfair Display` / `JetBrains Mono` | `0.5rem` | `0.301 0 0` → `0.852 0.02 100.631` |
| `claude-amber` | **Claude Amber** | ai-chat, writing-apps, knowledge-bases | `Outfit` / `ui-serif` / `Geist Mono` | `1rem` | `0.617 0.138 39.043` → `0.672 0.131 38.756` |
| `neo-brutalism` | **Neo Brutalism** | creative-agencies, indie-products, posters | `DM Sans` / `ui-serif` / `Space Mono` | `0px` | `0.649 0.237 26.973` → `0.704 0.187 23.186` |
| `sage-garden` | **Sage Garden** | health, sustainability, climate-tech | `Antic` / `Signifier` / `JetBrains Mono` | `0.35rem / 0.375rem` | `0.633 0.031 154.904` → `0.633 0.031 154.904` |
| `elegant-luxury` | **Elegant Luxury** | luxury, hospitality, fashion | `Poppins` / `Libre Baskerville` / `IBM Plex Mono` | `0.375rem` | `0.465 0.147 24.938` → `0.505 0.19 27.518` |
| `vintage-paper` | **Vintage Paper** | publishing, newsletters, literary-journals | `Libre Baskerville` / `Lora` / `IBM Plex Mono` | `0.25rem` | `0.618 0.078 65.544` → `0.726 0.058 66.697` |
| `supabase` | **Supabase** | databases, backend-platforms, analytics | `Outfit` / `ui-serif` / `monospace` | `0.5rem / 0.375rem` | `0.835 0.13 160.908` → `0.437 0.104 156.756` |
| `catppuccin` | **Catppuccin** | code-editors, dev-portfolios, cli-docs | `Montserrat` / `Georgia` / `Fira Code` | `0.35rem / 0.375rem` | `0.555 0.25 297.016` → `0.787 0.119 304.769` |
| `ocean-breeze` | **Ocean Breeze** | fintech, travel, medical-saas | `DM Sans` / `Lora` / `IBM Plex Mono` | `0.5rem` | `0.723 0.192 149.579` → `0.773 0.153 163.223` |
| `solar-dusk` | **Solar Dusk** | creative-tools, music, podcasts | `Oxanium` / `Merriweather` / `Fira Code` | `0.3rem` | `0.555 0.146 48.998` → `0.705 0.187 47.604` |
| `cyberpunk` | **Cyberpunk** | gaming, esports, music-festivals | `Outfit` / `ui-serif` / `Fira Code` | `0.5rem` | `0.673 0.29 341.408` → `0.673 0.29 341.408` |
| `matrix-green` | **Matrix Green** | security-tools, ctf-sites, retro-terminals | `VT323` / `Georgia` / `VT323` | `0rem` | `0.869 0.278 144.466` → `0.869 0.278 144.466` |
| `quantum-rose` | **Quantum Rose** | beauty, creator-economy, fashion-drops | `Poppins` / `Playfair Display` / `Space Mono` | `0.5rem / 0.375rem` | `0.6 0.241 0.135` → `0.754 0.232 332.021` |
| `midnight-bloom` | **Midnight Bloom** | audio-apps, creative-ai, night-mode-media | `Montserrat` / `Playfair Display` / `Source Code Pro` | `0.5rem` | `0.568 0.202 283.084` → `0.568 0.202 283.084` |
| `swiss-red` | **Swiss Red** | design-agencies, architecture, editorial-magazines | `'Inter'` / `'Georgia'` / `'SF Mono'` | `0px` | `0.56 0.23 29.234` → `0.628 0.258 29.234` |

## 2. Canonical Tailwind v4 `@theme inline` Bridge

Define raw OKLCH triplets inside `:root` and `.dark` (so opacity modifiers like `bg-primary/15` work natively via `oklch(var(--primary) / 0.15)`), then bind them with `@theme inline`:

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

## 3. Core Token Comparison Across All 17 Themes

For all 44 tokens (`--chart-1..5`, `--sidebar-*`, `--shadow-*`, `--spacing`, `--letter-spacing`), run `python scripts/theme_vault.py --export <slug>`.

### 21st Platform (`21st-platform`)
- **Vibe:** Dev-tool dark zinc + electric cobalt accent, crisp hairline grid, inset top-edge card sheen
- **Fonts:** sans `"General Sans", system-ui, sans-serif` | serif `ui-serif, Georgia, Cambria, "Times New Roman", Times, serif` | mono `ui-monospace, "SF Mono", Menlo, monospace`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `1 0 0` | `0.141 0.004 285.824` |
| `--foreground` | `0.141 0.004 285.824` | `0.968 0.001 286.375` |
| `--card` | `1 0 0` | `0.141 0.004 285.824` |
| `--primary` | `0.485 0.291 264.121` | `0.485 0.291 264.121` |
| `--primary-foreground` | `1 0 0` | `1 0 0` |
| `--secondary` | `0.968 0.001 286.375` | `0.274 0.005 286.033` |
| `--muted` | `0.939 0 0` | `0.21 0.006 285.883` |
| `--muted-foreground` | `0.552 0.014 285.942` | `0.654 0.014 286.01` |
| `--accent` | `0.968 0.001 286.375` | `0.21 0.006 285.883` |
| `--border` | `0.92 0.004 286.32` | `0.274 0.005 286.033` |
| `--destructive` | `0.637 0.208 25.326` | `0.637 0.208 25.326` |
| `--radius` | `0.5rem` | `0.5rem` |
| `--letter-spacing` | `0em` | `0em` |

### Vercel (`vercel` · `947` likes)
- **Vibe:** Pure achromatic monochrome minimalism (#000 dark / near-white light) with zero hue distraction
- **Fonts:** sans `Geist, sans-serif` | serif `Georgia, serif` | mono `Geist Mono, monospace`
- **Shadow (Light):** `0px 1px 2px 0px` color `hsl(0 0% 0%)` opacity `0.18`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.99 0 0` | `0 0 0` |
| `--foreground` | `0 0 0` | `1 0 0` |
| `--card` | `1 0 0` | `0.14 0 0` |
| `--primary` | `0 0 0` | `1 0 0` |
| `--primary-foreground` | `1 0 0` | `0 0 0` |
| `--secondary` | `0.94 0 0` | `0.25 0 0` |
| `--muted` | `0.97 0 0` | `0.23 0 0` |
| `--muted-foreground` | `0.44 0 0` | `0.72 0 0` |
| `--accent` | `0.94 0 0` | `0.32 0 0` |
| `--border` | `0.92 0 0` | `0.26 0 0` |
| `--destructive` | `0.63 0.19 23.03` | `0.69 0.2 23.904` |
| `--radius` | `0.5rem` | `0.375rem` |
| `--letter-spacing` | `0em` | `0em` |

### Zen Linen (`zen-linen` · `672` likes)
- **Vibe:** Warm organic linen parchment and matte charcoal paired with Playfair Display serif contrast
- **Fonts:** sans `"Inter", sans-serif` | serif `"Playfair Display", serif` | mono `"JetBrains Mono", monospace`
- **Shadow (Light):** `0px 4px 10px 0px` color `#000000` opacity `0.1`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.919 0.017 88.003` | `0.191 0 0` |
| `--foreground` | `0.235 0 0` | `0.917 0.013 82.402` |
| `--card` | `0.953 0.016 86.426` | `0.226 0 0` |
| `--primary` | `0.301 0 0` | `0.852 0.02 100.631` |
| `--primary-foreground` | `0.917 0.018 99.616` | `0.333 0 0` |
| `--secondary` | `0.865 0.02 87.523` | `0.252 0 0` |
| `--muted` | `0.834 0.023 87.163` | `0.285 0 0` |
| `--muted-foreground` | `0.469 0.014 84.593` | `0.635 0.011 81.787` |
| `--accent` | `0.917 0.018 99.616` | `0.333 0 0` |
| `--border` | `0.843 0.023 87.162` | `0.293 0 0` |
| `--destructive` | `0.577 0.215 27.325` | `0.637 0.208 25.331` |
| `--radius` | `0.5rem` | `0.5rem` |
| `--letter-spacing` | `0.01em` | `0.01em` |

### Claude Amber (`claude-amber` · `527` likes)
- **Vibe:** Alabaster cream and warm obsidian anchored by grounded terracotta-amber primary accent
- **Fonts:** sans `Outfit, sans-serif` | serif `ui-serif, Georgia, Cambria, "Times New Roman", Times, serif` | mono `Geist Mono, ui-monospace, monospace`
- **Shadow (Light):** `0 1px 3px 0px` color `oklch(0 0 0)` opacity `0.1`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.982 0.005 95.099` | `0.268 0.004 106.643` |
| `--foreground` | `0.344 0.027 95.723` | `0.958 0.003 106.449` |
| `--card` | `0.967 0.007 97.352` | `0.293 0.002 106.509` |
| `--primary` | `0.617 0.138 39.043` | `0.672 0.131 38.756` |
| `--primary-foreground` | `1 0 0` | `0.191 0.002 106.586` |
| `--secondary` | `0.925 0.014 92.989` | `0.982 0.005 95.099` |
| `--muted` | `0.934 0.015 90.239` | `0.221 0.004 106.707` |
| `--muted-foreground` | `0.534 0.008 97.45` | `0.771 0.017 99.066` |
| `--accent` | `0.925 0.014 92.989` | `0.213 0.008 95.424` |
| `--border` | `0.885 0.007 97.363` | `0.362 0.01 106.893` |
| `--destructive` | `0.191 0.002 106.586` | `0.637 0.208 25.331` |
| `--radius` | `1rem` | `1rem` |
| `--letter-spacing` | `0em` | `0em` |

### Neo Brutalism (`neo-brutalism`)
- **Vibe:** Zero-radius high-contrast stark black borders, hard 4px offset shadows, coral/yellow/cobalt primaries
- **Fonts:** sans `DM Sans, sans-serif` | serif `ui-serif, Georgia, serif` | mono `Space Mono, monospace`
- **Shadow (Light):** `4px 4px 0px 0px` color `hsl(0 0% 0%)` opacity `1`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `1 0 0` | `0 0 0` |
| `--foreground` | `0 0 0` | `1 0 0` |
| `--card` | `1 0 0` | `0.321 0 0` |
| `--primary` | `0.649 0.237 26.973` | `0.704 0.187 23.186` |
| `--primary-foreground` | `1 0 0` | `0 0 0` |
| `--secondary` | `0.968 0.211 109.769` | `0.969 0.201 109.623` |
| `--muted` | `0.955 0 0` | `0.218 0 0` |
| `--muted-foreground` | `0.321 0 0` | `0.845 0 0` |
| `--accent` | `0.563 0.241 260.818` | `0.676 0.176 252.259` |
| `--border` | `0 0 0` | `1 0 0` |
| `--destructive` | `0 0 0` | `1 0 0` |
| `--radius` | `0px` | `0px` |
| `--letter-spacing` | `0em` | `0em` |

### Sage Garden (`sage-garden` · `519` likes)
- **Vibe:** Muted botanical sage greens on off-white limestone and deep carbon with crisp micro-shadows
- **Fonts:** sans `Antic, ui-sans-serif, sans-serif, system-ui` | serif `Signifier, Georgia, serif` | mono `JetBrains Mono, Courier New, monospace`
- **Shadow (Light):** `0px 1px 2px 0px` color `#1a1f2e` opacity `0.04`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.976 0.004 91.446` | `0.145 0 0` |
| `--foreground` | `0.242 0.03 269.883` | `0.97 0 0` |
| `--card` | `1 0 0` | `0.182 0 0` |
| `--primary` | `0.633 0.031 154.904` | `0.633 0.031 154.904` |
| `--primary-foreground` | `1 0 0` | `0 0 0` |
| `--secondary` | `0.86 0.029 119.992` | `0.218 0 0` |
| `--muted` | `0.925 0.007 88.645` | `0.218 0 0` |
| `--muted-foreground` | `0.551 0.023 264.364` | `0.706 0 0` |
| `--accent` | `0.824 0.022 136.609` | `0.371 0.025 153.982` |
| `--border` | `0.925 0.007 88.645` | `0.285 0 0` |
| `--destructive` | `0.562 0.174 26.143` | `0.637 0.208 25.331` |
| `--radius` | `0.35rem` | `0.375rem` |
| `--letter-spacing` | `0em` | `0em` |

### Elegant Luxury (`elegant-luxury` · `458` likes)
- **Vibe:** Deep burgundy and champagne warmth with Libre Baskerville serif for high-ticket brands
- **Fonts:** sans `Poppins, sans-serif` | serif `Libre Baskerville, serif` | mono `IBM Plex Mono, monospace`
- **Shadow (Light):** `1px 1px 16px -2px` color `hsl(0 63% 18%)` opacity `0.12`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.978 0.004 56.376` | `0.216 0.006 56.043` |
| `--foreground` | `0.218 0 0` | `0.97 0.001 106.424` |
| `--card` | `0.978 0.004 56.376` | `0.268 0.006 34.298` |
| `--primary` | `0.465 0.147 24.938` | `0.505 0.19 27.518` |
| `--primary-foreground` | `1 0 0` | `0.978 0.004 56.376` |
| `--secondary` | `0.963 0.038 89.094` | `0.473 0.125 46.201` |
| `--muted` | `0.943 0.007 53.444` | `0.229 0.006 56.071` |
| `--muted-foreground` | `0.444 0.01 73.639` | `0.869 0.004 56.366` |
| `--accent` | `0.962 0.058 95.617` | `0.555 0.146 48.998` |
| `--border` | `0.936 0.032 80.994` | `0.374 0.009 67.558` |
| `--destructive` | `0.444 0.161 26.899` | `0.637 0.208 25.331` |
| `--radius` | `0.375rem` | `0.375rem` |
| `--letter-spacing` | `0em` | `0em` |

### Vintage Paper (`vintage-paper` · `382` likes)
- **Vibe:** Aged book-stock cream and sepia espresso with all-serif Libre Baskerville + Lora pairing
- **Fonts:** sans `Libre Baskerville, serif` | serif `Lora, serif` | mono `IBM Plex Mono, monospace`
- **Shadow (Light):** `2px 3px 5px 0px` color `hsl(28 13% 20%)` opacity `0.12`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.958 0.015 90.236` | `0.275 0.014 57.652` |
| `--foreground` | `0.376 0.022 64.343` | `0.924 0.019 83.064` |
| `--card` | `0.991 0.01 87.47` | `0.324 0.016 59.06` |
| `--primary` | `0.618 0.078 65.544` | `0.726 0.058 66.697` |
| `--primary-foreground` | `1 0 0` | `0.275 0.014 57.652` |
| `--secondary` | `0.885 0.03 85.565` | `0.38 0.018 57.128` |
| `--muted` | `0.924 0.019 83.064` | `0.294 0.013 62.13` |
| `--muted-foreground` | `0.539 0.039 71.165` | `0.798 0.024 82.108` |
| `--accent` | `0.835 0.043 88.806` | `0.419 0.028 56.34` |
| `--border` | `0.861 0.032 84.588` | `0.38 0.018 57.128` |
| `--destructive` | `0.547 0.144 32.915` | `0.547 0.144 32.915` |
| `--radius` | `0.25rem` | `0.25rem` |
| `--letter-spacing` | `0em` | `0em` |

### Supabase (`supabase` · `386` likes)
- **Vibe:** Neutral dark graphite with crisp emerald signal green and relaxed light-mode tracking
- **Fonts:** sans `Outfit, sans-serif` | serif `ui-serif, Georgia, Cambria, "Times New Roman", Times, serif` | mono `monospace`
- **Shadow (Light):** `0px 1px 3px 0px` color `#000000` opacity `0.17`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.991 0 0` | `0.182 0 0` |
| `--foreground` | `0.205 0 0` | `0.929 0.013 255.508` |
| `--card` | `0.991 0 0` | `0.205 0 0` |
| `--primary` | `0.835 0.13 160.908` | `0.437 0.104 156.756` |
| `--primary-foreground` | `0.263 0.015 166.459` | `0.921 0.014 167.156` |
| `--secondary` | `0.994 0 0` | `0.26 0 0` |
| `--muted` | `0.946 0 0` | `0.239 0 0` |
| `--muted-foreground` | `0.244 0 0` | `0.712 0 0` |
| `--accent` | `0.946 0 0` | `0.313 0 0` |
| `--border` | `0.904 0 0` | `0.281 0 0` |
| `--destructive` | `0.552 0.193 32.727` | `0.312 0.085 29.788` |
| `--radius` | `0.5rem` | `0.375rem` |
| `--letter-spacing` | `0.025em` | `0em` |

### Catppuccin (`catppuccin` · `336` likes)
- **Vibe:** Soothing pastel-on-slate community coding palette balancing mauve primary and sky accents
- **Fonts:** sans `Montserrat, sans-serif` | serif `Georgia, serif` | mono `Fira Code, monospace`
- **Shadow (Light):** `0px 4px 6px 0px` color `hsl(240 30% 25%)` opacity `0.12`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.958 0.006 264.532` | `0.216 0.025 284.065` |
| `--foreground` | `0.435 0.043 279.325` | `0.879 0.043 272.277` |
| `--card` | `1 0 0` | `0.243 0.03 283.911` |
| `--primary` | `0.555 0.25 297.016` | `0.787 0.119 304.769` |
| `--primary-foreground` | `1 0 0` | `0.243 0.03 283.911` |
| `--secondary` | `0.857 0.014 268.476` | `0.477 0.034 278.643` |
| `--muted` | `0.906 0.012 264.507` | `0.297 0.029 276.214` |
| `--muted-foreground` | `0.547 0.034 279.084` | `0.751 0.04 273.932` |
| `--accent` | `0.682 0.145 235.382` | `0.847 0.083 210.255` |
| `--border` | `0.808 0.017 271.198` | `0.324 0.032 281.978` |
| `--destructive` | `0.55 0.216 19.809` | `0.756 0.13 2.764` |
| `--radius` | `0.35rem` | `0.375rem` |
| `--letter-spacing` | `0em` | `0em` |

### Ocean Breeze (`ocean-breeze`)
- **Vibe:** Airy cool-ice backgrounds and deep navy dark mode lit by crisp seafoam-mint green
- **Fonts:** sans `DM Sans, sans-serif` | serif `Lora, serif` | mono `IBM Plex Mono, monospace`
- **Shadow (Light):** `0px 4px 8px -1px` color `hsl(0 0% 0%)` opacity `0.1`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.975 0.013 244.251` | `0.208 0.04 265.755` |
| `--foreground` | `0.373 0.031 259.733` | `0.872 0.009 258.338` |
| `--card` | `1 0 0` | `0.279 0.037 260.031` |
| `--primary` | `0.723 0.192 149.579` | `0.773 0.153 163.223` |
| `--primary-foreground` | `1 0 0` | `0.208 0.04 265.755` |
| `--secondary` | `0.951 0.025 236.824` | `0.335 0.033 260.912` |
| `--muted` | `0.967 0.003 264.542` | `0.246 0.028 259.963` |
| `--muted-foreground` | `0.551 0.023 264.364` | `0.551 0.023 264.364` |
| `--accent` | `0.95 0.051 163.051` | `0.373 0.031 259.733` |
| `--border` | `0.928 0.006 264.531` | `0.446 0.026 256.802` |
| `--destructive` | `0.637 0.208 25.331` | `0.637 0.208 25.331` |
| `--radius` | `0.5rem` | `0.5rem` |
| `--letter-spacing` | `0em` | `0em` |

### Solar Dusk (`solar-dusk` · `326` likes)
- **Vibe:** Warm dusk-stone neutrals with burnt solar-orange highlights across light and dark modes
- **Fonts:** sans `Oxanium, sans-serif` | serif `Merriweather, serif` | mono `Fira Code, monospace`
- **Shadow (Light):** `0px 2px 3px 0px` color `hsl(28 18% 25%)` opacity `0.18`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.989 0.006 84.566` | `0.216 0.006 56.043` |
| `--foreground` | `0.366 0.025 49.608` | `0.97 0.001 106.424` |
| `--card` | `0.969 0.009 78.282` | `0.268 0.006 34.298` |
| `--primary` | `0.555 0.146 48.998` | `0.705 0.187 47.604` |
| `--primary-foreground` | `1 0 0` | `1 0 0` |
| `--secondary` | `0.828 0.075 74.44` | `0.444 0.01 73.639` |
| `--muted` | `0.936 0.022 83.264` | `0.233 0.007 67.456` |
| `--muted-foreground` | `0.553 0.012 58.071` | `0.716 0.009 56.259` |
| `--accent` | `0.9 0.05 74.989` | `0.36 0.05 229.32` |
| `--border` | `0.887 0.04 89.699` | `0.374 0.009 67.558` |
| `--destructive` | `0.444 0.161 26.899` | `0.577 0.215 27.325` |
| `--radius` | `0.3rem` | `0.3rem` |
| `--letter-spacing` | `0em` | `0em` |

### Cyberpunk (`cyberpunk`)
- **Vibe:** High-chroma neon magenta/cyan accents on nocturnal midnight indigo (use strictly for gaming/cyber themes)
- **Fonts:** sans `Outfit, sans-serif` | serif `ui-serif, Georgia, serif` | mono `Fira Code, monospace`
- **Shadow (Light):** `0px 4px 8px -2px` color `hsl(0 0% 0%)` opacity `0.1`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.982 0.002 247.839` | `0.165 0.035 281.829` |
| `--foreground` | `0.165 0.035 281.829` | `0.951 0.007 260.732` |
| `--card` | `1 0 0` | `0.254 0.061 281.142` |
| `--primary` | `0.673 0.29 341.408` | `0.673 0.29 341.408` |
| `--primary-foreground` | `1 0 0` | `1 0 0` |
| `--secondary` | `0.96 0.02 286.016` | `0.254 0.061 281.142` |
| `--muted` | `0.96 0.02 286.016` | `0.212 0.052 280.992` |
| `--muted-foreground` | `0.165 0.035 281.829` | `0.624 0.05 278.105` |
| `--accent` | `0.89 0.174 171.269` | `0.89 0.174 171.269` |
| `--border` | `0.92 0.009 225.088` | `0.328 0.083 280.789` |
| `--destructive` | `0.654 0.235 34.037` | `0.654 0.235 34.037` |
| `--radius` | `0.5rem` | `0.5rem` |
| `--letter-spacing` | `0em` | `0em` |

### Matrix Green (`matrix-green`)
- **Vibe:** Locked dark CRT phosphor-green terminal aesthetic with VT323 bitmap display and zero radius
- **Fonts:** sans `"VT323", "Courier New", monospace` | serif `Georgia, serif` | mono `"VT323", monospace`
- **Shadow (Light):** `0px 0px 10px 1px` color `#00FF41` opacity `0.2`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0 0 0` | `0 0 0` |
| `--foreground` | `0.869 0.278 144.466` | `0.869 0.278 144.466` |
| `--card` | `0.115 0 0` | `0.115 0 0` |
| `--primary` | `0.869 0.278 144.466` | `0.869 0.278 144.466` |
| `--primary-foreground` | `0 0 0` | `0 0 0` |
| `--secondary` | `0.305 0.104 142.495` | `0.305 0.104 142.495` |
| `--muted` | `0.189 0.064 142.495` | `0.189 0.064 142.495` |
| `--muted-foreground` | `0.564 0.187 143.245` | `0.564 0.187 143.245` |
| `--accent` | `0.869 0.278 144.466` | `0.869 0.278 144.466` |
| `--border` | `0.305 0.104 142.495` | `0.305 0.104 142.495` |
| `--destructive` | `0.628 0.258 29.234` | `0.628 0.258 29.234` |
| `--radius` | `0rem` | `0rem` |
| `--letter-spacing` | `0.1em` | `0.1em` |

### Quantum Rose (`quantum-rose`)
- **Vibe:** Expressive rose-magenta identity over tinted blush light and deep plum-slate dark
- **Fonts:** sans `Poppins, sans-serif` | serif `Playfair Display, serif` | mono `Space Mono, monospace`
- **Shadow (Light):** `0px 3px 0px 0px` color `hsl(330 70% 30% / 0.12)` opacity `0.18`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.969 0.019 343.934` | `0.181 0.054 313.716` |
| `--foreground` | `0.443 0.165 352.376` | `0.862 0.131 326.636` |
| `--card` | `0.984 0.011 339.329` | `0.24 0.066 313.234` |
| `--primary` | `0.6 0.241 0.135` | `0.754 0.232 332.021` |
| `--primary-foreground` | `1 0 0` | `0.161 0.049 327.567` |
| `--secondary` | `0.923 0.07 326.127` | `0.318 0.092 319.647` |
| `--muted` | `0.943 0.036 344.26` | `0.27 0.077 312.353` |
| `--muted-foreground` | `0.574 0.173 352.054` | `0.712 0.162 327.113` |
| `--accent` | `0.877 0.083 344.885` | `0.356 0.12 325.765` |
| `--border` | `0.888 0.075 344.387` | `0.328 0.12 313.539` |
| `--destructive` | `0.583 0.191 6.341` | `0.654 0.244 7.174` |
| `--radius` | `0.5rem` | `0.375rem` |
| `--letter-spacing` | `0em` | `0em` |

### Midnight Bloom (`midnight-bloom`)
- **Vibe:** Deep nocturnal indigo-violet surfaces balanced with crisp luminous violet-blue accents
- **Fonts:** sans `Montserrat, sans-serif` | serif `Playfair Display, serif` | mono `Source Code Pro, monospace`
- **Shadow (Light):** `0px 5px 10px -2px` color `hsl(0 0% 0%)` opacity `0.1`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `0.982 0 0` | `0.23 0.012 264.293` |
| `--foreground` | `0.321 0 0` | `0.922 0 0` |
| `--card` | `1 0 0` | `0.321 0.008 223.666` |
| `--primary` | `0.568 0.202 283.084` | `0.568 0.202 283.084` |
| `--primary-foreground` | `1 0 0` | `1 0 0` |
| `--secondary` | `0.821 0.072 249.348` | `0.339 0.179 301.685` |
| `--muted` | `0.82 0.021 91.616` | `0.387 0 0` |
| `--muted-foreground` | `0.538 0 0` | `0.715 0 0` |
| `--accent` | `0.648 0.064 117.426` | `0.675 0.141 261.338` |
| `--border` | `0.87 0 0` | `0.387 0 0` |
| `--destructive` | `0.637 0.208 25.331` | `0.637 0.208 25.331` |
| `--radius` | `0.5rem` | `0.5rem` |
| `--letter-spacing` | `0em` | `0em` |

### Swiss Red (`swiss-red`)
- **Vibe:** International Typographic Style: razor-sharp 0px grid, Swiss vermilion red, ochre accent, hard 3px shadow
- **Fonts:** sans `'Inter', 'Helvetica Neue', Helvetica, Arial, sans-serif` | serif `'Georgia', serif` | mono `'SF Mono', 'Courier New', monospace`
- **Shadow (Light):** `3px 3px 0px 0px` color `hsl(0,0%,0%)` opacity `1`

| Token | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- |
| `--background` | `1 0 0` | `0 0 0` |
| `--foreground` | `0 0 0` | `1 0 0` |
| `--card` | `1 0 0` | `0.146 0 0` |
| `--primary` | `0.56 0.23 29.234` | `0.628 0.258 29.234` |
| `--primary-foreground` | `1 0 0` | `1 0 0` |
| `--secondary` | `0 0 0` | `1 0 0` |
| `--muted` | `0.97 0 0` | `0.238 0 0` |
| `--muted-foreground` | `0.51 0 0` | `0.765 0 0` |
| `--accent` | `0.841 0.173 84.201` | `0.853 0.171 86.751` |
| `--border` | `0 0 0` | `1 0 0` |
| `--destructive` | `0.531 0.218 29.234` | `0.649 0.237 26.973` |
| `--radius` | `0px` | `0px` |
| `--letter-spacing` | `-0.02em` | `-0.02em` |

## 4. Additional Reference: `Modern Minimal` (`883` likes)

- **Dark (full 44 OKLCH vars stored in `data/themes.json` → `partial_reference_themes.modern-minimal`):** `--background: 0.205 0 0`, `--foreground: 0.922 0 0`, `--card: 0.269 0 0`, `--primary: 0.623 0.188 259.815`, `--accent: 0.379 0.138 265.522`, `--muted: 0.239 0 0`, `--muted-foreground: 0.715 0 0`, `--border: 0.371 0 0`, `--radius: 0.375rem`.
- **Light core (from theme card):** `#ffffff` bg, `#333333` fg, `#3b82f6` primary, `#f3f4f6` secondary, `#e0f2fe` accent, `#f9fafb` muted.

## 5. Complete 100 Built-In Editor Presets Index

Verified from `https://21st.dev/community/themes/editor` preset combobox:

`Vercel`, `Modern Minimal`, `Zen Linen`, `Claude Amber`, `Sage Garden`, `Claude`, `Lime Frost`, `Elegant Luxury`, `Twitter`, `Supabase`, `Vintage Paper`, `Graphite Mono`, `Amber Slate`, `Catppuccin`, `Solar Dusk`, `Azure Mono`, `T3 Chat`, `Indigo Mono`, `Nature`, `Amber Hearth`, `Doom 64`, `Candyland`, `Ocean Breeze`, `Graphite`, `Claude Azure`, `Cyberpunk`, `Mono`, `Kodama Grove`, `Mint Signal`, `Neo Brutalism`, `Clean Slate`, `Notebook`, `Amber Minimal`, `Bubblegum`, `Sage Mist`, `Amethyst Haze`, `Darkmatter`, `Retro Arcade`, `Perpetuity`, `Sunset Horizon`, `Caffeine`, `WhatsApp`, `Indigo Harbor`, `Matrix Green`, `Camel Linen`, `Cosmic Night`, `Mocha Mousse`, `Indigo Frost`, `Cobalt Mono`, `Tangerine`, `Northern Lights`, `Violet Dusk`, `Neon Block`, `Harbor Steel`, `Bold Tech`, `Starry Night`, `Soft Pop`, `Quantum Rose`, `Chalk Slate`, `Swiss Red`, `Ember Dawn`, `baroworks`, `Wikipedia`, `Claymorphism`, `Violet Disco`, `Cobalt Mist`, `ProMotor Wow`, `Supabase Sage`, `Neon Onyx`, `Coral Noir`, `Pastel Dreams`, `Scarlet Snow`, `Azure Pro`, `Midnight Bloom`, `Slate Haze`, `Emerald Spring`, `Claude Crimson`, `Bain`, `Rosewood Clay`, `Verdant Sky`, `Sage Moss`, `Rose Quartz`, `Violet Dusk Linen`, `Amber Mono`, `Azure Flow`, `Slate Linen`, `Twitter Azure`, `Mint Slate`, `Copper Clay`, `Rosé Pine`, `Crimson Terminal`, `Amber Mono Linen`, `Cobalt Field`, `Sakura Dawn`, `OpenProfile`, `Emerald Sun`, `Cyan Dawn`, `Slate Minimal`, `Shopify`, `Inkwell Mono`

## 6. Anti-Slop Theme Selection Rules

1. **Default away from cold `#0a0a0a` + purple** unless the domain is literally gaming/audio (`cyberpunk`, `midnight-bloom`).
2. **Match radius + shadow geometry to brand voice:** `0px` + hard offset shadow (`neo-brutalism`, `swiss-red`) for editorial/agency authority; `0.375–0.5rem` + subtle hairline (`vercel`, `21st-platform`, `supabase`) for developer SaaS; `0.5–1rem` + warm cream/obsidian (`zen-linen`, `claude-amber`) for AI & human-first tools.
3. **Warm neutrals read more crafted than flat gray:** shift `C` to `0.004–0.023` around hue `80–106` (warm stone/linen) or `244–286` (cool slate/zinc).
4. **Arabic / RTL safety:** regardless of preset `--letter-spacing` (e.g. `matrix-green` `0.1em`, `supabase` `0.025em`, `swiss-red` `-0.02em`), always override Arabic text elements to `letter-spacing: 0` so cursive ligatures never fracture.
