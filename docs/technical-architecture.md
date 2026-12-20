# Technical architecture

## 1. Summary

- **Hosting.** A static site built by Astro 7 and served by Cloudflare Workers static assets on the Free plan. It has no Worker script, no database and no server.
- **Games.** Each game is a workspace package that exports a small manifest and a `mount()` function. The portal lists games from their manifests and loads each game's code only on its play page.
- **Progress** stays in the browser's localStorage.
- **Delivery.** GitHub Actions lint, type-check, test and build every pull request, deploy a Workers Preview for it, and deploy to production after a merge to `main`.

```mermaid
flowchart LR
  subgraph Repo["GitHub: tanpk-games (pnpm workspace)"]
    P[apps/portal<br/>Astro 7, static]
    G1[games/english/vocabulary-challenge<br/>Svelte 5]
    G2[games/management/em-simulator<br/>Svelte 5]
    K[packages/platform<br/>types, storage, settings]
    G1 --> K
    G2 --> K
    P --> K
    P -- "manifest (build time)" --> G1
    P -- "manifest (build time)" --> G2
  end
  Repo -- "PR: lint, typecheck, test, build" --> CI[GitHub Actions]
  CI -- "wrangler preview" --> PV["pr-N preview URL<br/>*.workers.dev"]
  CI -- "merge to main: wrangler deploy" --> CF[Cloudflare Workers<br/>static assets]
  CF --> D[play.tanpk.id.vn]
  D --> B[Browser<br/>localStorage progress]
```

## 2. Technology decisions

| Decision | Choice | Alternatives considered | Why |
|---|---|---|---|
| Portal framework | **Astro 7, static output** | Next.js, SvelteKit, plain Vite | Ships no JavaScript by default. Islands only where a page needs a component framework (the play page, "Your shelf"). The hero teaser and the all-games filters are small plain scripts over pre-rendered HTML. Content-driven pages. First-class on Cloudflare, which now owns Astro. |
| UI for DOM games | **Svelte 5** | Preact, Solid, vanilla TS | Small runtime, scoped CSS, built-in transitions and tweened values for meters and cards, first-class Astro integration. Preact is the fallback if you prefer the React style. |
| Game engine | **Phaser 4 only where needed** | PixiJS, Kaplay, raw Canvas | Phaser is the most complete 2D engine (scenes, input, loader, audio, tweens, physics). It's overkill for text and choice games. See section 5. |
| Language | **TypeScript 6.0.3** (strict) | TypeScript 7.1 | `@astrojs/check` 0.9.12 accepts only TypeScript 5 or 6. Move to 7 when it does. |
| Package manager | **pnpm workspaces** | npm workspaces, Turborepo, Nx | Strict, fast, good for monorepos. Turborepo isn't needed with one deployable and a few packages. Add it when builds pass about a minute. |
| Tests | **Vitest** (unit), **Playwright** (smoke) | Jest, Cypress | Shares Vite config. Playwright covers mobile WebKit. |
| Lint and format | **ESLint 10 (flat config) + Prettier** | Biome | Mature Astro and Svelte plugins. Biome's Astro and Svelte support is still partial. |
| Hosting | **Cloudflare Workers static assets** | Cloudflare Pages, GitHub Pages | You asked for Workers. Cloudflare now points new projects there. Free, unlimited static requests, previews included. |
| Fonts | **Fontsource packages (self-hosted)** | Google Fonts CDN | No third-party requests (privacy, CSP). Vietnamese subsets. |
| Page transitions | **The browser's cross-document view transitions** (CSS `@view-transition`) | Astro `<ClientRouter />` | No client-side router and no JavaScript beyond naming the box being opened. `<ClientRouter />` doesn't work with Astro's CSP. Browsers without support navigate as usual. |
| Social images | **Rendered after the build in Playwright's Chromium** from card pages built with the site's own components | satori with resvg, astro-og-canvas | The images use the same fonts and tokens as the site, including Anybody's width axis, which satori can't use. Cost: the build needs Chromium (`pnpm exec playwright install chromium`). |
| Content | **TypeScript data files** checked against types and validated by zod in tests | YAML or JSON, ink, a CMS | Type errors at authoring time, no parser, no CMS. Revisit if non-developers write content. |
| Progress storage | **localStorage** behind a small versioned wrapper | IndexedDB | Progress data is small (well under 1 MB). Move to IndexedDB with `idb-keyval` only if a game needs large or binary data. |

## 3. Repository layout

