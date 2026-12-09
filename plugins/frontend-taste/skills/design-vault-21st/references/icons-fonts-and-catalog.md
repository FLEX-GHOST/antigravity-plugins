# Icons (17,579), Fonts (122) & 78-Category `21st.dev` Taxonomy

Verified directly from `https://21st.dev/community/icons`, `/community/themes/editor`, `/community/libraries`, and the main catalog sidebar/footer (`2026-12-08`).

## 1. All Open-Source Icon Libraries & Offline Real SVG Vault (`29,107` Live / `1,556` Bundled Offline)

Verified directly from `https://21st.dev/community/icons` (**29,107 icons** across **Phosphor, Tabler, Hugeicons, Remix, Lucide, Heroicons, Material Line** + **Solar Bold-Duotone** for Apple/Glass sidebars).

### Mandatory Anti-Primitive & Anti-AI-Cliché Icon Governance (CRITICAL)
- **STRICTLY BAN hand-typed 1–2 path geometric guesses** (e.g. raw `<circle><line/>`, `<rect><path d="M8 12h8"/>`, crude triangles) for sidebars, docks, toolbars, buttons, or dashboards.
- **STRICTLY BAN repetitive AI-Slop Icon Clichés:** Never stamp **4-square Bento/Dashboard grid icons (`widget-5`, `LayoutGrid`)**, **Sparkles / Magic Wand / Stars** (`sparkles`, `magic-stick`), **Rocket**, **Lightning/Zap**, **Brain**, **Robot**, or **raw Emoji** as reflexive generic feature or sidebar icons. Every icon MUST depict the specific literal object or action of that domain (`aperture` for Optics, `droplets` for Liquid Glass, `book-open-text` for Books, `pen-tool` for Pens, `folder-closed` for Archive, `shirt` for Apparel, `credit-card` for Checkout, `key-round` for Auth, `languages` for RTL). If no literal icon earns its place, omit the icon and let typography speak.
- **Brand-Matched Library Selection Playbook (Never Force One Set Everywhere):**
  - Sharp `0–2px` architectural corners → **Remix Line** (square terminals, 90° interiors)
  - Rounded / pill modern UI → **Lucide `2px`** or **Hugeicons** (rounded caps & joins)
  - Light display typography (`<= 300`) → **Phosphor Light (`1.125px`)**
  - Bold display typography (`>= 700`) → **Phosphor Bold (`2.25px`)** or **Solar Bold-Duotone**
  - Medium editorial type (`400–500`) → **Heroicons Outline (`1.5px`)** or **Tabler (`1.75px`)**
  - Micro icons (`<= 14px`) & tinted status badges → **Filled style** (thin strokes look wiry below `16px`)
- **Optical Unity & Grid Discipline:** Use **one** icon family and **one** consistent effective stroke (`strokeWidth × renderedPx / viewBoxWidth`) per screen; keep icon containers `flex: none` in even pixel boxes (`16/20/24px`); optically nudge triangular play buttons `+1px` right.
- **ALWAYS pull verified SVGs from the bundled offline vault (`data/icons-vault.json` — `1,564` real SVGs across 8 families)** or install the official React/Iconify library:
  ```bash
  python scripts/theme_vault.py --icons --icon-search "book" --family lucide --svg
  python scripts/theme_vault.py --icons --icon-search "calendar" --family ph --svg
  python scripts/theme_vault.py --icons --icon-search "folder" --family hugeicons --svg
  ```

Total indexed on `21st.dev/community/icons`: **29,107 icons** (**2,542 animated on hover**), exportable as **React**, **SVG**, **Vue**, and **React Native** with floating toolbar sizes (`16`, `20`, `24`, `28`, `32`, `48`, `64` px), stroke control (`1`, `1.5`, `2`, `2.5` + `Keep width absolute`), and style toggles (`Outlined`, `Filled`, `Duotone`).

