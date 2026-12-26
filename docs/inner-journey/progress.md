# Inner Journey: progress

Updated with every pull request. The tasks and acceptance criteria are in [implementation-plan.md](implementation-plan.md).

| Milestone | Status | Pull request | Notes |
|---|---|---|---|
| Docs | Done 2026-12-25 | #38 | Written 2026-12-25 from the owner's brief and four decisions: Three.js with Svelte, a Mindfulness category, a CC0 character reworked, both languages |
| IJ0 Foundation | Done 2026-12-25 | #39 | The category, the package, the title in both languages, and a sky. Playable on the pull request's preview only. |
| IJ1 Visual prototype | Done 2026-12-25 | #40 | The shore and the first stretch of river, with the Wanderer, the camera and the sound. **Gate 1:** the owner approved the look on 2026-12-25. |
| IJ2 Exploring | Done 2026-12-25 | #41 | The whole river, from the shore to the falls: four areas and the islet, four gates, five fragments, both puzzles and the Guide. No meditation, journal or ending yet. |
| IJ3 Meditation | Done 2026-12-25 | #42 | River Breathing and Let It Go, each at its own place by the river, and the question after them. River Breathing is on the title too. |
| IJ4 Progress | Done 2026-12-25 | #43 | The chapter has its end. The journal, the menu, Settings, About, starting over, the music, the line on Your shelf, and the site's Privacy page. |
| IJ5 Release | Done 2026-12-26 | #44 | Phones, speed and accessibility. What needs the owner is under Blockers. |
| Going live | Done 2026-12-26 | #45 | The game is a tryout on the live site. **Gate 2:** the owner approved it on 2026-12-26. |
| First comments | Done 2026-12-26 | #46 | From the first person outside the project: the way across the river, the first hints, and the cloak. |
| First comments, part 2 | In review | #47 | The rest of them: the light of what can be picked up, a longer reach, the shadow on the falls, the band behind the words, and a dark page around the game. |

## Checked so far

- The character and the plants and rocks exist, are CC0 in their own licence files, and have what the game needs ([asset-manifest.md](asset-manifest.md)).
- Three.js, with only what the game imports, is 162 KB gzipped. The 300 KB budget leaves room for the game.
- Playwright on the owner's Mac draws with the real GPU in Chromium (with `--use-angle=metal --enable-gpu`) and in WebKit, so the visual reviews and frame times are real.
- The map's islands, gaps, places and light beams fit together (checked with a small script; the unit tests take over in IJ2).

**IJ0, on the owner's Mac (Apple M3), 2026-12-25:**

- **Nothing is left behind.** The real play page was loaded fifty times in one tab, on the GPU, left and paused at random. The GPU process stayed at 97 to 100 MB in Chromium and 84 to 88 MB in WebKit from the tenth load to the fiftieth, neither browser gave a warning, and the last page had one live WebGL context. An e2e test covers each moment a visit can end at.
- **JavaScript:** 158 KB gzipped of the 300 KB. The live build has no play page and none of the game's code. `pnpm budgets` was tried on a build that had them, and refused it.
- **The world is ready** 0.12 to 0.19 seconds after the page opens, from a local server, and 0.8 to 1.8 seconds from the preview. A phone on a real network still has to be measured.
- **The preview** runs the new e2e tests in Chromium and WebKit, on the GPU and with the site's real CSP, with nothing in the console.
- **Lighthouse** still gives 100 in all four categories on the four pages it checks (CI).
- **WebKit counts a lost WebGL context until it collects its memory,** and warns past sixteen. It spares the one that's drawing, so this only shows in a test that makes many.

**IJ1, on the same Mac, 2026-12-25:**

