# Kingdom Advisor: concept

*Strategy & Simulation. Shelf title "Kingdom Advisor", which matches its address, `/games/strategy/kingdom-advisor/`. The title card reads "The Crown & The Council".*

This is the first public strategy game (decision of 2026-12-24 in [README.md](README.md)). Poker is private, and Release Planner waits. The source is the owner's design brief, "The Crown & The Council – Kingdom Advisor". The brief is about the look, so this concept adds the game itself, because the brief's screens need to know what they show. It follows the template in game-design-guidelines.md §10.

**Stage:** design done (gates 1 and 2 approved 2026-12-24). Gameplay is built (stage 7): part 1, the rules and the content, and part 2, the screens, in `games/strategy/kingdom-advisor`. It's a tryout until its playtests. The paintings replace the SVG stand-ins when they arrive.
- **Design documents.** The look is planned in five documents, as the brief asks:
  - [Art direction](design/kingdom-art-direction.md)
  - [Design system](design/kingdom-design-system.md)
  - [Screen specifications](design/kingdom-screen-specifications.md)
  - [Artwork manifest](design/kingdom-artwork-manifest.md)
  - [UI review log](design/kingdom-ui-review.md)
- **Prototype.** All six screens, as a private Claude artifact: https://claude.ai/artifact/EAL5iYqKZ8wu3QETiPjUaR.
- **When gameplay starts.** The plan was to wait for the Engineering Manager Simulator's playtests, around 18 January 2027. On 2026-12-24 the owner chose to build gameplay now. Both games run on the same loop (a situation, a choice, its consequences), so what the Simulator's playtests teach is applied before Kingdom Advisor's own playtests.
- **Tuning.** The numbers below were set with the balance test (see [Balance](#balance)). Playtests may still change them.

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

## The kingdom

| Setting | Value |
|---|---|
| Reign | 12 seasons, which is three years. A year of four seasons is a natural stopping point, about 10 to 15 minutes. |
| A season | A council session with one or two events, then a policy step: taxes, military spending and trade |
| Measures | Gold in crowns, food in months of stores, and military and happiness from 0 to 100 |
| Stability | 0 to 100. It follows from the four measures. Hunger, an empty treasury, an army too weak for the threats, or an unhappy people all pull it down. |
| Neighbours | Three kingdoms. Each has a relation (Allied, Friendly, Wary or Hostile) and may have a trade agreement. |
| Threats | Raids from Dunmarch, pirates on the Narrow Sea, and Kerrowan's army on the border. Each has a level from 0 (gone) to 5 (war). The army needs 18 military for each level of the worst one. |
| Early ends | Stability reaches 0, which is a revolt. Or the treasury can't pay its debts for two seasons, which is bankruptcy. |

The kingdom is **Halvorne**. Its neighbours are **Dunmarch**, **Sael** and **Kerrowan**. All names in this game are invented. Before content is written, check that no well-known game or book uses them.

**The numbers** (`games/strategy/kingdom-advisor/src/logic`):

| What | Value |
|---|---|
| The start | 1,200 crowns, 6 months of food, military 48, happiness 57, stability 61. Sael is Friendly (80) and trades; Kerrowan is Friendly (60); Dunmarch is Wary (30). Raids 3, pirates 2, the border 1. |
| Taxes, a season | Low: 200 crowns and +3 happiness. Fair: 260. High: 340 and −6 happiness, and −3 stability while happiness is under 50. |
| The army's pay, a season | Cut: 200 crowns, and −4 military two seasons later. Hold: 300. Raise: 400, and +6 military two seasons later. |
| Other gold | The court costs 140 a season; markets bring 60. Trade brings Sael 120, Kerrowan 60 and Dunmarch 80, in full at Friendly or better and half below. |
| Trade | A neighbour agrees to open trade at Friendly or better. Open trade warms the relation by 2 a season; closing it costs 8. |
| Food | 3 months are eaten a season. The harvest brings 2 in spring, 3 in summer, 6 in autumn and 1 in winter, each ±1 by luck. Running out costs 8 happiness. |
| Threats | Each moves a level a season toward where the relations put it: raids from Dunmarch's relation, the border from Kerrowan's, and the pirates to 1 while Sael trades and is Friendly, otherwise 3. An army short of what the threats need loses gold and happiness to raids. |
| Stability, each season | Food under 3 months: −2, and none: −8. In debt: −6. An army short of what it needs: up to −8. Happiness 65 or more: +2; 50 or more: +1; under 50: −2; under 35: −6. |
| Early ends | Stability 0 is a revolt. Gold below 0 at the end of two seasons running is bankruptcy. |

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

Each reign shifts how reliable the advisors are, within their character: up to 0.1 either way, the same in every domain, between 0.3 and 0.92. That way the lesson is reading the evidence, not memorising who is right.

How often each advisor believes the truth, by domain, before a reign's shift:

| Advisor | Gold | Food | War | Neighbours | People |
|---|---|---|---|---|---|
| Odran | 0.85 | 0.5 | 0.45 | 0.55 | 0.35 |
| Brenna | 0.4 | 0.45 | 0.85 | 0.35 | 0.4 |
| Ilse | 0.55 | 0.45 | 0.45 | 0.8 | 0.55 |
| Tomas | 0.5 | 0.85 | 0.45 | 0.4 | 0.6 |
| Mother Ancel | 0.4 | 0.55 | 0.4 | 0.5 | 0.8 |
| Wren | 0.65 | 0.65 | 0.65 | 0.65 | 0.65 |

**How advice works.** Every event has a hidden fact, with a base rate ("Sael's harvest failed": 1 in 2). Each advisor who speaks believes the truth as often as they're reliable in the event's domain. An *informed* advisor backs the option that's best if what they believe is true. An advisor whose *agenda decides* backs the same option whatever they believe: Odran always wants to wait for prices to fall. Most events have one or two of each. When the season ends, the fact is revealed, and each piece of advice is judged by the option it backed: the best option once the fact is known held up, the worst didn't, and the rest were mixed. Options are compared on one scale of everything they changed, now, later and by the fact.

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
  - the ruler's title ("the Prudent", "the Golden")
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
| Titles and epitaphs | 9: two for early ends (the Overthrown, the Debtor) and seven for a full reign, in this order: the Golden (2,500 crowns or more), the Beloved (happiness 70 or more), the Iron (military 80 or more), the Peacemaker (every neighbour Friendly and the raids at 1 or less), the Prudent (at least 60% of the advice followed held up, and stability 55 or more), the Steady (stability 50 or more) and the Lucky. The first that fits is the reign's title. |

Content is checked the way the Simulator's is (`games/management/em-simulator/test/content.test.ts`): a schema, and every event reachable. The content test also requires that every event turns on its hidden fact (the best option differs), and that every informed advisor backs the best option for what they believe.

## Balance

A balance test plays thousands of reigns with simple strategies, all with the same sensible policy:
- *follow* one advisor, for each of the six
- choose at random
- *weigh*: ignore advice the advisor's agenda decides, then follow whoever is usually reliable in the event's domain, as the Chronicle teaches
- the *oracle*, who knows every hidden fact, as a ceiling

It requires that **no single advisor is right all the time, and weighing them does better than following any one**. That is the learning goal, written as a test. Four policy styles (sensible, generous, thrifty and martial) check that every title can be earned. `pnpm --filter @tanpk-games/kingdom-advisor balance` prints the report. Over 2,000 reigns each:

| Strategy | Reign completed | Revolt | Bankrupt | Stability at the end | Best option chosen |
|---|---|---|---|---|---|
| Weigh | 95% | 3% | 2% | 56 | 72% |
| Follow Wren, the best single advisor | 92% | 4% | 4% | 48 | 61% |
| Follow Odran | 86% | 13% | 2% | 36 | 52% |
| Follow Brenna, the worst | 52% | 23% | 25% | 18 | 42% |
| Random | 70% | 18% | 13% | 27 | 33% |
| Oracle | 100% | 0% | 0% | 79 | 100% |

Stability counts 0 for a reign that ended early. Advice that held up, over all of the weighing reigns: Wren 66%, Odran 54%, Ilse 54%, Mother Ancel 45%, Tomas 35%, Brenna 33%. A reign has 12 to 18 events, about 15 on average. The policy matters too: low taxes buy stability at the risk of debt, and a big army costs more than it saves.

## Screens

The six from the brief:
- **Realm**, the kingdom overview
- **Royal council**
- **Treasury**
- **Military**
- **Diplomacy**
- **Chronicle**, with the summary at the end of the reign

The game also has the screens every game has: a title card, How to play and the pause menu. [Screen specifications](design/kingdom-screen-specifications.md) has each one in detail.

## Language

The game is played in Vietnamese (README.md, 25 December 2026): every screen, event and advisor's line, and the play page's own controls. These documents describe it in English, so a string quoted here or in the screen specifications shows what's said, not the words on screen.

- **Names** of places and people stay as they are: Halvorne, Sael, Kerrowan, Dunmarch, Odran, Brenna, Ilse, Tomas and Wren. Mother Ancel is Giáo mẫu Ancel.
- **In the code,** the rules keep English ids. `logic/words.ts` holds the Vietnamese for them, and the content files hold the prose.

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
| Desktop and phone, portrait and landscape | Music tracks, voice, an English version or a language switch, a daily challenge |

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
4. **The end of spring.** Sael's harvest had failed, and prices rose, so Wren was right. The Chronicle notes: "Tomas always wants full granaries, and Odran always wants to wait. Only Wren spoke about Sael."
5. **The end of year 1.** The year's page lists four decisions and which advice held up, with stability at 58. She stops there. The next evening she starts year 2.

## Playtest questions

1. Without help, do players find the council, and know what to do there?
2. Do they read the advisors' agendas? By the end of a year, can they name one advisor's bias?
3. Can they explain one decision by weighing two advisors against each other?
4. Do uncertain and delayed effects feel fair, or random?
5. On a phone, is the text easy to read over the art? Does the look feel premium to them (1 to 5)?
6. How long do they play, and would they come back for year 2?
