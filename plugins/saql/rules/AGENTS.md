# SAQL 3D Stores Directive (`v1.0.0`)

> **Scope Guard:** This directive applies whenever building, modifying, auditing, or polishing a **SAQL (`صَقْل`) 3D storefront**, procedural C++17 product scene (`product.cpp` / `views.json` / `build.py`), or interactive 3D product showcase built with the `saql` plugin. Do not apply SAQL's zero-image-generation ban to unrelated non-SAQL requests.

## 1. Skill Routing (`2` Progressive-Disclosure Skills)

| Domain | Load Skill | Core Scope |
| :--- | :--- | :--- |
| **Core 3D Storefront & C++17 Engine** | `saql` | Zero-imagegen procedural C++17 rendering (`product.cpp`, `views.json`, `engine/saql.hpp`, `engine/render.cpp`, `engine/viewer.js`), project bootstrap via `scripts/saql_init.py`, layout, motion, WebGL 2 interaction, cart integration, and `build.py`/`audit.py`/`verify.py` verification |
| **Phase-2 Studio Visual Polish** | `saql-studio-polish` | Neutral-gray form inspection, 3-point studio lighting, PBR material calibration (metal, glass, liquid, fabric, paper, baked food, glaze), contact shadows, motion continuity, and 60fps (`16.7 ms`) / 30fps (`33.3 ms`) frame-budget profiling |

## 2. Non-Negotiable SAQL Invariants (For SAQL Projects)

1. **Strict Zero Image Generation & Zero Imported Raster Assets:** Never invoke, call, or delegate to any image-generation tool, service, or model (even for previews, thumbnails, banners, backgrounds, or planning) inside a SAQL project. Never import external stock photos or hide raster data inside CSS `url()`, SVG `<image>`, `<video>`, or `data:image/*` URIs.
2. **Single Procedural C++17 Source of Truth:** Author every product mesh, part pivot, travel vector, axis, and material procedurally in `product.cpp` using `engine/saql.hpp`, declare every view/variant in `views.json`, and compile via `python build.py` to generate both the static PNG fallbacks/catalog shots (`generated/*.png`) and the shared live WebGL 2 mesh (`generated/scene.js`).
3. **Clean Workspace Scaffolding:** Bootstrap any new SAQL project directory via `skills/saql/scripts/saql_init.py <target_dir> [--with-example]` instead of copying engine files manually or placing untracked SVG/image files inside the storefront tree (which `audit.py` rejects).
4. **Live Above-the-Fold Hero & Unified Variant Registry:** Render the live WebGL 2 canvas immediately on `index.html` with explicit CSS dimensions, back it with `generated/hero.png` for loading/fallback/reduced-motion states, and drive every option switch (mesh parts, colors, thumbnails, price, availability, cart items) from one single source-of-truth registry.
5. **Empirical Verification Gate:** Never claim a SAQL storefront is complete without running `python build.py` and `python audit.py` (plus `python verify.py` when Playwright is available), confirming valid SHA-256 manifests in `generated/build.json` and zero untracked assets. If a C++17 compiler (`g++`, `clang++`, `c++`, `cl`, `zig`, or `CXX`) or Playwright is unavailable in the environment, report the exact blocker honestly — never fall back to image generation.
