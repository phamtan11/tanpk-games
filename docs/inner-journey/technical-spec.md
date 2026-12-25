# Inner Journey: technical spec

The game is a workspace package, like every other game here (technical-architecture.md §4). What's new is a 3D world inside it. The reasons for each choice are in [technical-decisions.md](technical-decisions.md).

## Modules

```
games/mindfulness/inner-journey/
├─ src/
│  ├─ manifest.ts, art.ts      # metadata and box art, for the portal
│  ├─ game.ts                  # mount(): the Svelte app. Loads the world on demand.
│  ├─ logic/                   # pure TypeScript, 90% test coverage
│  │  ├─ flow.ts               # the phases and their transitions
│  │  ├─ breathing.ts, leaf.ts # the two meditations, driven by a clock they're given
│  │  ├─ stones.ts, light.ts   # the two puzzles
│  │  ├─ gates.ts              # which gate opens when, and what can be reached
│  │  ├─ terrain.ts            # height and walkable ground, from the layout
│  │  ├─ journal.ts            # entries, limits, summaries for the shelf
│  │  └─ save.ts               # the saved data, its parser and limits
│  ├─ content/
│  │  ├─ ids.ts                # the permanent names of areas, fragments, lines, …
│  │  ├─ river.ts              # islands, river, path, places, gates, planting zones
│  │  └─ en.ts, vi.ts, index.ts   # every text, with the same keys (a type checks it)
│  ├─ world/                   # Three.js. No Svelte.
│  │  ├─ world.ts              # createWorld({ canvas, settings, … }): the only entry
│  │  ├─ loop.ts, quality.ts, palette.ts, assets.ts, materials.ts
│  │  ├─ ground.ts, water.ts, plants.ts, sky.ts, air.ts
│  │  ├─ wanderer.ts, guide.ts, camera.ts, input.ts, interactions.ts
│  │  └─ audio.ts
│  └─ ui/                      # Svelte 5. No Three.js.
│     ├─ App.svelte, session.svelte.ts, journey.css
│     └─ Title, Hud, Notice, Card, Breathing, LetItGo, Reflection, Journal, Settings, About, Ending
├─ assets/                     # optimised GLB, WebP and M4A files, in git
├─ scripts/assets.mjs          # originals → optimised files, with sizes and licences checked
└─ test/
```

**Rules between the layers**, checked by a unit test that reads the imports:

- `logic` and `content` import neither Three.js nor Svelte.
- `ui` never imports Three.js. It talks to the world through the interface in `world/world.ts`.
- `world` never imports Svelte or reads storage.

The world reports what happens (`onNearby`, `onInteract`, `onAreaEntered`, `onReady`, `onLost`). The session decides what it means, using `logic`, saves, and tells the world what to show (`setPhase`, `openGate`, `setLantern`, `turnCrystal`, `releaseLeaf`, `applySettings`).

## Phases

One phase at a time, in `logic/flow.ts`. A transition that isn't in the table throws and leaves the phase as it was: a button that does nothing and an error in the console are easier to find than a screen that opened over another.

| Phase | The player | Goes to |
|---|---|---|
| `booting` | The save is being read | `main-menu` |
| `main-menu` | On the title. The world shows behind it once it's ready. | `loading-world`, `exploring`, `meditating` (Breathe) |
| `loading-world` | Pressed Begin before the world was ready | `exploring`, `main-menu` (failed or cancelled) |
| `exploring` | Walking | `interacting`, `meditating`, `chapter-complete`, `main-menu` |
| `interacting` | At a card, a crystal, or the journal and settings panel | `exploring`, `main-menu` |
| `meditating` | Breathing, or following the leaf | `reflecting` |
| `reflecting` | At the question afterwards | the phase it started from: `exploring` or `main-menu` |
| `chapter-complete` | The ending | `exploring` (Stay a while), `main-menu` |
| `paused` | Paused from any phase but `booting` and `main-menu` | back to the phase before |

`paused` comes from the shell: the Pause button, a hidden tab, or leaving the page call the game's `pause()` (platform/shell.ts). The simulation, the meditation clock and all sound stop, and rendering stops too.

**A lost picture.** The browser can take the graphics memory away (`webglcontextlost`). Whatever happens in the world then stops, with a notice: "The picture stopped", and Carry on. That makes a new world on a new canvas, and the walk goes on once its first frame is drawn; Resume in the pause menu can't skip it. The title and River Breathing don't need the world, so they go on, and Begin makes a new one.

## Meditation clock

`breathing.ts` and `leaf.ts` hold no timers. They take the time that passed while active, so a pause, a hidden tab or a slow frame can't add to a session. One session is `{ kind, target, active, state }`, where `state` is `ready`, `active`, `paused`, `completed` or `ended`. `completed` is only reached by the clock; `ended` is the player's End button. Tests drive both with a fake clock.

## Terrain and walking

