# TANPK Play: planning package

Status: **approved 2026-12-20. Milestone M1 (foundation and pipeline) done 2026-12-20: a holding page is live at https://play.tanpk.id.vn. Milestone M2 (portal v1) done 2026-12-20: the full portal is live, with five games in the workshop. Milestone M3 (platform contract and play shell) done 2026-12-20: games can now mount, pause, save and report, tested with a fixture game, and Your shelf shows local progress. M4 (the Vocabulary Challenge MVP) in progress: the game is built and can be tried on the live site, but stays in the workshop until its words are reviewed and it has been playtested. M5 (the Engineering Manager Simulator MVP) in progress: the engine, all 18 scenes as drafts, and the game's screens. Like Vocabulary Challenge, it can be tried on the live site and stays in the workshop until its scenes are reviewed and it has been playtested. M6 (launch polish and playtests) in progress: players can export and import their progress, the Privacy and About pages are rewritten, Vocabulary Challenge has a daily challenge to share, and the final Lighthouse and accessibility pass is done. M7 (next games) started with Logic Challenge: its concept, a playable prototype, the rules engine and the game's screens. Like the first two games, it can be tried on the live site and stays in the workshop until it has been playtested. Poker, from the owner's spec, is the first strategy game: its concept, a layout prototype, its rules engine, its four computer opponents and its screens are done. It is played only on pull request previews until a legal question is settled.**

## Decisions

