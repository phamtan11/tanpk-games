# TANPK Play: notes for Claude

- The plan of record is `docs/` (start with `docs/README.md`). Change it when a decision or contract changes.
- Use pnpm through Corepack (`corepack pnpm …` if `pnpm` isn't on PATH). Workspace: `apps/*`, `games/*/*`, `packages/*`.
- Before calling work done, run `pnpm check`: lint, typecheck, unit tests, build, budgets, e2e and Lighthouse.
- The build renders the social images in Playwright's Chromium. Install it once with `pnpm exec playwright install chromium webkit`.
- e2e tests run against two builds: `pnpm build` (production, `dist`) and `pnpm build:e2e` (plus the fixture game, `dist-e2e`, never deployed).
- TypeScript is pinned to 6.0.3, because `@astrojs/check` doesn't accept TypeScript 7 yet.
- Astro 7 backgrounds `astro dev` and `astro preview` when it detects an AI agent. Pass `--ignore-lock` to keep them in the foreground, and stop any server you start (`astro preview stop`).
- CSP: Astro's `security.csp` hashes scripts and styles. Don't use inline `style=""` attributes in portal markup: put styles in `<style>` blocks or CSS files.
- Keep the site static: adding Worker code (`main`, `run_worker_first`) is an architecture decision (docs/technical-architecture.md §9).
- Visual rules: docs/visual-design-system.md. Category inks are fills, never text on paper. Hard offset shadows only on things you can press. Sentence case everywhere. Every font must support Vietnamese.
- Work on feature branches and merge through PRs. `main` deploys to production.