```
tanpk-games/
├─ apps/
│  └─ portal/                         # @tanpk-games/portal: Astro 7, the only deployable
│     ├─ src/
│     │  ├─ pages/
│     │  │  ├─ index.astro                         # /
│     │  │  ├─ games/index.astro                   # /games/
│     │  │  ├─ games/[category]/index.astro        # /games/english/
│     │  │  ├─ games/[category]/[slug]/index.astro # /games/english/vocabulary-challenge/
│     │  │  ├─ games/[category]/[slug]/play.astro  # /games/english/vocabulary-challenge/play/
│     │  │  ├─ shelf.astro                         # /shelf/ (local progress)
│     │  │  ├─ about.astro, privacy.astro, 404.astro
│     │  ├─ components/        # Header, GameBox, CategoryTile, Difficulty, Playtime, …
│     │  ├─ layouts/           # PortalLayout, PlayLayout (no portal chrome)
│     │  ├─ styles/            # tokens.css, base.css
│     │  ├─ categories.ts      # the four categories: id, name, ink, shape, promise
│     │  └─ registry.ts        # the list of installed games
│     ├─ public/               # _headers, _redirects, robots.txt, favicons
│     └─ astro.config.mjs
├─ games/
│  ├─ english/vocabulary-challenge/   # @tanpk-games/vocabulary-challenge
│  │  ├─ src/
│  │  │  ├─ manifest.ts        # metadata only: no game code imported
│  │  │  ├─ game.ts            # export mount()
│  │  │  ├─ logic/             # pure TS: scheduler, scoring, round builder
│  │  │  ├─ ui/                # Svelte components
│  │  │  ├─ content/           # word packs
│  │  │  └─ art.ts             # box art: SVG markup as a string (see §4)
│  │  └─ test/
│  └─ management/em-simulator/        # @tanpk-games/em-simulator (same shape, plus teaser.ts:
│                                     #   the home page hero scene, content only)
├─ packages/
│  └─ platform/                # @tanpk-games/platform: only what at least two games need
│     └─ src/ (types.ts, storage.ts, settings.ts, rng.ts, shell.ts)
├─ e2e/                        # Playwright smoke tests
├─ docs/
├─ .github/workflows/          # ci.yml, preview.yml
├─ wrangler.jsonc
├─ pnpm-workspace.yaml, package.json, tsconfig.base.json
├─ eslint.config.js, .prettierrc
└─ .nvmrc                      # 24
```

**One shared package, not four.** The proposed `game-core`, `ui`, `progress` and `shared-types` would each hold a few dozen lines at the start. `packages/platform` starts with types, storage, settings, a seeded random generator and the game shell helpers. Split it only when a part grows big or has a different set of users. A shared Svelte UI kit waits until a third game needs the same component.

## 4. Game module contract

```ts
// packages/platform/src/types.ts
export type CategoryId = 'management' | 'puzzle' | 'english' | 'strategy';

export interface GameManifest {
  id: string;                 // permanent and unique, also the storage key: 'vocabulary-challenge'
  category: CategoryId;
  slug: string;               // URL segment, usually = id
  title: string;
  pitch: string;              // one sentence
  status: 'playable' | 'workshop';
  difficulty: { level: 1 | 2 | 3; label: string };          // label: "Adapts to you"
  playtime: { minutes: number; per: 'round' | 'session' | 'week' | 'grid' | 'meeting' };
  tech: 'dom' | 'canvas' | 'phaser';
  howToPlay: string[];        // up to 3 lines for the detail page
  learns?: string[];          // learning goals shown on the detail page
  releasedOn: string;         // ISO date, drives "New"
  featured?: boolean;
  art: string;                // SVG markup, inlined by the portal (rules below)
  storageVersion: number;
}

export interface GameContext {
  storage: GameStorage;       // namespaced to the game's id, versioned, safe if storage is unavailable
  settings: Readable<PlayerSettings>; // sound, reducedMotion, hintLanguage ('vi' | 'none')
  exit(): void;               // back to the game's detail page
  report(result: GameResult): void;   // updates the "Your shelf" summary: best, last played, completions
}

export interface GameHandle { pause(): void; resume(): void; destroy(): void; }
export type MountGame = (el: HTMLElement, ctx: GameContext) => GameHandle | Promise<GameHandle>;
```

