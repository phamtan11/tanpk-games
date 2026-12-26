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
│  │  ├─ meditation.ts         # the clock of both meditations, and what's written down of one
│  │  ├─ breathing.ts, leaf.ts # the breath at any second; the leaf's way and its camera's
│  │  ├─ seat.ts               # walking to a seat, sitting down, getting up
│  │  ├─ loop.ts               # frames, one step at a time: for the world and for the clock
│  │  ├─ stones.ts, light.ts   # the two puzzles
│  │  ├─ gates.ts              # which gate opens when, and what can be reached
│  │  ├─ explore.ts            # the walk as the player changes it: what can be used, what comes of it
│  │  ├─ nearby.ts             # the one thing the player means
│  │  ├─ guide.ts              # when the Guide comes, and what for
│  │  ├─ deep.ts               # when someone who walks into deep water is told so
│  │  ├─ terrain.ts            # the height, kind and wetness of the ground, from the map
│  │  ├─ valley.ts             # all the islands and the ways between them, as one land to walk on
│  │  ├─ landscape.ts          # the whole land worked out, a piece at a time
│  │  ├─ slowly.ts             # long work in short pieces, so the title never stops
│  │  ├─ course.ts, noise.ts   # a line through points (the river, a path); seeded noise
│  │  ├─ survey.ts             # the terrain measured once over an island, for all who ask often
│  │  ├─ walk.ts, obstacles.ts # one step of the walk; what can't be walked through
│  │  ├─ orbit.ts              # the camera: following, turning, staying out of things
│  │  ├─ planting.ts           # what grows where, by seed
│  │  ├─ cloth.ts              # the cloak
│  │  ├─ sound.ts              # footsteps and wind, made; how loud the river is from here
│  │  ├─ ending.ts             # the seconds of the ending, and the camera's way up
│  │  ├─ music.ts              # the music as numbers: chords, notes and silence, by seed
│  │  ├─ journal.ts            # walks, sessions and answers, and how many there's room for
│  │  ├─ chart.ts              # the journal's small drawing of the river
│  │  └─ save.ts               # the saved data, its parser and limits
│  ├─ content/
│  │  ├─ ids.ts                # the permanent names of areas, fragments, lines, …
│  │  ├─ river.ts              # islands, river, path, places, gates, planting zones
│  │  └─ en.ts, vi.ts, index.ts   # every text, with the same keys (a type checks it)
│  ├─ world/                   # Three.js. No Svelte.
│  │  ├─ world.ts              # createWorld({ canvas, settings, … }): the only entry
│  │  ├─ quality.ts, palette.ts, assets.ts, materials.ts, textures.ts, shade.ts
│  │  ├─ scenery.ts            # puts the land together from the next seven
│  │  ├─ ground.ts, water.ts, falls.ts, plants.ts, meadow.ts, clouds.ts, sky.ts, motes.ts
│  │  ├─ wanderer.ts, cloak.ts, input.ts, audio.ts
│  │  ├─ day.ts                # the light of each area, from early morning to dusk
│  │  ├─ stage.ts              # what happens on the way, put together from the next five
│  │  ├─ ways.ts, crafts.ts, riddles.ts, guide.ts, glows.ts
│  │  ├─ rest.ts, orb.ts       # what sitting looks like by the river: the light, the leaf, the ending, and their views
│  │  ├─ shots.ts              # where the camera goes for the title, a card, an opening gate or a seat
│  │  └─ model.ts              # small things built from shapes, in the palette's colours
│  └─ ui/                      # Svelte 5. No Three.js.
│     ├─ App.svelte, session.svelte.ts, journey.css
│     ├─ tones.ts              # the notes of River Breathing
│     ├─ Title, Hud, Stick, Notice, Speed, Panel, Card
│     ├─ Breathing, LetItGo, Sitting, ShowTime, Orb, Reflection
│     └─ Sheet, Menu, Journal, RiverMap, Settings, About, Ending
├─ assets/                     # optimised GLB, WebP and M4A files, in git
├─ scripts/assets.mjs          # originals → optimised files, each original checked by its hash
├─ scripts/still.mjs           # the title's still pictures, taken from the running game
└─ test/
```

**Rules between the layers**, checked by a unit test that reads the imports:

- `logic` and `content` import neither Three.js nor Svelte.
- `ui` never imports Three.js. It talks to the world through the interface in `world/world.ts`.
- `world` never imports Svelte or reads storage.

The world reports what happens: `onReady`, `onFailed`, `onLost`, `onPause`, `onMenu` (M), `onLearned`, and in the walk `onArea` (an island was entered), `onNear` (the one thing at hand), `onUse` (E), `onCall` (the Guide comes, with or without a line), `onWatch` (the camera shows a gate) and `onMark` (the Guide is out of view, and on which side).

The session decides what it means. It holds one `Trail` (`logic/explore.ts`): the saved chapter and how both puzzles stand. `use(trail, thing)` gives the next trail and what happened; the session saves it and hands the world `set(shown, did)`. `Shown` is the whole state of the walk as it should look, never a list of commands, so a world made after a reload or a lost picture looks the same as the one before. The other calls are `show` (title, walk, card or rest), `sit` (the meditation or the ending that's on, as it stands now, or none), `hush` (the Guide's line was read), `skip`, `steer`, `sample` (one note, to hear a volume) and `applySettings`.

## Phases

One phase at a time, in `logic/flow.ts`. A transition that isn't in the table throws and leaves the phase as it was: a button that does nothing and an error in the console are easier to find than a screen that opened over another.

| Phase | The player | Goes to |
|---|---|---|
| `booting` | The save is being read | `main-menu` |
| `main-menu` | On the title. The world shows behind it once it's ready. | `loading-world`, `exploring`, `meditating` (Breathe) |
| `loading-world` | Pressed Begin before the world was ready | `exploring`, `main-menu` (failed or cancelled) |
| `exploring` | Walking | `interacting`, `meditating`, `chapter-complete`, `main-menu` |
| `interacting` | At a fragment's card, or in the menu and the panels it leads to. On the title the panels don't change the phase. Turning a crystal and touching a stone don't leave the walk. | `exploring`, `main-menu` |
| `meditating` | Breathing, or following the leaf | `reflecting`, or before it has begun (Not now) the phase it started from |
| `reflecting` | At the question afterwards | the phase it started from: `exploring` or `main-menu` |
| `chapter-complete` | The ending | `exploring` (Stay a while), `main-menu` |
| `paused` | Paused from any phase but `booting` and `main-menu` | back to the phase before |

`paused` comes from the shell: the Pause button, a hidden tab, or leaving the page call the game's `pause()` (platform/shell.ts). The simulation, the meditation clock and all sound stop, and rendering stops too.

**A lost picture.** The browser can take the graphics memory away (`webglcontextlost`). Whatever happens in the world then stops, with a notice: "The picture stopped", and Carry on. That makes a new world on a new canvas, and the walk goes on once its first frame is drawn; Resume in the pause menu can't skip it. The title and River Breathing don't need the world, so they go on, and Begin makes a new one.

## Meditation clock

`meditation.ts` holds no timer. It takes the time that passed while active, so a pause, a hidden tab or a slow frame can't add to a session: no single step counts for more than a quarter of a second. One session is `{ kind, target, active, state }`, where `state` is `ready`, `active`, `paused`, `completed` or `ended`. `completed` is only reached by the clock; `ended` is the player's End button. Everything else follows from `active`: `breathAt` says how full the breath is, and the leaf's way says where it is and where its camera is.

- **Its frames** come from a loop of its own (TD-25), which only runs while someone meditates. From the title it needs no world.
- **The world is told** with every step (`sit`), and shows it. When the picture is lost the session waits, and a new world starts with the Wanderer already sitting.
- **Written down** when it's over, and as ended whenever the game pauses in the middle.
- **The ending** has the same clock, as a third kind (TD-28): a pause and a lost picture hold it the same way. It's never written down as a session.
- **Tests** drive it with a fake clock, and the e2e build can skip time in it.

## Terrain and walking

- **One source of truth.** `logic/terrain.ts` computes height and ground type from `content/river.ts`: island outlines, hills from seeded noise (`createRng`), the path pressed flat, the river carved in. The mesh is built from the same function the Wanderer walks on, so feet and ground always match, and it can be tested without a GPU.
- **The mesh is coarser than the function,** so a survey measures the ground on the mesh's own points, and plants stand on what's drawn.
- **Walkable** means inside an island's edge by 0.6 m, not in water deeper than 0.35 m, on a slope under 40°, and outside obstacles (circles). Stepping stones and bridges are extra walkable strips, on when their gate is open.
- **At an edge,** a stone or steep ground, the Wanderer slides along it. Nobody falls off.
- **One land.** `logic/valley.ts` joins the islands and the ways between them. Where a way lies over an island, the higher ground counts. The flat stones across the ford are part of it too, so feet stand on them and the water beside them is as deep as it was.
- **Tests** walk a 0.5 m grid from the start: every place in game-design.md can be reached when its gates are open, and not before. Another plays the rules from every state a save can be in, with nothing but what's in reach, and always gets to the falls.
- **Working it out** takes the processor a while for five islands, so `logic/slowly.ts` does it in pieces of a few milliseconds, and the title keeps moving.
- **Movement:** speed and direction ease in and out with the delta time, clamped to 1/20 s. A long frame moves in smaller steps, so nothing tunnels through a rock.

## Camera

| Setting | Value |
|---|---|
| Distance | 5.5 m, from 2.2 m (against an obstacle) to 7 m |
| Field of view | 50°, 58° on a portrait phone |
| Look up and down | −12° to 50° |
| Following | Eased, half-life 0.12 s. In direct mode, and with reduced motion, not eased. |
| Behind the Wanderer | C, or a tap with two fingers. It comes round, and stops when the player looks elsewhere. |
| Someone sits | The camera goes beside them, with the picture moved over so that the words have a side of their own. It follows the leaf a few metres behind, never inside anything. With reduced motion it waits at eight places instead (`WAITS`). |
| A gate opens | The camera goes to a lookout of its own for that gate, and comes back. Skip, or E, ends it. When that's far, or with reduced motion, the picture fades out and in again instead of gliding. |
| Obstacles | The boom is checked against the terrain and the same circles as walking. It comes in at once and goes out slowly. Leaves and the arch don't stop it. What stands between it and the Wanderer fades, and so does the Wanderer when it's right behind them. |

## Rendering

- **Three.js, pinned** (0.188.0 when IJ0 starts, unless a newer release is needed), with `WebGLRenderer`. No post-processing.
- **One family of materials** (`materials.ts`): palette colour with a soft three-step light ramp, a rim towards the sun, wind for anything that bends, and the same mist for every surface. The packs' photographic bark and rock textures aren't used.
- **Mist** gets denser with distance and low ground, and warms towards the sun.
- **Water** is a strip along the river's curve: two noise layers scrolling downstream, foam by the distance to the bank and to rocks, depth from teal to clear, the sky's colour at grazing angles, and sparkles near the sun. The falls are the same shader on curtains, with spray.
- **Plants** are instanced per type. Leaves are flat cards with their outlines in one small picture, drawn once for depth first, so hidden ones cost little. Grass grows by seed, so every player sees the same meadow: squares of 8 m that are left out when they're out of view, with fewer, wider and simpler tufts further away. Far grass is drawn in blocks of 16 m, to save draw calls.
- **Small things leave the picture** before anyone could see them go: pebbles at 32 m, steps at 40, anything smaller than a fiftieth of its distance, and shadows of the small things beyond 34 m.
- **The light of the day** belongs to the place, not to a clock: each area has its own colours of sunlight, sky, shade and mist (`day.ts`), and the walk from one to the next mixes them. The sun itself stays where it is, so shadows never jump.
- **The Wanderer** is one skinned mesh with idle, walk and hurry, mixed by speed. The walk's legs follow a person's (`scripts/wanderer.mjs`), and the round is paced by the distance walked, so the foot on the ground never slides. Sitting is posed in code, on top of the idle clip (TD-24), and breathes with the light during River Breathing. The cloak is cloth (`logic/cloth.ts`), and the lantern swings from its stick. The arm that holds it stays out to the side, on top of the walk.
- **Glow and light shafts** are additive planes and points, not bloom.

### Graphics quality

| | Low | Medium | High |
|---|---|---|---|
| Pixel ratio, at most | 1 | 1.25 | 1.5 |
| Pixels in all, at most | 2 million | 2.6 million | 3.8 million |
| Shadows | A soft one under the Wanderer | 1024 px map | 2048 px map |
| Grass, of about 28,000 tufts of six blades | 13% | 35% | 65% |
| Grass close to the camera, ending between 4 and 11 m | 32% | 45% | 65% |
| Flowers, ferns, pebbles | Half | All | All |
| Dust and petals | 60 | 200 | 400 |
| Water | | | With sparkles |

Auto starts at High, at Medium on a phone, and at Low where the processor draws because there's no graphics chip. When the middle frame of 2 seconds takes more than 20 ms, it draws nothing for nine frames, to hear how often the browser asks at all (TD-19). If the frames were slower than that, it steps down. It never steps up in the same visit. Choosing a level in Settings turns Auto off. Without a graphics chip even Low is very slow, so the title says so, and that Breathe works as it should.

## Loading

1. The title shows at once, over a still image of the river (a WebP rendered from the real scene).
2. The world's code loads (`import('../world/world.ts')`), then the first group of assets: the Wanderer, and the plants and stones. The live scene fades in over the still.
3. The rest of the chapter loads while the player looks around the title or the shore.

A failed file is tried twice more. If it still fails, the game shows a card with Try again, which reloads the page, because a failed `import()` can't be retried in the same one. A browser without WebGL2 gets the title, the journal and River Breathing, with one line saying the walk needs WebGL2.

## Sound

`audio.ts` builds one Web Audio graph: music, ambience and effects each have a gain, into a master gain that follows the player's Sound setting and volume.

- **Ambience:** one source per layer, never two of the same. Loops cross-fade into their own start, so a recording needs no perfect loop point.
- **Music:** `logic/music.ts` gives one phrase after another as numbers, seeded by the day and by where the player is. `audio.ts` plays them (TD-29): chords from soft oscillators, notes struck like the stones', and a long echo made in code. A phrase is asked for when the last one is nearly over, by the audio clock, so there's never more than one, and a pause holds it.
- **The volumes** are one gain each for music, ambience and effects, into the master. A change takes a moment, so nothing clicks. The breathing tones have a context of their own and follow effects and master.
- **The balance, measured** at the default volumes: the ambience from −33 dB by the river to −28 at the falls and the shore, the music about as loud on average, with swells some dB over it. Everything together peaks at a third of full scale.
- **The river** gets louder from 10 m away, and is heard from the side it's on.
- **Wind and footsteps** are made in code (TD-18): the wind is noise through two filters that open with the same gust that lays the grass over, and each kind of ground has four footsteps of its own, as loud as each other.
- **It starts** at the first key, click or tap: browsers allow nothing earlier. A recording that can't be read only makes the walk quieter.
- **Files:** AAC in M4A, encoded with macOS's `afconvert`. Safari reads Ogg Vorbis fully only from iOS 18.4.
- **The breathing tones** (`ui/tones.ts`, TD-26): D, A, D and A, which join one by one as the light grows and leave as it shrinks.
- **Following the leaf,** the ears go with it, not with whoever sits on the jetty.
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
- **Limits, when something is written:** a reflection has at most 500 characters. The journal keeps 200 of them. After that, the question says there's no room and that some can be deleted in the journal: the game never deletes one by itself. It keeps the last 300 sessions.
- **Saved when:** a fragment is found, a puzzle is solved, an area is entered, a session ends, a reflection is saved or deleted, a setting changes, the player sits down for the ending, the game pauses, the page is left. Never per frame.
- **Only that a puzzle is solved is saved,** not how it stands: a half-done one starts again.
- **An edited save** can't close the way ahead: whatever is found or visited opens the gates that lead to it (`openGates`).
- **Start over** (in Settings) asks first. It clears the walk, and the journal too if the player ticks that box. The settings stay. The world is made anew for it (TD-30).
- **Your shelf** gets a line at Begin, in each new area and at the ending: how far the walk has come, in the language that's on then, and marked with it.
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
| JavaScript, gzipped, including Three.js, Svelte and the world | 300 KB | 274 KB |
| Assets before the first live scene | 5 MB | 0.95 MB, and 0.88 MB of sound that nothing waits for |
| All assets of the chapter | 15 MB (the brief's limit) | 2.0 MB |
| Frame time on the owner's laptop (Apple M3), High, 1440 × 900 | 60 fps | 6.5 to 9 ms a frame in every area (IJ2, Chromium on a 2× screen). Sitting costs no more than walking there. |
| Frame time on a mid-range phone, Low | 30 fps | Not measured yet |
| Draw calls, worst view, High | 150 | 149, looking back from the falls. 141 in a meditation, 132 in the ending. |
| Triangles in view, High | 450,000 | 447,000, on the path. 278,000 on Low. 334,000 in the ending. |
| Memory after leaving and coming back five times | No growth (`renderer.info`) | None: 99 to 101 shapes and 6 textures after each of six worlds, and the same 31 MB of JavaScript memory |

The first budget for triangles was 400,000. On the laptop the time goes into pixels, not triangles, so 50,000 more for a fuller meadow were worth it. Shadows draw about 65,000 more, for the map.

The portal's own budgets don't change: the game's code and files load only on its play page.

## Security

- No change to the CSP. No WebAssembly, no workers, no `blob:` or `data:` images: meshes use quantised attributes, which need no decoder, and textures are separate WebP files instead of being packed inside the GLB.
- Everything comes from our own origin.
- The CSP header is sent only by Cloudflare, so each milestone is checked on its pull request preview.

## Testing

- **Unit** (`logic` and `content`): transitions, both clocks, both puzzles, gates and the "never stuck" walk, the parser with broken and old saves, limits, and both languages' texts.
- **End to end,** in `e2e/inner.spec.ts`, against the e2e build. Since IJ0: both languages, Begin and Continue, a pause that stops the drawing, a lost picture, no WebGL 2, a world that doesn't arrive, a WebGL context given back whenever a visit ends, 320 px with wider text spacing, forced colours, and axe on every screen. The game says its phase and the world's state in `data-phase` and `data-world` on its root. Since IJ1: walking, looking and Escape by keyboard, the stick, dragging and the two-finger tap by touch, each hint, the sound switch, the graphics choice, and the whole world drawn once in each browser without an error. `window.__TANPK_INNER__` (in the e2e build only, like Poker's test hook) says where the Wanderer and the camera are, and moves them. Since IJ2: the whole walk from the shore to the falls without a meditation, with every gate, both puzzles and a reload at the river; a save edited to stand behind closed gates; and lines and cards that wait while the game is paused. Since IJ3: both meditations, by the river and from the title without WebGL 2, with a pause, an early end, a reload and a lost picture in the middle, a saved answer and a full journal. `window.__TANPK_INNER_SIT__` skips time in their clock. Since IJ4: the chapter from start to end with a reload at every step; the ending by keyboard, skipped, and with a lost picture in the middle; the menu, the journal and what it deletes; each volume, and that only one thing on the page makes a sound; the language and less motion changed in the middle of the walk; starting over with and without the journal; and axe on every new panel, at 320 px with wider text spacing, in forced colours and with reduced motion. Since IJ5: the screen that's kept on while someone sits and no longer; a phone held sideways, where every panel's buttons and whatever has the focus are in sight; and the title's line about a missing graphics chip.
- **CI has no GPU.** Chromium draws with the processor there, so most tests ask for a sketch of the world (TD-20) on a small canvas, and judge behaviour, not looks. WebKit has WebGL 2 on CI too; if that ever changes, its tests of the world skip themselves.
- **Looks and speed** are checked on a machine with a GPU: Playwright's Chromium with `--use-angle=metal --enable-gpu`, which uses the Mac's real GPU, and WebKit. See [visual-review.md](visual-review.md).
