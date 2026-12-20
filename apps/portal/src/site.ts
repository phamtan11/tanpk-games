/** Site-wide facts used in more than one place. */
export const SITE_NAME = 'TANPK Play';
export const SOURCE_URL = 'https://github.com/phamtan11/tanpk-games';

/** Social images: 1200 × 630 PNGs rendered after the build (integrations/social-images.mjs). */
export const SOCIAL_IMAGE = { width: 1200, height: 630 } as const;
/** `id` is a game id, or 'site' for every page that isn't a game's detail page. */
export const socialImagePath = (id: string) => `/social/${id}.png`;
