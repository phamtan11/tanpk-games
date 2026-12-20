# Research and toolkit

Step 1 of the planning workflow: which skills, references and technologies TANPK Play should use, and why. Checked on 2026-12-20.

## 1. Claude Code skills and plugins

I looked at the skills installed on this machine, the official Anthropic plugin marketplace (`claude-plugins-official`) and the plugin directory cache (about 6,000 listings).

| Skill or plugin | Source | What it does | Trust | Recommendation |
|---|---|---|---|---|
| `frontend-design` | Anthropic, official marketplace, reviewed by Anthropic | Art direction, typography, layout and self-critique for distinctive UI. Lists the visual clichés of generated design so they can be avoided. | High | **Install** before building the portal (`/plugin install frontend-design@claude-plugins-official`). I already applied its guidance to the visual concepts. |
| `playwright` | Microsoft, official marketplace (partner review) | Drives a real browser: screenshots, clicks, mobile viewports. | High | **Install** at milestone M2 to screenshot pages and check layouts on phone sizes. The project's own Playwright tests are separate and need no plugin. |
| `context7` | Upstash, official marketplace (partner review) | Pulls current, version-specific docs (Astro 7, Phaser 4, Svelte 5, Wrangler) into context. | Medium-high. Sends library names to an external service. | **Optional.** Useful because Astro 7 and Phaser 4 changed recently. Skip it if you'd rather not use an external docs service. |
| `Cloudflare` (cloudflare/skills) | Cloudflare, partner review | Workers and Wrangler guidance, plus the Cloudflare MCP server. | High | **Reference only, for now.** The deployment is small enough to run from the docs. Install it if Workers features beyond static assets come in later. |
| `playground` | Anthropic, official | Single-file HTML explorers for design decisions. | High | Not needed. The design canvas covers this. |
| `GameGene` | Third party, no review | Game design advice backed by precedents from shipped games, served through its own MCP server. | Unknown | **Do not install.** Unreviewed, and it sends design questions to an external server. The books below cover the same ground. |
| `Game Trend Skills` | Third party, no review | Mobile game market trends and KPI tracking. | Unknown | **Do not install.** It targets commercial mobile games, not this product. |
| `animation-studio` | Third party, no review | Renders animated MP4 films. | Unknown | Not relevant. |
| `phaser` (davekruse) | Third party, no review | A "phased iteration" workflow, despite the name. Nothing to do with the Phaser engine. | n/a | Not relevant. |

No reviewed skill exists for game design or for Phaser. The plan relies on the books and official docs in sections 2 and 3 instead of unreviewed skills.

The design canvas (Claude artifact "TANPK Play visual concepts") is where the visual exploration lives. It is private to you until you share it.

## 2. Game design references

These are the sources the game design guidelines draw on.

| Topic | Reference | Why it's used |
|---|---|---|
| Whole-craft design lenses | Jesse Schell, *The Art of Game Design: A Book of Lenses* | Checklists ("lenses") for reviewing each game concept. |
| Fun as learning | Raph Koster, *A Theory of Fun for Game Design* | Games are fun while the player is still learning the pattern, which fits an educational platform. |
| Process and playtesting | Tracy Fullerton, *Game Design Workshop* | Prototype-first, playtest-driven process. |
| Game feel and feedback | Steve Swink, *Game Feel* | Input response, "juice" and polish. |
| Player UX | Celia Hodent, *The Gamer's Brain* | Perception, attention, memory and onboarding for game UI. |
| Flow and difficulty | Mihaly Csikszentmihalyi, *Flow* | The challenge–skill balance behind difficulty curves. |
| Learning through games | James Paul Gee, *What Video Games Have to Teach Us About Learning and Literacy* | Learning principles that games already use well. |
| Memory science | Brown, Roediger and McDaniel, *Make It Stick* | Retrieval practice, spacing and interleaving for the English games. |
| Accessibility | Game Accessibility Guidelines (gameaccessibilityguidelines.com), WCAG 2.2 | Concrete basic, intermediate and advanced checklists. |
| Management content | Camille Fournier, *The Manager's Path*; Andy Grove, *High Output Management*; Kim Scott, *Radical Candor*; Will Larson, *An Elegant Puzzle*; the SBI feedback model (Center for Creative Leadership); the GROW coaching model; Situational Leadership | Grounds the Engineering Manager Simulator scenarios and coaching notes in recognised practice. |
| Vocabulary | Paul Nation's vocabulary research; the New General Service List and New Academic Word List (CC BY-SA, so attribution is required); CEFR levels | Word selection and difficulty bands. Avoid copyrighted lists such as the Oxford 3000 as a content source. |
| Narrative scripting (optional) | inkle's ink language and `inkjs` 2.4 | Proven for branching narrative games. Considered for the Engineering Manager Simulator and deferred. See technical-architecture.md. |

## 3. Technology research

Versions are from the npm registry on 2026-12-20.

