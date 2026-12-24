/** True only in the e2e build (TANPK_E2E=1), which adds the fixture game. See astro.config.mjs. */
declare const __TANPK_E2E__: boolean;
/**
 * True in pull request previews (TANPK_PREVIEW=1) and in the e2e build, never on the live site:
 * games marked `tryout: 'previews'` get play pages. See astro.config.mjs.
 */
declare const __TANPK_PREVIEW__: boolean;
