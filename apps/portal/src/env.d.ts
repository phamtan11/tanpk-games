/** True only in the e2e build (TANPK_E2E=1), which adds the fixture game. See astro.config.mjs. */
declare const __TANPK_E2E__: boolean;
/**
 * True in workshop builds (TANPK_WORKSHOP=1, and the e2e build): pull request previews, where
 * workshop games marked `tryout` get a play page. False in production. See astro.config.mjs.
 */
declare const __TANPK_WORKSHOP__: boolean;
