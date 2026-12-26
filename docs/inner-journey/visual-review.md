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

What was left for gate 1 to judge:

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

### 2026-12-25: gate 1

The owner approved the look. No numbers from a phone were given, and nothing was said about the sound, so both are still open.

### 2026-12-25, IJ2, round 1: the whole valley for the first time

V6 (the path from inside the trees), V7 (the bend from the Memory Point), V8 (the falls from the pool), and a view of each way before and after it opens. Then the walk itself, played from the title to the empty cup, with a picture at every step. The weakest things in each area, and what was done:

1. **The ribbons hung in pieces,** and too low. Each is one cloth now, longer and higher up.
2. **What the player holds was blown out to white,** and the letter could be seen from behind. The things shine less by themselves, and turn their face to the camera.
3. **The crystals weren't drawn at all** at first (a fault in their shader), and then were a white glare. They keep their lavender now.
4. **The arch had its carving on one side only.** Both sides have it.
5. **The camera looked straight down when the bridge of light grew.** It has a lookout of its own now, from which both banks can be seen.
6. **Trees grown by seed stood too close** to the Silent Stones, the third crystal and the spring. The clearings are larger.

**The Wanderer** had brown spots on the cloak: the tunic under it came through behind the legs. The cloth keeps further away from the body there. In one direction a dot of it can still be seen.

### 2026-12-25, IJ2, round 2: the finished build

The same views in Chromium on High, the second half of the walk in WebKit at 390 × 760 with reduced motion, and Vietnamese on a phone, upright and held sideways.

1. **The flat stones to sit on looked like manhole covers,** at the two most important places of the chapter, and grass came through one of them. They're broken slabs now, with worn edges and moss, and nothing grows or lies on them.
2. **By the jetty the camera was pressed against the Wanderer's back** by a boulder behind it. The boulder lies at the water's edge now.
3. **On a phone held sideways the words covered what they were about:** the arch's keystone, the crystals. They're at the very top now, beside the button.
4. **The falls were still in the brown light of the afternoon** where the stairs come up. Dusk falls on the stairs now, so the first look at the falls is lavender.
5. **The view back from the falls and the one along the path were over the budget,** with up to 171 draw calls and 478,000 triangles. Far grass is drawn in larger blocks and ends at 50 m instead of 58, boulders far away are drawn together, and pebbles, path stones and ropes leave the picture where nobody can tell. Compared side by side, the pictures look the same.

Then the title's still picture was taken again, and the stairs behind the arch were looked at step by step. Both showed something the fixed views had missed:

6. **Pines further than 30 m away had fallen apart,** with pieces of them in the air. Their far shape kept a quarter of the boughs, and in the kit some boughs are loose triangles. The boughs are joined now, and the far shape has all of them, with fewer corners each. It costs the same.
7. **The arch hid the Wanderer** for a few steps on the stairs. Its stones, the lines cut into them and the light in the keystone give way now, as leaves do.

What's left:

- The camera comes close when a boulder or a trunk is right behind the Wanderer. Walking on frees it.
- The foot of the great falls is soft spray, with little foam, on every level.
- Trees and grass change to simpler shapes further away. With the pines mended it doesn't show in the pictures, but no film of the walk was made to look for jumps.
- Nobody has listened to the sounds yet: the stones, the crystals, the gates and the falls were set by numbers, not by ear.

**Measured** as in IJ1, standing in fifteen places over the whole valley:

| | High | Medium | Low |
|---|---|---|---|
| 1440 × 900 on a 2× screen: the middle frame | 6.5 to 9 ms | 4.5 to 6.5 ms | 2.5 to 5 ms |
| 390 × 844 on a 3× screen: the middle frame | 2.5 to 6 ms | 2 to 4 ms | 1.5 to 6 ms |
| Triangles in view, the most | 446,000 | 370,000 | 265,000 |
| Draw calls, the most | 149 | 146 | 117 |