```ts
// apps/portal/src/registry.ts: adding a game = one entry here
import vocabularyChallenge from '@tanpk-games/vocabulary-challenge/manifest';
import emSimulator from '@tanpk-games/em-simulator/manifest';

export const registry: readonly RegistryEntry[] = [
  { manifest: vocabularyChallenge },  // `load: () => import('…/game')` arrives in M3, when playable
  { manifest: emSimulator },
  // …
];
```

The order of `registry` is the shelf order: playable games first, then workshop games, each in
registry order.

**Box art.** `manifest.art` is SVG markup in a TypeScript string (`src/art.ts`), so the portal
can inline it: inlined, the art can use the colour tokens (`fill="var(--blue)"`) and the
multiply overprint (`class="overprint"`) under the CSP, with no extra request. The rules, which
`apps/portal/test/registry.test.ts` checks:

- `viewBox="0 0 800 250"`. Boxes crop it with `xMidYMid slice`, so keep the subject inside the
  middle 400 × 250, which every box size shows.
- No `style` attributes or `<script>`: the CSP blocks inline styles, and the portal trusts this
  markup. Colours come from `var(--…)` fills, overprint from `class="overprint"`.
- Under 4 KB.

How it runs:

- **Build time.** Astro pages import only `manifest.ts` from each game, so portal pages never pull in game code. `getStaticPaths()` creates the category, detail and play pages from `registry.ts`.
- **Play page.** `PlayLayout` renders the game's title card as static HTML, so first paint is instant. A small client script calls `load()`, which Vite splits into a chunk per game, then `mount(el, ctx)`.
  - When the tab is hidden, the shell calls `pause()`.
  - The shell's back and pause controls call into the handle.
  - On `pagehide`, games save their state.
- **Inside a game.** A Svelte game's `mount` calls Svelte's `mount()`. A Phaser game creates `new Phaser.Game({ parent: el, … })`, and `destroy()` calls `game.destroy(true)`.
- **Isolation.**
  - Games run on the same origin, without iframes. This is simpler and faster.
  - Styles stay scoped: Svelte scopes CSS, Phaser renders to a canvas, and `PlayLayout` loads only the reset and tokens.
  - If a future third-party or legacy game needs isolation, the same contract can be wrapped in an iframe.

### Routes

| URL | Page | Why |
|---|---|---|
| `/` | Home | |
| `/games/` | All games, filterable by category, difficulty and playtime | |
| `/games/{category}/` | Category page | |
| `/games/{category}/{slug}/` | Detail page: art, pitch, how to play, what you'll learn, your best, Play | Light, indexable, shareable. The social preview image lives here. |
| `/games/{category}/{slug}/play/` | Full-screen game, no portal chrome | Game code loads only here. Back returns to the detail page. Can be cached offline later. |
| `/shelf/` | Your local progress: last played, bests, continue, and (later) export and import | |

**Separate detail and play routes** keep the detail page fast and readable by search engines, and give the game the whole screen on a phone. Moving a game to another category changes its URL, so add an entry to `public/_redirects` when that happens.

### Storage

- Keys:
  - `tanpk-play:game:<id>` holds `{ v: <storageVersion>, data, updatedAt }`
  - `tanpk-play:shelf` holds the per-game summary
  - `tanpk-play:settings` holds player settings
- Each game provides `migrate(fromVersion, data)`. Unknown or corrupt data is backed up under a `:corrupt` key, then reset. It never crashes the game.
- Every write goes through `try/catch`, because private mode or a full quota can throw. On failure the game keeps working in memory and shows one notice: "Progress can't be saved in this browser."
- Later: export and import all `tanpk-play:*` keys as a JSON file, so players can move devices without accounts.

## 5. Choosing the technology for a game

| Game type | Use | Examples |
|---|---|---|
| Text, choices, cards, quizzes, forms | **DOM + Svelte**, CSS and Web Animations | Engineering Manager Simulator, Vocabulary Challenge, Meeting English |
| Grid or board puzzles with discrete moves | **DOM or SVG + Svelte**, with Canvas only for effects | Logic Challenge, Sequence Lab |
| Many moving objects, physics, particles, tile maps, a real-time loop | **Phaser 4** | An arcade typing game, a factory or server-room simulation with many agents |
| 3D | Out of scope | |

Use Phaser if the game needs a frame loop with more than a few dozen animated objects, physics, or a sprite and tile-map workflow. Otherwise use the DOM.

DOM games get accessibility, real text, Vietnamese typesetting and small bundles for free. Phaser games must still provide keyboard controls, a pause menu and DOM text for anything the player needs to read.

