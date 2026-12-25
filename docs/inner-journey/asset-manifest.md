# Inner Journey: asset manifest

Every file made by someone else that the game uses, with where it came from and what its licence says. Needs and budgets are in [asset-requirements.md](asset-requirements.md).

**A row is complete when** it has the source's address, the date, the SHA-256 of the original, the licence text found **inside the download**, the optimised file with its size, and the row's status is "in the game". `scripts/assets.mjs` refuses to build a file whose original doesn't match its hash here.

**Statuses:** planned → checked (downloaded, licence read, contents verified) → in the game.

Originals aren't in the repo: they're large, and the source and hash are enough to fetch them again. With all four in one folder, `node scripts/assets.mjs <folder>`, in the game's own folder, makes every file below that isn't our own picture.

## Checked

### KayKit : Adventurers Character Pack (1.0), by Kay Lousberg

| | |
|---|---|
| For | CH-01, CH-02 |
| Source | https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0, commit `672074b73ba276876a19e8816ecdc5241817ab47` (the maker's own GitHub organisation) |
| Date | 2026-12-25 |
| File | `addons/kaykit_character_pack_adventures/Characters/gltf/Rogue_Hooded.glb`, 3.6 MB |
| SHA-256 | `93e6e25213009952276d9cf34f5d96a243767334c66f280db0433ddfabb91545` |
| Contents | A hooded figure in six skinned parts (3,921 triangles, 41 joints), a separate cape and five weapons, one 1024 px gradient texture, and 76 animations |
| What we use | The body, in one mesh of 3,368 triangles, with longer legs, a smaller head and colours of our own (`scripts/wanderer.mjs`). The clips `Idle`, `Walking_A` and `Running_A`. The walk's arms and body are from the clip, its legs are ours. The three `Sit_Floor` clips aren't used: they lean back on their hands, so sitting is posed in code (TD-24). Picking something up has no clip: the thing itself comes up to the camera. |
| What we don't | The weapons, the cape, the texture and every other clip |
| Status | In the game: `assets/wanderer.glb` |

> License: (Creative Commons Zero, CC0)
> http://creativecommons.org/publicdomain/zero/1.0/
> This content is free to use in personal, educational and commercial projects.
> Support me by using a brand resource provided in this pack or by crediting Kay Lousberg, www.kaylousberg.com (this is not mandatory)

*From `LICENSE.txt` in the repository, SHA-256 `ae322141814056dda0deea7540d74c41d87aee1da319977cd1bd84ee5a923629`.*

### Stylized Nature MegaKit, standard version, by Quaternius

| | |
|---|---|
| For | EN-04, EN-05, EN-06, PR-05 (driftwood) |
| Source | https://opengameart.org/content/stylized-nature-megakit (the maker's page is https://quaternius.com/packs/stylizednaturemegakit.html) |
| Date | 2026-12-25 |
| File | `stylized_nature_megakitstandard.zip`, 104 MB |
| SHA-256 | `298f6732b872e4cf7b30e6e7abf9641c7f6dc6b326df37ac089533ed7e3d58c9` |
| Contents | 68 of the full kit's 116 models, as glTF, FBX and OBJ: 20 trees of four kinds, bushes, ferns, clover, flowers, grass, mushrooms, 3 rocks, 11 pebbles, 10 path stones |
| What we use | Five living trees (`TwistedTree` 1 and 5, `CommonTree` 1, 3 and 5), a pine, a dead tree, a bush, a fern, the three rocks, three pebbles and three path stones. Their trunks and stones are thinned, the pine's torn boughs are joined again, crowns get a lighter shape for far away, and only the outlines of the leaves are kept from the textures. |
| Status | In the game: `assets/nature.glb` and `assets/leaves.webp` |

> License:
> CC0 1.0 Universal (CC0 1.0)
> Public Domain Dedication
> https://creativecommons.org/publicdomain/zero/1.0/

*From `License_Standard.txt` in the zip, dated 2024-07-30.* An article from September 2026 says Quaternius is moving to a licence of its own. The maker's page still says CC0, and what counts for this copy is the licence inside it.

### Park ambiences, by Thimras

| | |
|---|---|
| For | AU-01 |
| Source | https://opengameart.org/content/park-ambiences, posted 2022-07-25 |
| Date | 2026-12-25 |
| File | `park_ambience_river.wav`, 99.1 MB, 516 s, 48 kHz, 16 bit, stereo |
| SHA-256 | `da0c0c9b1249a83a1611cc116d5737b0864a8db9f45f1ae8dcc079d0f7c0bbbf` |
| Contents | A small river going over a low step, in a public park in Adelaide |
| What we use | 39 seconds from 3:07: the steadiest stretch, never more than 1.2 dB off the recording's usual loudness in any band. Everything under 110 Hz is taken out. |
| Status | In the game: `assets/river.m4a` |

The licence is on the page, not in the file: "License(s): CC0". The set's other two recordings aren't used. The wind has engines and wind against the microphone in it, and the birds are mostly parrots over traffic.

### Countryside, by Joseph Sardin (BigSoundBank)

| | |
|---|---|
| For | AU-03 |
| Source | https://bigsoundbank.com/countryside-s0097.html, the page's own MP3 at 192 kbit/s |
| Date | 2026-12-25 |
| File | `0097.mp3`, 2.7 MB, 112 s, 48 kHz, stereo |
| SHA-256 | `6b28d6a896620e37ea62c6bfc9248dd31f7363692f63970ad8cd0dbf64a278d0` |
| Contents | "Wind in the trees, insects, birds. Some wind noise in mic." One bird sings a short phrase every six seconds or so, sometimes answered by another. |
| What we use | 54 seconds from 0:04. Everything under 1,300 Hz is taken out: that's where the wind noise is. |
| Status | In the game: `assets/birds.m4a` |

> License CC0 (public domain): Free and royalty-free

*From the sound's page. The site's licence page, https://bigsoundbank.com/licenses.html, says: "This is: Creative Commons CC0 1.0 Universal".*

## In the game

| For | What | Notes |
|---|---|---|
| CH-01, CH-02 | `wanderer.glb`, 132.0 KB | From KayKit's `Rogue_Hooded` (3.6 MB). The cloak, the lantern and its stick are made in code. |
| EN-04, EN-05, EN-06 | `nature.glb`, 794.8 KB | From the Stylized Nature MegaKit (104 MB). Grass, reeds and flowers are made in code. |
| EN-04, EN-06 | `leaves.webp`, 8.9 KB | The outlines of three kinds of leaf, from the same kit's textures, as distances to the edge |
| AU-01 | `river.m4a`, 397.7 KB | From "Park ambiences" |
| AU-03 | `birds.m4a`, 483.6 KB | From "Countryside" |
| IM-01 | `still-wide.webp`, 133.4 KB, and `still-tall.webp`, 73.0 KB | Our own: pictures of the first view, taken by `scripts/still.mjs` |
| FO-01 | Philosopher Bold, from the npm package `@fontsource/philosopher` 5.3.1, by The Philosopher Project Authors, OFL-1.1 (the package's `LICENSE`) | Since IJ0. A dependency, not a file in the repo, like the other games' fonts. The browser downloads only the subsets it needs: Latin, and Vietnamese. The About page credits it when the game goes live (IJ5). |

## Planned

Nothing. The waterfall (AU-04) is noise made in code, and everything IJ2, IJ3 and IJ4 added is our own, the music included.

## Credits

CC0 asks for nothing, but the makers get their names in the game's About screen and on the portal's About page: Kay Lousberg (KayKit), Quaternius, Thimras and Joseph Sardin (BigSoundBank).