- **The look** went through three logged rounds on the real GPU ([visual-review.md](visual-review.md)).
- **Speed:** 8 to 10 ms a frame on High at 1440 × 900 on a 2× screen, where 60 fps allows 16.7. Medium takes 6 to 8, Low 4 to 5.
- **Size:** 222 KB of JavaScript gzipped, and 2.0 MB of files.
- **Nothing is left behind:** after losing the picture five times and carrying on, the world holds as many shapes and textures as the first time, and the page no more memory.
- **The walk** was tried by the unit tests from everywhere on the shore, and along all its edges both ways: nobody gets stuck, leaves the island or goes into deep water, and the camera is never in the ground, a trunk or a stone.
- **The sound** was measured in WebKit: the walk is 9 dB louder at the river's edge than on the knoll, and the footsteps are as loud as each other on every ground. Nobody has listened to it yet.

**IJ2, on the same Mac, 2026-12-25:**

- **The whole walk** is played by a unit test on the rules, and by an e2e test in both browsers from the shore to the falls, with a reload at the river and the sound off. Neither sits down to meditate.
- **Nobody gets stuck.** From all 512 states of fragments, puzzles and areas a save can hold, edited ones included, everything can still be reached. On the land itself, a grid of 0.4 m finds each thing behind its own gate and not before, and from every third place of it there's a way on.
- **Both puzzles** have one solution, checked by trying every order and every way to turn the crystals.
- **The look** went through two logged rounds ([visual-review.md](visual-review.md)).
- **Speed:** 6.5 to 9 ms a frame on High in fifteen places, within the budgets for draw calls and triangles everywhere.
- **Size:** 250 KB of JavaScript gzipped. The files are the same 2.0 MB: everything new is made in code.
- **Nothing is left behind** after losing the picture five times with the whole valley grown.

**IJ3, on the same Mac, 2026-12-25:**

- **The clock** is tried with steps of every length: a pause, a hidden tab or a sleeping laptop adds nothing, and a single step counts for a quarter of a second at most. An end at any second is written down as ended. So is a page that closes in the middle.
- **Both meditations** are done in the e2e tests in both browsers, one of them by keyboard alone, with a pause, an early end, a reload in the middle, a lost picture, and an answer that's saved. What goes with the leaf is nowhere in the browser's storage afterwards.
- **The leaf's way** is tried at every tenth of a second: on the water, clear of stones and banks, at the water's own speed, always in the camera's sight, and the camera never in the ground or a tree.
- **The words** are searched in both languages for promises and for judgements, by a list of about eighty of them. Proofreading them is still the owner's.
- **The look** went through three logged rounds ([visual-review.md](visual-review.md)).
- **Speed:** sitting down costs no more than walking at the same place, and River Breathing kept to the browser's 60 frames a second on High at 1440 × 900 (1× screen; the middle frame). Other programs kept the laptop busy, so there are no numbers yet to put beside IJ2's.
- **Size:** 263 KB of JavaScript gzipped. No new files.
- **Nothing is left behind** after losing the picture five times.

**IJ4, on the same Mac, 2026-12-25:**

- **The whole chapter** is played in both browsers with a reload at every step: with a card open, while a gate opens, with a puzzle half solved and in the middle of the ending. A unit test does the same with the rules alone.
- **Broken saves:** two thousand saves with junk at any depth are read without an error, and read the same the second time.
- **The volumes** each change their own part at once and are remembered. Only one thing on the page makes a sound at a time, also after a lost picture.
- **The music's** timing was followed for 40 seconds by the audio clock: one phrase after another, none over another. Its loudness was measured beside the river, the falls and the shore, and then lowered a little ([technical-spec.md](technical-spec.md#sound)). Nobody has listened to it yet.
- **The look** of the ending and every new panel was checked in pictures: wide and on a phone upright and sideways, in both languages, with reduced motion, and in WebKit ([visual-review.md](visual-review.md)).
- **Size:** 273 KB of JavaScript gzipped. No new files: the music and its echo are made in code.
- **Nothing is left behind** after losing the picture five times and carrying on: as many shapes and textures as the first time, and the same 33 MB of JavaScript memory.

**IJ5, on the same Mac, 2026-12-26:**