## 6. Performance budgets

| Item | Budget |
|---|---|
| Home page JavaScript | Under 30 KB gzipped (the hero teaser script and the shelf reader) |
| Home page LCP, mid-range phone on 4G | Under 2.0 s |
| Fonts | The Latin faces every page uses are preloaded: Anybody, and Be Vietnam Pro 400, 600 and 700, about 122 KB. Other subsets and weights load on demand. Total under 150 KB. |
| DOM game chunk | Under 120 KB gzipped, including Svelte |
| Phaser game first load | Measure Phaser 4 at the first such game. Load only on its play page, show a progress bar, and cache it under a long-lived hashed filename. |
| Box art | SVG under 4 KB each |
| Lighthouse (portal) | 95 or higher for performance, accessibility and best practices; 100 for SEO |

**How the budgets are checked** (each one runs in CI):

- **`pnpm budgets`** (`scripts/check-budgets.mjs`) measures the JavaScript each page loads, gzipped. That is inline scripts, plus external scripts and their static imports. It fails if the home page goes over 30 KB.
- **`pnpm lighthouse`** (`scripts/lighthouse.mjs`) runs mobile Lighthouse on the home page, all games and a detail page. It serves the build the way Cloudflare does. Each page runs three times, and the median must meet the minimums, because a single run can dip when the machine is busy.
- **Box art:** a unit test checks the size of each piece.
- **Layout shift:** an e2e test checks it.

Preloading the fonts matters. Without it, a font that arrives after the first paint re-wraps text and moves the game grid. Lighthouse measured that as a layout shift of 0.2 on /games/.

## 7. Cloudflare deployment

```jsonc
// wrangler.jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "tanpk-play",
  "compatibility_date": "2026-12-20",
  "assets": {
    "directory": "./apps/portal/dist",
    "not_found_handling": "404-page",
    "html_handling": "auto-trailing-slash"
  },
  "routes": [{ "pattern": "play.tanpk.id.vn", "custom_domain": true }],
  "workers_dev": true,           // keeps *.workers.dev for previews
  "previews": {}                 // required by `wrangler preview`; empty: no bindings
}
```

- **No `main` entry,** so there is no Worker script and every request is a free static asset request. Adding Worker code is an architecture change and needs a reason (see cost risks).
- **Custom domain.** `tanpk.id.vn` must be a zone in the same Cloudflare account. The first `wrangler deploy` creates the `play` DNS record and the certificate. HTTPS is automatic.
- **`public/_headers`:**
  ```
  /_astro/*
    Cache-Control: public, max-age=31536000, immutable
  /*
    X-Content-Type-Options: nosniff
    Referrer-Policy: strict-origin-when-cross-origin
    Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
    Cross-Origin-Opener-Policy: same-origin
    Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
  ```
  **Two policies, both enforced.** Astro (`security.csp`) adds a `<meta>` CSP whose `script-src` and `style-src` list hashes of its own inline code. The header allows `'unsafe-inline'`, and the meta tag narrows that to the hashed code. The header also sets the directives a `<meta>` can't, such as `frame-ancestors`. Any new script source must go in both: `scriptDirective.resources` in `astro.config.mjs`, and `_headers`. An e2e test checks the analytics host in both.
  **Cloudflare Web Analytics** uses automatic setup. Cloudflare injects `beacon.min.js` from `static.cloudflareinsights.com` into HTML on play.tanpk.id.vn, and the beacon reports to `/cdn-cgi/rum` on the same origin, which `connect-src 'self'` covers. Allow the host, not Cloudflare's suggested `…/beacon.min.js` path: the injected URL has a version path after it, and a CSP path without a trailing slash only matches exactly.
  If a speaking game ever needs the microphone, change `Permissions-Policy` then.
- **Environments:**

| Environment | Trigger | URL | Notes |
|---|---|---|---|
| Local | `pnpm dev` / `pnpm preview` | localhost | |
| PR preview | PR opened or updated (same-repo branches only) | `pr-<n>` Workers Preview on workers.dev | Public with `noindex` by default. Can be put behind Cloudflare Access (free for up to 50 users) if previews should be private. Deleted when the PR closes. |
| Production | Push to `main` after CI passes | play.tanpk.id.vn | GitHub Environment `production`. One deploy at a time (concurrency group). Rollback with `wrangler rollback`. |

