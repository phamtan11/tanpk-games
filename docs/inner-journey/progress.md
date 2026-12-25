# Inner Journey: progress

Updated with every pull request. The tasks and acceptance criteria are in [implementation-plan.md](implementation-plan.md).

| Milestone | Status | Pull request | Notes |
|---|---|---|---|
| Docs | In review | This one | Written 2026-12-25 from the owner's brief and four decisions: Three.js with Svelte, a Mindfulness category, a CC0 character reworked, both languages |
| IJ0 Foundation | Not started | | |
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

## Blockers

None.

## Known limits and debts

- The 3D world can't be explored with a screen reader (game-design.md, Accessibility).
- The game's texts are drafts until the owner has read both languages.

## Ideas for later

Nothing yet. New ideas go here instead of into the milestones.
