# Kingdom Advisor: artwork manifest

*Stage 2 of the Kingdom Advisor plan. The look is in [kingdom-art-direction.md](kingdom-art-direction.md), and where each piece is used is in [kingdom-screen-specifications.md](kingdom-screen-specifications.md).*

Every image in the game is listed here before it's made.

**Two sources:**
- **AI.** A painting the owner generates from the prompt below, then sends to Claude as the original PNG.
- **SVG/CSS.** Drawn in code by Claude.

**Priorities:**
- **P0:** needed for the two primary screens (gate 1)
- **P1:** needed before the game ships as a tryout
- **P2:** nice to have

## How a painted image gets in

1. **Generate.** The owner generates 3 or 4 versions from the prompt, at the size below or larger. Each prompt starts from the style that every painting shares (next section).
2. **Pick.** Choose the one that best matches the art direction:
   - the light comes from the upper left
   - no text or marks
   - hands out of frame or simple
   - the face in the upper third for portraits
3. **Check the tool's terms.** The owner confirms the tool allows publishing the images on a public website, and records the tool and its plan.
4. **Send the original PNG.** Originals aren't committed to git, because they're large. The owner keeps them.
5. **Convert.** Claude crops and resizes the original, and encodes it with `sharp`, which the repo already has through Astro:
   - AVIF at quality 50 to 60
   - WebP at quality 75 to 80, as the fallback
   - two widths each, as listed

   The conversion is a script in the game's `scripts/` folder, so it can be run again.
6. **Record provenance** in this file's provenance log: tool, date, prompt id, who picked it, and any edits.
7. **Credit.** The About page says that the game's paintings were made with AI tools from prompts written for this game.

**Until a painting arrives,** prototypes use an SVG placeholder of the same aspect ratio: a flat colour field with the asset's name. The layout doesn't move when the real image lands.

## The shared style

Every painting's prompt begins with this paragraph, so all of them look like one hand made them:

> Oil painting on canvas, painterly, visible brushwork, realistic proportions, medieval northern European setting, around the 14th century. Warm candlelight from the upper left, deep shadows falling into dark emerald and near-black. Muted palette: deep emerald green, warm umber, parchment cream, antique gold accents, low saturation. Calm, serious, dignified mood. Soft edges in the background, sharper detail on the subject.

Every prompt ends with this list of what to leave out. For tools with a separate negative prompt, use it there:

> No text, no letters, no writing, no signature, no watermark, no logo, no frame, no border. No modern objects. No fantasy creatures, no magic, no glowing effects. No armour spikes. No gore. Not a photograph, not 3D render, not anime, not cartoon.

**Rules for prompts:**
- **Never name a living or historical artist, a studio, a game, a film or a franchise.** Describe the look in plain words instead.
- **Never use a real person's name or likeness.**
- **No real religious symbols.** The kingdom's faith is invented: its sign is a plain sun disc.
- **Varied faces.** Advisors vary in age, build and complexion. They aren't six versions of one face.

## Summary

| Id | Name | Purpose | Source | Priority | Size (master) | Aspect | Budget |
|---|---|---|---|---|---|---|---|
| A01 | Council chamber | Royal council background | AI | P0 | 1920 × 1080, and 1080 × 1350 for phones | 16:9 and 4:5 | ≤ 180 KB and ≤ 90 KB AVIF |
| A02–A07 | Six advisors | Portraits in the council and on screens | AI | P0 | 640 × 800 | 4:5 | ≤ 30 KB each |
| S01 | Kingdom map | Realm and Military | SVG | P0 | viewBox 1600 × 1000 | 16:10 | ≤ 25 KB |
| S02 | Halvorne's arms (emblem) | Kingdom bar, seal, title | SVG | P0 | 48 × 48 grid | 1:1 | ≤ 2 KB |
| S03 | Wax seal | The decree | SVG | P0 | 72 × 72 | 1:1 | ≤ 2 KB |
| S04 | Portrait frame and nameplate | Advisors | SVG and CSS | P0 | Scales | — | ≤ 2 KB |
| S05 | Dividers (2) | Between sections, on paper and on dark | SVG | P0 | 320 × 16 | 20:1 | ≤ 1 KB each |
| S06 | Season glyphs (4) | Kingdom bar, events | SVG | P0 | 24 grid | 1:1 | ≤ 1 KB each |
| S07 | Icons (measures 5, effects 4, navigation 6, relations 4) | Everywhere | SVG | P0 | 24 grid | 1:1 | ≤ 1 KB each |
| S08 | Textures (parchment, oak, leather, hatch) | Surfaces | SVG filter and CSS | P0 | Tiles | — | ≤ 1 KB each |
| S09 | Box art | The shelf | SVG | P0 | viewBox 800 × 250 | 16:5 | < 4 KB |
| A08 | Title painting | Title card | AI | P1 | 1920 × 1080, and 1080 × 1350 | 16:9 and 4:5 | ≤ 180 KB and ≤ 90 KB |
| S10 | Neighbours' arms (3) | Diplomacy, map, events | SVG | P1 | 48 grid | 1:1 | ≤ 2 KB each |
| A09–A14 | Event vignettes (6) | Event cards on desktop | AI | P2 | 800 × 450 | 16:9 | ≤ 40 KB each |
| S11 | Illuminated initial frame | Chronicle | SVG | P2 | 64 × 64 | 1:1 | ≤ 3 KB |

