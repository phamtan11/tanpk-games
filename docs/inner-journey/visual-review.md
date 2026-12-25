# Inner Journey: visual review

The brief asks for a professional art director's eye on real rendered scenes. Code that compiles says nothing about how a place looks. This page says how a round works, and logs every one.

## How a round works

1. **Shoot** the fixed views below, with a real GPU:
   - Chromium with `--use-angle=metal --enable-gpu`, at 1440 × 900 and 390 × 844, on High and Low
   - WebKit, at 390 × 844
   - the title, HUD and cards at 320 × 640, with text spacing and in forced colours
2. **Walk it.** Record a short walk through the area, and look for popping, clipping, shimmering and camera trouble that a still can't show.
3. **Name the five weakest things,** ranked by how much a player would notice, each with its reason.
4. **Fix** them, shoot the same views again, and compare side by side.
5. **Measure** frame time, draw calls, triangles and download size at each view.
6. **Log** the round here.

At least three rounds before gate 1, two for each new area in IJ2, and one for the whole chapter before gate 2.

## Fixed views

| Id | View | Judges |
|---|---|---|
| V1 | The first thing the player sees: from the start towards the falls | Depth, mist, the landmark, the first impression |
| V2 | Down the shore, where the river goes over the edge | Water, clouds below, the feeling of height |
| V3 | The Wanderer from the front, 3 m away, idle | Character, cloak, lantern, face in shadow |
| V4 | The Wanderer walking, from the side, mid-step | Animation, feet on the ground, cloak |
| V5 | Close to the bank, the camera low | Grass, stones, foam, reflections |
| V6 | The path from inside the trees | Light through leaves, wind, layers |
| V7 | The river's bend from the Memory Point | Composition, gold light, the place to sit |
| V8 | The falls from the pool | Scale, spray, lavender dusk |
| V9 | The title | The first screen, text over the scene |

V6 to V8 start with IJ2.

## What we look for

| Criterion | The question |
|---|---|
| Not a demo | Would anyone mistake it for a Three.js example? Is a primitive shape showing? |
| One place | Do the Wanderer, plants, rocks and water look made by the same hand? |
| Depth | Are there three layers, near, middle and far, in every view? |
| Light | Is there a clear warm light and a cool shade? Does it lead the eye to where the walk goes? |
| Water | Does it flow, has it an edge, and does it carry the sky? |
| Life | Does something move gently in every view, and does nothing twitch? |
| Character | Does the Wanderer read from 10 m away, and stand on the ground? |
| Camera | Is the player ever looking at the inside of something? |
| Calm | Is there anything loud, busy or flashing? |
| Speed | Is it within the budgets in [technical-spec.md](technical-spec.md#performance-budgets)? |

## Log

### 2026-12-25: a first look at the character

Before writing these documents, the CC0 character planned for the Wanderer was rendered in six poses, to design around what exists. It works: hood, walk, run, sitting on the ground and reaching out are all in the file. What it needs before it's the Wanderer:

1. **The face is in full view,** with stern eyebrows. It goes into the hood's shadow.
2. **The proportions are squat:** a big head on a short body. A slightly smaller head and longer legs make a calmer figure.
3. **The outfit says "fantasy thief":** belt, pouches, gloves, bright green. All of it goes under a long teal cloak, or changes colour.
4. **The cape is short and stiff.** Our own cloak replaces it.
5. **Nothing glows.** The lantern becomes the thing the eye finds first.
