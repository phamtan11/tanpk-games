// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import socialImages from './integrations/social-images.mjs';

export default defineConfig({
  site: 'https://play.tanpk.id.vn',
  // Matches Cloudflare's "auto-trailing-slash" html_handling in wrangler.jsonc.
  trailingSlash: 'always',
  build: { format: 'directory' },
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
