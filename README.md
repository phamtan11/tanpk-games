# TANPK Play

Short single-player games about leadership, logic, English and strategy.
Live at **https://play.tanpk.id.vn**. Play. Learn. Think. Grow.

## Quick start

Needs Node 24 (see `.nvmrc`) and pnpm 12, which Corepack provides:

```sh
corepack enable pnpm   # once per machine
pnpm install
pnpm dev               # http://localhost:4321
```

## Scripts

| Command           | What it does                                                                                                                            |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`        | Portal dev server                                                                                                                       |
| `pnpm build`      | Static build to `apps/portal/dist`                                                                                                      |
| `pnpm preview`    | Serve the build locally                                                                                                                 |
| `pnpm lint`       | ESLint and Prettier check                                                                                                               |
| `pnpm format`     | Prettier, writing changes                                                                                                               |
| `pnpm typecheck`  | `astro check` and `tsc` in every package                                                                                                |
| `pnpm test`       | Unit tests (Vitest)                                                                                                                     |
| `pnpm e2e`        | Browser smoke tests (Playwright) against the build. Run `pnpm build` first. First time: `pnpm exec playwright install chromium webkit`. |
| `pnpm check`      | All of the above, in CI order                                                                                                           |
| `pnpm deploy:dry` | Check what Wrangler would upload, without deploying                                                                                     |

## Layout

```
apps/portal/        Astro 7 static site: the only thing that deploys
games/<category>/   One package per game (all in the workshop; the first playable one arrives in M4)
packages/platform/  What games share: types, storage, settings, seeded randomness
e2e/                Playwright smoke tests
docs/               Product, design, architecture and roadmap
```

## How it ships

- Every pull request runs lint, type checks, unit tests, the build and browser tests. It also gets a Cloudflare Workers Preview, whose link is posted on the PR.
- Merging to `main` deploys to play.tanpk.id.vn through Cloudflare Workers static assets (Free plan, no Worker script).

Details are in [docs/technical-architecture.md](docs/technical-architecture.md).

## Docs

Start at [docs/README.md](docs/README.md), which links the vision, design system, game design guidelines, architecture and roadmap.

## Licence

The code is under the [MIT licence](LICENSE). The fonts, Anybody and Be Vietnam Pro, come from
npm packages under the SIL Open Font License.
