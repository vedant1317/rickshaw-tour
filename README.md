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

| Input                                     | Action                                                      |
| ----------------------------------------- | ----------------------------------------------------------- |
| `W A S D` / arrows                        | drive                                                       |
| `Shift`                                   | boost                                                       |
| `E` / `Enter`                             | open the stop you're parked at                              |
| `Esc`                                     | close the panel or list; otherwise back to the landing card |
| `Space` / `H`                             | horn                                                        |
| `Q` (hold)                                | radio station wheel                                         |
| `R`                                       | radio on/off                                                |
| `C` (a C pad on touch screens)            | switch to Highway Rush                                      |
| click / tap ground                        | drive there                                                 |
| minimap numbers, floating tags, landmarks | drive to that stop                                          |

**Highway Rush** (the endless mode: top bar or intro card):

| Input             | Action                                                       |
| ----------------- | ------------------------------------------------------------ |
| `A D` / `← →`     | steer (the rickshaw drives itself)                           |
| `S` / `↓`         | brake                                                        |
| `Shift`           | boost (filled by close calls)                                |
| `Space` / `H`     | horn: traffic ahead in your lane moves over                  |
| `Esc`             | pause · `Enter` starts / drives again                        |
| `Q`, `R`, `,` `.` | the radio works here too                                     |
| `C`               | back to Night Drive                                          |
| touch             | ◀ ▶ steer, ■ brake, ⚡ boost, 📯 horn, C back to Night Drive |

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
├── features/highway/ Highway Rush: sim.js (the whole game, pure + tested), HighwayScene, HighwayHud,
│                     models.js (instanced vehicle models, painted textures), state.js
└── features/intro/   Intro card
```

- **Everything is procedural.** No 3D model files: every prop is three.js primitives, so the whole world
  is about 200 kB gzipped of JS and loads in one go. Palms, lamps and the skyline are instanced.
- **Story tour** moves the rickshaw along a closed Catmull-Rom road curve to each stop's nearest point,
  then opens that chapter and reframes the camera on the landmark.
- **Story fights (arrival cutscenes):** an 11-part storyline. THE DEADLINE, a clock-faced tyrant, has kept
  Mumbai awake, and a henchman guards each chapter, with The Deadline as the final boss. The first time you
  reach a stop a ~18 s fight plays (the rickshaw is hidden so it doesn't block the shots). **Every stop's fight
  is different:** it combines one of 5 villain attacks (barrage, beam, meteor rain, charge, shockwave), one of
  3 special moves (kick, bicycle-kick volley, zigzag dribble) and one of 5 ultimates (flip slam, tornado spin,
  "already cut" blink, rising uppercut, thousand cuts); no two stops share a combination, neighbours never
  repeat an attack or ultimate, and every other stop mirrors its camera angles. Each ultimate opens with an
  anime **slow-motion close-up**: a slow orbit round him as he powers up, eyes glowing, colour drained, manga
  focus lines, heartbeat thumps. Every beat has synthesized sound. Shots glide into each other (no hard cuts), and the
  camera glides in from the chase view. Landmark parts that would block the camera step out of shot, and so
  does the villain in the close-up. Each fight ends **JoJo-style**: the camera pans to
  the next stop, the **last rendered frame is captured and held in monochrome**
  (`src/features/world/FreezeFrame.jsx`), the TO BE CONTINUED arrow slides in, and the outro song
  ("Roundabout" by Yes) streams from YouTube through a hidden player. It is buffered silently when the fight
  starts, so the reversed-piano swell begins exactly `OUTRO_LEAD` s before the freeze and the guitar riff lands
  on it (tune `HOOK_START` / `OUTRO_LEAD` in `src/lib/outro.js` if it's off by a beat); a synthesized riff
  plays if YouTube can't. The radio pauses for every cutscene and resumes afterwards. Moves and story: [`src/features/story/cutscenes.js`](src/features/story/cutscenes.js);
  choreography (pure, tested): `src/lib/choreography.js`; camera (pure, tested): `src/lib/cutsceneCamera.js`;
  sounds: `src/lib/audio.js` (`sfx`); outro: `src/lib/outro.js`; models and effects: `src/features/world/hero/`.
  `Esc`/`Enter`/`Space` or Skip skips, the panel has "Replay cutscene", and visitors with reduced motion go
  straight to the panel.
- **Rickshaw radio (GTA-style):** hold `Q` (or click the radio chip) for the station wheel; the world slows
  down while it's open. Aim with the mouse or arrows, release `Q`/click/`Enter` to tune; `R` toggles the radio.
  Tuning plays static, flashes the station name and shows the now-playing track. Two stations stream real
  songs from YouTube (Truck Wala Radio: a public truck-driver playlist; Deluxe Saloon 90s: 90s jukeboxes)
  through a hidden YouTube player driven by the IFrame API, the same way truckdrivermusic.in and
  deluxesalon.in do it, with the real song title in the now-playing line (`,`/`.` skip songs). YouTube's
  embed terms want the player visible, so a public deployment may get playback blocked; it's fine locally.
  Six original stations are
  synthesized live with Web Audio (Vice Mumbai 88.8, Highway Dhol FM, Cutting Chai AM, Local Train Lo-Fi,
  Mehfil 96, Dharavi Underground); no song files ship with the site. To add your own music, put audio files
  in `public/radio/` and list them in `public/radio/playlist.json` (e.g. `["song1.mp3", "song2.mp3"]`): a
  "Your Mixtape" station appears on the wheel. The **Sound** button is the master switch: turning it off
  silences everything including the radio; turning the radio on switches sound on.
  Stations: [`src/lib/radio.js`](src/lib/radio.js).
- **Dockyard:** on the sunset coast between stops 5 and 6, a jetty, a container crane and the cargo ship
  MV Next Chapter, smoking and sounding its horn, about to sail. A small "12 · Coming soon" tag fades in
  over the ship only when you drive close, plus a dashed `?` on the minimap.
- **Highway Rush (endless mode):** weave an auto-rickshaw through rush-hour traffic on a dusk Mumbai
  expressway: kaali-peeli taxis, red buses, painted "Horn OK Please" trucks, weaving bikes and rickshaws,
  potholes, road works and the odd cow. Close calls (passing within 0.75 m at speed) build a combo and fill
  the boost meter; honking moves traffic over; traffic gets denser the further you go; every kilometre calls
  out a neighbourhood. The HUD is an **auto fare meter** (₹27 minimum for the first 1.5 km, then ₹18/km in
  100 m ticks), plus speed, score, three lives and boost. Three dents and you're **wasted** (grey, slow motion,
  push-in), then the results with your fare; the best score is kept in `localStorage`. The game is a pure
  simulation (`src/features/highway/sim.js`, tested); traffic draws as one InstancedMesh per vehicle type.
  The WASTED lettering uses Pricedown (GTA's font) if it's installed on the machine; it needs a paid
  web-embedding licence to self-host, so the site ships with Ultra, narrowed to match.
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

This site uses the same _techniques_ with original art, layout, character and copy. No code, assets
or text were copied from evilseal.si.
