# Media Scrubbing, Transport Morph, Proximity Lightbox & Anti-Sound-Slop Foley

Progressive-disclosure engineering standard for audio/video players, Liquid Glass lightboxes, and tactile web audio.

## 1. Strict Commit-on-Release Audio/Video Scrubbing (Zero Speed-Up/Stutter)

**NEVER** assign `audio.currentTime` or `video.currentTime` inside `pointermove` while dragging a timeline scrubber. Setting `currentTime` at 60–120Hz causes browser decoders to play rapid micro-chunks, producing chipmunk speed-up artifacts and stutter.

Match YouTube / Video.js v10 / Spotify Web architecture:
1. On `pointerdown`: call `setPointerCapture(e.pointerId)`, set `isScrubbing = true`, compute `scrubRatio = clamp((clientX - left) / width, 0, 1)`, and update **only** the visual progress fill, refractive droplet thumb, and floating timestamp preview (`0:00`).
2. On `pointermove`: while `isScrubbing`, continue updating **only** visual scrubber DOM / CSS variables (never touch `media.currentTime`).
3. On `pointerup`: commit `media.currentTime = scrubRatio * media.duration` **exactly once**, record `ignoreTimeUpdateUntil = performance.now() + 260` (stale `timeupdate` guard), and release capture.
4. On `pointercancel`: set `isScrubbing = false` and restore visual scrubber to real `media.currentTime / duration` without seeking.
5. Keyboard accessibility on `role="slider"`: support `ArrowLeft`/`ArrowRight` (`±5s`), `Home` (`0`), `End` (`duration`), and `Space` (play/pause).

## 2. Play/Pause Morph & Centroid-Checked Optical Alignment

- **Ban Text/Emoji Transport Controls:** Never render `-15`, `+15`, `▶`, `❚❚`, `☀`, or `🌙` inside player buttons or theme switches. Use verified SVG glyphs from `icons-vault.json`.
- **Dual-Layer Morph (No Hard `innerHTML` Swaps):** Keep both Play (`ph:play-fill`) and Pause (`ph:pause-fill`) SVG layers mounted inside the primary transport button and cross-morph `scale + opacity + blur` (`280ms cubic-bezier(0.32, 0.72, 0, 1)`) with a subtle tap halo pulse.
- **Centroid Check Before Optical Shift:** Compute `(2 * x_left + x_tip) / 3` before applying horizontal nudges. Phosphor `ph:play-fill` (`x: 64..240` inside `0..256`) already bakes optical right-shift into its `viewBox` — adding `translateX(+1.5px)` double-shifts it off-center!
- **Borderless-at-Rest Flanking Controls:** Skip/rewind controls remain clean borderless-at-rest (soft glass tint blooms on `:hover`) with `±4px` directional recoil on activation.

## 3. Unified Single-Speaker Elastic Liquid Glass Volume Bar (`dir="ltr"`)

Never render an orphan mute icon without a volume bar, and never duplicate speaker buttons on both sides of a compact volume slider:
- **Left:** ONE single dynamic 4-stage speaker mute button (`ph:speaker-slash-fill` at `0%` -> `ph:speaker-none-fill` `1–25%` -> `ph:speaker-low-fill` `26–65%` -> `ph:speaker-high-fill` `66–100%`) scaling smoothly via `--vol-scale` (`0.88..1.12`) as volume rises. Clicking mutes (dropping track fill to `0%`) or restores `lastVolume`.
- **Center:** Continuous `role="slider"` (`flex: 1 1 0; min-width: 0;`, forced `dir="ltr"`) using a perceptual volume curve (`audio.volume = Math.pow(uiRatio, 1.45)`), recessed `5px -> 8px` expanding track, refractive droplet thumb expanding during drag, floating `%` tooltip, wheel stepping (`±5%`), and full keyboard ARIA stepping (`Arrow*`, `PageUp`/`PageDown`, `Home`/`End`, `M`).
- **Right:** Crisp `tabular-nums` percentage readout (`flex-shrink: 0`).

## 4. Unified Proximity Liquid Glass Lightbox (WWDC25 + Fitts's Law)

- Separate the deep blurred theater scrim (`200ms` fade) from the spring-scaled pure unfiltered media (`object-fit: contain`, `300ms cubic-bezier(0.32, 0.72, 0, 1)`).
- **Zero Orphan Corner Close Buttons:** Never scatter `×` or action bars to distant `position: fixed; top: 20px; right: 20px` viewport corners hundreds of pixels away from desktop media.
- **Zero Glass-on-Glass Nesting:** Never nest bordered glass circles inside a bordered glass pill. Anchor ONE cohesive Liquid Glass capsule HUD tightly `14–16px` directly below the media (`flex-direction: column; gap: 0.9rem`), divide metadata from actions with a `1px` vertical hairline (`oklch(1 0 0 / 0.16)`), and render Zoom, Download, and Close as clean borderless-at-rest `36×36px` icon buttons (`Escape` + backdrop click dismiss + focus restoration).

## 5. Anti-Sound-Slop & Real Recorded Foley Law

- **Strictly Banned:**
  - Audio on hover (`pointerenter` / `mouseover`).
  - Synthetic `createOscillator()` frequency-sweep "bloop/pew" beeps for physical objects.
  - Raw `Math.random()` white-noise static bursts masquerading as paper, sprays, or switches.
- **Production Foley Standard:** Keep hover silent. When tactile sound genuinely elevates an intentional physical commit (perfume atomizer spray, book page turn, pen click), bundle onset-trimmed multi-take CC0 recorded `AudioBuffer` clips with non-repeating take selection, `±3–5%` `playbackRate` micro-variance, `>= 55ms` debounce cooldown, restrained gain, and a visible mute toggle — or stay cleanly silent.
