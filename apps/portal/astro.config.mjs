// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import socialImages from './integrations/social-images.mjs';

// The e2e build (`pnpm build:e2e`, TANPK_E2E=1) adds a test fixture game and is written to
// dist-e2e, which is never deployed. In the production build __TANPK_E2E__ is false, so the
// bundler drops the fixture: `pnpm budgets` checks that dist doesn't mention it.
const e2e = process.env.TANPK_E2E === '1';
// The owner's own build (`pnpm play:private`, TANPK_PRIVATE=1) is written to dist-private and is
// never deployed. It and the e2e build include the private games in registry.ts. The live site
// and pull request previews never do, and their builds don't contain those games' code.
const own = process.env.TANPK_PRIVATE === '1';
const withPrivate = e2e || own;
// Pull request previews (.github/workflows/preview.yml) build with TANPK_PREVIEW=1. They, the e2e
// build and the owner's build give play pages to games marked `tryout: 'previews'` in
// registry.ts. The live site never does, and its build doesn't contain those games' code.
const preview = e2e || own || process.env.TANPK_PREVIEW === '1';

export default defineConfig({
  site: 'https://play.tanpk.id.vn',
  // Matches Cloudflare's "auto-trailing-slash" html_handling in wrangler.jsonc.
  trailingSlash: 'always',
  build: { format: 'directory' },
  outDir: e2e ? './dist-e2e' : own ? './dist-private' : './dist',
  vite: {
    define: {
      __TANPK_E2E__: JSON.stringify(e2e),
      __TANPK_PRIVATE__: JSON.stringify(withPrivate),
      __TANPK_PREVIEW__: JSON.stringify(preview),
    },
    // Vite inlines small files as data: URLs, which the CSP's font-src 'self' blocks: Chakra
    // Petch's Vietnamese subset is under the 4 KB limit. Fonts stay files. `pnpm budgets` checks.
    // So do the 3D game's models and sounds, which are fetched: connect-src is 'self' too.
    build: {
      assetsInlineLimit: (file) => (/\.(woff2?|glb|webp|m4a)$/.test(file) ? false : undefined),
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
