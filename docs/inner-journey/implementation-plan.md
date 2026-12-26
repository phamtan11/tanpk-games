# Inner Journey: implementation plan

The brief's milestones M0 to M5 are called IJ0 to IJ5 here, because this repo already has an M0 to M7. Each milestone is one pull request, merged only when the owner approves that pull request. A milestone doesn't start while the one before it fails an acceptance criterion.

Until gate 2, the play page exists on pull request previews only. The pull request that goes live is a separate one (#45), and gate 2 was approved for it on 2026-12-26.

| Milestone | Result | Gate |
|---|---|---|
| Docs | These documents, and the shared docs they change | The owner approves the plan |
| **IJ0** Foundation | The Mindfulness category, the package, the shell in two languages, an empty world that runs | |
| **IJ1** Visual prototype | The shore and the first stretch of river, at final quality | **Gate 1: the look** |
| **IJ2** Exploring | The whole river: areas, gates, fragments, both puzzles, the Guide | |
| **IJ3** Meditation | River Breathing, Let It Go, reflections | |
| **IJ4** Progress | Journal, saving everywhere, the ending, music, settings | |
| **IJ5** Release | Touch, speed, accessibility, both languages proofread | **Gate 2: production** |

## IJ0: Foundation

| Task | Depends on |
|---|---|
| Platform: the category, `3d`, `translations`, the language setting, the language of a result | |
| Portal: Mindfulness (ink, tint, drop, promise "Slow down, breathe, and notice."), the home page's grid for five, the redirect, `tryout: 'previews'` | Platform |
| The play shell's words change with the language setting | Platform |
| The package: manifest in both languages, box art, `game.ts`, the title with its language switch, `logic/flow.ts`, the save and its parser | Platform |
| The world's module loads on demand, draws an empty sky, pauses, resumes, and frees everything on `destroy` | The package |
| Budgets per game, with the world's chunk and the assets | The package |

- [x] The detail page is on the shelf, in the workshop, in the Mindfulness category. The live build has no play page and none of the game's code.
- [x] On the preview, the title switches between English and Vietnamese, including the shell and `<html lang>`.
- [x] Every page still passes the portal's checks at 320 px, with text spacing and in forced colours, and Lighthouse scores don't drop.
- [x] Loading the page fifty times and pausing at random leaves no WebGL context behind.
- [x] JavaScript is under 300 KB gzipped.

## IJ1: Visual prototype

A finished corner of the game, not a rough whole. It's the milestone where the game's look is decided, so it gets as much time as it needs.

| Task | Depends on |
|---|---|
| `scripts/assets.mjs`: the Wanderer and the first plants and rocks, checked, optimised and recorded in the manifest | IJ0 |
| Terrain, materials, mist, sky and light for the shore | Assets |
| Water: the river, the lagoon, the falls over the edge | Terrain |
| Grass, trees, rocks, driftwood; islands far away; clouds below | Terrain, assets |
| The Wanderer: colours, cloak, lantern, animations, footsteps | Assets |
| Walking and the camera, by keyboard and mouse. Escape opens the pause menu, also with the pointer locked, which needs a small addition to the shell. | Terrain |
| River and wind sound, dust and drifting leaves | |
| Still image for the title, and the live scene behind it | All of the above |
| At least three review rounds, logged in [visual-review.md](visual-review.md) | |

- [x] The player walks from the start across the shore, and along the first stretch of river, and wants to stop and look. (The owner's to judge, at gate 1.)
- [x] Nothing on screen reads as a primitive shape. The Wanderer reads as a character from 10 m away.
- [x] The camera never shows the inside of the ground, a rock or the Wanderer, on a walk along every edge of the shore.
- [ ] 60 fps on the owner's laptop at High (yes: 8 to 10 ms a frame); the frame time on the owner's phone is measured and written down (still open: the owner approved the look without it, so it's part of IJ5's speed work).
- [x] Every asset is in the manifest with its licence text.
- [x] **Gate 1:** the owner opens the preview and approves the look. Approved 2026-12-25.

## IJ2: Exploring

| Task | Depends on |
|---|---|
| Layout, plants and light for the path, the river, the islet and the falls | Gate 1 |
| Interactions: the nearest thing, one prompt, the card | |
| Fragments, gates and the lantern. A save edited to stand behind a closed gate still leads somewhere. | Interactions |
| Silent Stones and Flowing Light: logic first, then the world | Interactions |
| The Guide, its places and lines | Interactions |
| The first minute's teaching lines | Interactions |

- [x] A unit test walks every route: nobody can get stuck, and the ending is reachable without a meditation. (The place where it will be; the ending itself is IJ4.)
- [x] Both puzzles have exactly one solution, survive a reload once solved, and can be solved with the sound off.
- [x] Only one prompt ever shows. Two things close together never fight over the E key.
- [x] The e2e test plays from the start to the falls, with a reload at the river.

## IJ3: Meditation

| Task | Depends on |
|---|---|
| The two clocks and session states | IJ0 |
| The breathing screen and orb, the tones, the time choices | Clocks |
| Let It Go: the words, the leaf, the drift down the river with its camera, the three lines | IJ2 |
| Reflections: the question, saving, going on without saving | |
| Breathe from the main menu, with and without WebGL2 | The breathing screen |

- [x] Paused, hidden or slept through, a session never counts time that wasn't active. Checked with a fake clock and in e2e.
- [x] Ending early at any second leads to the question and is saved as ended, not completed.
- [x] Every step works by keyboard and with a screen reader, and the words follow the rhythm with reduced motion. (By keyboard, and with axe on every screen. Trying it with VoiceOver and NVDA is part of IJ5.)
- [x] Nothing in either language promises a benefit or judges the player.

## IJ4: Progress

| Task | Depends on |
|---|---|
| The journal: memories, places, sitting, reflections | IJ3 |
| Continue, reset with a question, and the shelf's line, marked with the language it's in | |
| The ending | IJ2 |
| Generated music and the final sound balance | |
| Settings, and About with credits for every asset | |
| The Privacy page: reflections, and that an export contains them | |

- [x] The chapter can be played from start to end, with a reload at every step, and always continues where it was.
- [x] A broken, edited or older save never crashes the game, and loses nothing it can keep. (There's only one version of the save so far, so no older one yet.)
- [x] Each volume works, and nothing plays twice at once.

## IJ5: Release

| Task | Depends on |
|---|---|
| Touch: the stick, the look area, the prompt, portrait and landscape | IJ2 |
| Speed: profile each area on the laptop and a phone, tune the levels, check memory | |
| Accessibility: axe, keyboard, screen readers, forced colours, reduced motion | IJ4 |
| Text: both languages proofread by the owner | IJ4 |
| A full play-through on the preview, in Chromium and WebKit, and on the owner's phone | All |
| Release notes, `tryout: true`, README and roadmap. Philosopher's credit on the site's About page. The site's one-line description, "about leadership, logic, English and strategy", gains the fifth theme. | Gate 2 |

- [ ] No known critical defect. What remains is listed in [progress.md](progress.md).
- [x] Budgets hold on the final build, and the numbers are written down ([progress.md](progress.md)).
- [ ] A phone plays the whole chapter at 30 fps or better on Low. (It was played by touch at a phone's size on the laptop. A real phone is the owner's to try.)
- [x] **Gate 2:** the owner approves putting it on the live site. Approved 2026-12-26.

After that: a playtest with five players, after the playtests already planned for the other games.

## Risks

| Risk | What we do |
|---|---|
| The look disappoints | Gate 1 comes before most of the work, and the review names the weakest points first |
| Phones get hot or slow | Low is designed first, Auto steps down by itself, and gate 1 already includes a phone |
| An asset's licence isn't what its page says | The licence file inside the download is what counts, and it goes into the manifest before the asset is used |
| CI can't draw 3D quickly | Low quality, a small canvas and a test hook. The job's time limit is raised if a full run needs it. |
| The brief grows during the work | New ideas go into [progress.md](progress.md) as follow-ups, unless the owner adds them to this plan |