- **By touch, from the title to the ending,** with two real fingers, upright in Vietnamese and sideways in English. Nothing scrolled, zoomed or was selected by accident, and the screen was kept on and let go at the right moments (Chromium).
- **Small screens:** the title, the choices and the question at five sizes from 320 × 568 to 1280 × 720, the same in Chromium and WebKit. The page never grows past the screen.
- **What a screen reader is given** was read on eleven screens and moments, in Vietnamese: every panel has a name and takes the focus, and Chromium and WebKit give the same.
- **The preview** ran in both browsers with the site's real CSP and nothing in the console, at 60 frames a second on Medium.
- **Speed:** 60 frames a second on Medium at a phone's size, on the laptop. Another project kept it busy, so there are still no frame times to put beside IJ2's.
- **Size:** 274 KB of JavaScript gzipped, and the same 2.0 MB of files.
- **Nothing is left behind** after losing the picture five times: 99 to 101 shapes, 6 textures and 31 MB of JavaScript memory each time.

**Going live, on the same Mac, 2026-12-26:**

- **The preview** was opened from the detail page and walked in both browsers with the site's real CSP, at 60 frames a second on High at 1280 × 800 (1× screen).
- **Speed:** 9.4 to 13.5 ms for the middle frame on High at 1440 × 900 on a 2× screen, in fifteen places, and up to 20 ms for one in twenty. Medium took 7 to 12, Low 4 to 9. Other programs kept the laptop busy: a second run on High had a place at 33 ms.
- **Size:** 273 KB of JavaScript gzipped, and 2.0 MB of files.
- **A failed import** in WebKit's console means someone left the page while the game was still loading. Nine visits that stayed had none.

**Found by playing IJ5 by touch, and fixed:**

- Below a steep bank by the river, the Wanderer stood still for almost half of all directions, though there was room beside it. Steep ground now leads aside, as water and stones always did: beside a bank, one direction of sixteen leads nowhere now, not six. The bank at the ford itself is gentler too, because the straight way from the seat to the three stones leads down it.

**Found by IJ5's e2e tests, and fixed:**

- Since IJ1 the game never noticed a missing graphics chip in Chrome, which hides the real name of what draws. So Auto started at High there. It starts at Low now, as it was meant to.

**Found by IJ4's e2e tests, and fixed:**

- After saving the last answer the keyboard had no place on the page: the button that saved it was gone. It goes on from "Stay a while" now.
- On a tablet with a mouse, the prompt jumped each time the player came back to the walk: the game had forgotten the mouse. It remembers what the player uses now.

**Found on the way, and fixed:**

- Whoever sat down while the picture was still fading in saw the whole meditation through half a fade. A new view now takes over the fade that's on.
- The edge of the falls was a flight of steps when seen from above, and parts of the curtain were drawn over the river in front of it.

**Found by IJ2's e2e tests, and fixed:**

- Changing from a finger to a mouse moved the prompt away from under the first click.
- In Chromium, clicking the Sound button in the top bar took the keys away from the walk. The button leaves the focus where it is now, in every game, as it always did in Safari.

## Decided while building

