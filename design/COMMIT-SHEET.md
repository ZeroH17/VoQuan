# COMMIT-SHEET — Võ Quán (Võ Đường Hổ Quyền)

## 1. Peak / Signature
Intro threshold sequence (full viewport, pinned overlay on entry & replayable from header): 3 interlocking fiery golden tiger pieces (`Mảnh 1`, `Mảnh 2`, `Mảnh 3`) slam together to form the circular tiger emblem, trigger a resonant tiger roar with dual shockwave rings, then split down the middle across a 3D double-leaf aged cedar dojo door that swings open into the live classroom — handing straight into the Home hero shadow-to-fighters illumination.

## 2. Color
- Primary accents: Forged Cinnabar `oklch(0.54 0.19 28)` (`#c43a1f`) and Burnished Temple Gold `oklch(0.75 0.14 75)` (`#d9a03b`).
- Commitment tier: **Committed** — warm dark lacquered timber and stone plaster surfaces carry ~85% of the canvas; cinnabar and gold are reserved for the tiger crest, action buttons, active rules, and rim-lit highlights (~10–15%).
- Why not lavender / not cream / not category reflex: pulled directly from the user's fiery golden tiger reference and traditional Vietnamese timber martial arts halls (lacquered wood, bronze door studs, raw limestone plaster).
- **Background lightness (target mean L across page)**: `L ≈ 0.36` (intentionally mixed-value: Intro & Home Hero live in obsidian lacquer `oklch(0.11 0.012 45)` to support the requested Black Gradient Overlay; Training sits in charcoal slate `oklch(0.16 0.014 55)`; Contact flips to sunlit neutral stone plaster `oklch(0.92 0.008 75)` — crisp, zero cream-beige cast, chroma 0.008).

## 3. Type
- Display: **Oswald** (weights 500, 600, 700, Vietnamese subset, condensed architectural proportions evocative of woodblock dojo plaques).
- Text & UI: **Be Vietnam Pro** (weights 400, 500, 600, designed specifically for Vietnamese diacritics with clear x-height and open apertures).
- Contrast axis: Condensed vertical grotesque display × humanist-geometric Vietnamese body sans.
- Why not Inter / Space Grotesk: Inter and Space Grotesk flatten Vietnamese tone marks into generic SaaS prose and are banned AI defaults.

## 4. Grid break
In `#home`, the two martial artists anchor strictly to the right 55% of the viewport behind a solid-to-transparent horizontal Black Gradient Overlay (`0% → 70%`) so the left editorial intro emerges out of pure dark timber space with zero boxed card border. In `#contact`, an asymmetric `5 / 7` column split sits on sunlit stone plaster, directly breaking the dark lacquer continuity.

## 5. Motion budget
Three distinct motion families page-wide (≤ 3):
1. **Threshold & Illumination Choreography**: 3-piece emblem lock + shockwave + 3D double-leaf door push-open (`rotateY ±108deg`) flowing into hero shadow-first → lit-fighters reveal.
2. **Horizontal Pointer/Drag Coverflow Carousel**: circular 3-up stage where center video is crisp (`scale(1)`) flanked by left/right neighboring video thumbnails (`translateX(±64%) scale(0.8)`), driven by rAF-throttled pointer drag, arrows, clicks, or keyboard.
3. **Editorial ScrollTrigger Entrances**: subtle directional reveals on `#training` header and `#contact` columns via GSAP ScrollTrigger (zero raw scroll listeners).

## 6. Reflex check
a) **1st-order reflex (dead)**: Black background + bright neon red/yellow gradients + stock martial arts cards in a 3-column symmetric grid + giant centered logo hero.
b) **2nd-order reflex (dead)**: Ultra-minimal cream/beige "zen wellness dojo" with thin serif typography and washed-out pastel bamboo imagery.
c) **Chosen deviation**: Lacquered aged cedar + sunlit limestone plaster contrast; fiery golden tiger emblem confined exclusively to the threshold door ritual and compact header seal; right-anchored documentary photography of two martial artists transitioning from stark silhouette to rim-lit clarity; horizontal coverflow video stage; plain-spoken Vietnamese training copy.

## 7. House tells broken
1. **Near-black by default across the whole page** → Contact & registration (`#contact`) switches cleanly to sunlit neutral stone plaster (`oklch(0.92 0.008 75)`) with deep charcoal ink (`oklch(0.15 0.012 45)`), grounding the page in physical daylight architecture rather than an endless black void.
2. **Wordmark-as-hero** → Home leads with the atmospheric shadow-to-fighters photograph on the right and an asymmetric left-aligned editorial intro paragraph + creed list — the school name is disciplined, never filling the viewport as centered poster typography.
3. **Mono service chrome / HUD corner labels** → No monospace technical readouts, no status dots, no scroll-instruction footer counters. Navigation is a clean, traditional Vietnamese menu bar with replay intro, sound toggle, and trial class action.
