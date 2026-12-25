# Inner Journey: progress

Updated with every pull request. The tasks and acceptance criteria are in [implementation-plan.md](implementation-plan.md).

| Milestone | Status | Pull request | Notes |
|---|---|---|---|
| Docs | Done 2026-12-25 | #38 | Written 2026-12-25 from the owner's brief and four decisions: Three.js with Svelte, a Mindfulness category, a CC0 character reworked, both languages |
| IJ0 Foundation | In review | This one | The category, the package, the title in both languages, and a sky. Playable on the pull request's preview only. |
| IJ1 Visual prototype | Not started | | **Gate 1** |
| IJ2 Exploring | Not started | | |
| IJ3 Meditation | Not started | | |
| IJ4 Progress | Not started | | |
| IJ5 Release | Not started | | **Gate 2** |

## Checked so far

- The character and the plants and rocks exist, are CC0 in their own licence files, and have what the game needs ([asset-manifest.md](asset-manifest.md)).
- Three.js, with only what the game imports, is 162 KB gzipped. The 300 KB budget leaves room for the game.
- Playwright on the owner's Mac draws with the real GPU in Chromium (with `--use-angle=metal --enable-gpu`) and in WebKit, so the visual reviews and frame times are real.
- The map's islands, gaps, places and light beams fit together (checked with a small script; the unit tests take over in IJ2).

**IJ0, on the owner's Mac (Apple M3), 2026-12-25:**

- **Nothing is left behind.** The real play page was loaded fifty times in one tab, on the GPU, left and paused at random. The GPU process stayed at 97 to 100 MB in Chromium and 84 to 88 MB in WebKit from the tenth load to the fiftieth, neither browser gave a warning, and the last page had one live WebGL context. An e2e test covers each moment a visit can end at.
- **JavaScript:** 158 KB gzipped of the 300 KB. The live build has no play page and none of the game's code. `pnpm budgets` was tried on a build that had them, and refused it.
- **The world is ready** 0.12 to 0.19 seconds after the page opens, from a local server, and 0.8 to 1.8 seconds from the preview. A phone on a real network is measured at gate 1.
- **The preview** runs the new e2e tests in Chromium and WebKit, on the GPU and with the site's real CSP, with nothing in the console.
- **Lighthouse** still gives 100 in all four categories on the four pages it checks (CI).
- **WebKit counts a lost WebGL context until it collects its memory,** and warns past sixteen. It spares the one that's drawing, so this only shows in a test that makes many.

## Decided while building

| Milestone | Decision |
|---|---|
| IJ0 | A step that isn't in the phase table throws everywhere, not only in tests. The phase stays as it was. |
| IJ0 | A lost picture is a notice with Carry on, which makes a new world on a new canvas. Only what happens in the world stops: the title doesn't. |
| IJ0 | The language starts as the first of the browser's languages that games have, not only the browser's first. |
| IJ0 | A reflection's words are never cut or dropped on load. The limits apply when it's written. |

## Blockers

None.

**Found on the way, in the portal:**

- Fixed: between 700 px and about 1000 px, a game's long name ended in an ellipsis in the play page's top bar. It now takes two lines, as on phones.
- Left for a pull request of its own: on a very slow device (a CPU slowed 20 times), the filters on All games appear late and push the list down.

## Known limits and debts

- The 3D world can't be explored with a screen reader (game-design.md, Accessibility).
- The game's texts are drafts until the owner has read both languages.
- The world is only a sky so far, and its look isn't judged until gate 1.
- Without a GPU, a large window draws about 16 frames a second even now. Auto quality, which steps down by itself, comes with IJ1.

## Ideas for later

Nothing yet. New ideas go here instead of into the milestones.
