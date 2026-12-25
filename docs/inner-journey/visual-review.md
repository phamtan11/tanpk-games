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

### 2026-12-25, IJ1, round 1: the first pictures of the shore

The land, water, plants and Wanderer in place for the first time. It already looked like somewhere. The weakest things, and what was done:

1. **Grass stood on the ground like needles.** More and thinner blades, whose feet take the colour of the earth under them.
2. **Nothing at the end of the river.** The great falls, in a horseshoe of rock, and banks of cloud in front of it. They are what every view upstream leans on now.
3. **The cloak broke in a hard fold under the mantle,** and the walk looked wrong. A new shape for the cloth, and a first new stride.
4. **Leaves were half of every frame:** crowns are many cards behind one another. They're drawn for depth first now, and trees far away are drawn together.
5. **Odd shapes:** something like a dark bird on the sand, and white chips on the path. They were the driftwood and the path's stones, and both were made again.

### 2026-12-25, IJ1, round 2: walking through it

1. **The small falls came out as a pointed fountain:** boulders stood in front of them. No boulder stands near falling water now.
2. **The big tree was grey and purple on High:** its own shadow took the light out of its crown. Leaves pass light on now, and it's pink on every level.
3. **The walk was a march.** Less swing in the knees and thighs, and 1.9 m/s instead of 2.6. Better, but not right yet: see round 3.
4. **In the water,** the cloak's lining showed as purple patches, and no rings could be seen. Both fixed.
5. **With a tree behind the camera, the player could see into the empty hood.** Leaves no longer push the camera in, and a Wanderer who's too close fades away.

On a phone, the title's words covered the Wanderer and the hint covered the stick. The words went to the foot of the screen, and the hint to the top.

### 2026-12-25, IJ1, round 3: the finished build

V1 to V5 at 1440 × 900 in Chromium, on High, and the widest of them on Low. The title and the first steps (V9, V1) at 390 × 844 in WebKit. The same two at 320 × 640 with wider text spacing in both languages, and in forced colours: nothing is cut off.

1. **V2 was the weakest view:** beige water, a hard white line at its edge, and nothing behind it. Now light plays on the bottom where it's shallow, the water bends over the edge like glass and breaks after it, and two small islands lie further down in the mist.
2. **V5: a bald bank** beside the camera. Grass grows closer to the sand.
3. **The meadow was bare at the player's feet.** Tufts are looser, with more of them close by and fewer far away.
4. **The small falls faded out before they reached the pool.** They arrive now, in a little spray.
5. **V4: the walk still crept,** with knees up to the hips and feet that slid. The clip is a march, and no scaling makes it a walk. The legs now follow a person's: the heel comes down first, on a nearly straight knee.
6. **Auto went down to Low on anything that shows thirty frames a second,** whatever its GPU could do. It listens first now (TD-19).

What's left, for gate 1 to judge:

- On Low, the blades of grass close to the camera are few and wide.
- The foot of the small falls has little foam seen from the side.
- Sounds were chosen and balanced by measuring them, not by ear.

**Measured** on the owner's laptop (Apple M3), in Chromium with the GPU, waiting for the GPU after every frame:

| | High | Medium | Low |
|---|---|---|---|
| 1440 × 900 on a 2× screen: the middle frame | 8 to 10 ms | 6 to 8 ms | 4 to 5 ms |
| 95% of frames within | 13 ms | 11 ms | 6 ms |
| 390 × 844 on a 3× screen: the middle frame | 4 ms | 3 ms | 3 ms |
| Triangles in view, the most | 435,000 | 381,000 | 315,000 |
| Draw calls, the most | 116 | 112 | 93 |

WebKit without a window shows thirty frames a second on this Mac, even of an empty page. The world keeps up with that on every level, but WebKit's real speed is for the phone at gate 1 to say.

The world is ready 0.7 seconds after the page opens in Chromium, and 1.2 in WebKit, from a local server. Before that the title shows a still picture of the same view.

**How to see the speed on a phone:** put `#speed` at the end of the preview's address and load it again. A line in the corner then says the level, the frames a second, how long the slowest twentieth of them took, and the pixels drawn. The live site doesn't have it.
