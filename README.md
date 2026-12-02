# LAST SIGNAL — The Hendam System

A playable portfolio. You are a small scout ship that wakes up drifting in an unknown star system after catching a weak, broken signal. **The signal is my career.** Every object in the system holds a corrupted fragment of it: fly there, scan it, decode it. Restore enough of the signal and the black hole at the edge of the system opens. The decoded message at the end is how to contact me.

Not here to play? **Recruiter Mode** (`/recruiter`) is a fast, accessible, server-rendered 2D CV with the same content and design language. It is one click away from every screen.

## The system

| Object | Fragment | Look |
| --- | --- | --- |
| Mansoura Prime | Education | Plasma star with a churning ray corona |
| Air Defense Station | Egyptian Armed Forces | Armored moon, rotating radar dishes, sweeping scan beams |
| GoPlace Station | GoPlace | Lattice of tiles that keeps rearranging into new seating plans |
| Al Manaseer Belt | Al Manaseer | Asteroids bound together by pulsing light beams (a team) |
| PortPro Harbor | PortPro | Cargo planet, port lights on the night side, container ships in docking lanes |
| ASSET Ring | ASSET Technology Group | Separate modules that drift apart and snap back together (micro-frontends) |
| Adfinis Archive | Adfinis | Crystal planet whose shards are literally the same geometry reused by orbiting portals (a shared library) |
| Skill Nebula | Skills | Fly in and the dust resolves into labeled constellations per category |
| Derelict Satellite | Certifications | Tumbling, half-dead, still broadcasting |
| Signal Gate | Contact | Black hole with accretion disk and screen-space lensing; opens at 5/9 |

There is also something hidden far beyond the charts.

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
| Click a marker | Autopilot to it |
| `Tab` | Ship's Log (decoded timeline + achievements) |
| `M` | Sound on/off (muted by default) |
| `?` | Controls |
| `Esc` | Close panel |

**Mobile:** no flight controls. Tap a destination in the bottom dock (or a marker) and the ship flies there on autopilot with a cinematic camera. Hold **SCAN** to decode.

Achievements: First Contact, Full Decode, Speed Demon, Explorer, Event Horizon, plus one secret. Progress is saved in `localStorage`.

## Edit the content

**All CV content lives in one typed file: [`data/profile.ts`](data/profile.ts).** The game, the Ship's Log, the contact ending, Recruiter Mode, the OG image and the JSON-LD all read from it.

- `GITHUB_URL` (top of the file): your GitHub profile.
- `CV_PATH`: put your CV at `public/cv.pdf` (or change the path). **Until you add that file, "Download CV" returns a 404.**
- `fragments`: one entry per celestial object (role, organization, period, highlights, tech, plus in-world `codename` and `lore`).
- `skillGroups` and `certifications`: shown in the nebula, the derelict satellite and Recruiter Mode.
- `GATE_THRESHOLD`: how many fragments open the Signal Gate (default 5).

Object positions live in [`lib/world.ts`](lib/world.ts) and the palette in [`app/globals.css`](app/globals.css) (mirrored in [`lib/palette.ts`](lib/palette.ts)).

## Tech

- **Next.js 16** (App Router, TypeScript strict) with Tailwind CSS v4
- **React Three Fiber** + **drei** + **@react-three/postprocessing** (bloom, grain, vignette, chromatic aberration, plus a custom lensing/warp effect)
- **Zustand** for game state (persisted, with safe `localStorage` access); per-frame state lives outside React in `lib/runtime.ts`
- **Framer Motion** for HUD transitions
- **Web Audio**, fully procedural (no audio files): radio static that fades as the signal is restored, an engine hum, and scan/decode/warp cues

Everything in 3D is procedural: no models and no textures, only GLSL and generated geometry. Custom shaders cover the star and corona, skybox, nebula, black-hole accretion disk and photon ring, screen-space lensing, hologram panels, armored moon, cargo planet, crystal, energy beams and the scan ring.

### Structure

```
app/                 routes, metadata, OG image, sitemap, robots
components/game/     canvas, scene, ship, camera, systems (scan, warp, projector)
components/game/objects/  one file per celestial object
components/hud/      HUD instruments, panels, log, boot sequence, ending
components/recruiter/     server-rendered CV
shaders/             GLSL (as TS strings)
store/               Zustand game store
data/profile.ts      ← all CV content
hooks/  lib/
```

### Performance

- The 3D canvas is lazy-loaded (`next/dynamic`, `ssr: false`) behind a loading screen that tracks real steps: code, fonts, shader compilation, first frames.
- Instancing for tiles, ships, skill stars and nebula sheets; `useFrame` loops allocate nothing.
- The procedural skybox is baked once into a cubemap.
- `PerformanceMonitor` drops to a low-quality mode on slow frames; `AdaptiveDpr` is on; low-end and touch devices start in low mode (fewer particles, lighter post).
- `prefers-reduced-motion` removes camera shake, chroma, the warp swirl, pulses and typing effects.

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

Canonical URLs, the sitemap and OG tags use Vercel's production domain automatically (`VERCEL_PROJECT_PRODUCTION_URL`). To use a custom domain explicitly, set `NEXT_PUBLIC_SITE_URL` (optional).

## Credits

- Font: [Chakra Petch](https://github.com/m4rc1e/Chakra-Petch) (SIL Open Font License 1.1), plus JetBrains Mono via `next/font`.
- Simplex noise: Ashima Arts / Stefan Gustavson (MIT).