**Weight on the council screen at first load on a phone:**
- the 4:5 background, at 90 KB or less
- three portraits, at 90 KB or less
- the SVG, inline in the game chunk

That's about 180 KB of images, a small part of a 4G budget. The LCP target on a phone is 2.5 s, measured with Lighthouse in stage 3.

## Painted images (AI)

### A01. Council chamber

- **Purpose:** the background of the Royal council. The centre and upper middle must stay quiet and dark, because the event's parchment sits there.
- **Sizes delivered:**
  - 1920 × 1080 and 1280 × 720, cropped from the 16:9 master
  - 1080 × 1350 and 720 × 900, from the 4:5 master
- **Prompt, 16:9:**
  > [shared style] A royal council chamber at night, seen from the head of a long dark oak table that recedes into the room. Empty high-backed chairs along both sides. Iron candelabra with tall candles on the table, the nearest on the left. Stone walls hung with deep green tapestries with simple woven borders. A large painted map on the far wall, too distant to read. Two tall narrow windows at the back with faint moonlight. The middle of the image, above the table, is calm and in shadow. Wide composition, eye level slightly above the table. [what to leave out]
- **Prompt, 4:5:** the same, with: "Vertical composition. The table runs from the bottom edge towards the back. The upper half is calm and dark."
- **Alt:** empty (`alt=""`). It's decoration. The screen's heading says where we are.

### A02–A07. The six advisors

**Shared framing.** Add this after the shared style:

> Head and shoulders portrait, three-quarter view, the face in the upper third of the image. Plain dark emerald background that fades to near-black at the edges. The same warm candlelight from the upper left. Hands out of frame or resting at the bottom edge. Looking slightly past the viewer, as if speaking at a council table.

- **Sizes delivered:** 640 × 800 and 320 × 400.
- **Phones:** a circular crop (the medallion), so the face must sit inside a centred circle that covers 70% of the width.

| Id | Advisor | Prompt (the subject) | Alt |
|---|---|---|---|
| A02 | Odran, the Treasurer | A thin man in his sixties with pale skin, close-cropped grey beard and receding grey hair. Small round reading spectacles. A dark brown wool robe with a fur collar and a heavy iron key on a chain. Careful, tight-lipped expression, as if counting. | "Odran, the Treasurer: an older man in spectacles with a key on a chain" |
| A03 | Brenna, the Marshal | A woman in her forties with olive, weathered skin, short dark hair streaked with grey, and a thin old scar through one eyebrow. Mail shirt under a dark green surcoat with a narrow gold edge, a plain cloak pinned at the shoulder. Steady, direct gaze. | "Brenna, the Marshal: a scarred woman in mail and a green surcoat" |
| A04 | Ilse, the Envoy | A woman in her thirties with fair skin and auburn hair in braids under a fine sheer veil. A deep blue gown with embroidered cuffs. A folded letter closed with red wax in one hand at the bottom edge. A warm, attentive half smile. | "Ilse, the Envoy: a woman in blue holding a sealed letter" |
| A05 | Tomas, the Steward | A broad man in his fifties with sun-browned brown skin, a short dark beard and kind, tired eyes. A plain russet doublet and a leather satchel strap across the chest. A few stalks of wheat tucked into the satchel. Earnest, slightly worried expression. | "Tomas, the Steward: a broad, weathered man with wheat in his satchel" |
| A06 | Mother Ancel, the Chaplain | A woman in her seventies with dark brown skin and a deeply lined, kind face. A white wimple and a dark grey habit. A simple pendant of a plain bronze sun disc. Serene but knowing expression. | "Mother Ancel, the Chaplain: an old woman in a white wimple with a sun-disc pendant" |
| A07 | Wren, the Spymaster | A slim person in their thirties with pale skin, sharp features, dark hair and an androgynous face. A charcoal grey hooded cloak, the hood half raised, half the face in shadow. A faint, knowing smile. | "Wren, the Spymaster: a slim figure in a half-raised grey hood" |