Other programs were running on the laptop: single frames took up to 20 ms on High, and in some runs a place measured 10 to 15 ms that took 7 in the others.

**How to see the speed on a phone:** put `#speed` at the end of the preview's address and load it again. A line in the corner then says the level, the frames a second, how long the slowest twentieth of them took, and the pixels drawn. The live site doesn't have it.

### 2026-12-25, IJ3, round 1: sitting down for the first time

Both meditations played through the real screens on High at 1440 × 900, with a picture at every step: sitting down, the choices, the breath at its fullest and emptiest, fifteen moments of the leaf's way, the question, and getting up. River Breathing from the title too.

1. **The light over the river was small, blown out and stuck to the lantern.** It hangs higher over the water, is larger, and has a path of its own on the river.
2. **The leaf looked like a banana peel.** It has a stem, teeth and veins now, and turns from amber to rust.
3. **Foam from close by was torn paper.** The camera had never been this near to the water. From close by there are bubbles between the lines now.
4. **Half the Wanderer sat behind the words.** The picture moves over while there are words beside it.

### 2026-12-25, IJ3, round 2: up close

1. **The light was pale and grey against the bank.** It's cream with a golden edge now, and stands out from the trees behind it.
2. **The cloak lay in a heap** around whoever sat, with its folds through one another: it reaches the ankles, and there was half a metre too much of it. The Wanderer gathers it up while sitting down. Getting up, the back no longer comes through it.
3. **The edge of both falls was a flight of steps** from above, where the camera follows the leaf over it. Each strand of water now ends exactly where the island does. Parts of the curtain were also drawn over the river in front of it: white teeth, right beside the leaf.
4. **Everything was behind a white veil** in one run. That was a real fault: sitting down during a fade kept half of it for good.

### 2026-12-25, IJ3, round 3: every other way to see it

Reduced motion, Vietnamese on a phone upright (390 × 844) and sideways (844 × 390), and WebKit at 1180 × 820. Then nine of IJ2's views again, because the water changed for the whole game.

1. **With reduced motion the leaf was gone for most of its way.** The camera waited at three places, and the leaf takes about twenty seconds to cross one. It's eight places now.
2. **WebKit** shows the same as Chromium, and IJ2's views are as they were, with a cleaner edge to the falls.
3. The title's still pictures were taken again.

What's left:

- On a phone held sideways the choices before a meditation have to be scrolled to reach Begin.
- Seen from above, the stepping stones are a row of cones in the air. That's what they are, but it's an odd sight for a few seconds.
- Nobody has listened to the breathing notes yet.
- The speed has to be measured again on a quiet computer. Turn by turn on a busy one, a picture from either seat took as long as one from the walk at the same place.

### 2026-12-25, IJ4, round 1: the ending

Played through the real screens on High at 1440 × 900 and on a phone upright (390 × 844, Vietnamese), with a picture every few seconds: sitting down, the way up, the line, the question, the saved answer, and getting up.

1. **The way up went through the falls.** It goes in front of them now and over their edge, and a unit test follows it.
2. **On a phone the bank hid the Wanderer** in the first view, which is further back there. The view goes over the bank now.

### 2026-12-25, IJ4, round 2: the panels

The menu, the journal (full and empty), Settings, About and starting over, in both languages.

1. **A long panel stretched the page** instead of scrolling. The panel itself scrolls now, and its name and the way back stay at the top.
2. The journal's drawing of the river shows only the places that were walked, with the river coming out of the mist above them.

### 2026-12-25, IJ4, round 3: every other way to see it

A phone sideways (844 × 390), WebKit at 1280 × 720, and forced colours (in the e2e tests).

1. **Sideways, "Skip" lay over the Wanderer.** It's at the right edge there now.
2. **On a wide screen the Wanderer sat half out of the picture's lower edge.** The first view looks a little further down.
3. WebKit shows the same as Chromium.