| # | Library | Maker | Catalog / Browseable | License | `viewBox` | Geometry / Default Stroke | Animated | When to Pick |
| :- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Phosphor Icons** | Phosphor Icons | `9,072` / `1,512` | `MIT` | `0 0 256 256` | Fill paths; weights `Thin 0.75px`, `Light 1.125px`, `Regular 1.5px`, `Bold 2.25px`, `Fill`, `Duotone` | No | Editorial, luxury, expressive UI needing duotone or razor-thin icons (`@phosphor-icons/react`) |
| 2 | **Tabler Icons** | Paweł Kuna | `6,184` / `5,130` | `MIT` | `0 0 24 24` | Stroke `currentColor`, default `2px` (supports `1–2.5`) | No | Dense SaaS dashboards, admin tools, docks (`@tabler/icons-react`) |
| 3 | **Hugeicons** | Hugeicons Pro | `5,065` / `5,271` | `MIT` | `0 0 24 24` | Stroke `currentColor`, default `2px` | `206` | Rounded modern consumer apps (`@hugeicons/react`) |
| 4 | **Remix Icon** | Remix Design | `3,188` / `1,669` | `Apache-2.0` | `0 0 24 24` | **Fill-based** `currentColor` (`Outlined` & `Filled`, no stroke slider) | No | Rock-solid optical weight at `16–20px` with zero stroke distortion (`@remixicon/react`) |
| 5 | **Lucide** | Lucide | `1,768` / `2,814` | `ISC` | `0 0 24 24` | Stroke `2px` (`round`/`round`) | `1,046` | Canonical `shadcn/ui` default; drop to `strokeWidth={1.5}` for refined headings (`lucide-react`) |
| 6 | **Heroicons** | Tailwind Labs | `1,288` / `640` | `MIT` | `0 0 24 24` | Stroke `1.5px` (`round`/`round`) + `20×20` mini & `16×16` micro solids | `316` | Tailwind marketing/app UI needing softer `1.5px` rhythm (`@heroicons/react`) |
| 7 | **Material Line (`line-md`)** | Vjacheslav Trushkin | `1,218` / `543` | `MIT` | `0 0 24 24` | Stroke `2px` with `stroke-dasharray` draw transitions | `543` (all) | Zero-JS SVG draw-in & state reveal icons (`@iconify-json/line-md`) |
| 8 | **AnimateIcons / Lucide** | Avijit Dey | `580` | `MIT` | `0 0 24 24` | Animated React Lucide | Yes | Interactive toolbars, floating docks |
| 9 | **Lucide Animated** | dmytro | `466` | `MIT` | `0 0 24 24` | Animated React Lucide | Yes | Micro-interaction buttons & nav triggers |
| 10 | **Heroicons Animated** | Aniket Pawar | `316` | `MIT` | `0 0 24 24` | Animated React `1.5px` Heroicons | Yes | Sidebar toggles & status controls |
| 11 | **AnimateIcons / Hugeicons** | Hugeicons Pro | `206` | `MIT` | `0 0 24 24` | Animated React Hugeicons | Yes | Friendly consumer micro-interactions |

> **Consistency rule:** Never mix two stroke icon families on the same screen (e.g., `2px` Lucide beside `1.5px` Heroicons or sharp Remix). Pick **one** family per project and unify stroke with a CSS custom property.

### Verified SVG Recipes (`--icon-stroke` & Hover-Draw)

```xml
<svg width="24" height="24" viewBox="0 0 24 24" fill="none"
  class="[&_*]:[stroke-width:var(--icon-stroke,1.75)]"
  stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="m14 12 4 4 4-4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0" />
  <path d="M18 16V7" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0" />
</svg>
```

- **Hover path-draw:** animate `stroke-dashoffset: 1 -> 0` over `280ms cubic-bezier(0.16, 1, 0.3, 1)` using normalized `pathLength="1"` (works for any path length without measuring `getTotalLength()`).
- **Absolute stroke width:** add `vector-effect="non-scaling-stroke"` when scaling an icon above `32px` so a `1.5px` stroke does not inflate to `4px`.

### 38 Semantic Icon Categories (with Counts)
`Interface General` (1,462), `Arrows` (1,255), `Devices & Signals` (977), `Typography` (972), `Things` (891), `Folders & Files` (867), `Social Media & Brands` (770), `Shopping & Payment` (748), `Communication` (745), `Forms & Shapes` (668), `Layout` (605), `Code` (479), `Statistics & Charts` (465), `Photography & Video` (415), `Location` (412), `People` (394), `Security` (392), `Food` (379), `Sound & Music` (364), `Nature & Energy` (346), `Time & Date` (345), `Building` (344), `Emoji` (342), `Vehicles & Aircrafts` (341), `Weather` (320), `Edit` (304), `Health & Medical` (245), `Furniture & Household` (200), `Gaming` (199), `Sports` (198), `Hands` (194), `AI & Magic` (193), `Crypto` (183), `Filter & Settings` (119), `Clouds` (109), `Keyboard` (46), `Accessibility` (26), `Augmented Reality` (21).

