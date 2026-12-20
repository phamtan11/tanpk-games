# Games

Each game is a workspace package at `games/<category>/<game-id>/`, where category is one of
`management`, `puzzle`, `english` or `strategy`.

A game exports a `manifest` (metadata only, from `src/manifest.ts`) and, once playable, a
`mount()` function, as described in
[docs/technical-architecture.md](../docs/technical-architecture.md#4-game-module-contract).
Adding a game to the portal is one entry in `apps/portal/src/registry.ts`.

Box art lives in `src/art.ts`: SVG markup with `viewBox="0 0 800 250"`, the subject inside the
middle 400 px, colours from `var(--…)`, no `style` attributes, under 4 KB. The portal's tests
check these rules.

All five games are in the workshop: they have manifests and art, so they show on the shelf,
but no game code yet. The first playable game, Vocabulary Challenge, arrives in milestone M4.