The app has no runtime secrets. The only secrets are CI's: `CLOUDFLARE_API_TOKEN` (scoped to Workers Scripts: Edit, plus Workers Routes and DNS edit on the `tanpk.id.vn` zone for the custom domain) and `CLOUDFLARE_ACCOUNT_ID`.

## 8. CI/CD

```yaml
# .github/workflows/ci.yml (outline)
on:
  pull_request:
  push: { branches: [main] }
concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }
jobs:
  verify:
    steps: checkout → pnpm/action-setup → setup-node 24 (pnpm cache)
           → pnpm install --frozen-lockfile
           → pnpm lint            # eslint + prettier --check
           → pnpm typecheck       # astro check, svelte-check, tsc -b
           → pnpm test            # vitest run --coverage
           → playwright install   # chromium + webkit; the build needs chromium for social images
           → pnpm build           # astro build, then social images
           → pnpm budgets         # JavaScript per page; the home page under 30 KB
           → pnpm e2e             # playwright: chromium + mobile webkit against astro preview
           → pnpm lighthouse      # mobile, median of 3 runs per page; reports uploaded
           → upload dist artifact
  deploy:
    if: github.ref == 'refs/heads/main'
    needs: verify
    environment: production
    concurrency: { group: production, cancel-in-progress: false }
    steps: download dist → pnpm exec wrangler deploy → curl -fsS https://play.tanpk.id.vn/ (smoke check)
```

```yaml
# .github/workflows/preview.yml (outline, from Cloudflare's documented pattern)
on:
  pull_request: { types: [opened, synchronize, reopened, closed] }
permissions: { contents: read, pull-requests: write }
jobs:
  preview:
    if: github.event.action != 'closed' && github.event.pull_request.head.repo.full_name == github.repository
    steps: install → playwright install chromium → build → npx wrangler preview --name "pr-${{ github.event.pull_request.number }}" --json
           → jq -er '.preview.urls[0]' → gh pr comment --edit-last --create-if-none --body "Preview: <url>"
  cleanup:
    if: github.event.action == 'closed'
    steps: npx wrangler preview delete --name "pr-${{ github.event.pull_request.number }}" --skip-confirmation
```

- **Branch protection on `main`:** require a PR, require `verify` to pass, squash merge, no force pushes.
- **Branches:** `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- **Dependency updates:** Renovate or Dependabot, weekly, grouped. Astro, Svelte and Wrangler updates each go through a preview.
- **Never connect the repository to Workers Builds,** or every merge would deploy twice.

## 9. Cost and limits (Cloudflare Free)

| Risk | Likelihood | Effect | Mitigation |
|---|---|---|---|
| Adding Worker code (an API route, `run_worker_first`) | Medium, as features grow | Those requests count toward 100,000 a day. Above that, they fail with 429 or error 1027. The Free plan doesn't bill, it refuses. | Keep the site fully static. Any server need gets its own decision record and budget. The Workers Paid plan ($5 a month) is the fallback. |
| A file over 25 MiB (long audio, video) | Low | Deploy fails | Compress audio (Opus or AAC, mono, 64 kbps). Put large media on R2 (10 GB free) if ever needed. |
| More than 20,000 files in one version | Very low | Deploy fails | One hashed chunk per game, sprite atlases for Phaser games |
| Public PR previews | Medium | Unfinished work is visible to anyone with the URL | `noindex` by default. Put them behind Cloudflare Access if it matters. |
| GitHub Actions minutes (private repo) | Medium | 2,000 free minutes a month. A full CI run is about 4 to 6 minutes. | Make the repo public (unlimited minutes), or cache Playwright browsers and skip e2e on docs-only PRs |
| Web Analytics | n/a | Free, no cookies | On since 2026-12-20 (automatic setup) |
| Domain renewal | Certain | The only fixed cost | |

Nothing on this stack bills automatically while the account stays on Free. The real risk is a feature quietly needing Worker code, and the rule above covers it.

## 10. Security and privacy

- **No personal data collected.** No cookies and no third-party fonts. The one third-party script is the Cloudflare Web Analytics beacon, which Cloudflare injects. It reports page-load timing and visit counts to our own origin. Cloudflare says it "does not collect or use your visitors' personal data" and "does not track individual end users". Games send nothing off the device. The Privacy page (M6) says all this in plain words.
- **Strict CSP and security headers** (section 7).
- **Dependencies pinned** by the lockfile, `pnpm audit` in CI (warning only), and Renovate for updates.
- **CI secrets** are available only to the production environment and to same-repo PRs.