---

## 2. Verified Typography Directory (`/community/themes/editor` & `21st.dev`)

### Proven High-Craft Pairings Observed on `21st.dev`
| Archetype | Display / Sans | Editorial Serif Accent | Monospace | Display Tracking / LH |
| :--- | :--- | :--- | :--- | :--- |
| **Platform Dev-Tool** | `General Sans` (500/600) | `Averia Serif Libre` | `Geist Mono` | `-0.032em` / `1.04` |
| **Minimal Monochrome** | `Geist` | `Georgia` | `Geist Mono` | `-0.025em` / `1.06` |
| **Warm Editorial Linen** | `Inter` / `DM Sans` | `Playfair Display` (italic accent) | `JetBrains Mono` | `0.01em` body / `-0.02em` H1 |
| **Humanist AI App** | `Outfit` | `Source Serif 4` | `Geist Mono` | `-0.02em` / `1.08` |
| **Boutique Luxury** | `Poppins` / `Plus Jakarta Sans` | `Libre Baskerville` | `IBM Plex Mono` | `-0.015em` / `1.10` |
| **Vintage Publishing** | `Libre Baskerville` | `Lora` | `IBM Plex Mono` | `0em` / `1.12` |
| **Neo-Brutalist** | `DM Sans` | — | `Space Mono` | `-0.025em` / `1.02` |
| **Swiss Grid** | `Space Grotesk` / `Manrope` | `Georgia` | `IBM Plex Mono` | `-0.02em` / `1.02` |
| **Arabic / Bilingual RTL** | `IBM Plex Sans Arabic` / `Cairo` / `Tajawal` / `Readex Pro` | `Amiri` / `Noto Naskh Arabic` | `IBM Plex Mono` (wrapped in `<bdi>`) | **`0` (mandatory on Arabic)** / `1.65–1.85` body |

### Complete Editor Font Lists (122 Families)
- **Sans (51):** `System UI`, `Inter`, `Roboto`, `Open Sans`, `Lato`, `Poppins`, `Montserrat`, `Nunito`, `Source Sans Pro`, `Ubuntu`, `PT Sans`, `Oswald`, `Raleway`, `Noto Sans`, `Work Sans`, `Fira Sans`, `Rubik`, `Karla`, `Outfit`, `Plus Jakarta Sans`, `DM Sans`, `Quicksand`, `Lexend`, `Manrope`, `Space Grotesk`, `IBM Plex Sans`, `Red Hat Display`, `Barlow`, `Mulish`, `Public Sans`, `Heebo`, `Oxygen`, `Dosis`, `Comfortaa`, `Mukti`, `Titillium Web`, `Varela Round`, `Assistant`, `Asap`, `Hind`, `Cabin`, `Merriweather Sans`, `Exo`, `Arimo`, `Bitter`, `Abel`, `Antic Slab`, `Questrial`, `Pontano Sans`, `Maven Pro`, `Cantarell` *(plus Fontshare/Vercel standards: `General Sans`, `Geist`, `Satoshi`, `Cabinet Grotesk`)*.
- **Serif (41):** `System Serif`, `Georgia`, `Times New Roman`, `Playfair Display`, `Lora`, `Merriweather`, `Source Serif 4`, `Crimson Text`, `Libre Baskerville`, `Old Standard TT`, `Cormorant Garamond`, `Noto Serif`, `PT Serif`, `Droid Serif`, `Vollkorn`, `Bitter`, `Arvo`, `Rokkitt`, `Neuton`, `Alegreya`, `Cardo`, `Gentium Plus`, `Spectral`, `Frank Ruhl Libre`, `Unna`, `Adamina`, `Amethysta`, `Arapey`, `Artifika`, `Bree Serif`, `Coustard`, `Domine`, `Fanwood Text`, `Gilda Display`, `Goudy Bookletter 1911`, `Inika`, `Junge`, `Kameron`, `Kreon`, `Mate`, `Noticia Text`.
- **Mono (30):** `System Mono`, `JetBrains Mono`, `Fira Code`, `Source Code Pro`, `Monaco`, `Consolas`, `Roboto Mono`, `Ubuntu Mono`, `Courier New`, `Space Mono`, `PT Mono`, `Inconsolata`, `Courier Prime`, `IBM Plex Mono`, `Anonymous Pro`, `Droid Sans Mono`, `Oxygen Mono`, `Noto Sans Mono`, `Red Hat Mono`, `Overpass Mono`, `Share Tech Mono`, `VT323`, `Nova Mono`, `Major Mono Display`, `Cutive Mono`, `B612 Mono`, `Azeret Mono`, `Martian Mono`, `Syne Mono`, `Xanh Mono`.

