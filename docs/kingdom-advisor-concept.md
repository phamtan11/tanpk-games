# Kingdom Advisor: concept

*Strategy & Simulation. Shelf title "Kingdom Advisor", which matches its address, `/games/strategy/kingdom-advisor/`. The title card reads "The Crown & The Council".*

This is the first public strategy game (decision of 2026-12-24 in [README.md](README.md)). Poker is private, and Release Planner waits. The source is the owner's design brief, "The Crown & The Council – Kingdom Advisor". The brief is about the look, so this concept adds the game itself, because the brief's screens need to know what they show. It follows the template in game-design-guidelines.md §10.

**Stage:** design done (gates 1 and 2 approved 2026-12-24). Gameplay is next.
- **Design documents.** The look is planned in five documents, as the brief asks:
  - [Art direction](design/kingdom-art-direction.md)
  - [Design system](design/kingdom-design-system.md)
  - [Screen specifications](design/kingdom-screen-specifications.md)
  - [Artwork manifest](design/kingdom-artwork-manifest.md)
  - [UI review log](design/kingdom-ui-review.md)
- **Prototype.** All six screens, as a private Claude artifact: https://claude.ai/artifact/EAL5iYqKZ8wu3QETiPjUaR.
- **When gameplay starts.** Gameplay waits for the Engineering Manager Simulator's playtests, around 18 January 2027. Both games run on the same loop (a situation, a choice, its consequences), so the Simulator's lessons come first.
- **Tuning.** Numbers marked *(to tune)* are set when gameplay is built.

**Pitch:** Your council always has advice. Work out whose interests it serves, then seal the decree.

**Core verb:** decide, after weighing advice.

**Player fantasy:** the young ruler everyone tries to steer, who learns to read the council and ends up steering it.

**Learning goal:** weighing advice by who gives it. That means knowing:
- what each advisor wants
- what they know and what they don't
- what a decision sets off later

The skill carries over to work: stakeholders have agendas, information is partial, and decisions have second-order effects. We'd notice it when:

- in playtests, after a year (four seasons), players name one advisor's agenda and say when it bent their advice
- they explain one decision by weighing two advisors against each other
- across reigns, they follow the advisor who's right in that domain more often, as the Chronicle counts

