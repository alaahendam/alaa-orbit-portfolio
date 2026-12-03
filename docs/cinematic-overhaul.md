# Cinematic overhaul — audit & plan

Branch: `feat/cinematic-overhaul` (preview deployments only; `main` stays live).

## Audit (state before the overhaul)

- **Scene** (`components/game/Scene.tsx`): baked procedural skybox (cubemap), 3.6k point stars, wrap-around space dust, one star point light (decay 0) + faint hemisphere/ambient fill, 10 body components, HoloTags, ship, systems (ScanSystem, WarpSystem, Projector), CameraRig, Effects.
- **Bodies**: mixed techniques — custom unlit-ish shaders (star, armored moon, harbor planet, crystal), `MeshStandardMaterial` (station tiles, ring, derelict), flat-shaded asteroids. Radii 5–10, spacing 40–150 units → everything fits in one frame and reads toy-sized.
- **Post** (`Effects.tsx`): lensing → bloom (threshold 0.55, intensity 1.15) → chromatic aberration → noise → vignette. `@react-three/postprocessing`'s `EffectComposer` forces `NoToneMapping` on the renderer, and no `ToneMapping` effect was in the chain, so **the image was never tone-mapped** — the main cause of the clipped neon look.
- **State**: Zustand `store/game.ts` (phase, decoded/discovered, achievements, panels, quality, touch, reduced motion; persisted) + allocation-free per-frame `lib/runtime.ts`.
- **Scanning**: ScanSystem picks the nearest body within `scanRange`; holding E fills progress over 1.6 s → `decode()`; 5/9 opens the gate → warp → ending.

## Baseline sizes (production build of `main`)

- Client JS: 1988.9 KB raw, **589.8 KB gzip** (16 files; largest lazy 3D chunk 241.5 KB gzip)
- CSS: 43.8 KB
- `public/` assets: **26.0 KB** (2 woff fonts)

## Plan

- **Palette**: space #020306; star light warm gold (~5800 K); shadow fill cold blue at very low intensity; desaturated midtones; HUD keeps amber + cyan.
- **Lighting**: single star light, near-zero ambient, hard terminators. Shadows analytic (planet↔ring), no shadow maps. ACES tone mapping explicitly in post + eye-adaptation exposure + split-tone grade.
- **Scale**: bodies 4–8× larger, system spread to ~2000 units; faster manual flight; `F` autopilot with warp for long trips.
- **Quality tiers**: Low / Medium / High (auto via PerformanceMonitor, manual override in HUD settings; mobile starts Low).

## Results

### Bundle & assets (production build)

| | Before (`main`) | After (`feat/cinematic-overhaul`) |
| --- | --- | --- |
| Client JS (gzip) | 589.8 KB | 601.1 KB (+11.3 KB, +1.9%) |
| Client JS (raw) | 1988.9 KB | 2024.6 KB |
| Largest lazy 3D chunk (gzip) | 241.5 KB | 249.6 KB |
| CSS | 43.8 KB | 45.8 KB |
| `public/` assets | 26.0 KB (2 woff) | 26.0 KB (unchanged) |

No textures, models or audio files were added: every surface, the sky, the nebula, the black hole and the score are procedural (shaders / Web Audio). "Asset compression" therefore had nothing to compress; the sky is baked once at load into a cubemap in GPU memory instead.

### Frame rate (Intel UHD 630, 1280×732 @ DPR 1.25, production build, start view)

| Tier | FPS |
| --- | --- |
| Low | 60 |
| Medium | ~52 |
| High | ~52 (drops at the black hole / inside the nebula; auto steps down) |

### Quality tiers

| | Low | Medium | High |
| --- | --- | --- | --- |
| Render scale (DPR) | 0.7–1 | 1–1.5 | 1–2 |
| Stars | 3 000 | 7 000 | 14 000 |
| Sky cubemap | 512² | 1024² | 1024² |
| Black hole | geometry disk + cheap lens ring | ray-marched geodesics, 56 steps | 110 steps |
| Nebula | billboard sheets | volume, 14 steps @ 22% res | 22 steps @ 30% res |
| Asteroids | 60 | 120 | 180 |
| Star granulation fine octave | off | on | on |
| Flare ghosts / grain / chroma | off | on | on |

Auto mode starts at Medium on desktop (Low on touch / low-end devices) and moves one tier at a time via `PerformanceMonitor`; the HUD "Quality" selector pins a tier (persisted).
