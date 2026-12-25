// Stylesheets imported for their side effects: the bundler adds them to the game's CSS.
declare module '*.css';
// Files the game asks for by their address: models, pictures, sounds.
declare module '*?url' {
  const url: string;
  export default url;
}
/** True in the e2e build only (apps/portal/astro.config.mjs). */
declare const __TANPK_E2E__: boolean;
/** True in the builds of pull requests, and in the e2e build: never on the live site. */
declare const __TANPK_PREVIEW__: boolean;