| Date | Decision |
|---|---|
| 2026-12-20 | Plan approved. Visual direction: **Concept A, Overprint** (D1). |
| 2026-12-20 | Build order: **Vocabulary Challenge first**, then the Engineering Manager Simulator (D11). |
| 2026-12-20 | Start M1. Still open: repo visibility, Cloudflare zone, previews access, analytics, names (questions 2 and 4–10 below). The other proposed decisions stand unless changed. |
| 2026-12-20 | M1 local work done: workspace, portal holding page, platform package, lint, type checks, unit and browser tests, CI and preview workflows. All checks pass locally. Waiting on: git identity, GitHub repo, Cloudflare token and secrets. |
| 2026-12-20 | Answered: the repo is **public** (question 4), and `tanpk.id.vn` is a zone in the Cloudflare account (question 5). |
| 2026-12-20 | **M1 done.** PR #1 merged and deployed to https://play.tanpk.id.vn. All M1 acceptance criteria met; see implementation-roadmap.md. |
| 2026-12-20 | **Cloudflare Web Analytics on** (question 7), using Cloudflare's automatic setup. It is cookie-free and counts page visits without personal data. Both CSPs allow its beacon. The site no longer says "no tracking"; it says "no ads". |
| 2026-12-20 | M2 started, in two PRs. Part 1: the portal pages and components, five workshop manifests with box art, the hero teaser, axe and keyboard tests. Part 2: view transitions, social images, Lighthouse and the canvas comparison. Box art is SVG markup in the manifest, inlined by the portal (technical-architecture.md §4). |
| 2026-12-20 | M2 part 1 merged (PR #3) and live. Decided: the code is **MIT licensed**. The `frontend-design` and `playwright` plugins are **not installed**: Playwright is already a dev dependency, and the design rules live in visual-design-system.md. The placeholder copy for the three later games stays until each one is designed. Content drafting (question 8) starts now, for review. |
| 2026-12-20 | M2 part 2 decisions. Page transitions use the browser's own view transitions, not Astro's router, which doesn't work with the CSP. Social images are rendered after the build in Playwright's Chromium, so the build needs Chromium. CI now checks the page JavaScript budget and Lighthouse (median of three runs). The Latin fonts are preloaded to stop layout shift. |
| 2026-12-20 | **M2 done.** PRs #3 and #6 merged and deployed to https://play.tanpk.id.vn. All M2 acceptance criteria met; see implementation-roadmap.md. |
| 2026-12-20 | M3 decisions (technical-architecture.md §4). Games get settings through `getSettings()` and `onSettingsChange()`, not a store. Game code loads through `lib/loaders.ts`, apart from the registry. The play shell is tested with a fixture game that only a second build (`pnpm build:e2e`, `dist-e2e`) contains; the production build is checked not to. Try again reloads the page. Buttons on blue use white text. |
| 2026-12-21 | **M3 done.** PR #8 merged and deployed to https://play.tanpk.id.vn. All M3 acceptance criteria met; see implementation-roadmap.md. |
| 2026-12-21 | M4 part 1 decisions (first-games-concept.md, Vocabulary Challenge). Word options are base forms, so every word needs a base-form sentence and pairing. Missed words come back once as practice, without points. Content is checked by Vitest tests rather than a zod schema. Phrasal verbs are tagged as verbs. The Code review and Incidents packs are drafts awaiting the same review as Meetings. Game logic, like the platform, must keep 90% test coverage. |
| 2026-12-21 | M4 part 2 decisions. Pull request previews are **workshop builds**: games in the workshop marked `tryout` get a play page there, so the game can be played and reviewed before release; production still shows it in the workshop (technical-architecture.md §4). Games can change a player setting through a new `updateSettings()` in the game context, for the Vietnamese meanings switch on Vocabulary Challenge's title card. Sounds are made with Web Audio, not recorded files. Practice prompts aren't timed in Sprint. `pnpm budgets` checks each game chunk against 120 KB. |
| 2026-12-21 | PR #11 merged. The owner approved it before playing the game, so the playtest is still open. **Vocabulary Challenge is a tryout on production**, as the owner chose: playable from its detail page, but still in the workshop on every listing until it is reviewed and playtested (technical-architecture.md §4). This replaces the preview-only "workshop builds" from PR #11. |
| 2026-12-21 | M5 part 1 decisions (first-games-concept.md, Engineering Manager Simulator). The MVP has **five endings**, adding "Lost the room", so every run ends somewhere (this changes D12). A run is saved as its seed, mode and actions, and restored by replaying them. Chance in scene 3.4 stays, seeded per run. Friday rules carry the slow effects of earlier choices. Scenes 1.1 and 3.3 are in every run. The 18 scenes are written in full as drafts, readable in games/management/em-simulator/content/scenes.md; question 8 (who reviews them) is still open. |
| 2026-12-21 | PR #13 merged. The owner asked Claude to review the scenes in the role of an engineering manager. It is a **self-review** (Claude wrote them), so the scenes stay drafts and question 8 stays open. Its fixes (PR #14): good practice pays off later through new one-time Friday rules; "The team that trusts you" and "Late, but the team held together" need Morale ≥ 40, and the first also no forced Saturday; **energy is 4 a week** instead of 6; Delivery starts at 35; scene 3.3 escalates only when the launch looks at risk. |
| 2026-12-21 | M5 part 2 decisions (first-games-concept.md, Engineering Manager Simulator). The Simulator is a **tryout on production**, like Vocabulary Challenge: playable from its detail page, in the workshop everywhere else. Mentor mode's hints are the Monday focus's cost changes, not principles, because a choice's principle often names the practice it breaks. The retro lists every decision of the week, biggest first, and shows the chance of an outcome when luck played a part. A "what if" replay goes back to just before a key moment with the same seed, so the team and the luck are the same, and keeps the ending found. The game saves after every action, and the shelf shows "Week 2 of 3, Mentor mode" while a run is in progress. |
| 2026-12-21 | PR #15 merged and deployed. **The Simulator is a tryout on production**: playable from its detail page, in the workshop on every listing. |
| 2026-12-22 | M6 part 1 decisions (technical-architecture.md §4). Progress moves between browsers as an **exported JSON file** of every `tanpk-play:*` key except `:corrupt` copies, made and read on the device: nothing is uploaded. **Import replaces** the browser's progress after the player confirms; it doesn't merge, and it refuses files that are too big, aren't backups or come from a newer version. The Privacy page lists what Cloudflare Web Analytics records. The Vocabulary words weren't chosen from NGSL or NAWL, so the About page credits the fonts and says how the content is written, but doesn't credit those lists (first-games-concept.md). |
| 2026-12-22 | PR #16 merged and deployed: export and import, and the new Privacy and About pages, are live. |
| 2026-12-23 | M6 part 2 decisions (first-games-concept.md, Vocabulary Challenge). The **daily challenge** draws its ten words from every pack, in a 9-day cycle that shows each word once. It is **always Relaxed**, so every score can be compared. A day's first finish is its result. It moves words between boxes, but leaves the packs' stars and bests alone. The share text is `Vocabulary Challenge, 23 Dec 2026: 9/10, 1,340 points`, a square for each word and the detail page's address, so it never gives a word away. The date is written "23 Dec 2026" rather than ISO, because "2026-12-23" breaks at its hyphens on a phone. Games get the detail page's address as `GameContext.shareUrl` (technical-architecture.md §4). |
| 2026-12-23 | PR #17 merged and deployed: the daily challenge is live. |
| 2026-12-23 | M6 part 3 decisions, from the final Lighthouse and accessibility pass (visual-design-system.md §2, game-design-guidelines.md §8). **Meaning survives forced colours**: fills and signs that carry meaning switch to system colours. **No text is lost** at 320px or with a reader's wider text spacing. Boxes crop art in a layer of their own, page titles shrink with the screen below 358px, the play bar wraps a game's name instead of cutting it short, and on phones category headings put their shape beside the breadcrumb. Vocabulary's header dots drop to 6% so its text keeps 4.5:1 over a dot. The e2e checks now find every page in the build themselves. |
| 2026-12-24 | PR #18 merged and deployed: the quality pass is live. Every indexed page scores 100 in all four Lighthouse categories, except Your shelf on a phone at 99 for performance. |
| 2026-12-24 | M7 starts with **Logic Challenge**, the third game (product-vision.md). Concept in logic-challenge-concept.md. Grids are **generated, then checked**: a solver keeps a grid only if exactly one piece fits, and the tests hold every shallow habit (copying neighbours, counting values) to at most half the grids from level 2. A playable prototype found that counting solved almost every grid at first. Rounds of ten climb seven levels on a staircase; there's no timer; a hint halves a grid's points; today's five grids are shared as text. The detail page's copy now describes the game. |
| 2026-12-24 | PR #19 merged: the Logic Challenge concept. Part 1 decisions (logic-challenge-concept.md): a round is saved as its seed and results and rebuilt by replaying them, as in the Simulator. A grid answered after a hint counts as right for the staircase, but scores half. A wrong pick is explained by the first feature it gets wrong, in the order shape, number, size, fill. The day helpers (`dayOf`, `isDay`, `shortDay`) move into the platform, now that two games have a daily challenge. |
| 2026-12-24 | PR #20 merged: Logic Challenge's rules engine. Part 2 decisions (logic-challenge-concept.md): How to play shows before the first round, then on demand. After a pick, focus moves to the result, which reads the broken rule with it; the hint and the next grid's level are announced in a live region. The copy and share helpers and the long date move into the platform; the copy button stays in each game. Logic Challenge becomes a tryout, like the other two. The PR preview showed the CSP blocking Chakra Petch's Vietnamese subset, which Vite had inlined as a `data:` URL: fonts now always stay files, and `pnpm budgets` fails on an inlined font. |
| 2026-12-24 | PR #21 merged and deployed: **Logic Challenge is a tryout on production**, like the other two, and was played live in Chromium and WebKit. A playtest kit for all three games is ready (link below): 5 players a game, think-aloud, and a game passes when 4 of 5 finish unaided and would play again. |
| 2026-12-24 | **Poker is the first strategy game,** ahead of Release Planner, from the owner's spec (poker-concept.md). The game is the spec's: no-limit Texas Hold'em, you and four computer players with four styles, three difficulties, a casino table. It's built the repo's way: Svelte, the 120 KB budget, the static play page, one concept document. The deck and hidden cards are never saved, and reloading mid-hand counts as a fold. Chips are only for play. Decree 147/2024/ND-CP bars card images and casino simulation at least in licensed multiplayer (G1) games, and no source says whether that reaches a single-player browser game. So the play page goes live only once the owner has had it checked or accepted the risk. |
| 2026-12-24 | PR #23 merged: the Poker concept. Part 1 decisions (poker-concept.md): fold is offered only when facing a bet, and a bet or raise only while someone else could answer it. A player who has acted may raise again only when facing a full raise since, so short all-ins that add up to one reopen the betting. Hole cards go out in seat order with no burned cards, which changes nothing a player can see. Uncalled chips come back as a pot only their owner can win, and a hand counts as won only if the pot held someone else's chips. A session's history records the difficulty at the time you leave. |
| 2026-12-24 | PR #24 merged: the Poker rules engine and the session. Part 2 decisions (poker-concept.md, Opponents): the personalities were tuned against the VPIP and PFR targets, so `tightness` is now the share of starting hands folded, and Hà and Quân raise most hands they play. Starting hands are ranked by Bill Chen's score. Hard narrows each player's possible cards by how they played before the flop, semi-bluffs only with a flush or open-ended straight draw against one or two players, and never bets more than anyone could call. A simulation stops at 30 ms. Against the computer players, Hard and Normal win about the same at a Normal table; whether Hard feels harder to a person is for the playtests. |
| 2026-12-24 | PR #25 merged: Poker's computer opponents. Part 3 decisions (poker-concept.md; technical-architecture.md §4): the play page is built for **previews only** with a new `tryout: 'previews'`, behind `__TANPK_PREVIEW__`, so production has neither the page nor the code until the legal question is settled. After the flop with no bet, the quick sizes are ½ pot and ¾ pot. Out of chips, the hand's summary offers Buy in again or Leave table. The session summary shows hands, result, difficulty and the biggest pot, but not yet what each style did against you. A difficulty change applies from the next hand. Your buttons stay in place between turns, unavailable, so focus never drops. Hard's reads live in memory and start again after a reload. The e2e build can fix the deal and the opponents' actions through `window.__TANPK_POKER__`. Playfair Display goes on the About page when the play page goes live. |

## What's here

| Document | What it answers |
|---|---|
| [research-and-toolkit.md](research-and-toolkit.md) | Which skills, references and technologies to use, and which to avoid |
| [product-vision.md](product-vision.md) | Who it's for, why they'd play, what's in and out of scope |
| [visual-design-system.md](visual-design-system.md) | The two visual concepts, the recommendation, tokens, components and motion |
| [game-design-guidelines.md](game-design-guidelines.md) | Rules for every game: loops, lifecycle, feedback, difficulty, scoring, learning design, accessibility |
| [technical-architecture.md](technical-architecture.md) | Monorepo, game module contract, routes, technology choices, Cloudflare and CI/CD, costs |
| [implementation-roadmap.md](implementation-roadmap.md) | Milestones M0–M7, tasks, dependencies, acceptance criteria, risks |
| [first-games-concept.md](first-games-concept.md) | Engineering Manager Simulator and Vocabulary Challenge in detail |
| [logic-challenge-concept.md](logic-challenge-concept.md) | Logic Challenge, the first puzzle game: grids, rules, levels, how every grid is kept fair |
| [poker-concept.md](poker-concept.md) | Poker, the first strategy game: the rules, the four opponents, how the game explains itself, saving, and the legal question |

**Design canvas:** "TANPK Play visual concepts", https://claude.ai/artifact/1zwdMGUHujewTxvrRTv62W. It has:

- **Concept A:** the Overprint portal (recommended)
- **Concept B:** the Overworld portal
- **One game screen for each first game**

All four boards are interactive. It's private to you until you share it.

**Logic Challenge prototype:** https://claude.ai/artifact/NPQ5KJ4UsJcHmvakzwtM7S, playable, also private to you.

**Poker table layout:** https://claude.ai/artifact/6QCmcDqDMTaYLRK2VaWFre, a canvas with the table on a phone at 390px and 320px, also private to you.

**Playtest kit (in Vietnamese):** https://claude.ai/artifact/2QjYq9cQY4H49cc4vau9jZ, an editable doc, private to you until you share it. It has the facilitator's script, each game's task, what to watch and what to ask, a log table, and the invitation to send.

## Proposed decisions

| # | Decision | Recommendation | Main trade-off |
|---|---|---|---|
| D1 | Visual direction | **Concept A, Overprint:** a riso-printed game-box shelf, four inks and four shapes, one per category | Less "gamer" at first glance than a dark arcade look. In exchange it frames very different games well and avoids generic defaults. |
| D2 | Game identity | Each game has its own palette, type and signature element. They share only the shell controls and the category ink. | More design work for each game |
| D3 | Routes | Separate detail (`/games/{cat}/{slug}/`) and play (`/…/play/`) pages | Two pages per game, but fast, indexable detail pages and full-screen play |
| D4 | Repository | pnpm workspace: `apps/portal`, `games/<category>/<game>`, **one** `packages/platform` | Less structure than the proposed four packages. Split when a third game needs it. |
| D5 | Game technology | DOM + Svelte 5 for both first games. Phaser 4 only for real-time or sprite-heavy games. | Phaser expertise waits until a game needs it |
| D6 | TypeScript | Pin **6.0.3**, because `@astrojs/check` doesn't support 7 yet | Misses TypeScript 7's faster compiler for now |
| D7 | Content | TypeScript data files, validated by tests. No CMS, no ink for now. | Only developers can edit content easily |
| D8 | Progress | localStorage, versioned, with export and import later | Can be cleared by the browser (for example Safari after 7 days without a visit) |
| D9 | Hosting | Workers static assets with **no Worker script**, so requests are free and unlimited | Any future server feature needs a deliberate decision |
| D10 | CI/CD | GitHub Actions: verify every PR, a Workers Preview for each PR, deploy on merge to `main`. Workers Builds not connected. | Previews are public unless put behind Cloudflare Access |
| D11 | Build order | **Vocabulary Challenge first**, while Simulator scenes are written and reviewed in parallel | The Simulator, your listed Game 1, ships second |
| D12 | Simulator MVP | 3 weeks, 18 scenes, 4 endings | Shorter than the full 5-week concept, but higher quality per scene |

## Open questions

1. ~~**Visual direction:** go with Concept A, or prefer B or a mix?~~ Answered: Concept A.
2. **Audience and language:** are Vietnamese tech professionals the primary audience? Should the portal be English only for version 1, with Vietnamese hints inside the English games? Or do you want a Vietnamese interface from the start?
3. ~~**Build order:** is it OK to build Vocabulary Challenge first?~~ Answered: yes.
4. ~~**Repository visibility:** public or private?~~ Answered: public.
5. ~~**Domain:** is `tanpk.id.vn` already a zone in the Cloudflare account you'll deploy from?~~ Answered: yes.
6. **Previews:** public URLs with `noindex` are fine, or should previews sit behind Cloudflare Access?
7. ~~**Analytics:** none, or Cloudflare Web Analytics, which is cookie-free?~~ Answered: Cloudflare Web Analytics, on.
8. **Simulator content:**
   - Will you write or review the scenes yourself?
   - Is a Vietnamese product company with an Australian client the right setting?
   - Who could be the outside engineering manager reviewer?
9. **UI framework:** Svelte 5 (recommended), or Preact if you prefer React-style components?
10. **Names:** keep the working titles "Engineering Manager Simulator" and "Vocabulary Challenge", or choose new names?
11. **Vocabulary content review:** who will review the three draft packs (Meetings, Code review, Incidents: 90 words)? For each word: the level, the Vietnamese gloss, that the sentences sound like real work talk, and that exactly one option fits each gap. Vocabulary Challenge stays in the workshop until then.

## After approval

Milestone M1 (foundation and pipeline) starts with creating the GitHub repo and the Cloudflare API token. Both need your accounts, so I'll ask before each step.
