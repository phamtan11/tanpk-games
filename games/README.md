# Games

Each game is a workspace package at `games/<category>/<game-id>/`, where category is one of
`management`, `puzzle`, `english` or `strategy`.

A game exports a `manifest` (metadata only) and a `mount()` function, as described in
[docs/technical-architecture.md](../docs/technical-architecture.md#4-game-module-contract).
Adding a game to the portal is one entry in `apps/portal/src/registry.ts`.

The first game, Vocabulary Challenge, arrives in milestone M4.
