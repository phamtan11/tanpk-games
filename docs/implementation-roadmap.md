# Implementation roadmap

Sizes are rough, for one developer working with Claude Code: S is up to 3 days, M up to about 1 week, L about 2 weeks. Content writing for the games runs in parallel with engineering and is usually the critical path.

```mermaid
flowchart LR
  M0[M0 Plan approved] --> M1[M1 Foundation and pipeline]
  M1 --> M2[M2 Portal v1]
  M1 --> M3[M3 Platform contract and play shell]
  M2 --> M4[M4 Vocabulary Challenge MVP]
  M3 --> M4
  M4 --> M5[M5 Engineering Manager Simulator MVP]
  C1[Content: word packs] --> M4
  C2[Content: 18 scenes, EM review] --> M5
  M5 --> M6[M6 Launch polish and playtests]
  M6 --> M7[M7 Next games and depth]
```

**Order of the two games:** I recommend building **Vocabulary Challenge first**:

- Its mechanics and content are smaller, so it proves the platform contract, storage and play shell quickly.
- The Simulator's scenes take longer to write and review. Writing them starts in M2, so the Simulator is ready to build by M5 without waiting.

If you'd rather lead with the Simulator, swap M4 and M5. Nothing else changes.

---

## M0: Plan approved (S)

- **Tasks:**
  - Review the docs and the design canvas.
  - Answer the open questions in [README.md](README.md).
  - Confirm the visual direction, the game order and the working titles.
- **Acceptance:** written approval. The decisions are recorded in `README.md` under "Decisions".

## M1: Foundation and pipeline (S–M)

**Status: done 2026-12-20** (PR #1, merge commit `e4ba5b8`).

**Goal:** an empty but branded page live on play.tanpk.id.vn, with the full CI/CD loop working.

| Task | Depends on |
|---|---|
| Create the GitHub repo `tanpk-games` (visibility per M0), branch protection on `main`, PR template | M0 |
| pnpm workspace, `tsconfig.base.json` (strict, TypeScript 6.0.3), ESLint flat config and Prettier, `.nvmrc` 24 | |
| `apps/portal`: Astro 7 static, Svelte integration, Fontsource fonts, `tokens.css`, a holding page with the logo and tagline | |
| `packages/platform`: package skeleton with types only | |
| Vitest set up, plus one example test | |
| Playwright set up, plus one smoke test (home page loads, no console errors) | |
| `wrangler.jsonc`, `public/_headers`, `public/_redirects`, `robots.txt`, `404` page | |
| Cloudflare: check that the `tanpk.id.vn` zone is in the account, create a scoped API token, add GitHub secrets, create the `production` GitHub Environment | M0 (DNS answer) |
| `ci.yml` (verify, then deploy on `main`) and `preview.yml` (PR previews and cleanup) | |
| Renovate or Dependabot config | |

**Acceptance criteria:**
- [x] A PR shows a comment with a working `pr-<n>` preview URL within 5 minutes. Closing the PR deletes the preview. *(PR #1: the comment came about 30 seconds after the push, and the URL returned 404 after the merge.)*
- [x] A merge to `main` deploys to https://play.tanpk.id.vn over HTTPS, with no manual steps. *(The first run's live check failed because the new DNS record had only just been created. A re-run passed. Later deploys reuse the record.)*
- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm e2e` all pass locally and in CI.
- [x] A failing check blocks merging. *(Branch protection requires "Lint, typecheck, test, build, e2e", and it applies to admins too. Not yet seen with a real failing PR.)*
- [x] The security headers from technical-architecture.md §7 are present (checked with `curl -I`).
- [x] The Cloudflare dashboard shows the Worker with no script, assets only. *(Checked from the deploy, not the dashboard: `wrangler.jsonc` has no `main`, and the deploy uploads only the 0.44 KiB assets manifest.)*

**Lessons from M1:**
- `wrangler preview` needs a `previews` block in `wrangler.jsonc`, even an empty one. With `--json`, it prints errors to stdout.
- Workers Previews answer unknown paths with a bare "Not found". Production serves `404.html` correctly.
- `astro preview` doesn't send `_headers`, so local tests only see the `<meta>` CSP. Check CSP changes on the PR preview or the live site.

## M2: Portal v1 (M)

**Status: done 2026-12-20** (PR #3, merge commit `f49b633`; PR #6, merge commit `d94d9cf`).

**Goal:** the Concept A portal, built from manifests, with placeholder games.

**Progress:** in two PRs.
- **Part 1 (done, PR #3):** components, every page, `categories.ts`, `registry.ts`, five workshop
  manifests with box art, the hero teaser, and tests (unit, e2e, axe, keyboard, Vietnamese fonts).
- **Part 2 (done, PR #6):** view transitions, social images, the Lighthouse and bundle-size checks
  in CI, font preloading, and the comparison with the design canvas.
- Content: drafts in progress, for review (see open question 8).

| Task | Depends on |
|---|---|
| ~~Install the `frontend-design` and `playwright` plugins~~ Dropped: Playwright is already a dev dependency, and the design rules are in visual-design-system.md. | |
| Components: Header, Footer, GameBox (with size variants), CategoryTile, Difficulty, Playtime, StatusTag, Button, ShapeGlyph, Logo | M1 |
| Pages: home, all games (filter by category, difficulty and playtime), category ×4, game detail template, shelf (empty state), About, Privacy | |
| `categories.ts`, `registry.ts`, and "workshop" manifests for the 5 games on the shelf | |
| Box art SVGs for 5 games | |
| Hero teaser (the canvas's interactive scene): a plain script over pre-rendered results, no framework. Its content is the Simulator's first scene. | |
| View transitions from box to detail page (respecting reduced motion) | |
| Build-time social images for each detail page | |
| **Start writing content in parallel:** Simulator scene outlines; the first Vocabulary pack | |

**Acceptance criteria:**
- [x] It matches the design canvas at 360, 768, 1280 and 1440 px, checked with screenshots, and there is no horizontal scroll at 320 px. *(The canvas's Concept A board is responsive HTML. It was rendered next to the site at all four widths: the layout, grids, boxes and type match. The board shows Vocabulary Challenge as playable; the site shows every game in the workshop. The wide shelf box now fills its row with art, as on the board. The 320 px check is an e2e test.)*
- [x] Lighthouse on the home page (mobile) scores 95 or higher for performance, accessibility and best practices, and 100 for SEO. *(100 in all four categories on the home page, all games and a detail page, as the median of three runs. `pnpm lighthouse` checks this in CI.)*
- [x] Home page JavaScript is under 30 KB gzipped. *(0.7 KB. `pnpm budgets` checks this in CI.)*
- [ ] Everything works by keyboard, focus is always visible, and axe reports no violations. *(axe reports none on every page type in Chromium and WebKit. The teaser and filters are tested by keyboard, and page transitions turn off with reduced motion.)*
- [x] Adding a manifest to `registry.ts` makes a game appear on the home page, the category page and the all-games page, with its own detail page, without touching any page code. *(Every page is built from `registry`; e2e follows each game on /games/ to its detail and category pages.)*
- [x] Vietnamese text (for example "giảm thiểu") renders in both typefaces, without fallback glyphs. *(e2e: both families load a face covering ả, ể and ủ.)*

**Lessons from M2:**
- Fonts that arrive after the first paint re-wrap text: Lighthouse measured a 0.2 layout shift on /games/. Preloading the Latin faces fixed it.
- Single Lighthouse runs on a busy machine dip at random. Gate on the median of three runs.
- Astro's `<ClientRouter />` doesn't work with its CSP. The browser's own view transitions need no router.
- A view-transition name must be unique on a page. Name only the box being opened, and clear the detail page's own frame when leaving it for another detail page.

## M3: Platform contract and play shell (S)

**Goal:** any game can mount, pause, save and report through one tested contract.

**Status: done 2026-12-20** (PR #8, merge commit `1f18c2f`). The contract and how it runs are in technical-architecture.md §4.

| Task | Depends on |
|---|---|
| `platform`: `GameManifest`, `GameContext`, `GameHandle`, `GameModule` types; `store.ts` (safe localStorage, memory fallback); `storage.ts` (versioned, migrations, `:corrupt` backup); `settings.ts`; `shelf.ts`; `rng.ts` (seeded); `shell.ts` (pause controller, visibility pause, `pagehide` save) | M1 |
| `PlayLayout` and the play route: static title card, a loader per game (`lib/loaders.ts`), top bar (back, title, sound, pause), pause menu, error state ("This game failed to load." with Try again), storage notice | M2 |
| A test fixture game (`e2e/fixtures/fixture-game`, in the e2e build only, never deployed) that uses every part of the contract | |
| Shelf page reads `tanpk-play:shelf`: last played, finished, best, last result, and Continue or Play again | |

**Acceptance criteria:**
- [x] Unit tests cover `storage`: round trip, migration, corrupt data, quota or private-mode failure. Coverage of `platform` is at least 90%. *(Coverage is 100% of lines and 99% of branches. `pnpm test` runs with coverage and fails under 90% for `packages/platform`.)*
- [x] e2e: the fixture game mounts, hiding the tab pauses it, a reload restores its saved state, and Back returns to the detail page. *(`e2e/play.spec.ts`, in Chromium and WebKit, against the e2e build. It also covers: Pause and Escape, migration from version 1, the sound setting, the shelf after a reported result, a failed chunk with Try again, a browser that can't save, and axe on the play page, the pause menu and the shelf.)*
- [x] A game's code is not in the home page bundle (checked with the build output and a size check in CI). *(`pnpm budgets` fails if any page loads a `game.*.js` chunk up front, and if the production build mentions the fixture. Checked by breaking each rule on a copy of the build.)*

**Lessons from M3:**
- The fixture found a contrast bug before any real game could: navy text on a blue play button is 3.3:1. Buttons filled with a category ink now use `--cat-on-ink`, which is white on blue.
- A play page saves when it's left. A test that writes old saved data and then reloads sees the game overwrite it: write it from another page.

## M4: Vocabulary Challenge MVP (M–L)

- **Scope:** as in [first-games-concept.md](first-games-concept.md): 3 packs, 90 words, 3 question types, Leitner scheduling, Relaxed and Sprint modes, streaks, stars, Vietnamese gloss on or off.

**Progress:** in two PRs.
- **Part 1 (done, PR #10, merge commit `3414f0e`):** the rules as pure, unit-tested logic (`src/logic`), and the Code review and Incidents packs drafted next to Meetings: 90 words, all `status: 'draft'`.
- **Part 2 (done, PR #11, merge commit `d9e1a30`):** the Svelte UI (`src/ui`), sound, keyboard and screen reader support, and the play page.
- **Tryout on production:** since 2026-12-21 the game can be played at https://play.tanpk.id.vn from its detail page ("Try Vocabulary Challenge"), but it's still listed in the workshop (technical-architecture.md §4, "Tryouts"). It is released, with status `playable`, once a fluent speaker has reviewed the three packs (open question 11 in docs/README.md) and the playtest and screen reader checks below are done.

| Task | Depends on |
|---|---|
| Pure logic: round builder, choosing wrong options (staircase), scoring, Leitner scheduler, pack progress *(part 1: done, with saved data and the review deck)* | M3 |
| Content: 3 packs written, glosses reviewed, validated by a schema test (every gap is valid, exactly one option fits, no duplicate sentences) *(part 1: written and checked by Vitest tests, not zod: one id, definition and sentence per word across packs, base forms for gap questions. A reviewer still checks that exactly one option fits.)* | Content writing |
| UI (Svelte): title card, question card, answer tiles, feedback panel, round summary, pack picker, review deck *(part 2: done, with How to play and a Vietnamese meanings switch on the title card)* | Design canvas |
| Sound: correct, wrong, streak and round-end sounds (short, Opus/AAC, under 30 KB each), muted until the player taps Start *(part 2: made with Web Audio instead of files, a few notes each, so there's nothing to download)* | |
| Keyboard keys 1–4, `aria-live` announcements, no-timer mode *(part 2: done. Each screen and step starts on a heading that takes focus; Enter goes to the next word; Relaxed has no timer)* | |

**Acceptance criteria:**
- [ ] A new player completes a round on a phone in under 6 minutes, without instructions.
- [x] A missed word comes back later in the same round, and its due date follows the Leitner rule (unit tested with a fake clock). *Also checked in e2e/vocabulary.spec.ts.*
- [x] The score is fully explained on the "How to play" screen, and unit tests match that explanation. *The screen shows `SCORING_RULES`, which test/scoring.test.ts checks.*
- [x] Progress survives a reload and closing the browser. Clearing storage resets cleanly. *The game saves after every step; an e2e test reloads mid-round. Missing or invalid data starts a fresh save.*
- [x] The game chunk is under 120 KB gzipped. *44.8 KB with Svelte and all 90 words; `pnpm budgets` now checks every game chunk.*
- [ ] A round can be played entirely with a screen reader (VoiceOver on iOS and NVDA spot checks).

## M5: Engineering Manager Simulator MVP (L)

- **Scope:** as in [first-games-concept.md](first-games-concept.md): 3 weeks, 18 scenes in the pool, 4 meters plus energy, flags with delayed consequences, Mentor and Real modes, Friday retro, 5 endings (4 until 2026-12-21), style profile.

**Progress:** in two PRs.
- **Part 1 (PR #13, branch `feat/m5-sim-engine`):** the engine as pure, unit-tested logic (`src/logic`), all 18 scenes written in full as drafts (`src/content`, readable in `content/scenes.md`), and the balance simulator (`test/balance.test.ts`; `pnpm --filter @tanpk-games/em-simulator balance` prints the report). A run is saved as its seed, mode and actions, and restored by replaying them.
- **First review (2026-12-21, PR #14):** Claude reviewed the scenes in the role of an engineering manager. It is a self-review and doesn't replace the real one (open question 8). The fixes: good practice now pays off later, the endings need morale, energy is 4 a week, and 3.3 escalates only when the launch looks at risk. See the end of `content/scene-outlines.md`.
- **Part 2 (PR #15, merged 2026-12-21):** the Svelte UI in `src/ui`: title screen with Mentor or Real, Monday focus, the week strip and four meters that tween, scene and choice cards with costs, the consequence, the Friday retro with the odds behind chance outcomes (as in 3.4), and the end-of-run report with the style profile, endings found and a "what if" replay of each key moment. The game saves after every action and reports "Week 2 of 3, Mentor mode" to the shelf. It is a **tryout**, like Vocabulary Challenge: playable from its detail page, still in the workshop everywhere else. `e2e/simulator.spec.ts` plays it by keyboard and checks every screen with axe.

| Task | Depends on |
|---|---|
| Engine (pure TS): run state, scene selection (week, conditions, tags, no repeats), applying effects, flags, trait variants, endings, style profile *(part 1: done, with the Monday focus, Friday rules, the retro's key moments and their alternatives, and saved data)* | M3 |
| Content: 18 scenes written to the content rules, **reviewed by an experienced engineering manager**, validated by schema tests (every flag that is checked is set somewhere, every scene can be reached, every choice has a note and a principle) *(part 1: written and checked by Vitest tests; the review is still open, question 8 in docs/README.md)* | Content writing |
| UI (Svelte): week strip, meters with tweening, scene card, choice cards with costs, consequence panel, Monday focus picker, Friday retro, end-of-run report, "what if" replay of key moments *(part 2: done)* | Design canvas |
| Save after every scene. "Continue week 2" on the shelf. *(part 2: done. It saves after every action; the shelf shows the week and mode with "Continue".)* | |
| A balance simulator (in tests): play 10,000 random runs and report how often each ending occurs and the meter ranges. Tune until every ending is reachable and no single strategy always wins. *(part 1: done. Besides random play it tries one style only, the cheapest or dearest choices, and chasing one meter: none reaches the best ending in 60% of runs. A player who could see every effect reaches it in about 68%, and runs short of energy in 12% of decisions.)* | Engine |

**Acceptance criteria:**
- [x] Every ending is reached in at least 5% of random runs, and none in more than 50%. *Random runs: bottleneck 6.1%, trust 15.3%, cost 47.3%, late 22.5%, lost 8.8% (test/balance.test.ts, after the first review).*
- [x] The same scene gives a different outcome for at least one choice, depending on traits or earlier flags (covered by tests). *test/resolve.test.ts and test/run.test.ts.*
- [ ] An engineering manager reviewer approves every scene's realism and coach's note.
- [ ] A week takes 10 to 15 minutes in playtests, and a run can be resumed after closing the tab. *Resuming is covered by an e2e test (a reload carries on); the playtests are still to do.*
- [ ] It is fully playable by keyboard and screen reader. *By keyboard: an e2e test plays a week with keys 1 to 4 and Enter. Each screen's heading takes focus. VoiceOver and NVDA spot checks are still to do.*

## M6: Launch polish and playtests (M)

**Progress:**
- **Part 1 (PR #16, merged 2026-12-22):** export and import on Your shelf, with `e2e/progress.spec.ts` moving progress between two browsers. The Privacy page now lists what Cloudflare Web Analytics records, and says the export file never leaves the device. The About page credits all four fonts and says how the content is written.
- **Part 2 (PR #17, merged 2026-12-23):** Vocabulary Challenge's daily challenge. It has ten words a day, the same for everyone, from every pack, with no timer. The result can be copied or shared as text, with a square for each word. `GameContext` gains `shareUrl`. `e2e/vocabulary.spec.ts` plays a day's challenge, shares it, then carries it on into the next day.
- **Part 3 (PR #18, merged 2026-12-24):** the final Lighthouse and accessibility pass, on the live site: all 17 pages and every game screen, in Chromium and WebKit.
  - **Lighthouse:** every listed page scores 100 for performance, accessibility, best practices and SEO, except Your shelf on a phone, at 97 for performance. With progress saved, the page shifted (CLS 0.11) as its list appeared. Its empty state and the sections below now wait for the list, and an e2e test holds the script back to check. Play pages score 98 for performance on a phone, and lower for SEO on purpose: they aren't indexed. Lighthouse won't audit the 404 page, so axe covers it.
  - **axe** (WCAG 2.2 AA and best practices) finds nothing on any page or game screen.
  - **What axe can't check**, checked by hand and fixed:
    - At 320px, category headings ran off the screen, and on phones into their shape. On phones the shape now sits beside the breadcrumb, and below 358px page titles shrink. Vocabulary's scoring table and the play page's loading card fit too.
    - With a reader's wider text spacing (WCAG 1.4.12), a category tile cut off the end of "Management". On phones, the play bar cut each game's name to an ellipsis even without it. The name now wraps to two lines.
    - In forced colours, Vocabulary's ✓ and ✗ and its timer disappeared, and so did the Simulator's meters, energy and current day. They now use system colours.
    - Contrast that axe couldn't settle, over halftone dots, passes. Vocabulary's header dots are fainter (6%), so its text keeps 4.5:1 even over a dot.
    - Every control shows a focus ring. A game box draws its ring around the whole box.
  - **New e2e checks:** axe on every page, found by listing the build, so a new page is covered without a change to the tests. Every page is also checked at 320px and with wider text spacing, for text that runs out of its box or is cut off. Both games are checked in forced colours, in Chromium, which is where Playwright can emulate them.
  - **Social previews:** every public page has a title, a description, a canonical URL, a 1200×630 Open Graph image with alt text, and a Twitter card. Seeing how Facebook, Zalo, Slack and LinkedIn show them takes accounts there, so the owner checks those.

| Task |
|---|
| Playtests: 5 people for each game (think-aloud), fix the top three issues for each, then retest *(the kit is ready: docs/README.md links it)* |
| Daily challenge (Vocabulary) with a text result to share *(part 2: done)* |
| Export and import progress on the shelf page *(part 1: done)* |
| Privacy page in plain words, including what Cloudflare Web Analytics collects. About page with credits for the fonts and the content. *(part 1: done. The words weren't chosen from NGSL or NAWL, so there's nothing of theirs to credit; see first-games-concept.md.)* |
| ~~Decide on Cloudflare Web Analytics (on or off)~~ Decided 2026-12-20: on |
| Final Lighthouse and accessibility pass. Check social previews on Facebook, Zalo, Slack and LinkedIn. *(part 3: the pass is done, and every page's preview tags are checked. Looking at the previews in the four apps is the owner's step.)* |
| Switch the two games from "workshop" to "playable" and announce |

**Acceptance criteria:**
- [ ] At least 4 of 5 testers for each game finish a session unaided and say they'd play again.
- [ ] No open bugs rated high or critical.
- [ ] All quality gates from M2 still pass.

## M7: Next (each item is its own small plan)

- **Logic Challenge:** the first puzzle game, DOM/SVG. **First, started 2026-12-24** (product-vision.md: "after the first two"). Plan below.
- **Simulator:** the full 5-week run, more scenes and endings. It waits for the review of the first 18 scenes (open question 8), so new scenes don't repeat their problems.
- **Meeting English:** dialogue choices, reusing the Simulator's scene engine if it fits.
- **Poker:** a strategy game, from the owner's spec. **Second, started 2026-12-24.** Built, and private: the owner plays it alone (decision 2026-12-24). Plan below.
- **Kingdom Advisor:** the first public strategy game, from the owner's brief "The Crown & The Council". **Third, started 2026-12-24:** designed and built (the owner chose on 2026-12-24 not to wait for the Simulator's playtests), a tryout until its playtests. Plan below.
- **Release Planner:** a later strategy game (Poker and Kingdom Advisor come first, decisions of 2026-12-24). It will test whether Phaser is worth it.
- **Inner Journey:** the first Mindfulness game and the first in 3D, from the owner's brief. **Fourth, started 2026-12-25.** Plan below.
- **Offline play (PWA)** and a Vietnamese portal. Version 1 is in English (open question 2), so the Vietnamese portal comes after it.

### Logic Challenge (M–L)

- **Scope:** as in [logic-challenge-concept.md](logic-challenge-concept.md): generated 3 × 3 grids with 4 features and 4 kinds of rule, 7 levels on a staircase, rounds of 10, a hint, explanations, today's five grids with a result to share, best round, highest level, 13 rules to find.

**Progress:** in three PRs.
- **Concept (PR #19, merged 2026-12-24):** the concept, a playable prototype (a private Claude artifact, linked from the concept), and the detail page's copy. The prototype found that counting values solved almost every grid, which led to the fairness rules in the concept.
- **Part 1 (PR #20, merged 2026-12-24):** the rules as pure, unit-tested logic in `src/logic`:
  - pieces and rules in words, the solver, the shallow habits, and the generator with its fairness checks
  - the round: the staircase, scoring and its "How to play" text, the hint, why a wrong piece is wrong
  - today's grids with the share text, saved data, rules found, and the shelf summary

  `test/generator.test.ts` checks 1,500 grids per level on every run. `pnpm --filter @tanpk-games/logic-challenge batch` checks 10,000 per level and prints how often each habit would be right. The day helpers (`dayOf`, `isDay`, `shortDay`) moved from Vocabulary Challenge into the platform, now that two games have a daily challenge.
- **Part 2 (PR #21, merged 2026-12-24):** the Svelte UI in `src/ui`: the title card with the record and the 13 rules, How to play (shown before the first round), the board and pieces drawn as SVG in `currentColor`, the hint, the explanation after each pick, the result with a square for each grid, and today's grids with a result to copy or share. Web Audio sounds; keys 1–4, H and Enter. The game saves after every pick and reports "Grid 4 of 10, level 3" to the shelf. Like the other two games, it is a **tryout**: playable from its detail page, in the workshop everywhere else, until it has been playtested. The copy and share helpers and `longDay` moved into the platform. `e2e/logic.spec.ts` plays a round and today's grids by keyboard, reloads mid-round, and checks every screen with axe, at 320px with wider text spacing, and in forced colours.

| Task | Depends on |
|---|---|
| Generator and solver: features, rules, levels, the fairness checks (one answer, no copying, balanced and plausible options, no habit above half) | Concept approved |
| Staircase, scoring and its "How to play" text, today's grids and the share text, saved data (seed and results, replayed), rules found, shelf summary | |
| Batch tests: 10,000 grids per level, every check above, plus the habits' success rates | |
| UI (Svelte): title card, board, pieces as SVG, hint, the explanation, result, today's grids. Web Audio sounds. Keys 1–4, H and Enter, `aria-live`. | Part 1 |
| e2e: a round by keyboard, today's grids shared, reload mid-round, axe on every screen, 320px, forced colours | |

**Acceptance criteria:**
- [x] Over 10,000 grids per level, every grid has exactly one piece that fits, the answer never repeats a piece in its row or column, and the options are balanced. *Part 1: the batch script checks 10,000 per level, and the unit tests 1,500 per level on every run. The balance is checked by the tests.*
- [x] From level 2, no shallow habit picks the right piece in more than half the grids (guessing is a quarter). *Part 1: at most 50% (counting to three), and copying the neighbours at most 39%. At level 1, the warm-up, copying is right 54% of the time.*
- [ ] The next grid appears within 100 ms of pressing Next on a mid-range phone. *Part 2: the slowest of 70,000 grids took 35 ms to generate on a laptop. Still to time on a phone.*
- [x] The game chunk is under 120 KB gzipped. *Part 2: 34.5 KB with its imports.*
- [ ] A round can be played entirely by keyboard, and with a screen reader from the pieces' descriptions. *Part 2: the e2e tests play by keyboard and check every cell's and piece's description. Still to try with VoiceOver and NVDA.*
- [x] Every screen fits 320px and keeps its meaning in forced colours. *Part 2: checked by `e2e/logic.spec.ts` and the portal's checks of every page.*
- [ ] In playtests, 4 of 5 players finish a round without help, and no one finds a grid with two answers they can defend. If someone does, the solver learns that rule.

### Poker (L–XL)

- **Scope:** as in [poker-concept.md](poker-concept.md): you and four computer players at no-limit Texas Hold'em with side pots, four styles at three difficulties, a reason for each opponent's play after the hand, pot odds, sessions and stats. It comes from the owner's spec, built the way this repo builds games.
- **Release:** none planned. The game is private: the owner plays it alone, on their own machine (`privateGames`, technical-architecture.md §4). Publishing it would first need the legal question in the concept settled, then:
  1. Poker moved from `privateGames` to the registry in `apps/portal/src/registry.ts`, with `tryout: true`, and the registry test, `pnpm budgets` and the e2e check that production has no trace of it changed to match.
  2. Playfair Display credited on the About page, as the other games' fonts are. It isn't yet, because the live site doesn't serve it until the play page is there.
  3. `e2e/poker.spec.ts` moved to the production build.
  4. Playing it on the live site in Chromium and WebKit, as for the other games.

**Progress:** in four PRs.
- **Concept (PR #23, merged 2026-12-24):** the concept, a layout prototype on a phone (a private Claude canvas, linked from the concept), and the manifest with its box art, so the detail page is on the shelf in the workshop.
- **Part 1 (PR #24, merged 2026-12-24):** the engine and the session, as pure, unit-tested logic in `src/logic`:
  - cards, the crypto shuffle for play and the seeded one for tests, and the evaluator with the hand in words and the draws
  - the hand: blinds, no-limit betting with the reopening rule, pots and side pots, the showdown and odd chips
  - the session with buy-ins and top-ups, the stats, the save with only the public record of a hand, the reload rule, the history in words and the shelf summary

  `test/random.test.ts` plays 10,000 hands of random legal actions on every run (`POKER_HANDS` changes the count). The evaluator does about 590,000 seven-card hands a second on a laptop.
- **Part 2 (PR #25, merged 2026-12-24):** the opponents, as pure, unit-tested logic in `src/logic/ai`:
  - the observation, which holds the seat's own cards and the public table, nothing else
  - hand strength: Bill Chen's starting-hand score ranked over the 1,326 starting hands, the made hand alone at Easy, and after the flop a simulation of 300 deals (Normal) or 1,000 (Hard), stopped at 30 ms
  - the four personalities, tuned against the VPIP and PFR targets, and the three difficulties. Hard reads each player's public aggression, narrows their possible cards by how they played before the flop, mixes its bet sizes, and semi-bluffs with real draws.
  - a reason in words for every decision, and a safety net that would correct an illegal action, which the tests require never to be needed

  `pnpm --filter @tanpk-games/poker batch` plays 10,000 hands per table and prints each style's VPIP and PFR, how the difficulties do against each other, and decision times. A decision over 50 ms is timed again on the same hand, so a pause of the whole program isn't counted as slow play.
- **Part 3 (PR #26, merged 2026-12-24):** the screens, and the play page on previews only, since replaced: Poker became a private game (Release, above):
  - the portal's `tryout: 'previews'`: a play page built only where `__TANPK_PREVIEW__` is true, the pull request previews and the e2e build. Production has neither the page nor the game's code.
  - `src/logic/explain.ts`: the quick sizes, the pot odds line, the board and each deal in words, and the summary after a hand, with the note on your biggest call or fold
  - `src/ui`: the title card, How to play with the hand rankings, the table, the raise panel, the hand and session summaries, the stats and the menu. Cards, suits, chips and avatars are SVG and CSS; sounds are Web Audio.
  - the e2e build can fix the deal and the opponents' actions, so `e2e/poker.spec.ts` knows who wins

| Task | Depends on |
|---|---|
| Engine: cards, the crypto and seeded shuffles, the evaluator, no-limit betting, pots and side pots, showdown and odd chips, as pure functions that return structured errors | Concept approved |
| Engine tests: every case in the spec's §20, and a random test that plays 10,000 hands of legal actions and checks that chips are never made or lost and no hand gets stuck | |
| Session: buy-ins, stats, saving the public record, the reload rule, the shelf summary | |
| Opponents: the observation, hand strength (a table, draws, simulation), pot odds, the four personalities, the three difficulties, the reasons. Every decision checked against the legal actions. | Part 1 (merged) |
| Batch script: 10,000 hands per difficulty, printing each style's VPIP and PFR, results between difficulties, and decision times | |
| UI (Svelte): title card, How to play, the table, the raise panel, hand and session summaries, stats, the menu. Cards and chips as SVG, Web Audio, keys, `aria-live`, the wide layout. A Poker column in visual-design-system.md §5. | Part 2 |
| e2e: a fixed deal played by keyboard to a known winner, a side pot, a reload mid-hand, a change of difficulty, axe on every screen, 320px with text spacing, forced colours, and no hidden card in any accessible name | |

**Acceptance criteria:**
- [x] The ten hand rankings, side pots and odd chips pass every unit test the spec lists (§20). *Part 1: deck, evaluator, betting and pot tests, and whole hands to the showdown, at 99% coverage. The AI and e2e tests come with parts 2 and 3.*
- [x] Over 10,000 random hands, chips are never made or lost, and no hand gets stuck. *Part 1: `test/random.test.ts`, which also checks that every card is dealt once and every pot goes to a player who could win it.*
- [x] Opponents never take an illegal action, and changing hidden cards never changes a decision. *Part 2: `test/opponents.test.ts` plays tables at every difficulty with no action corrected, and before each decision deals everyone else's cards and the deck again to check the decision stays the same.*
- [x] At Normal, each style's VPIP and PFR fall in the concept's ranges. At a table of four Easy opponents, a Hard Strategic player wins chips over 10,000 hands. *Part 2, from the batch script: Hà 17.3% and 10.5%, Dũng 37.9% and 27.7%, Mai 47.9% and 9.9%, Quân 25.8% and 17.4%. A Hard Strategic player wins 92.8 big blinds per 100 hands against four Easy opponents. Against four Normal ones, Hard wins 32.8 and Normal 26.2: a difference that luck alone could make. Hard's extras (no size tell, bluffs, reads) are aimed at a person, so the playtests will tell whether it feels harder.*
- [ ] An opponent decides in under 50 ms on a laptop, and the page never stalls while it thinks. *Part 2, on a laptop: at Hard 1.3 ms on average, 4.9 ms for the slowest 1%, 49.2 ms at most. Part 3: with Chromium's CPU slowed four times, 25 hands against Hard opponents had no long task while they decided. Still to try on a real phone, on the owner's own build.*
- [x] The game chunk is under 120 KB gzipped. *Part 3: 46.3 KB with its imports.*
- [ ] A session can be played entirely by keyboard, and with a screen reader. *Part 3: the e2e tests play by keyboard, and check every seat's line, the board, the cards and the live region. Still to try with VoiceOver and NVDA.*
- [x] Every screen fits 320px with text spacing and keeps its meaning in forced colours. *Part 3: `e2e/poker.spec.ts` checks the table, the raise panel and the summary at 320px with wider spacing, and the turn ring, cards and empty places in forced colours; axe passes on every screen.*
- [x] A reload mid-hand follows the reload rule, and no hidden card is ever saved. *Part 1: the rule and the save are unit-tested, including that a saved hand holds no card. Part 3: the e2e test reloads in the middle of a hand, and checks the save and the page for cards no one showed.*
- [ ] The owner has settled the legal question before the play page goes live.
- [ ] In playtests, 4 of 5 players finish 15 hands without help and would play again, and can explain one call with the pot odds. *Not planned while the game is private.*

### Kingdom Advisor (L)

- **Scope:** as in [kingdom-advisor-concept.md](kingdom-advisor-concept.md): a reign of 12 seasons in a medieval kingdom. Each season has a council with six advisors who each want something, events with known, uncertain and delayed effects, and a policy step. The Chronicle shows afterwards whose advice held up, and why. The look is planned in five documents in [design/](design/), as the owner's brief asks.
- **Order:** the brief asks for the design to be approved before production code, and the two primary screens to have an approved look before gameplay. So it goes in stages, each with a gate:

| Stage | What | Gate |
|---|---|---|
| 1–2. Discovery, art direction and design system (PR, docs only) | The concept, [art direction](design/kingdom-art-direction.md), [design system](design/kingdom-design-system.md), [screen specifications](design/kingdom-screen-specifications.md), [artwork manifest](design/kingdom-artwork-manifest.md), [UI review](design/kingdom-ui-review.md). The rule for painted images in visual-design-system.md §5 and §6, and their budget in technical-architecture.md §6. | The owner approves the PR |
| 3. Realm prototype | A private Claude artifact in HTML, CSS and SVG, with the design system's tokens and placeholders of the right size for paintings. At least two review rounds by screenshot. | — |
| 4. Royal council prototype | The same, for the council, with the decree and the seal | — |
| 5. Screenshot review | Both screens in Chromium and WebKit, at 1440, 390 and 320 px, with text spacing, forced colours and reduced motion. The real paintings replace the placeholders when they arrive, and get one more round. | **Gate 1:** the owner approves the look of the two primary screens |
| 6. The other screens | Treasury, Military, Diplomacy and the Chronicle, in the same artifact and the same way | **Gate 2** |
| 7. Gameplay, in two PRs | Started 2026-12-24, by the owner's choice, before the Simulator's playtests; their lessons are applied before Kingdom Advisor's own playtests. Part 1: the engine and content in `src/logic` and `src/content`, with content and balance tests. Part 2: the Svelte screens, the paintings through `<picture>`, the image budget in `pnpm budgets`, and `e2e/kingdom.spec.ts`. The game becomes a tryout, like the other three. Then a playtest of 5 players. | Each PR approved by the owner |

**Progress:**
- **Stages 1–2 (PR #29, merged 2026-12-24):** the concept and the five design documents.
- **Stage 3 (PR #30, merged 2026-12-24):** the Realm prototype, a private Claude artifact linked from docs/README.md, after four review rounds. The rounds moved the next step's button into a card at the top of the side panel, and the specification changed to match.
- **Stage 4 (PR #31, merged 2026-12-24):** the Royal council prototype, on the same page, after two review rounds. The decree now shows "The realm now" after the seal, and on phones it's a sheet fitted between the kingdom bar and the tabs.
- **Gate 1 (approved by the owner 2026-12-24):** the look of Realm and the council. The paintings can replace the stand-ins at any time, with one more round when they do.
- **Stage 6 (PR #32, merged 2026-12-24):** Treasury, Military, Diplomacy and the Chronicle, with the end of a year and the end of the reign, in the same artifact, after three review rounds. An interaction test of 105 checks plays them in Chromium and WebKit, with axe in every state.
- **Gate 2 (approved by the owner 2026-12-24):** the look of the other four screens, with no changes.
- **Stage 7 starts now (owner's decision, 2026-12-24):** the owner chose to build gameplay without waiting for the Simulator's playtests. What those playtests teach about the shared loop is applied before Kingdom Advisor's own playtests.
- **Stage 7, part 1 (PR #35):** the engine and the content in `games/strategy/kingdom-advisor`: the measures and stability, the season's ledger, the council and its advisors' reliability, delayed effects, early ends, the Chronicle's tallies and titles, and saving by seed and actions. 24 events, 6 advisors, 3 neighbours and 9 titles. Content, rules, save and balance tests, with `src/logic` fully covered. The balance numbers are in the concept's Balance section.
- **Stage 7, part 2 (this PR):** the Svelte screens in `src/ui`, ported from the approved prototype: the title card, How to play, Realm, the Royal council with the decree and its seal, Treasury, Military, Diplomacy, the Chronicle with the council's record, the end of a year and the end of the reign. Charts and the Chronicle are drawn from the saved reign. The save also keeps where the player was (the screen, the policy being set, How to play seen, letter keys on or off), so a reload comes back to the same step. Web Audio sounds, letter keys that can be turned off, and `aria-live` announcements. It is a **tryout**, like the other three games: playable from its detail page, in the workshop everywhere else. `e2e/kingdom.spec.ts` plays a year by keyboard through a reload, the end of a year after a reload, and a finished reign, with axe on every screen, at 320px with wider text spacing, and in forced colours. The paintings, with `<picture>` and the image budget in `pnpm budgets`, come when the first one arrives; until then the SVG stand-ins stay.
- **Next:** a playtest of 5 players, and the paintings whenever they arrive.

| Task | Depends on |
|---|---|
| Paintings P0: the council chamber and six portraits, generated by the owner from the manifest's prompts, with the tool's terms checked | The manifest (stage 2) |
| Prototypes of Realm and the council, with review rounds logged in the UI review | Stage 2 approved |
| The other four screens | Gate 1 |
| Engine: the measures, stability, the council and its advisors' reliability, delayed effects, early ends, saving by seed and decisions | Gate 2 |
| Content: 6 advisors, 3 neighbours, 24 events, titles and epitaphs. Names checked against well-known games and books. | |
| Balance script: thousands of reigns with simple strategies | Engine |
| UI (Svelte), images converted by a script with `sharp`, Web Audio, keys, `aria-live` | Engine and content |
| e2e: a year played by keyboard, a reload mid-season, axe on every screen, 320px with text spacing, forced colours, no text on a painting without a scrim | UI |

**Acceptance criteria:**
- [ ] Every text pair on every screen meets 4.5:1 (3:1 for large text and the edges of controls). *Stage 2: the design system's tables list every pair, and two colours were changed to pass.*
- [x] The owner approves the look of Realm and the council (gate 1), then of the other four screens (gate 2). *Both approved 2026-12-24.*
- [ ] On a phone with 4G and CPU throttling, the council screen's LCP is under 2.5 s, with its painting and three portraits.
- [ ] Every painted image has its provenance recorded, and the tool's terms allow public use.
- [ ] The game chunk is under 120 KB gzipped, and each image is within its budget. *Part 2: 74.7 KB with its imports. No images yet.*
- [x] Over thousands of reigns, no single advisor is right all the time, and weighing them does better than following any one. *Part 1: the balance test, over 2,000 reigns per strategy. Weighing ends with stability 56 on average; the best single advisor, 48; chance, 27. No advisor's advice holds up more than 66% of the time.*
- [ ] A year can be played entirely by keyboard, and with a screen reader.
- [ ] Every screen fits 320px with text spacing and keeps its meaning in forced colours.
- [ ] In playtests, 4 of 5 players finish a year without help, and can name one advisor's agenda and when it bent their advice.

### Inner Journey (XL)

- **Scope:** as in [inner-journey/prd.md](inner-journey/prd.md): one chapter, The River. A traveller with a lantern walks up a river through four areas, finds five fragments, solves two gentle puzzles, and may sit down to breathe or let a leaf go. English and Vietnamese.
- **Order:** the brief puts the look first, so the first finished corner of the world is judged before the rest is built. Tasks and acceptance criteria are in [inner-journey/implementation-plan.md](inner-journey/implementation-plan.md), and where each stands in [inner-journey/progress.md](inner-journey/progress.md).
- **Not live until it's whole:** until gate 2, the play page exists on pull request previews only. Then the game is a tryout, like the other four.

| Milestone | What | Gate |
|---|---|---|
| Plan (PR #38, docs only, merged 2026-12-25) | Nine documents, and the shared docs they change | The owner approves the PR |
| IJ0. Foundation (PR #39, merged 2026-12-25) | The Mindfulness category, the package, the play shell in two languages, a budget for 3D, an empty world that runs | |
| IJ1. Visual prototype (PR #40, merged 2026-12-25) | The shore and the first stretch of river at final quality, with the Wanderer, walking, camera, light, water, plants and sound | **Gate 1:** the owner approves the look. Approved 2026-12-25. |
| IJ2. Exploring (PR #41, merged 2026-12-25) | The whole river, gates, fragments, Silent Stones, Flowing Light, the Guide | |
| IJ3. Meditation (PR #42, merged 2026-12-25) | River Breathing, Let It Go, reflections | |
| IJ4. Progress (PR #43, merged 2026-12-25) | The journal, saving, the ending, music, settings | |
| IJ5. Release (PR #44, merged 2026-12-26) | Touch, speed, accessibility | |
| Going live (a draft pull request) | `tryout: true`, the site's fifth theme, credits on its About page. Both languages proofread by the owner. | **Gate 2:** the owner approves putting it on the live site, by merging this one |

Then a playtest with five players, after the playtests already planned for the other games.

---

## Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Content takes far longer than code, especially the Simulator's scenes | High | Launch slips | Writing starts in M2. MVP is 3 weeks and 18 scenes. AI drafts with human review. A schema and reachability test makes holes visible. |
| Management scenes feel preachy or unrealistic | Medium | Undermines the whole category | No single right answer, traits change outcomes, and an experienced engineering manager reviews every scene. Playtest with real managers. |
| Games feel like quizzes, not games | Medium | Low replay | Prototype the core loop with dummy content first (guidelines §1). Feel and feedback budget in each milestone. Balance simulator. |
| TypeScript and tooling version friction (TypeScript 7, Astro 7 being new) | Medium | Time lost | Pin versions. Upgrade through Renovate PRs with previews. |
| Vocabulary content licensing | Low–Medium | Having to take content down | Write our own definitions and sentences. Use only CC BY-SA frequency lists, with attribution. No dictionary copying. |
| The portal looks great but games look inconsistent | Medium | Brand feels fragmented | Rules in visual-design-system.md §5. Box art is always made in the portal's style. |
| AI-made paintings look inconsistent, or their rights are unclear | Medium | Kingdom Advisor looks cheap, or its images have to come down | One shared style for every prompt, a consistency check before an image is accepted, and its provenance and the tool's terms recorded (design/kingdom-artwork-manifest.md). Everything but backgrounds, portraits and scenes is SVG, so a painting can be replaced without touching the layout. |
| Cloudflare Free limits hit by adding Worker code | Low | Outage, 429 errors | A static-only rule. Any server feature needs a decision record (technical-architecture.md §9). |
| Over-engineering the platform | Medium | Slow progress | One `platform` package. Extract only after the third game needs something. |
| localStorage cleared (Safari evicts storage after 7 days without a visit for script-written storage) | Medium | Lost progress | Clear messaging. Export and import in M6. Later, an installable PWA keeps storage longer. |
