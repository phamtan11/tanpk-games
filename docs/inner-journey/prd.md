# Inner Journey: product requirements

*Mindfulness. Address: `/games/mindfulness/inner-journey/`. `/games/inner-journey/`, the address in the owner's brief, redirects there.*

The source is the owner's brief, "Master project prompt: Inner Journey" (2026-12-25). This page keeps its requirements and says where this repo does something differently. The other documents build on it:

| Document | What it holds |
|---|---|
| [game-design.md](game-design.md) | The concept, the world and its map, gates, puzzles, meditations, texts, screens, controls |
| [technical-spec.md](technical-spec.md) | Modules, states, saves, rendering, sound, budgets, testing |
| [technical-decisions.md](technical-decisions.md) | Each technical choice, and why |
| [implementation-plan.md](implementation-plan.md) | Milestones IJ0 to IJ5, with tasks and acceptance criteria |
| [asset-requirements.md](asset-requirements.md) | What the game needs, with sizes and budgets |
| [asset-manifest.md](asset-manifest.md) | What it has, with source and licence |
| [visual-review.md](visual-review.md) | How the look is judged, and the log of rounds |
| [progress.md](progress.md) | Where each milestone stands |

## Vision

A peaceful third-person walk through a dreamlike river valley of floating islands, with optional mindfulness activities along the way. It should feel like a journey, not a productivity app.

1. Calm over competition.
2. Exploration over achievement.
3. Presence over performance.
4. Beauty over complexity.
5. Choice over obligation.

## Who it's for

- adults who want a quiet break
- people curious about mindfulness, with no experience needed
- players of cosy, atmospheric exploration games

A session takes 10 to 15 minutes. Desktop first, with touch controls on phones.

## Decisions

| Topic | Decision | From |
|---|---|---|
| Camera | Third person, 3D | Brief |
| Look | Stylised 3D | Brief |
| Chapter in the MVP | The River: letting go | Brief |
| Stack | Three.js for the world, Svelte 5 for the menus, journal and meditation | Owner, 2026-12-25, instead of the brief's React and React Three Fiber |
| Category | A new one, **Mindfulness** | Owner, 2026-12-25 |
| The Wanderer | A CC0 character, reworked: own colours, long cloak and lantern | Owner, 2026-12-25 |
| Languages | English and Vietnamese, switchable in the game | Owner, 2026-12-25. The brief asked for English. |
| Storage, sound, styles, build | The repo's own: `ctx.storage`, Web Audio, plain CSS, one Astro site | [technical-decisions.md](technical-decisions.md) |
| Backend, accounts, multiplayer, AI | None | Brief |

## Requirements

"Must" is in the MVP. Each requirement has the milestone that delivers it.

| Id | Requirement | Milestone |
|---|---|---|
| R1 | The Wanderer walks, turns smoothly, idles and interacts, with a real animated model | IJ1 |
| R2 | A third-person camera that orbits, follows smoothly, stays out of the ground, has a sensitivity setting and a reset | IJ1 |
| R3 | The River looks like a finished place: light, mist, water, plants and particles. No primitive shapes on show. | IJ1, judged at gate 1 |
| R4 | Four connected areas, compact, with no long empty walks | IJ2 |
| R5 | One interaction system for fragments, meditation places, puzzles, the Guide and objects, with one prompt at a time | IJ2 |
| R6 | Five Memory Fragments that open the way and tell a story | IJ2 |
| R7 | Silent Stones and Flowing Light: no timer, no game over, clear feedback, a reset, and they stay solved | IJ2 |
| R8 | The Guide appears now and then with a hint or a question | IJ2 |
| R9 | River Breathing (2 minutes, 4 in and 6 out, no holding) with start, pause, resume, end early and sound control | IJ3 |
| R10 | Let It Go (3 minutes): a leaf, an optional word and note, the drift, and a question | IJ3 |
| R11 | An interrupted session is never marked as completed. Paused time never counts. | IJ3 |
| R12 | Meditation is optional: the chapter can be finished without it | IJ2, tested |
| R13 | A journal of fragments, places, sessions and saved reflections | IJ4 |
| R14 | Progress saved on this device, versioned, checked on load, with a reset that asks first | IJ2 to IJ4 |
| R15 | Volumes for master, music, ambience and effects; mouse sensitivity; inverted vertical look; graphics quality; reduced motion; language | IJ4 |
| R16 | A main menu over the real river: Continue, Begin, Breathe, Journal, Settings, About | IJ0 to IJ4 |
| R17 | English and Vietnamese, with the same content in both | Every milestone |
| R18 | Works with a keyboard, with touch, at 320 px, with reduced motion, and with forced colours in every menu | IJ1 to IJ5 |
| R19 | Within the budgets in [technical-spec.md](technical-spec.md#performance-budgets) | Every milestone |
| R20 | Not on the live site until the owner approves it (gate 2). Until then, pull request previews only. | IJ5 |

## What the game never does

- Combat, enemies, scores, XP, streaks, leaderboards or countdowns.
- Judge a meditation, or say anything about the player's mental state.
- Promise a health benefit. It isn't therapy, and its text never suggests it is.
- Pressure anyone to come back. The journal doesn't show how many things are left.
- Send a reflection anywhere. Reflections stay in this browser. They're part of the file only if the player exports their progress, and the journal says so.

## Out of the MVP

The other four chapters (The Noise, The Forest, The Mountain, The Horizon), a microphone, recorded voices, a gamepad, saving in the cloud.

## How we'll know it works

Five players, as for every game (game-design-guidelines.md §9). Success means:

- 4 of 5 finish the chapter without help
- 4 of 5 say they felt calmer or unhurried at some point, in their own words, without being asked to rate it
- nobody feels pushed into a meditation
- nobody gets stuck on a puzzle for more than three minutes

**Questions for the playtests:** What did you think the fragments were? When did you want to sit down? Did anything feel like a task? Did the camera ever get in your way, or make you queasy? What would you leave with the river?
