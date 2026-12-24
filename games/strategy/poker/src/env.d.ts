// Stylesheets imported for their side effects: the bundler adds them to the game's CSS.
declare module '*.css';

/** True only in the e2e build (apps/portal/astro.config.mjs): it lets tests fix the deal. */
declare const __TANPK_E2E__: boolean;