- **One source of truth.** `logic/terrain.ts` computes height and ground type from `content/river.ts`: island outlines, hills from seeded noise (`createRng`), the path pressed flat, the river carved in. The mesh is built from the same function the Wanderer walks on, so feet and ground always match, and it can be tested without a GPU.
- **Walkable** means inside an island's edge by 0.6 m, not in water deeper than 0.35 m, on a slope under 40°, and outside obstacles (circles). Stepping stones and bridges are extra walkable strips, on when their gate is open.
- **At an edge,** the Wanderer slides along it. Nobody falls off.
- **Tests** walk a 0.5 m grid from the start: every place in game-design.md can be reached when its gates are open, and not before.
- **Movement:** speed and direction ease in and out with the delta time, clamped to 1/20 s. A long frame moves in smaller steps, so nothing tunnels through a rock.

## Camera

| Setting | Value |
|---|---|
| Distance | 5.5 m, from 2.2 m (against an obstacle) to 7 m |
| Field of view | 50°, 58° on a portrait phone |
| Look up and down | −12° to 50° |
| Following | A critically damped spring, half-life 0.12 s. In direct mode, no spring. |
| Obstacles | The boom is checked against the terrain and the same circles as walking. It comes in fast and goes out slowly. |

## Rendering

- **Three.js, pinned** (0.188.0 when IJ0 starts, unless a newer release is needed), with `WebGLRenderer`. No post-processing.
- **One family of materials** (`materials.ts`): palette colour with a soft three-step light ramp, a rim towards the sun, wind for anything that bends, and the same mist for every surface. The packs' photographic bark and rock textures aren't used.
- **Mist** gets denser with distance and low ground, and warms towards the sun.
- **Water** is a strip along the river's curve: two noise layers scrolling downstream, foam by the distance to the bank and to rocks, depth from teal to clear, the sky's colour at grazing angles, and sparkles near the sun. The falls are the same shader on curtains, with spray.
- **Plants** are instanced per type. Grass is instanced blades placed by seed in the planting zones, so every player sees the same meadow.
- **The Wanderer** is one skinned mesh with idle, walk, hurry, pick up, sit down, sitting and stand up. Clips cross-fade in 0.2 s. The cloak is our own mesh, moved in its vertex shader.
- **Glow and light shafts** are additive planes and points, not bloom.

### Graphics quality

| | Low | Medium | High |
|---|---|---|---|
| Pixel ratio, at most | 1 | 1.5 | 2 |
| Shadows | A soft disc under the Wanderer | 1024 px map | 2048 px map |
| Grass blades near the player | 8,000 | 30,000 | 70,000 |
| Particles | 60 | 200 | 400 |
| Water | One noise layer | Two | Two, with sparkles |

Auto starts at Medium, or Low on a phone. After 2 seconds of exploring it steps down when the median frame takes more than 20 ms, and never up in the same session. Choosing a level turns Auto off.

## Loading

1. The title shows at once, over a still image of the river (a WebP rendered from the real scene).
2. The world's code loads (`import('../world/world.ts')`), then the first group of assets: the Wanderer, the shore, the sky, the water. The live scene fades in over the still.
3. The rest of the chapter loads while the player looks around the title or the shore.

A failed file is tried twice more. If it still fails, the game shows a card with Try again, which reloads the page, because a failed `import()` can't be retried in the same one. A browser without WebGL2 gets the title, the journal and River Breathing, with one line saying the walk needs WebGL2.

## Sound

`audio.ts` builds one Web Audio graph: music, ambience and effects each have a gain, into a master gain that follows the player's Sound setting and volume.

- **Ambience:** one source per layer, never two of the same. Loops cross-fade into their own start, so a recording needs no perfect loop point.
- **Music:** generated from a small set of notes and timings, seeded by the day.
- **Files:** AAC in M4A, encoded with macOS's `afconvert`. Safari reads Ogg Vorbis fully only from iOS 18.4.
- `pause()` suspends the audio context; `resume()` starts it again.

## Saved data

In `ctx.storage` (localStorage, key `tanpk-play:game:inner-journey`), so progress is on Your shelf and in its export.

```ts
interface SaveV1 {
  chapter: {
    begun: string;                 // ISO date
    area: AreaId;                  // where Continue starts: the area's safe spot
    visited: AreaId[];
    fragments: { id: FragmentId; on: string }[];
    stones: boolean;               // solved
    light: boolean;
    finished?: string;
    lines: LineId[];               // the Guide's lines already heard
  } | null;                        // null before Begin and after a reset
  sessions: { kind: 'walk' | 'breathing' | 'leaf'; on: string; seconds: number; completed?: boolean }[];
  reflections: { id: string; on: string; from: 'leaf' | 'breathing' | 'ending'; word?: LeafWord; text: string }[];
  settings: {
    master: number; music: number; ambience: number; effects: number;   // 0 to 1
    sensitivity: number; invertY: boolean; smoothCamera: boolean;
    quality: 'auto' | 'low' | 'medium' | 'high';
    breathMinutes: 1 | 2 | 3 | 5; showTime: boolean;
  };
}
```