What's left:

- The falls are out of the picture for most of the ending: it looks back over the river.
- Nobody has listened to the music yet.

### 2026-12-26, IJ5, round 1: the whole chapter with two thumbs

The chapter was played from the title to the ending with real touches, one finger on the stick and one that looks around: upright (390 × 844, Vietnamese) and sideways (844 × 390, English), on the e2e build. Then the title, the choices and the question at 667 × 375, 375 × 667 and 320 × 568, in Chromium and WebKit.

1. **Sideways, Begin was under the edge of the screen.** The page had grown with the words. The game now keeps to the screen, and a panel's buttons stay in sight at its foot (TD-33).
2. **On a small phone held sideways the title showed only half of itself:** the journal, the settings and the languages were below the edge. It all fits now.
3. **Two buttons above one another covered most of the text box** sideways. They stand side by side wherever there's room.
4. **The area's name touched a line of two rows,** upright. It's lower now.
5. **On Low, the grass close to the camera was few and wide,** like leaves. There's more of it there, and it's narrower. Low now looks much like Medium, but for the shadows.
6. **The straight way from the seat to the three stones ended in a hollow of the bank,** where the Wanderer stood still. The bank at the ford is gentler, and steep ground leads aside.

What's left:

- At 320 px, and at 667 × 375 in English, the question's two buttons don't fit side by side, and cover a part of the text box until it's scrolled.
- Nobody has played it on a real phone yet.

### 2026-12-26, after going live, round 1: a first reviewer's comments

Somebody outside the project played the live game and sent the owner their comments. Each was measured in the game before anything was changed. The owner chose three of them for this round. Pictures on High at 1100 × 720 and on phones upright and sideways, in both languages; the cloak in 54 pictures while walking and turning on the path, the jetty and the bridge, and sitting down from four sides.

1. **Nothing said how to cross the Flowing River.** The ford was there, but it looked like the rest of the water. Eight flat stones lie across it now, the Guide says so and flies there, and deep water says that it's deep.
2. **The first hint came after 10.8 seconds, and it was about looking around.** How to walk is now said at once, under the area's name. On a phone held sideways, where there's room for one of them, it follows the name after 4 to 5 seconds. The Guide's first line waits until 8 seconds.
3. **On a turn, the cloak went through the body and left the back bare.** It goes round with the Wanderer now (TD-34).
4. **Small brown dots on the cloak, and a piece of gold band in the middle of the back.** The dots were the tunic, and the band was the mantle's hem, mostly buried. The dots are gone and the hem goes all the way round (TD-35).
5. **Seated, the hem lay on the ground in crumpled pieces.** They gather up a third of the cloak now, not a quarter, and it lies closer.

### 2026-12-26, after going live, round 2: the rest of the same comments

The owner asked for the other five as well. Pictures on High at 1100 × 720 and 900 × 600, before and after: each of the five things from 12, 7 and 4 m, walking straight at it; the falls from four places; the pause menu and the loading card, and a phone in Vietnamese.

1. **The things to pick up glowed in nearly the lantern's own orange, and the Wanderer hid them.** From 7 m on, nothing of them could be seen. Their light is pale and cool now, and their sparks go up over the Wanderer's head. The pictures also showed a mistake from IJ2: over the letter, the key and the cup, the sparks were missing for the first 14 to 90 seconds of a visit.
2. **They could be used from 2.5 m, which felt short.** It's 3.2 m now, except for the seats: they're large, and from further away a stone can be in the way of whoever goes to sit down.
3. **A tree's shadow on the small falls of Whispering Path looked like a hole.** Shadows on falling water are faint now (TD-37).
4. **The band behind a line of text** is darker, and reaches its full strength nearer to its ends.
5. **The page's own bar, the loading card and the pause menu were paper.** They have the game's night now (TD-36), and every other game's stay as they were.

What's left: now and then a corner of the seated hem still folds under.