| Milestone | Decision |
|---|---|
| IJ0 | A step that isn't in the phase table throws everywhere, not only in tests. The phase stays as it was. |
| IJ0 | A lost picture is a notice with Carry on, which makes a new world on a new canvas. Only what happens in the world stops: the title doesn't. |
| IJ0 | The language starts as the first of the browser's languages that games have, not only the browser's first. |
| IJ0 | A reflection's words are never cut or dropped on load. The limits apply when it's written. |
| IJ1 | The shore is 48 by 49 m, a little larger than planned, with a path up to a knoll over the lagoon: there had to be somewhere to go before the stepping stones come. |
| IJ1 | One big tree in blossom on the shore, in a colour of its own. It gives the first view a second place for the eye, besides the falls. |
| IJ1 | Two islands downstream that can't be reached. Without them, the view over the edge was empty. |
| IJ1 | Graphics is on the title until Settings comes with IJ4: at gate 1 the owner may want to change it. |
| IJ1 | The budget for triangles went from 400,000 to 450,000 ([technical-spec.md](technical-spec.md#performance-budgets)). |
| IJ2 | The way up from the path is a flight of old stairs in the mist, not a flat stone bridge: the river's island lies four metres higher. |
| IJ2 | A closed way can be looked at, and says what it waits for. So can the swing, the chair and the ribbons. They change nothing, and say something about whoever was here before. |
| IJ2 | A gate opens after the card is closed, with the camera on it for a few seconds. Skip, or E, ends that. |
| IJ2 | Enter does what E does, so the walk needs no letter key but the four to walk. |
| IJ2 | How a half-solved puzzle stands isn't saved. Both are short, and nothing is lost but a few turns. |
| IJ2 | The river can be crossed on foot at two fords, so both banks belong to the walk. |
| IJ3 | The Wanderer sits cross-legged, posed in code. The kit's sitting clips lean back on their hands, which nobody does who's about to breathe (TD-24). |
| IJ3 | The time left isn't shown unless the player asks for it. |
| IJ3 | An unfinished session is written down as ended whenever the game pauses. If the page closes then, that's what it was. If it goes on, the line is replaced. |
| IJ3 | What's written for the leaf isn't saved anywhere, and the screen says so. On the leaf a long text shows its first words only: nobody reads 500 characters in nine seconds. |
| IJ3 | "Not now" before a meditation begins leaves nothing behind, not even a line in the journal. |
| IJ3 | With reduced motion the camera waits at eight places down the river, not three. With three, the leaf was out of the picture for most of the time. |
| IJ3 | Four notes breathe with the light instead of two: they join one by one, and leave one by one. |
| IJ4 | The walk is finished when the Wanderer sits down at the pool, not when the ending has been seen. Skip is there from the first second. |
| IJ4 | The menu over the walk is a panel of the game's own, with M. Escape and Pause still open the site's pause menu, which every game has. |
| IJ4 | The journal has a line for a walk too, from one minute on. |
| IJ4 | The music rests during River Breathing: two sets of slow notes at once were one too many. |
| IJ4 | Deleting a reflection asks once more, because nothing can bring it back. |
| IJ4 | Graphics has moved from the title to Settings. |
| IJ5 | The screen stays on during a meditation and the ending, not during the walk (TD-32). |
| IJ5 | The hint for the first light says "by the driftwood, close to where you woke up". "On your right" was wrong as soon as the player had turned. |

## Blockers

None. Gate 2 was approved without these, which only the owner can do, so they're still open:

- play it on a phone, and read the line that `#speed` shows there ([visual-review.md](visual-review.md))
- read the game's texts in both languages
- listen to the music and the sounds

**Found on the way, in the portal:**

- Fixed: between 700 px and about 1000 px, a game's long name ended in an ellipsis in the play page's top bar. It now takes two lines, as on phones.
- Left for a pull request of its own: on a very slow device (a CPU slowed 20 times), the filters on All games appear late and push the list down.

## Known limits and debts

- The 3D world can't be explored with a screen reader (game-design.md, Accessibility).
- The game's texts are drafts until the owner has read both languages.
- Without a graphics chip, the world draws about one frame a second. Auto starts at Low there, and that isn't enough. The title says so, and that Breathe works.
- That the screen stays on was seen in Chromium only. WebKit gave no answer in the tests, so it has to be seen on an iPhone.
- Your shelf keeps the language its line was written in until the walk next has something to report.
- Around one bend, with reduced motion, the leaf is out of the picture for about six seconds.
- The speed on a real phone isn't known. A preview can show it ([visual-review.md](visual-review.md)).
- The recordings, the music and the sounds made in code were chosen and balanced by numbers. Nobody has said yet how they sound.
- Nobody has tried it with VoiceOver or NVDA. What they're given was read on every screen, and is the same in Chromium and WebKit.

## Ideas for later

Nothing yet. New ideas go here instead of into the milestones.