**The principles the Chronicle names** (as the Simulator's coach names SBI or GROW):
- ask what the advisor gains
- second-order effects
- opportunity cost
- decisions you can and can't undo
- base rates (how often this usually happens)
- sunk cost
- hearing the dissent

These are general decision-making ideas, not management practice, so the review rule for management content (game-design-guidelines.md §7) doesn't apply. The playtests check that each principle comes across.

## The kingdom *(to tune)*

| Setting | Value |
|---|---|
| Reign | 12 seasons, which is three years. A year of four seasons is a natural stopping point, about 10 to 15 minutes. |
| A season | A council session with one or two events, then a policy step: taxes, military spending and trade |
| Measures | Gold in crowns, food in months of stores, and military and happiness from 0 to 100 |
| Stability | 0 to 100. It follows from the four measures. Hunger, an empty treasury, an army too weak for the threats, or an unhappy people all pull it down. |
| Neighbours | Three kingdoms. Each has a relation (Allied, Friendly, Wary or Hostile) and may have a trade agreement. |
| Threats | Raids, a neighbour's army and unrest. Each has a level that the army is measured against. |
| Early ends | Stability reaches 0, which is a revolt. Or the treasury can't pay its debts for two seasons, which is bankruptcy. |

The kingdom is **Halvorne**. Its neighbours are **Dunmarch**, **Sael** and **Kerrowan**. All names in this game are invented. Before content is written, check that no well-known game or book uses them.

## The council

Six advisors. Each one's agenda shows on their portrait ("Wants: a bigger army"). How reliable they are doesn't show: the player learns it from the Chronicle.

| Advisor | Domain | Wants | Usually right about | Blind spot |
|---|---|---|---|---|
| Odran, the Treasurer | Gold, taxes, trade | A full treasury | Costs and income | What hunger and anger cost later |
| Brenna, the Marshal | The army, threats | A bigger army | How strong an enemy is | Every problem looks like a war to her |
| Ilse, the Envoy | Neighbours, treaties | Peace, and her standing abroad | What a neighbour will accept | Trusts their promises too much |
| Tomas, the Steward | Food, the people's work | Full granaries and a calm countryside | Harvests and stores | Resists anything new |
| Mother Ancel, the Chaplain | Happiness, faith, order | The temple's influence | The people's mood | Every remedy involves a gift to the temple |
| Wren, the Spymaster | Hidden facts | To be needed | Things no one else knows, sometimes | Passes rumours off as facts |

Each reign shifts how reliable the advisors are, within their character *(to tune)*. That way the lesson is reading the evidence, not memorising who is right.

## A council session (the moment loop)

1. **The event,** on parchment:
   - a title and the season
   - what happened
   - what led here, including the player's earlier decisions
2. **Two or three advisors speak.** Each gives one line of advice, with their agenda beside their portrait.
3. **Two to four options.**
   - Effects that are known show as signs: "+120 gold", "−8 happiness".
   - Uncertain effects show "?".
   - Effects that come later show when: "in two seasons".
4. **Seal.** Choosing an option drafts the decree on parchment, and "Seal the decree" confirms it. Until then, the player can go back.
5. **The outcome.**
   - The measures change in place, with the amount beside each.
   - The Chronicle records the decision, and the effects still to come.

## Seasons, years and reigns

- **Policy step,** once a season:
  - taxes: low, fair or high
  - military spending: cut, hold or raise
  - trade: open or close it with each neighbour
- **End of a season:** effects arrive, threats move, and the neighbours' relations drift.
- **End of a year:** a Chronicle page covers the year. It shows what happened, which advice held up, and the principle behind each turn. This is the reflection step.
- **End of the reign:** a summary on the Chronicle's last page:
  - the ruler's title ("the Prudent", "the Bold")
  - the measures over all 12 seasons
  - the advice followed and how it turned out
  - each advisor's record, for example "Brenna: right 4 of 7 times about war, 1 of 4 about trade"

## Loops

| Loop | Length | Here |
|---|---|---|
| Moment | 10–60 s | Hear the council, choose, seal, see the change |
| Round | 10–15 min | A year of four seasons, ending on its Chronicle page |
| Return | Days | The reign is saved. Each sitting is one more year. |
| Mastery | Weeks | Titles and endings, and each advisor's record across reigns |

## Scoring and outcomes

- **No score.** A reign ends with a title and an epitaph, chosen from the measures and from how the player used advice.
- **Your shelf** shows "Year 2, summer, stability 64" during a reign, and "12 seasons, the Prudent" after it.
- **Fair:** every change to a measure can be traced to a decision or an event in the Chronicle.

## Replayability

- **Events.** Each reign draws 12 to 18 of the 24 events, from a seed.
- **Advisors.** Their reliability varies a little from reign to reign.
- **Endings.** There are several titles and early ends to find.

## Saving

Like the Simulator, a reign is saved as its seed and the decisions so far, and rebuilt by replaying them (`games/management/em-simulator/src/logic/save.ts` and `run.ts`). It goes into `ctx.storage` after each sealed decree and each policy step. A reload resumes at the same place. Chance comes from `createRng` (`packages/platform/src/rng.ts`).

## Content model

| Content | MVP |
|---|---|
| Advisors | 6, as above |
| Neighbours | 3 |
| Events | 24: 8 about the economy, 6 military, 6 diplomatic and 4 about the people and faith. Each has 2–4 options, 2–3 advisor lines, effects now and later, a Chronicle line and a principle. |
| Titles and epitaphs | About 8 |

Content is checked the way the Simulator's is (`games/management/em-simulator/test/content.test.ts`): a schema, and every event reachable. A balance test plays thousands of reigns with simple strategies:
- always follow the Treasurer
- always follow the Marshal
- choose at random
- follow the advisor who's reliable in the event's domain

It requires that **no single advisor is right all the time, and weighing them does better than following any one**. That is the learning goal, written as a test.

## Screens

The six from the brief:
- **Realm**, the kingdom overview
- **Royal council**
- **Treasury**
- **Military**
- **Diplomacy**
- **Chronicle**, with the summary at the end of the reign

The game also has the screens every game has: a title card, How to play and the pause menu. [Screen specifications](design/kingdom-screen-specifications.md) has each one in detail.

## Tech

- **Stack:** DOM with Svelte 5, like the other games (technical-architecture.md §5). No Canvas: the screens are panels, text, an SVG map and images.
- **Art:** raster art is AVIF with a WebP fallback, served through `<picture>` at two widths, and loaded only on the play page.
- **Budget:** the game chunk stays under 120 KB gzipped.
- **Isolation:** the game's CSS variables are scoped to its root, so nothing leaks into the portal.

## Visual identity

A royal council chamber at night. The game looks like an old manuscript and an engraved map, lit by candles.

- **Colour:** deep emerald and night, parchment panels, antique gold used sparingly, and red wax for warnings and for the seal.
- **Type:** Cormorant Garamond for titles and the advisors' voices, and Be Vietnam Pro for numbers and labels. Both have Vietnamese.
- **Signature element:** the decree, drafted on parchment and closed with a wax seal.

Painted backgrounds and portraits come from the owner (generated from the prompts in the artwork manifest). Everything else is SVG and CSS. The details are in [Art direction](design/kingdom-art-direction.md).

## Accessibility notes

- **Keyboard:**
  - options take keys 1 to 4
  - Enter seals the decree, and Escape steps back
  - every section of the kingdom has a key
- **Screen readers:**
  - read the event, the advice and the options in order
  - hear outcomes through `aria-live`
  - hear measures as words and numbers ("Gold 1,240 crowns, down 80")
- **Text over images:** text never sits on an image directly. A panel or scrim goes behind every line, and contrast is measured against the image's brightest part.
- **Colour is never the only cue:**
  - effects carry a sign and a word as well as colour
  - neighbour relations have a shape each as well as a colour
  - in forced colours, the measures, the signs and the relations keep their meaning
- **Reduced motion:** backgrounds don't drift, and measures jump instead of counting.
- **Small screens:** every screen fits 320px with the reader's own text spacing.

## MVP scope

| In | Out |
|---|---|
| One reign of 12 seasons with 6 advisors, 3 neighbours and 24 events | Battles as a mini-game, conquering territory |
| The policy step, the Chronicle and the summary at the end of the reign | Choosing between kingdoms or rulers |
| One difficulty | Easier or harder councils, until the playtests ask for them |
| Desktop and phone, portrait and landscape | Music tracks, voice, a Vietnamese interface (after version 1, open question 2), a daily challenge |

## How the brief maps to the repo

| The brief | Here |
|---|---|
| "Cinematic fantasy environment artwork", character portraits | The owner generates paintings from the prompts in the artwork manifest. Everything else is SVG and CSS. visual-design-system.md §5 and §6 now allow raster illustration that records where it came from. |
| "Optimized WebP or AVIF for large images" | AVIF and WebP through `<picture>`, with sizes from the manifest and budgets in technical-architecture.md §6 |
| The five design documents | `docs/design/`, as asked, plus this concept, as for every game |
| Stages 1 to 7 | The Kingdom Advisor plan in implementation-roadmap.md M7 |
| Review with browser screenshots | Playwright screenshots in Chromium and WebKit, logged in [the UI review](design/kingdom-ui-review.md) |
| "Follow existing framework and project conventions", no backend | Svelte, the game contract, a static site, and saves kept in the browser |

## Example player journey

1. **Starting.** Lan starts a reign on her laptop. The Realm screen shows Halvorne in spring with 1,200 crowns, 6 months of food, and stability at 61.
2. **The first council.** The northern granaries are half empty.
   - Tomas wants grain bought from Sael now.
   - Odran says prices will fall by summer, so they should wait.
   - Wren whispers that Sael's harvest failed too.
3. **The decision.** Lan sees Odran's agenda ("Wants: a full treasury"), weighs Wren's warning, and buys half now. She seals the decree.
4. **Summer.** Prices have risen, so Wren was right. The Chronicle notes: "Waiting saved gold and cost food. Ask what the advisor gains."
5. **The end of year 1.** The year's page lists four decisions and which advice held up, with stability at 58. She stops there. The next evening she starts year 2.

## Playtest questions

1. Without help, do players find the council, and know what to do there?
2. Do they read the advisors' agendas? By the end of a year, can they name one advisor's bias?
3. Can they explain one decision by weighing two advisors against each other?
4. Do uncertain and delayed effects feel fair, or random?
5. On a phone, is the text easy to read over the art? Does the look feel premium to them (1 to 5)?
6. How long do they play, and would they come back for year 2?
