import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Unit tests see the production build. See apps/portal/astro.config.mjs.
  define: { __TANPK_E2E__: 'false', __TANPK_WORKSHOP__: 'false' },
  test: {
    include: [
      'packages/*/test/**/*.test.ts',
      'games/*/*/test/**/*.test.ts',
      'apps/*/test/**/*.test.ts',
    ],
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**', 'games/*/*/src/**', 'apps/portal/src/lib/**'],
      // The platform is shared by every game, and a game's logic decides its rules: keep both
      // fully tested. UI is covered by e2e tests instead.
      thresholds: {
        'packages/platform/src/**': { lines: 90, functions: 90, branches: 90, statements: 90 },
        'games/*/*/src/logic/**': { lines: 90, functions: 90, branches: 90, statements: 90 },
      },
    },
  },
});
