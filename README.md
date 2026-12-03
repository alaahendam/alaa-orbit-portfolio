# LAST SIGNAL — The Hendam System

A playable portfolio. You are a small scout ship that wakes up drifting in an unknown star system after catching a weak, broken signal. **The signal is my career.** Every place in the system holds a corrupted fragment of it: fly there, scan it, decode it. Restore enough of the signal and the black hole at the edge of the system opens. The decoded message at the end is how to contact me.

Not here to play? **Recruiter Mode** (`/recruiter`) is a fast, accessible, server-rendered 2D CV with the same content and design language. It is one click away from every screen.

## The look

Quiet, physically lit, vast: hard sci-fi rather than arcade.

- **One light source.** The star is the only key light. Every body has a hard day/night terminator and a near-black night side with a whisper of cold galactic fill.
- **Film pipeline.** ACES filmic tone mapping, eye-adaptation exposure (the image stops down when the star is in view), and a grade with deep blacks, desaturated midtones, cold shadows and warm highlights.
- **Restraint.** Bloom only on true emissives (star, engines, accretion disk), subtle grain and vignette, an anamorphic lens flare from the star only (occluded when a body eclipses it), and chromatic aberration only on boost and warp.
- **Scale.** Bodies are huge relative to the ship and spread across about 2000 units. The camera has weight, a little handheld drift, and switches to a long lens near massive bodies.
- **Sky.** Thousands of stars with realistic magnitudes and colour temperatures, a faint Milky Way band with dust lanes and a galactic core, and distant galaxies.

## The system

| Stop | Fragment | What you see |
| --- | --- | --- |
| Mansoura Prime | Education | A star with granulation, sunspots, limb darkening and a faint streamer corona |
| Air Defense Station | Egyptian Armed Forces | A cratered, airless moon girdled by an armored band, with slow radar arrays and aviation strobes |
| GoPlace Station | GoPlace | Orbital station (truss spine, habitats, sun-tracking solar wings) whose deck modules slowly re-plan like a seating floor plan |
| Al Manaseer Belt | Al Manaseer | An instanced asteroid cluster; four team rocks linked by faint laser comms carrying data packets |
| PortPro Harbor | PortPro | A ringed cargo world: oceans with sun glint, clouds, atmosphere, ring shadows both ways, orbital docks and slow container convoys |
| ASSET Ring | ASSET Technology Group | A massive modular orbital ring; modules (micro-frontends) undock and fly back into their berths |
| Adfinis Archive | Adfinis | An icy world with reflective crystal spires; its satellites carry the same shard geometry (a shared library) |
| Skill Nebula | Skills | A volumetric nebula with dark dust lanes; skills are dim star clusters that brighten into labelled constellations once scanned |
| Derelict Satellite | Certifications | An old foil-wrapped satellite tumbling inside its own debris field |
| Signal Gate | Contact | A black hole with a thin Doppler-beamed accretion disk, gravitational lensing and a photon ring; opens at 5/9 |

There is also something hidden far beyond the charts.

**The gate.** On Medium/High the black hole is ray-marched per pixel along approximate Schwarzschild geodesics, so the far side of the disk is lensed over and under the hole. Background stars are bent in screen space, so the hole reads as a distortion in the starfield from far away. Crossing it is a slow, silent build-up: time-dilation readout, HUD distortion, an audio pitch drop, then the **Signal Decoded** contact screen.

## Controls

| Desktop | |
| --- | --- |
| `W` / `S` | Thrust / reverse |
| `A` / `D`, `←` / `→` | Turn |
| `↑` / `↓` | Pitch |
| Drag mouse | Steer toward the cursor |
| `Shift` | Boost |
| `Space` | Brake |
| Hold `E` | Scan the fragment in range |
| Click a marker or a radar blip | Select a destination |
| `F` | **Autopilot + warp** to the selected destination (or the nearest unexplored stop) |
| `Tab` | Ship's Log (decoded timeline, achievements; can set a course too) |
| `M` | Sound on/off (muted by default) |
| `?` | Controls |
| `Esc` | Close panel |

**Autopilot / warp.** The ship aligns, warps along a path that bends around anything in the way, and drops out for a short arrival shot: the body huge in frame, the ship small in silhouette. Then the scan prompt appears. Manual input cancels it, except mid-warp. Short hops fly normally.

**Mobile:** no flight controls. Tap a destination in the bottom dock (or a marker) and the ship flies there on autopilot. Hold **SCAN** to decode.

Achievements: First Contact, Full Decode, Speed Demon, Explorer, Event Horizon, plus one secret. Progress is saved in `localStorage`.

## Quality settings

The **Quality** selector in the top bar offers Auto, Low, Medium and High.

- **Auto** (default): desktop starts on Medium and climbs to High if the GPU has headroom. Phones and low-end devices start on Low. `PerformanceMonitor` moves one tier at a time.
- **Low:** fewer stars, a geometry black-hole disk with a cheap lens, billboard nebula, no grain, chroma or flare ghosts, render scale 0.7–1×.
- **Medium:** ray-marched black hole (56 steps), volumetric nebula at 22% resolution, full post, render scale 1–1.5×.
- **High:** 110-step black hole, a richer nebula, 14k stars, render scale 1–2×.

