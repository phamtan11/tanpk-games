/**
 * The two builds the e2e tests run against (playwright.config.ts starts both):
 * - production: `pnpm build`, apps/portal/dist, exactly what is deployed.
 * - fixture: `pnpm build:e2e`, apps/portal/dist-e2e, the same site plus the fixture game.
 */
export const PRODUCTION_PORT = 4321;
export const FIXTURE_PORT = 4322;
export const FIXTURE_URL = `http://localhost:${FIXTURE_PORT}`;

/** The fixture game's pages, in the e2e build only. */
export const FIXTURE_DETAIL = '/games/puzzle/fixture-game/';
export const FIXTURE_PLAY = '/games/puzzle/fixture-game/play/';
