# Night Drive: Vedant Walunj's 3D story portfolio

A small Mumbai-at-dusk island you explore in an auto-rickshaw. Eleven stops around a loop road
tell the story in order, from campus to ARCON, NERVE, PathFinder and PitLane to "let's build".
Visitors can take the guided **story tour**, **free drive**, or **read it as a list**.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # layout/geometry unit tests (vitest)
npm run build && npm run preview   # check the production build before deploying
```

Deploys to Vercel as a plain Vite app (framework preset "Vite", output `dist/`). No env vars or backend.

## Controls

| Input | Action |
|---|---|
| `W A S D` / arrows | drive (arrows ← → step the tour while in tour mode) |
| `Shift` | boost |
| `E` / `Enter` | open the stop you're parked at |
| `→` / `Space`, `←` | next / previous stop in the story tour |
| `Esc` | close the panel or list |
| `H` | horn |
| click / tap ground | drive there |
| minimap numbers, floating tags, landmarks | drive to that stop |

## Editing the content

All text lives in [`src/features/story/chapters.js`](src/features/story/chapters.js). It's a snapshot of
vedantwalunj.vercel.app (Nov 2026). The order of `CHAPTERS` is the tour order and the order of landmarks
around the road. To add a stop, add a chapter, add a `STATION_META` entry in
[`src/lib/layout.js`](src/lib/layout.js) and a landmark component in `src/features/world/stations/`, then run
`npm test` (it checks that landmarks don't overlap and stay on the island).

## How it's built

```
src/
├── lib/              layout.js (road curve, stop placement, collisions: pure + tested),
│                     store.js (UI state), runtime.js (per-frame state), audio.js, geometry.js
├── features/world/   WorldCanvas (quality tiers, postprocessing), Environment (sky/sea/fog/lights),
│                     Island (ground, road, lamps, neon sign), Decor, Rickshaw, Player (driving + camera),
│                     stations/ (one landmark per chapter)
├── features/hud/     TopBar, Hud (tour bar, prompt), Minimap, useKeyboard
├── features/story/   chapters.js, ChapterPanel, ChapterList (accessible / no-WebGL view)
└── features/intro/   Intro card
```

- **Everything is procedural.** No 3D model files: every prop is three.js primitives, so the whole world
  is about 200 kB gzipped of JS and loads in one go. Palms, lamps and the skyline are instanced.
- **Story tour** moves the rickshaw along a closed Catmull-Rom road curve to each stop's nearest point,
  then opens that chapter and reframes the camera on the landmark.
- **Quality tiers:** Low (no shadows/postprocessing, DPR 1), Medium, High (bloom, vignette, SMAA, 2048 shadows).
  "Auto" starts at Medium and lets drei's `PerformanceMonitor` step up or down.
- **Accessibility:** every action is a real button, the tour is fully keyboard-operable, opening a chapter
  moves focus to its heading, and "Read it as a list" (also the automatic fallback without WebGL) has all
  content as plain HTML.
- **Sound** is synthesized with Web Audio (engine putter, chime, horn) and is off until the visitor turns it on.

## Reference: what evilseal.si does (and what this borrows)

Investigated with [REA](https://github.com/morluto/rea) (`rea analyze-javascript-application` on the shipped
Next.js bundles) plus runtime inspection of the live page:

- Next.js (Turbopack) + React Three Fiber + three r178 + `postprocessing` (Bloom, tone mapping, SMAA and a
  custom film-grain effect); a WebGL2 canvas behind HTML overlay cards.
- About 640 meshes, entirely procedural (Box/Cylinder/Icosahedron/Tube geometry, 141 instanced meshes),
  MeshStandardMaterial, shadows, fog matched to the sky colour, a narrow-FOV (28°) high camera.
- A controllable character (WASD, Shift dash, click-to-move) on an explorable island; landmarks hold
  project "cards" you open with `E`; a minimap; Auto/Low/Medium/High display tiers; Web Audio sound;
  an "All projects" HTML list.

This site uses the same *techniques* with original art, layout, character and copy. No code, assets
or text were copied from evilseal.si.