- **Checked on load** by a hand-written parser, like the other games': wrong types fall back to defaults, numbers are clamped, unknown ids are dropped, dates must parse. Data that isn't an object at all is backed up and reset by the platform. A person's own words are never cut or dropped on load, whatever the limits say.
- **Limits, when something is written:** a reflection has at most 500 characters. The journal keeps 200 of them and then asks which to delete, never deleting one by itself. It keeps the last 300 sessions.
- **Saved when:** a fragment is found, a puzzle is solved, an area is entered, a session ends, a reflection is saved or deleted, a setting changes, the game pauses, the page is left. Never per frame.
- **Reset** (in Settings) asks first. It clears the walk, and the journal too if the player ticks that box.
- `storageVersion` starts at 1. Later shapes come with `migrate`, tested with saved files of every older version.

## Languages

- `content/en.ts` defines the shape; `vi.ts` is typed `typeof en`, so a missing key fails the type check. A test checks that no Vietnamese text is empty or left in English, and that every text is normalised (NFC).
- The language is a platform setting, `language: 'en' | 'vi'`, for any two-language game. Until the player picks one, on the title or in Settings, it's the first of the browser's languages that games have, or English.
- The page is built in English. The play shell swaps its own words and `<html lang>` when it starts and whenever the setting changes.

## Changes outside the game

Done in IJ0. How each one works is in [technical-architecture.md](../technical-architecture.md) §4 and §6.

| Where | Change |
|---|---|
| `packages/platform/src/types.ts` | `CategoryId` gains `mindfulness`; `tech` gains `3d`; `GameManifest.translations?: { vi: { pitch: string } }` for a game with both languages; `PlayerSettings.language`; `GameResult.language?` |
| `packages/platform/src/settings.ts`, `shelf.ts` | The language setting, with the browser's language as its default. The language of each result, so Your shelf marks it for screen readers. |
| `apps/portal/src/categories.ts`, `components/Shape.astro`, `styles/tokens.css`, `pages/index.astro` | The Mindfulness category: lavender ink, a drop, and a grid that fits five tiles |
| `apps/portal/src/registry.ts`, `astro.config.mjs`, `.github/workflows/preview.yml` | `tryout: 'previews'` again, as Poker had in PR #26: a play page on pull request previews and in the e2e build, and nothing of the game's code on the live site |
| `apps/portal/src/lib/play-strings.ts`, `scripts/play-page.ts`, `layouts/PlayLayout.astro`, `play.astro` | The shell's words can change while the page is open |
| `apps/portal/public/_redirects` | `/games/inner-journey/` and everything under it to the game's address |
| `scripts/check-budgets.mjs` | A budget per game, counting what it loads on demand and its asset files. It also keeps a game that's for previews only out of the production build. |

## Performance budgets

| Item | Budget | Now |
|---|---|---|
| JavaScript, gzipped, including Three.js, Svelte and the world | 300 KB | 158 KB at IJ0, with only a sky: 130 KB Three.js and the world, 18 KB Svelte, 5 KB the game's own screens, 5 KB the play page's script |
| Assets before the first live scene | 5 MB | — |
| All assets of the chapter | 15 MB (the brief's limit) | — |
| Frame time on the owner's laptop (Apple M3), High, 1440 × 900 | 60 fps | — |
| Frame time on a mid-range phone, Low | 30 fps | — |
| Draw calls, worst view, High | 150 | — |
| Triangles in view, High | 400,000 | — |
| Memory after leaving and coming back five times | No growth (`renderer.info`) | — |

The portal's own budgets don't change: the game's code and files load only on its play page.

## Security

- No change to the CSP. No WebAssembly, no workers, no `blob:` or `data:` images: meshes use quantised attributes, which need no decoder, and textures are separate WebP files instead of being packed inside the GLB.
- Everything comes from our own origin.
- The CSP header is sent only by Cloudflare, so each milestone is checked on its pull request preview.

## Testing

- **Unit** (`logic` and `content`): transitions, both clocks, both puzzles, gates and the "never stuck" walk, the parser with broken and old saves, limits, and both languages' texts.
- **End to end,** in `e2e/inner.spec.ts`, against the e2e build. Since IJ0: both languages, Begin and Continue, a pause that stops the drawing, a lost picture, no WebGL 2, a world that doesn't arrive, a WebGL context given back whenever a visit ends, 320 px with wider text spacing, forced colours, and axe on every screen. The game says its phase and the world's state in `data-phase` and `data-world` on its root. From IJ1, `window.__TANPK_INNER__` (in the e2e build only, like Poker's test hook) moves the Wanderer to a place and skips time in the meditation clock. The tests then also:
  - play the chapter from start to end, without meditating, with a reload in the middle
  - do both meditations, with a pause, an early end and a saved reflection
  - switch language in the middle
  - play with touch in mobile WebKit
  - run axe on every new menu, card and panel, at 320 px with wider text spacing, in forced colours, with reduced motion
- **CI has no GPU.** Chromium draws with software there (a full window of sky takes 60 ms a frame even on the owner's laptop), so the tests use a small canvas, and judge behaviour, not looks. WebKit may have no WebGL 2 at all on CI. Its tests of the world are skipped there, and run on the Mac.
- **Looks and speed** are checked on a machine with a GPU: Playwright's Chromium with `--use-angle=metal --enable-gpu`, which uses the Mac's real GPU, and WebKit. See [visual-review.md](visual-review.md).