**Consistency check before sending:** put the six side by side. They should share:
- the light direction
- the background colour
- the head size, to within about 10%
- the finish

A portrait that stands out is generated again.

### A08. Title painting (P1)

- **Purpose:** the title card, under a scrim, with the title on top.
- **Sizes delivered:** as A01.
- **Prompt, 16:9:**
  > [shared style] A small walled medieval kingdom at dusk, seen from a hill. A castle on a rise above a town of steep roofs, a river with a stone bridge, fields in strips, forest on distant hills. Warm lights in a few windows, thin smoke from chimneys. A deep green and gold evening sky. The left third of the image is darker and calm. [what to leave out]
- **Prompt, 4:5:** the same, with "Vertical composition, the castle in the lower half, calm sky in the upper half."
- **Alt:** empty. The title is real text.

### A09–A14. Event vignettes (P2)

- **Purpose:** a small scene at the top of an event card, on desktop only. One for each kind of event.
- **Sizes:** 800 × 450 and 400 × 225.
- **Alt:** empty, since the event's title and text say what happened.

| Id | Kind | Prompt (the subject) |
|---|---|---|
| A09 | Harvest | Wooden granaries at the edge of a village, doors open, sacks half empty, farmers looking at grey autumn fields |
| A10 | Trade | A small harbour with two wooden cogs, crates and barrels on the quay, merchants talking |
| A11 | Border | A stone watchtower on a hill at dawn, a column of smoke rising from the valley beyond |
| A12 | Envoy | A rider with a plain banner approaching a town gate at the end of a road, guards watching |
| A13 | Unrest | A crowd of townspeople with torches gathered at a castle gate at night, faces tense, no weapons raised |
| A14 | Festival and faith | A town square with lanterns and a simple bronze sun disc on a pole, people gathering at dusk |

## Drawn in code (SVG/CSS)

| Id | Description |
|---|---|
| S01 | **The kingdom map.** An engraved map on parchment. **Halvorne** has five regions: the Crown Vale, the Northmarch, the Fenlands, the Riverholds and Saltmere. The three neighbours are at the edges, hatched. Borders are Strategy green lines, rivers are fine double lines, and forests and hills are hatching. Towns are dots with real `<text>` labels. A compass rose sits in a corner, and a cartouche with the kingdom's name. Each region is one `<path>` with an id, so the game can colour it. |
| S02 | **Halvorne's arms.** A heater shield with an emerald field and three gold bars, under a simple crown of three points. Drawn in two tones plus gold. |
| S03 | **The wax seal.** A wax-red disc with a slightly irregular rim and Halvorne's crown pressed in, shown in a darker red. Two states: ready (raised, glossy highlight) and sealed (flattened, a ring of spread wax). |
| S04 | **The portrait frame.** A thin gold double rule with small corner ornaments, scaled with CSS `border-image`. The nameplate is leather with a stitch line. |
| S05 | **Dividers.** A thin rule with a small diamond at the centre, in ink for paper and gold for dark. |
| S06 | **Season glyphs.** Bud, sun, leaf and snowflake, on a 24 grid, engraved style. |
| S07 | **Icons.** The set in the design system ("Icons"): 2px stroke, square caps. |
| S08 | **Textures.** `feTurbulence` filters and CSS for parchment grain, oak grain, leather and engraving hatch (art direction, "Textures"). |
| S09 | **Box art.** The portal's style: the four shapes, at most two inks plus navy, with a crown made of a triangle row over a bar as this game's motif. Strategy green is the main ink, on the Strategy tint. Unlike the game, it isn't painted. |
| S10 | **Neighbours' arms.** Dunmarch, a grey field, a black chevron and a tower. Sael, a blue field, a white wavy bar and a ship. Kerrowan, an ochre field, a red saltire and a sheaf. |
| S11 | **Illuminated initial frame.** A square of gold rules with vine-like corners. The letter is real text in Cormorant 600, set inside it. |

## Provenance log

Filled in as each painting lands. Nothing has been generated yet.

| Id | File | Tool and plan | Terms allow public use (checked by, date) | Prompt version | Date generated | Picked by | Edits after generation |
|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | — |
