// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import socialImages from './integrations/social-images.mjs';

// The e2e build (`pnpm build:e2e`, TANPK_E2E=1) adds a test fixture game and is written to
// dist-e2e, which is never deployed. In the production build __TANPK_E2E__ is false, so the
// bundler drops the fixture: `pnpm budgets` checks that dist doesn't mention it.
const e2e = process.env.TANPK_E2E === '1';
// Workshop builds (TANPK_WORKSHOP=1: pull request previews, and the e2e build) also give a play
// page to workshop games marked `tryout` in src/registry.ts, so they can be played before release.
const workshop = e2e || process.env.TANPK_WORKSHOP === '1';

export default defineConfig({
  site: 'https://play.tanpk.id.vn',
  // Matches Cloudflare's "auto-trailing-slash" html_handling in wrangler.jsonc.
  trailingSlash: 'always',
  build: { format: 'directory' },
  outDir: e2e ? './dist-e2e' : './dist',
  vite: {
    define: {
      __TANPK_E2E__: JSON.stringify(e2e),
      __TANPK_WORKSHOP__: JSON.stringify(workshop),
    },
  },
  // socialImages renders /social/<id>.png after the build, with Playwright's Chromium.
  integrations: [svelte(), socialImages()],
  // Astro adds a CSP <meta> with hashes for its own scripts and styles.
  // The other directives are sent as a header from public/_headers.
  // Consequence: no inline style="" attributes in portal markup.
  // static.cloudflareinsights.com serves the Cloudflare Web Analytics beacon, which Cloudflare
  // injects on play.tanpk.id.vn. Allow it here and in public/_headers: both policies apply.
  security: {
    csp: {
      scriptDirective: { resources: ["'self'", 'https://static.cloudflareinsights.com'] },
    },
  },
});
