/** True only in the e2e build (TANPK_E2E=1), which adds the fixture game. See astro.config.mjs. */
declare const __TANPK_E2E__: boolean;
/**
 * True in the owner's own build (TANPK_PRIVATE=1) and in the e2e build, never on the live site or
 * a pull request preview: the private games in registry.ts get their pages. See astro.config.mjs.
 */
declare const __TANPK_PRIVATE__: boolean;
