// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

export default defineConfig({
  site: 'https://play.tanpk.id.vn',
  // Matches Cloudflare's "auto-trailing-slash" html_handling in wrangler.jsonc.
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [svelte()],
  // Astro adds a CSP <meta> with hashes for its own scripts and styles.
  // The other directives are sent as a header from public/_headers.
  // Consequence: no inline style="" attributes in portal markup.
  security: { csp: true },
});
