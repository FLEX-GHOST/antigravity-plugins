---
name: threejs-webgl
description: >-
  Complete Three.js, WebGL, GLSL shader, Threepipe/WebGI, and React Three Fiber
  3D web engineering hub consolidating 14 progressive-disclosure references. Use
  when building interactive 3D scenes, hero canvases, photorealistic product
  viewers, custom GLSL shaders, PBR materials, lighting rigs, post-processing,
  WebAR experiences, or optimizing WebGL frame budgets.
license: MIT
---

# Three.js, WebGL & React Three Fiber Hub

Load only the specific reference manual(s) required for the current 3D task (keep at most 1–2 active WebGL contexts per landing page and always dispose geometries, materials, textures, and render targets on unmount).

## Progressive-Disclosure Reference Library (14 Manuals)

| Domain | Manual | Coverage |
| :--- | :--- | :--- |
| `threejs-animation` | [animation.md](references/animation.md) | Keyframe, skeletal and morph-target animation, procedural motion and clip blending, on WebGL or with WebGPU and TSL. Use when a... |
| `threejs-asset-pipeline` | [asset-pipeline.md](references/asset-pipeline.md) | Shrinking glTF assets for three.js with gltf-transform: inspect, validate and optimize commands, Draco, meshopt and quantizatio... |
| `threejs-fundamentals` | [fundamentals.md](references/fundamentals.md) | Three.js scene setup: scenes and fog, cameras, the renderer and tone mapping, the animation loop, object hierarchies, transform... |
| `threejs-geometry` | [geometry.md](references/geometry.md) | Creating and shaping three.js geometry: built-in shapes, 3D text, vertex buffers and attributes, merging, instancing, batching,... |
| `threejs-interaction` | [interaction.md](references/interaction.md) | Picking with raycasting, camera controls, transform gizmos, drag, hover and box selection for three.js, identical under WebGL a... |
| `threejs-lighting` | [lighting.md](references/lighting.md) | Light types and physical units, shadow maps, HDR environment lighting, light probes, and lighting performance, on WebGL or with... |
| `threejs-loaders` | [loaders.md](references/loaders.md) | Loading three.js assets: glTF with Draco, meshopt and KTX2 compression, other model formats, textures, HDR and EXR environments... |
| `threejs-materials` | [materials.md](references/materials.md) | Choosing and configuring three.js materials - unlit, diffuse, specular, PBR, toon, point and line materials - shared properties... |
| `threejs-performance` | [performance.md](references/performance.md) | Measuring and optimizing three.js speed: render statistics, memory counters, fewer draw calls via merging, instancing, batching... |
| `threejs-postprocessing` | [postprocessing.md](references/postprocessing.md) | Three.js post-processing: composer pass chains, built-in renderer effects, and the WebGPU/TSL node pipeline — bloom, depth of f... |
| `threejs-react-three-fiber` | [react-three-fiber.md](references/react-three-fiber.md) | Building three.js scenes from React with React Three Fiber and drei: renderer setup, the scene graph as JSX, frame-loop, state ... |
| `threejs-shaders` | [shaders.md](references/shaders.md) | Custom GLSL vertex and fragment shaders: uniforms, varyings, shader chunks, extending built-in materials, instanced attributes,... |
| `threejs-textures` | [textures.md](references/textures.md) | Three.js textures: image loading, color spaces, UV channels and transforms, texture types from canvas to HDR and KTX2, render t... |
| `threepipe-webgi-xr` | [threepipe-webgi-and-xr.md](references/threepipe-webgi-and-xr.md) | Photorealistic product viewers (`threepipe` + `@threepipe/webgi-plugins` SSR/SSGI/Bloom/DoF Free Forever), `@paper-design/shaders` (Apache-2.0), `cables.gl` (MIT), `PlayCanvas Editor`, `8th Wall` WebAR (free/MIT Feb 2026), `phoria2`, and commercial license trap checks |

## Core Guardrails

- **Context Budget & Cleanup:** Call `.dispose()` on geometries, materials, and textures on component unmount or route transitions. Prefer `damping` + capped `devicePixelRatio` (`Math.min(window.devicePixelRatio, 2)`).
- **Reduced Motion & Fallback:** Honor `prefers-reduced-motion: reduce` (render a clean static keyframe or pause orbit/shader loops) and provide an accessible poster/fallback when WebGL context creation fails (`webglcontextlost`).
- **Off-Screen Pausing:** Pause `requestAnimationFrame` loops with `IntersectionObserver` when the canvas scrolls out of the viewport.
- **Scroll-Linked WebGL Sync (Lenis):** When pairing a WebGL/R3F canvas with **Lenis** smooth scroll, pass `autoRaf: false`, run Lenis **before** the Three.js/GSAP render callback (`Tempus` `order: -1` or negative priority), align pinned overlays with `Math.round(lenis.scroll)` to prevent 1-frame / 1px stop jitter, and inspect `gsap-scrolltrigger/references/smooth-scroll-and-lenis.md`.
- **Brief Appropriateness:** Use 3D/WebGL where the product genuinely benefits (interactive hardware, tech/AI worlds, spatial data, portfolios); never slap heavy floating 3D primitives onto content-first editorial or local-business pages.