| Technology | Current | Finding | Use in TANPK Play |
|---|---|---|---|
| Astro | 7.5.2 (7.0 released June 2026) | Static output by default. Cloudflare acquired the Astro company in January 2026. Static sites need no adapter on Cloudflare. | Portal framework, static output |
| Vite | 8.4 | Astro's bundler. Per-game code splitting via dynamic `import()`. | Through Astro |
| TypeScript | 7.1.2 latest, **6.0.3 pinned** | `@astrojs/check` 0.9.12 accepts only TypeScript `^5 \|\| ^6`. TypeScript 7 (the native compiler) would break `astro check`. | Pin 6.0.3, revisit when `@astrojs/check` supports 7 |
| Svelte | 5.62, `@astrojs/svelte` 9.1 | Small runtime, scoped CSS, built-in transitions and tweened values: good for UI-driven games. | DOM-based games (both first games) |
| Phaser | 4.3.0 (4.0.0 released April 2026, 4.3.0 on 2026-12-10) | WebGL/Canvas 2D engine with scenes, input, tweens, audio, loader and arcade physics. Heavy for a quiz or text game. | Only for real-time or sprite-heavy games (see the decision table in technical-architecture.md) |
| Vitest | 5.1 | Fast unit tests that share Vite's config. | Unit tests |
| Playwright | 1.66 | Cross-browser end-to-end testing, including mobile WebKit emulation. | Smoke tests in CI |
| ESLint, Prettier | 10.17, 3.10 | Mature plugins for Astro (`eslint-plugin-astro`) and Svelte (`eslint-plugin-svelte`). | Lint and format |
| pnpm | 12.30 | Workspaces with strict dependency isolation. Astro supports it. | Monorepo package manager |
| Wrangler | 4.176 | Deploys Workers static assets. Workers Previews need 4.135 or later. | Deploy and PR previews |
| Fontsource | `@fontsource-variable/anybody`, `@fontsource/be-vietnam-pro` 5.3 | Self-hosted Google Fonts with Vietnamese subsets. | Fonts, with no third-party requests |
| Node | 24 LTS locally (24.24) | Astro 7 requires Node 22.23.4 or later. | CI on Node 24 |

### Cloudflare Workers Free: facts that shape the plan

From the Cloudflare developer docs (Workers limits, static assets billing, Workers Previews, Workers Builds limits):

- **Requests to static assets are free and unlimited.** Only requests that run Worker code count toward the Free plan's 100,000 requests a day. A site with only static assets and no `main` script never touches that limit.
- `run_worker_first` routes always run the Worker. On the Free plan, once over the daily limit, those requests get a 429 error instead of the asset. **Avoid Worker code unless a feature truly needs it.**
- Limits per deployed version: 25 MiB per file and 20,000 files on Free.
- There is no extra charge for storing assets.
- **Workers Previews** (Sept 2026) work on the Free plan: up to 100 previews per Worker and 100 deployments per preview, with the oldest removed automatically. Preview URLs are public by default and send `X-Robots-Tag: noindex` on workers.dev. Cloudflare Access can restrict them.
- The recommended GitHub Actions pattern is `wrangler preview --name pr-<number> --json`, a PR comment with the URL, and `wrangler preview delete` when the PR closes. Repository secrets are not available to PRs from forks.
- Workers Builds (Cloudflare's own CI) on Free: 3,000 build minutes a month and 1 concurrent build. **Not used**, because you asked for GitHub Actions. Don't connect the repo to both, or every merge deploys twice.

### When to use what for a game

Phaser is not the default. The first two games are text and decision games, where the DOM is better on every count: accessible text, Vietnamese typography, screen readers, small bundles and native input. Phaser earns its place in games with many moving objects, physics, particles or tile maps. The rule is in technical-architecture.md, section 5.

## 4. Recommended toolkit

| Area | Choice |
|---|---|
| Design guidance | `frontend-design` skill (install) and the visual design system in this folder |
| Visual checks | `playwright` plugin (install at M2) |
| Up-to-date docs | `context7` (optional) or the official docs: docs.astro.build, docs.phaser.io, svelte.dev, developers.cloudflare.com |
| Game design | Schell, Koster, Swink, Hodent, Fullerton (reference, no install) |
| Learning design | *Make It Stick*, Paul Nation (reference) |
| Stack | pnpm workspaces, Astro 7 static, Svelte 5 for DOM games, Phaser 4 when needed, TypeScript 6.0, Vitest, Playwright, ESLint and Prettier |
| Hosting | Cloudflare Workers static assets (Free), GitHub Actions, Wrangler, Workers Previews |

## Sources

- Phaser releases: [phaser.io download](https://www.phaser.io/download/phaser4), [v4.0.0 changelog](https://raw.githubusercontent.com/phaserjs/phaser/HEAD/changelog/v4/4.0/CHANGELOG-v4.0.0.md), [Phaser 4.1.0 release](https://editor.phaser.io/news/2026/04/phaser-4-1-0-salusa-release), [4.3.0 on npm](https://newreleases.io/project/npm/phaser/release/4.3.0)
- Cloudflare: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Static assets billing and limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations), [Workers Previews](https://developers.cloudflare.com/workers/previews/), [Preview examples](https://developers.cloudflare.com/workers/previews/examples/), [Worker Previews changelog, 2026-09-22](https://developers.cloudflare.com/changelog/post/2026-09-22-worker-previews/), [Workers Builds limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/)
- Astro: [Astro on Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/), [Deploy Astro to Cloudflare](https://docs.astro.build/en/guides/deploy/cloudflare), [Astro joins Cloudflare](https://blog.cloudflare.com/astro-joins-cloudflare/)
- Fonts: Google Fonts family metadata (Vietnamese subset check for every font considered)
