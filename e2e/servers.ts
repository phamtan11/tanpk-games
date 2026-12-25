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

/** Vocabulary Challenge is in the workshop, as a tryout: it has a play page. */
export const VOCAB_DETAIL = '/games/english/vocabulary-challenge/';
export const VOCAB_PLAY = '/games/english/vocabulary-challenge/play/';

/** Engineering Manager Simulator is in the workshop, as a tryout too. */
export const SIM_DETAIL = '/games/management/engineering-manager-simulator/';
export const SIM_PLAY = '/games/management/engineering-manager-simulator/play/';

/** Logic Challenge is in the workshop, as a tryout too. */
export const LOGIC_DETAIL = '/games/puzzle/logic-challenge/';
export const LOGIC_PLAY = '/games/puzzle/logic-challenge/play/';

/** Kingdom Advisor is in the workshop, as a tryout too. */
export const KINGDOM_DETAIL = '/games/strategy/kingdom-advisor/';
export const KINGDOM_PLAY = '/games/strategy/kingdom-advisor/play/';

/**
 * Poker is a private game: its pages are in the e2e build and the owner's own build, never in the
 * production one (apps/portal/src/registry.ts, privateGames).
 */
export const POKER_DETAIL = '/games/strategy/poker/';
export const POKER_PLAY = '/games/strategy/poker/play/';

/**
 * Inner Journey is in the workshop, and can be played on previews only (registry.ts, `tryout:
 * 'previews'`): the production build has its detail page, and the e2e build its play page too.
 */
export const INNER_DETAIL = '/games/mindfulness/inner-journey/';
export const INNER_PLAY = '/games/mindfulness/inner-journey/play/';
