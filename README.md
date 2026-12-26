# TANPK Play

Short single-player games about leadership, logic, English, strategy and mindfulness.
Live at **https://play.tanpk.id.vn**. Play. Learn. Think. Grow.

## Quick start

Needs Node 24 (see `.nvmrc`) and pnpm 12, which Corepack provides:

```sh
corepack enable pnpm   # once per machine
pnpm install
pnpm exec playwright install chromium webkit   # once: the build renders social images in Chromium
pnpm dev               # http://localhost:4321
```

## Scripts

| Command           | What it does                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm dev`        | Portal dev server                                                                                      |
| `pnpm build`      | Static build to `apps/portal/dist`, then the social images (needs Playwright's Chromium)               |
| `pnpm build:e2e`  | The same site plus the test fixture game, to `apps/portal/dist-e2e`. Never deployed.                   |
| `pnpm preview`    | Serve the build locally                                                                                |
| `pnpm lint`       | ESLint and Prettier check                                                                              |
| `pnpm format`     | Prettier, writing changes                                                                              |
| `pnpm typecheck`  | `astro check` and `tsc` in every package                                                               |
| `pnpm test`       | Unit tests (Vitest) with coverage; `packages/platform` must stay above 90%                             |
| `pnpm budgets`    | JavaScript budgets against both builds: the home page, each game, and no game code up front            |
| `pnpm e2e`        | Browser tests (Playwright) against both builds. Run `pnpm build` and `pnpm build:e2e` first.           |
| `pnpm lighthouse` | Lighthouse, mobile, median of three runs per page, against the build. Reports in `lighthouse-report/`. |
| `pnpm check`      | All of the above, in CI order                                                                          |
| `pnpm deploy:dry` | Check what Wrangler would upload, without deploying                                                    |

## Layout

```
apps/portal/        Astro 7 static site: the only thing that deploys
games/<category>/   One package per game (all in the workshop; five can already be tried)
packages/platform/  What games share: types, storage, settings, the shelf, the pause shell, seeded randomness
e2e/                Playwright tests, and the fixture game they play (e2e/fixtures)
docs/               Product, design, architecture and roadmap
```

## How it ships

- Every pull request runs lint, type checks, unit tests, the build and browser tests. It also gets a Cloudflare Workers Preview, whose link is posted on the PR.
- Merging to `main` deploys to play.tanpk.id.vn through Cloudflare Workers static assets (Free plan, no Worker script).

Details are in [docs/technical-architecture.md](docs/technical-architecture.md).

## Docs

Start at [docs/README.md](docs/README.md), which links the vision, design system, game design guidelines, architecture and roadmap.

## Licence

The code is under the [MIT licence](LICENSE). The fonts come from npm packages under the SIL
Open Font License. The models, pictures and recordings in Inner Journey are CC0:
[its asset manifest](docs/inner-journey/asset-manifest.md) names who made each of them.
