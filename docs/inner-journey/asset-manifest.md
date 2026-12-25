# Inner Journey: asset manifest

Every file made by someone else that the game uses, with where it came from and what its licence says. Needs and budgets are in [asset-requirements.md](asset-requirements.md).

**A row is complete when** it has the source's address, the date, the SHA-256 of the original, the licence text found **inside the download**, the optimised file with its size, and the row's status is "in the game". `scripts/assets.mjs` refuses to build a file whose original doesn't match its hash here.

**Statuses:** planned → checked (downloaded, licence read, contents verified) → in the game.

Originals aren't in the repo: they're large, and the source and hash are enough to fetch them again.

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
| We'll keep | The six body parts and the clips `Idle`, `Walking_A`, `Running_A`, `PickUp`, `Interact`, `Sit_Floor_Down`, `Sit_Floor_Idle`, `Sit_Floor_StandUp` |
| We'll drop | The weapons, the cape, the texture and every other clip |
| Status | Checked. Not in the repo yet. |

> License: (Creative Commons Zero, CC0)
> http://creativecommons.org/publicdomain/zero/1.0/
> This content is free to use in personal, educational and commercial projects.
> Support me by using a brand resource provided in this pack or by crediting Kay Lousberg, www.kaylousberg.com (this is not mandatory)

*From `LICENSE.txt` in the repository, SHA-256 `ae322141814056dda0deea7540d74c41d87aee1da319977cd1bd84ee5a923629`.*

### Stylized Nature MegaKit, standard version, by Quaternius

| | |
|---|---|
| For | EN-04, EN-05, EN-06, PR-02, PR-04 |
| Source | https://opengameart.org/content/stylized-nature-megakit (the maker's page is https://quaternius.com/packs/stylizednaturemegakit.html) |
| Date | 2026-12-25 |
| File | `stylized_nature_megakitstandard.zip`, 104 MB |
| SHA-256 | `298f6732b872e4cf7b30e6e7abf9641c7f6dc6b326df37ac089533ed7e3d58c9` |
| Contents | 68 of the full kit's 116 models, as glTF, FBX and OBJ: 20 trees of four kinds, bushes, ferns, clover, flowers, grass, mushrooms, 3 rocks, 11 pebbles, 10 path stones |
| Status | Checked. Not in the repo yet. |

> License:
> CC0 1.0 Universal (CC0 1.0)
> Public Domain Dedication
> https://creativecommons.org/publicdomain/zero/1.0/

*From `License_Standard.txt` in the zip, dated 2024-07-30.* An article from September 2026 says Quaternius is moving to a licence of its own. The maker's page still says CC0, and what counts for this copy is the licence inside it.

## In the game

| For | What | Notes |
|---|---|---|
| FO-01 | Philosopher Bold, from the npm package `@fontsource/philosopher` 5.3.1, by The Philosopher Project Authors, OFL-1.1 (the package's `LICENSE`) | Since IJ0. A dependency, not a file in the repo, like the other games' fonts. The browser downloads only the subsets it needs: Latin, and Vietnamese. The About page credits it when the game goes live (IJ5). |

## Planned

| For | Candidate | To check |
|---|---|---|
| AU-01, AU-02, AU-03 | "Park ambiences" on OpenGameArt: river, birds and wind as separate WAV files, listed as CC0 | The licence on the page at download time, voices or traffic in the recording, loop points |
| AU-04 | None yet | A CC0 waterfall, or noise made in code |

## Credits

CC0 asks for nothing, but the makers get their names in the game's About screen and on the portal's About page: Kay Lousberg (KayKit), Quaternius, and whoever recorded the sounds.
