/** True only in the e2e build (TANPK_E2E=1), which adds the fixture game. See astro.config.mjs. */
declare const __TANPK_E2E__: boolean;
/**
 * True in the owner's own build (TANPK_PRIVATE=1) and in the e2e build, never on the live site or
 * a pull request preview: the private games in registry.ts get their pages. See astro.config.mjs.
 */
declare const __TANPK_PRIVATE__: boolean;
/**
 * True on pull request previews (TANPK_PREVIEW=1), in the e2e build and in the owner's own build,
 * never on the live site: games marked `tryout: 'previews'` get their play pages. See
 * astro.config.mjs.
 */
declare const __TANPK_PREVIEW__: boolean;
