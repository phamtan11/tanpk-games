# Inner Journey: asset requirements

What the chapter needs, how big it may be, and where it's planned to come from. What we actually have is in [asset-manifest.md](asset-manifest.md).

**Rules**

- **CC0 only** (TD-09). Every file in the repo is public.
- **Our palette, not theirs.** Shapes come from asset packs, colours and materials from us.
- **Nothing is claimed before it's checked.** An asset goes into the game only when its manifest row has a source, a licence text and a size.
- A stand-in used during development is marked as one in the manifest. None may be left at gate 2.
- Budgets are for the optimised file as downloaded by the player, not the original.

## Characters

| Id | Asset | Needs | Budget | Source | Milestone |
|---|---|---|---|---|---|
| CH-01 | The Wanderer | One rigged humanoid with a hood, about 4,000 triangles, no weapons, a palette texture of our own. The face stays in shadow, and the proportions are a little taller than the original. | 400 KB with animations | KayKit Adventurers, `Rogue_Hooded` | IJ1 |
| CH-02 | Animations | Idle, walk, hurry. Sitting down, sitting and getting up are posed in code (TD-24), and a thing that's picked up comes to the camera by itself. | In CH-01 | The same file | IJ1, IJ3 |
| CH-03 | The cloak | A long cloak down to the ankles, about 600 triangles: cloth that hangs, swings and gets wet | Made in code | Our own, replacing the pack's short cape | IJ1 |
| CH-04 | The lantern | A round paper lantern on a short stick, six levels of glow | Made in code | Our own | IJ1 |
| CH-05 | The Guide | A point of light with a halo and a trail of sparks | Made in code | Our own | IJ2 |

## Places

| Id | Asset | Needs | Budget | Source | Milestone |
|---|---|---|---|---|---|
| EN-01 | Islands | Tops from the terrain function, rocky undersides that taper into the clouds | Made in code | Our own | IJ1 (shore), IJ2 |
| EN-02 | River, lagoon, small falls | Flow, foam, depth, sky on the surface | Made in code | Our own shaders | IJ1 |
| EN-03 | The great waterfall | Three curtains, spray, a pool | Made in code | Our own shaders | IJ1 (far view), IJ2 |
| EN-04 | Trees | Three leafy kinds, one pine, one bare tree for the shore. Two levels of detail. | 600 KB | Quaternius Stylized Nature MegaKit (CommonTree, TwistedTree, Pine, DeadTree) | IJ1, IJ2 |
| EN-05 | Rocks, pebbles, path stones | Three rocks, a handful of pebbles, stones for the path | 200 KB | The same kit (Rock_Medium, Pebble, RockPath) | IJ1 |
| EN-06 | Grass, ferns, flowers, bushes | Grass blades in code; ferns, clover, two flowers and a bush from the kit | 200 KB | Our own, and the same kit | IJ1 |
| EN-07 | Sky, sun, clouds below, islands far away | A gradient that follows the time of day, soft cloud layers | Made in code | Our own | IJ1 |
| EN-08 | Mist, light shafts, dust, fireflies, falling leaves | Instanced points and planes | Made in code | Our own | IJ1, IJ2 |

## Things

| Id | Asset | Needs | Budget | Source | Milestone |
|---|---|---|---|---|---|
| PR-01 | Five Memory Fragments | Paper boat, letter, key, watch, cup: small, readable shapes | Made in code | Our own: simple shapes, bevelled and tinted, never left as raw primitives | IJ2 |
| PR-02 | Silent Stones | Three standing stones with carved symbols that glow | Made in code | Our own | IJ2 |
| PR-03 | Crystals and the spring of light | Three crystals on stands, the beam | Made in code | Our own | IJ2 |
| PR-04 | The ways, the arch, the jetty, the flat stones to sit on | Stepping stones in the air, old stairs, planks of light, a stone arch with vines | Made in code | Our own, in the same stone as the kit's rocks | IJ2 |
| PR-05 | Swing, chair, ribbons, driftwood | Set dressing for the path and the shore | Made in code | Our own. The driftwood is the kit's dead tree. | IJ1 (driftwood), IJ2 |
| PR-06 | The leaf | One large leaf the player can recognise all the way down the river | Made in code | Our own | IJ3 |
| PR-07 | The light of River Breathing | A soft ball of light over the water, and its path on the river | Made in code | Our own | IJ3 |

## Sound

| Id | Asset | Needs | Budget | Source | Milestone |
|---|---|---|---|---|---|
| AU-01 | River, close | 30 to 60 s, no voices or traffic | 400 KB | "Park ambiences" by Thimras (river) | IJ1 |
| AU-02 | Wind in leaves | Louder in the gusts that lay the grass over | Made in code | Our own. The recordings found had engines in them. | IJ1 |
| AU-03 | Birds | 60 s, sparse | 500 KB | "Countryside" by Joseph Sardin, BigSoundBank | IJ1 |
| AU-04 | Waterfall | Heard from about 14 m, and from the side it's on | Made in code | Our own: filtered noise, louder for the great falls than for the small ones | IJ2 |
| AU-05 | Footsteps on grass, sand, earth, and in water; stone and wood with the bridges | Four soft variations each | Made in code | Our own | IJ1, IJ2 |
| AU-06 | Music, stone notes, crystals, breathing tones, interface | One scale for everything | Made in code | Our own | IJ1 to IJ4 |

## Fonts

| Id | Font | Use | Source |
|---|---|---|---|
| FO-01 | Philosopher 400 and 700 | Titles, the Guide's lines | `@fontsource/philosopher`, OFL-1.1, has a Vietnamese subset (checked 2026-12-25) |
| FO-02 | Be Vietnam Pro | Everything else | Already in the portal |

## Images

| Id | Image | Needs | Budget | Source | Milestone |
|---|---|---|---|---|---|
| IM-01 | The title's still | The river at 1600 × 900 and a portrait crop, WebP | 150 KB and 80 KB | Rendered from the game by a script | IJ1 |
| IM-02 | Palette | Every colour of the world. It became a list in the code (`world/palette.ts`), so there's no texture. | None | Our own | IJ1 |
| IM-03 | Box art | The portal's SVG style: a drop, a river, a small lantern. Under 4 KB. | 4 KB | Our own | IJ0 |

**Total:** 2.0 MB. IJ2 and IJ3 added no files: everything new is made in code. About 4 MB is the most planned for the chapter, under the budgets of 5 MB for the first scene and 15 MB for the chapter.