---

## 3. Complete `21st.dev` 78-Category Catalog Map

URL pattern: `https://21st.dev/community/components/s/<slug>`

### Marketing Blocks (29)
`announcement` (71), `ascii` (`/community/ascii`), `background` (365), `border` (111), `cta` (501), `clients` (17), `comparison` (31), `dock` (49), `faq` (191), `features` (318), `footer` (65), `gallery` (272), `gradients` (`/community/gradients`), `hero` (1,152, plus `animated-hero`), `hook` (51), `image` (428), `map` (51), `marquee` (113), `navigation-menu` (477), `pricing-section` (216), `scroll-area` (293), `shaders` (`/community/shaders`), `stat` (153), `steps` (124), `team` (119), `testimonials` (161), `text` (663), `timeline` (74), `video` (162).

### UI Components (49)
`accordion` (234), `ai-chat` (248), `alert` (240), `avatar` (597), `badge` (605), `button` (2,043), `calendar` (239), `card` (1,780), `carousel` (239), `data-visualization` (246), `checkbox` (238), `cursor` (152), `dashboard` (400), `date-picker` (250), `modal` (328), `dropdown` (506), `empty-state` (77), `file-tree` (61), `upload-download` (154), `form` (1,522), `globe` (41), `grid` (620), `icon` (851), `input` (949), `link` (354), `list` (349), `menu` (287), `notification` (247), `number` (54), `onboarding` (53), `pagination` (130), `popover` (179), `profile` (270), `progress` (375), `radio-group` (152), `search` (218), `select` (316), `sidebar` (95), `sign-in` (103), `sign-up` (58), `slider` (217), `spinner` (480), `table` (313), `tabs` (239), `chip` (74), `textarea` (187), `toast` (79), `toggle` (532), `tooltip` (267).

### Notable Indexed Open-Source Ecosystems (`187` libraries + `602` shadcn directory entries)
`shadcn/ui`, `Aceternity UI`, `Magic UI`, `Origin UI`, `Geist`, `Kokonut UI`, `8bitcn`, `Kibo UI`, `ReUI`, `HextaUI`, plus **138** indexed open-source reference apps (`/community/apps`: Excalidraw, Immich, Hoppscotch, AFFiNE, Memos, Plane, Jellyfin, Twenty).

### Media & Transport Icon Discipline (Apple HIG / SF-Symbols Standard)
- **Zero Text/Unicode Transport Glyphs:** Strictly ban ASCII `-15` / `+15` or Unicode dingbats (`▶`, `❚❚`, `⏮`, `⏭`) in audio/video players. Pull rounded filled vector silhouettes from `icons-vault.json` (`1,571` SVGs): `ph:play-fill`, `ph:pause-fill`, `ph:rewind-fill`, `ph:fast-forward-fill`, `ph:speaker-high-fill`, `ph:speaker-slash-fill`, paired with `lucide:maximize-2` and `lucide:x` for lightbox zoom/dismiss.
- **Centroid-Checked Optical Play Alignment (Never Double-Shift!):** Compute the triangle's visual centroid `(2 * x_left + x_tip) / 3` against `viewBoxWidth / 2`. Only apply a small right nudge (`~1–2%` of width) when a play icon's bounding box is symmetrically centered (`x_left + x_tip == vbW`). **Never double-shift icon libraries like Phosphor (`ph:play-fill` spans `x: 64..240` inside `0..256`, already right-shifted inside its `viewBox`)** — adding extra CSS `translateX` on top pushes the triangle visibly off-center to the right.