`prefers-reduced-motion` removes camera shake and drift, chroma, the warp swirl and typing effects, and shortens the intro.

## Edit the content

**All CV content lives in one typed file: [`data/profile.ts`](data/profile.ts).** The game, the Ship's Log, the contact ending, Recruiter Mode, the OG image and the JSON-LD all read from it.

- `GITHUB_URL` (top of the file): your GitHub profile.
- `CV_PATH`: put your CV at `public/cv.pdf` (or change the path). **Until you add that file, "Download CV" returns a 404.**
- `fragments`: one entry per stop (role, organization, period, highlights, tech, plus in-world `codename` and `lore`).
- `skillGroups` and `certifications`: shown in the nebula, the derelict satellite and Recruiter Mode.
- `GATE_THRESHOLD`: how many fragments open the Signal Gate (default 5).

Positions and sizes live in [`lib/world.ts`](lib/world.ts). The light rig is in [`lib/lighting.ts`](lib/lighting.ts) and the flight envelope in [`lib/flight.ts`](lib/flight.ts). The UI palette is in [`app/globals.css`](app/globals.css), mirrored in [`lib/palette.ts`](lib/palette.ts).

## Tech

- **Next.js 16** (App Router, TypeScript strict) with Tailwind CSS v4
- **React Three Fiber** + **drei** + **@react-three/postprocessing**, with custom effects for lensing/warp, the anamorphic flare, exposure and grade (ACES via `ToneMapping`)
- **Zustand** for game state (persisted, with safe `localStorage` access); per-frame state lives outside React in `lib/runtime.ts` and `lib/autopilot.ts`
- **Framer Motion** for HUD transitions
- **Web Audio**, an original procedural score with no audio files:
  - an organ-like drone that swells near massive bodies
  - a low rumble near big bodies
  - cockpit hum and engine
  - radio static that fades as the signal is restored
  - scanner, decode and warp cues
  - a pitch drop at the event horizon

Everything is procedural: no models, textures or audio files. All shaders live in [`shaders/`](shaders):

| Area | Shaders |
| --- | --- |
| Shared | lighting module, planet surface library, atmospheric scattering |
| Bodies | star and corona, cratered moon, cargo world, rings, ice world |
| Space | sky bake, nebula volume |
| Black hole | ray-marched black hole, low-tier disk |
| Post | lensing/warp, lens flare, grade |
| Details | beams, hologram, ship engine plume |

> Note: `components/game/SharedShaderMaterial.tsx` replaces R3F's `<shaderMaterial>` everywhere. React Three Fiber 9 copies `uniforms` when it applies the prop, so uniforms mutated per frame never reached the GPU. This component keeps them by reference.

### Structure

```
app/                       routes, metadata, OG image, sitemap, robots
components/game/           canvas, scene, ship + model, camera, systems (scan, warp, projector)
components/game/objects/   one file per stop, plus Atmosphere, NebulaVolume, NavLights
components/hud/            HUD instruments, panels, log, boot, title card, autopilot prompt, ending
components/recruiter/      server-rendered CV
shaders/                   GLSL (as TS strings)
store/                     Zustand game store
data/profile.ts            ← all CV content
hooks/  lib/
docs/cinematic-overhaul.md audit, before/after sizes, tiers, frame rates
```

### Performance

- The 3D canvas is lazy-loaded (`next/dynamic`, `ssr: false`) behind a loading screen that tracks real steps: code, fonts, shader compilation, first frames.
- Instancing for asteroids, freighters, ring modules, station decks, debris, skill stars and nebula sheets. `useFrame` loops allocate nothing.
- The sky is baked once into a cubemap that doubles as the environment map for reflections.
- The nebula volume is ray-marched offscreen at 22–30% resolution and skipped when off-screen.
- Surfaces use one-sample surface-gradient bump mapping.
- Hand-built geometries, render targets and effects are disposed on unmount.
- Bundle size versus the previous version: client JS 589.8 → 601.1 KB gzip (+1.9%). `public/` assets are unchanged at 26 KB. See [`docs/cinematic-overhaul.md`](docs/cinematic-overhaul.md).

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

No environment variables are required.

## Deploy on Vercel

1. Push this repo to GitHub (already done if you are reading this there).
2. Go to <https://vercel.com/new>, **Import** the `alaa-orbit-portfolio` repository.
3. Keep the defaults (Framework: Next.js, build `next build`, no env vars) and click **Deploy**.

Every pushed branch also gets its own **Preview deployment**. Canonical URLs, the sitemap and OG tags use Vercel's production domain automatically (`VERCEL_PROJECT_PRODUCTION_URL`). To use a custom domain explicitly, set `NEXT_PUBLIC_SITE_URL` (optional).

## Credits

- Font: [Chakra Petch](https://github.com/m4rc1e/Chakra-Petch) (SIL Open Font License 1.1), plus JetBrains Mono via `next/font`.
- Simplex noise: Ashima Arts / Stefan Gustavson (MIT).
- The geodesic integration follows the widely used Cartesian form of the Schwarzschild null-geodesic equation. The implementation is original.
