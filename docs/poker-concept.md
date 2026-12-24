# Poker: concept

*Strategy & Simulation. Working title. Alternatives: "Hold'em Table", "Five at the Table".*

The first strategy game. It comes before Release Planner (decision of 2026-12-24 in [README.md](README.md)). The concept follows the template in game-design-guidelines.md §10.

The source is the owner's product spec, "Poker Game – Product Requirements & Technical Specification" (MVP 1.0). The spec asks to reuse the repo's stack and conventions (its §9 and §25), so this concept keeps the spec's game and changes how it is built: see [How the spec maps to the repo](#how-the-spec-maps-to-the-repo).

**Prototype:** "Poker table layout", https://claude.ai/artifact/6QCmcDqDMTaYLRK2VaWFre. It is a layout prototype, not a game: one made-up hand on a phone at 390px and 320px, with the raise panel and the summary after the hand. It's private to you until you share it.

**Private:** the owner plays it alone, on their own machine (`pnpm play:private`). The site doesn't have it: neither the live site nor pull request previews have its pages or code. Publishing it would first need the legal question below settled.

**Pitch:** Four opponents, four styles. Count the odds, read the bets, make the call.

**Core verb:** decide. Fold, call or raise, knowing only half of what's on the table.

**Player fantasy:** the calm player at the table, who reads the others and makes the right call even when the cards don't come.

**Learning goal:** deciding under uncertainty with numbers: weighing the price of a call against the chance of winning, and reading what a bet says about a hand. The spec doesn't name a learning goal; this one comes from its pot odds (§16.3) and its wish that players "understand why they won or lost a hand" (§2). We'd notice it when:

- in playtests, players explain a call or a fold with the price ("I needed 22%")
- they make fewer calls the price doesn't justify, as the summary's notes show
- their win rate at Normal, then Hard, rises over sessions

## The table

| Setting | Value |
|---|---|
| Players | 5: you and four computer players |
| Game | No-limit Texas Hold'em, a standard 52-card deck |
| Starting stack | 1,000 chips each |
| Blinds | 10 and 20. They never rise: tournaments are out of scope. |
| Least bet | The big blind |
| Least raise | The size of the last full bet or raise, and at least the big blind |
| Most | Your whole stack |

A hand runs: dealer button, blinds, two cards each, betting before the flop, the flop (3 cards), betting, the turn, betting, the river, betting, showdown, pots paid out.

- **The button** starts at a random seat and moves one seat clockwise each hand. The small blind sits to its left and the big blind next. Before the flop, the player left of the big blind acts first. After it, the first player still in, left of the button.
- **Actions:** fold, check, call, bet, raise, all in. Only legal actions are offered, and you can't act twice in a row in a betting round. Fold is offered only when you face a bet: with nothing to call, you check. A bet or raise is offered only while someone else still has chips to answer it.
- **Short all-ins:** you can always go all in, even for less than a call or a full raise. An all-in for less than a full raise doesn't reopen the betting: a player who has already acted may raise again only when facing at least a full raise since they acted. So two short all-ins that add up to a full raise do reopen it.
- **When betting is over early,** because everyone left is all in or only one player can still act, the remaining cards are dealt without more betting rounds.
- **A hand ends** as soon as only one player is left. Their cards stay hidden.
- **Dealing:** two cards to each seat in seat order, then the board, with no burned cards. With a shuffled deck, neither changes anything a player could see.
- **Showdown:** every player still in shows their cards. Folded cards are never shown, not even after the hand.
- **Hand rankings:** the ten standard ones, from royal flush to high card. Each player's hand is the best five of their seven cards. An ace counts high, or low in A-2-3-4-5. Ties go to the kickers, and identical hands split the pot.
- **Side pots:** each all-in caps a pot at what that player could match. Each pot goes to the best hand among the players who can win it, and the last side pot is paid first.
- **Odd chips:** when a pot splits unevenly, the odd chips go one at a time to the winners in seat order, starting left of the button.

## Opponents

Four seats, each a character with one of the portal's four shapes as an avatar, in its category ink, with an initial:

| Seat | Name | Style | Avatar | How they play |
|---|---|---|---|---|
| 1 | Hà | Conservative | Pink circle | Plays few hands, folds weak ones, rarely bluffs |
| 2 | Dũng | Aggressive | Orange hexagon | Bets and raises often, and bluffs the most |
| 3 | Mai | Casual | Blue square | Plays many hands and calls a lot. Hard to predict. |
| 4 | Quân | Strategic | Green triangle | Weighs hand strength, position, pot odds and how the others have played |

**Personality** is six numbers from 0 to 1, as the spec asks (§16.4). Part 2 tuned them with the batch script against the targets below: `tightness` became the share of starting hands folded, and a conservative player raises most hands it plays, so the first guesses for those two rows were too loose and too passive.

| Number | Meaning | Hà | Dũng | Mai | Quân |
|---|---|---|---|---|---|
| `tightness` | The share of starting hands it folds when nobody has raised | 0.8 | 0.62 | 0.45 | 0.72 |
| `aggression` | When it plays, how often it bets or raises rather than checks or calls | 0.3 | 0.85 | 0.35 | 0.6 |
| `bluffFrequency` | How often it bets with a weak hand | 0.05 | 0.3 | 0.15 | 0.15 |
| `callingThreshold` | The least hand strength it calls with, before pot odds adjust it | 0.6 | 0.4 | 0.25 | 0.5 |
| `raiseFrequency` | How often a hand it plays raises rather than calls | 0.65 | 0.8 | 0.2 | 0.75 |
| `riskTolerance` | How much of its stack it risks without the best hand | 0.2 | 0.75 | 0.6 | 0.45 |

**Targets,** measured by the batch script over 10,000 hands at Normal. Players are usually described by two shares of hands: VPIP, how often they put chips in before the flop when they don't have to, and PFR, how often they raise before the flop.

| Style | VPIP | PFR |
|---|---|---|
| Conservative | 12–20% | 8–14% |
| Aggressive | 28–40% | 22–32% |
| Casual | 40–60% | 5–15% |
| Strategic | 20–28% | 15–22% |

**Difficulty** is a table setting: Easy, Normal or Hard. It's chosen on the title card, can be changed from the menu, and applies from the next hand. Every opponent plays at it, so the status line shows it once ("Hand 14 · Blinds 10/20 · Normal") rather than on each seat.

| | Easy | Normal | Hard |
|---|---|---|---|
| Hand strength | A starting-hand table, then the made hand only | After the flop, simulates 300 deals against the players still in, which counts draws too | 1,000 deals, with each player's possible cards narrowed by how they played before the flop |
| Pot odds | Ignored | Used | Used |
| Position and stacks | Ignored | Position | Position and the effective stack |
| Reads | None | None | Each player's aggression this session, from public actions only |
| Randomness | 30% of decisions random among legal actions, leaning towards calls | The personality's own | Mixes bet sizes and sometimes slow-plays, so one size doesn't give a hand away |
| Bluffs | None on purpose | The personality's bluff frequency | Adds semi-bluffs with a flush or open-ended straight draw, against one or two players |

**What an opponent can see** is an observation object, as in the spec (§16.1): its own two cards, the board, the street, its position, the pot, the amount to call, its stack, the effective stack, its legal actions, the public actions so far, and each player's stack. It never gets the game state, the deck or anyone else's cards. A test checks it: swapping the other players' hidden cards and the rest of the deck never changes a decision.

**How strong a hand is:** before the flop, Bill Chen's starting-hand score, turned into the share of the 1,326 possible starting hands it beats. After the flop, the simulation's share of the pot, turned into the chance to beat one other hand so that one threshold works however many players are left. A call weighs that share against the pot odds; the personality decides how far from the bare price it goes.

**Every decision is checked** against the legal actions before it reaches the engine. A decision that isn't legal becomes the nearest legal one (a call for less, or a check), and the tests fail if that ever happens.

## Explaining the game

- **Pot odds,** whenever you face a bet, under the buttons: "Pot odds: call 120 to win 430. You need to win 22% of the time for the call to pay." That's the amount to call divided by the pot after your call (spec §16.3).
- **Your hand in words** under your cards: "Pair of kings", "Ace high, with a flush draw". Draws named: flush draw, open-ended straight draw, inside straight draw.
- **After each hand,** the summary shows:
  - who won each pot, with the winning five cards highlighted
  - how the table played: a short reason for each opponent's main actions ("Raised before the flop to put the table under pressure"). Reasons are shown only after the hand, so they never give anything away during it. A reason can say a hand was strong or weak, but never names a card that wasn't shown.
  - one note on your biggest decision: the largest call or fold you made facing a bet. It gives the price. When you had a flush or open-ended straight draw, it compares the price with the draw's chance of coming in, counted from its outs: "A flush draw comes in about 35% of the time by the river, so the call paid."

## Session, chips and stats

- **A session** starts with 1,000 chips for everyone, and lasts until you leave the table or start a new one. It survives closing the tab: Continue on the title card goes back to the next hand.
- **Running out:** an opponent who runs out buys in again for 1,000 before the next hand ("Mai buys in again"), so the table always has five. When you run out, the hand's summary offers Buy in again (1,000 more, same session) or Leave table, and the session summary after leaving offers New session. *(As built in part 3: the choice is on the hand's summary, where you see that you ran out, rather than on a screen of its own.)*
- **Top up to 1,000:** between hands, when you have less than 1,000, the menu can top you up (the spec's "reset player stack"). Every buy-in counts, so a session's result is your stack minus the chips you bought in.
- **Chips are only for play.** They can't be bought, cashed out or spent on anything. They are a score, not a currency (game-design-guidelines.md: no fake currency). The detail page and How to play say so.
- **Stats,** kept across sessions until you reset them:
  - hands played, won (you took all or part of a pot) and lost (you put chips in and won nothing)
  - win rate: hands won out of hands played
  - net chips, over every session
  - the biggest pot you won, and your current stack
  - the last 20 sessions: date, difficulty, hands, result
- **Reset statistics** asks first, and keeps the session going.
- **The history** records the difficulty you were playing when you left.
- **Shelf:** "Hand 14, 1,510 chips" during a session, and "+510 chips over 34 hands" after it.

## Saving, and reloading in the middle of a hand

The spec allows a fresh hand after a reload (§18), and never wants hidden cards stored. So:

- **Saved:** stacks, buy-ins, the session, stats and settings, after every hand. During a hand, after every action, only its public record: who put in how much, and who folded.
- **Never saved:** the deck, its seed, or anyone's cards, yours included.
- **Reloading mid-hand counts as a fold.** Your chips already in the pot are lost, and shared by the opponents still in the hand, with odd chips going in seat order. Each opponent gets their own chips back, and the next hand starts. How to play says so.

That rule also stops a reload from undoing a hand that's going badly. Through the shell's pause, nothing moves: no opponent acts while the game is paused. Leaving the table, or starting a new session, in the middle of a hand counts as a fold in the same way, and the menu says so.

Hard opponents' reads are kept in memory for the session, not saved, so they start again after a reload. They hold no cards, only counts of public actions, but they'd add a save format for little gain.

## Loops

| Loop | Length | Content |
|---|---|---|
| Moment | 20–60 s | One hand: your decisions, then the summary |
| Session | 10–20 min | Hands until you leave or run out, with a result in chips |
| Return | Days | Continue the session, and the stats over time |
| Mastery | Weeks | Win rate and net chips at Normal and Hard, and beating Quân |

## Screens

| Screen | Content |
|---|---|
| Title card | Continue (hand 14, 1,510 chips), New session, difficulty, How to play, Stats |
| How to play | Shown before the first session, then on demand: the rules in short, the hand rankings with example cards, pot odds, the keys, the reload rule, and that chips are only for play |
| Table | The status line (hand, blinds, difficulty), Stats and Menu; four seats, the pot, the board, your seat; the buttons and the pot odds; the hand's history, folded away |
| Raise panel | The amount, a slider from the least raise to all in, quick sizes and All in. Back returns to the buttons. |
| Hand summary | As in Explaining the game. Next hand is the main button. |
| Session summary | When you leave: hands, result, difficulty and the biggest pot you've won. *(As built in part 3: not yet what each style did against you. That needs a count per opponent kept through the session and saved; it waits for the playtests to show players want it.)* |
| Stats | As in Session, chips and stats |

- **Menu:** Stats, How to play, Difficulty, Speed, Top up to 1,000, Leave table, New session.
- **Quick sizes:** with no bet yet before the flop, 2x, 2.5x and 3x mean times the big blind. Facing a bet, they mean times that bet. After the flop with no bet yet, ½ pot and ¾ pot take their place, since a bet there is sized against the pot. Pot is a pot-sized raise: call, then raise by the whole pot. Every size stays between the least raise and all in, sizes that come out the same are shown once, and All in is always last.
- **Pace:** an opponent takes 0.6–1.2 s to act at Normal speed, and 0.2 s at Fast. There's never a timer on you.

## Feedback

- **Motion:** cards are dealt and turned, chips slide to the pot, and the pot slides to the winner, each in 250 ms or less. Nothing waits for an animation to finish before you can act. With reduced motion they are instant.
- **One queue:** the engine's state is the only truth, and the UI never changes it (spec §17). Opponents' actions and animations run through one queue in the session, so a hand can't advance twice, and pausing stops the queue. The queue also stops while you're on another screen, such as Stats or How to play.
- **Sound** (Web Audio, as in the other games): a card, chips, your turn, a win. Never the only signal.

## Replayability

From strongest to weakest (guidelines §6):

1. **Different outcomes from different choices:** every hand is new, and the summary shows what your choices did.
2. **Mastery:** win rate and net chips at a higher difficulty.
3. **Variation:** four styles and three levels.

There's no daily challenge. A shared deal would mean the deck order is in the page, and one day's results swing too much on the cards to compare.

## Content model

The rules are code, checked by unit tests, so there's nothing for a content reviewer to check. The text is the opponents' reasons, How to play and the summary's notes.

```ts
type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;
interface Card { suit: Suit; rank: Rank }

type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
type Action =
  | { kind: 'fold' | 'check' | 'call' | 'all-in' }
  | { kind: 'bet' | 'raise'; to: number };    // raise *to* a total, as players say it

interface Seat {                               // in seat order, clockwise from you
  stack: number;
  street: number;                              // chips put in this street
  total: number;                               // chips put in this hand
  status: 'active' | 'folded' | 'all-in' | 'out';
}

interface Hand {
  seats: Seat[];
  button: number;
  street: Street;
  board: Card[];
  holes: Card[][];                             // never in an observation or a save
  deck: Card[];                                // the same
  toAct: number | null;                        // null once the hand is over
  bet: number;                                 // the street's highest bet
  minRaise: number;                            // the last full raise: the least a raise adds
  actedAt: (number | null)[];                  // the bet each seat last acted at: who may raise
  log: PublicAction[];
  result: HandResult | null;                   // pots, winners, chips won, hands shown
}

interface Evaluation {
  category: HandCategory;                      // 'high-card' … 'royal-flush'
  ranks: number[];                             // the category, then tie-breakers in order
  best: Card[];                                // the winning five
}
```

## Tech

- **DOM with Svelte 5** (technical-architecture.md §5: cards and choices). No Phaser.
- **The engine** (`src/logic`): pure functions over immutable state, as the spec asks (§13): `newHand`, `legalActions`, `apply`, `evaluate`, `pots`, `share`, `stacksAfter`. A hand pays out by itself once betting ends. Every action is validated, and a wrong one returns a structured error. Nothing in it knows about the UI or the opponents.
- **Opponents** (`src/logic/ai`): `observe` builds the observation; `strength` judges the hand (`startingStrength`, `madeStrength`, `simulate`, `outs`, `drawChance`); `personality` holds the styles, the difficulties and the targets; `reads` counts each seat's public aggression; `decide` picks the action and its reason, and `legalise` checks it; `reasons` puts it in words; `table` lets computer players play on their own for the tests and the batch script.
- **What the table says** (`src/logic/explain.ts`): the quick sizes, the pot odds line, the board and each deal in words, each seat's winnings and the winning cards, and the summary after a hand with the note on your biggest decision. Pure and unit-tested, like the rest of `src/logic`.
- **The screens** (`src/ui`) are Svelte. A session class holds the hand on the table, runs the one queue, saves after every action, paces the opponents and fills the live region; each screen is a component (`App`, `TitleScreen`, `HowToPlay`, `TableScreen` with `Seat`, `YourSeat`, `Controls`, `RaisePanel`, `HandSummary`, `Menu` and `History`, `StatsScreen`, `SessionOver`).
- **Randomness:** a Fisher-Yates shuffle over a random source that's passed in. In play it uses `crypto.getRandomValues`, with rejection sampling so no card is more likely. In tests and the batch script it uses the platform's `createRng(seed)`. `Math.random` is never used.
- **The evaluator** has no dependencies and must do at least 500,000 seven-card evaluations a second on a laptop, so that simulation stays cheap.
- **Simulation** is capped by a number of deals and by 30 ms, so a decision stays under 50 ms with room for a pause. If part 3 measures more than 50 ms on a mid-range phone, it moves to a Web Worker. The worker's script loads from the site itself, which the CSP allows (`worker-src` falls back to `script-src 'self'`); that gets checked on the preview.
  - *Part 3: no worker needed so far. With Chromium's CPU slowed four times, as a stand-in for a mid-range phone, 25 hands against Hard opponents had no long task (over 50 ms) while they decided. The one long task was drawing the table the first time, 259 ms slowed down. A real phone on the owner's own build is the owner's check.*
- **Size:** about 50–70 KB gzipped, against the 120 KB budget (the spec allowed 300 KB). There are no images: cards, chips and avatars are SVG and CSS. *Part 3: 46.3 KB with its imports, Svelte included.*
- **Tests set the deal.** The e2e tests need to know who wins, so they fix the shuffle. Only the e2e build accepts a fixed shuffle, never production. *As built: a test sets `window.__TANPK_POKER__` with each hand's cards, the first button, the opponents' actions in order and their pace (`src/ui/random.ts`). The game reads it only when `__TANPK_E2E__` is true, so the production and preview builds don't contain the code.*
- **Private.** Part 3 built the play page for pull request previews only. Then the owner chose to keep the game for themselves: the portal lists it in `privateGames`, built only into the owner's own build and the e2e build (technical-architecture.md §4).

## Visual identity

The spec asks for a realistic casino table. This keeps its materials (felt, rail, real cards, chips, gold) and builds them from flat shapes, as the portal's rules require: no gradients and no soft drop shadows (visual-design-system.md §3).

- **Mood:** a card room at night: calm and exact, with no flashing lights.
- **Palette:** room `#101613`; felt `#0E5A38`, with a flat lighter oval `#116641` where the light falls; a dark rail `#2A1F17` with a Strategy green `#00A95C` line inside it, the category ink; gold `#E2B54A` for the dealer button, the ring around whoever's turn it is, and the main button. Cards are `#FBFAF6`, with navy `#1C2140` and red `#B3122E` suits.
- **Contrast,** from the prototype: text on the felt 7.3:1, the gold pot on the felt 5.7:1, red suits on a card 6.6:1, navy on the gold button 8.2:1. The dashed outline of a card still to come is only 2:1 there, and must reach 3:1.
- **Depth:** the light oval, the layered rail, and the edges of cards and chips. Only the buttons, which you press, get the hard offset shadow.
- **Type:** Playfair Display 700 for headings, card indices and the pot. It has Vietnamese (checked on Fontsource) and is OFL. Be Vietnam Pro for everything else.
- **Cards:** standard faces with the rank and suit in the corners. Jacks, queens and kings show their letter, not drawn figures. Suits are drawn as SVG, not emoji. Each suit has its own shape, so the two colours are never the only cue.
- **Chips:** flat discs with striped edges. Amounts are always written as numbers.
- **Signature element:** the oval table, with the portal's four shapes seated around it, and the gold ring that moves to whoever's turn it is.
- **Box art:** the oval table seen from above, with five seats and a stack of chips, in green and yellow. There are no playing cards in the art.
- **Wider screens:** from 700px wide, the table sits on the left, with your seat, the buttons and the history in a column on the right. Phones in landscape use the same layout.

## Accessibility notes

- **Every card is in words:** "Ace of hearts". The board reads as one line, "The board: King of hearts, Eight of hearts, Four of clubs, two cards to come". *(As built: one image with that name, which screen readers say more reliably than a group.)* A card in the winning hand adds ", in the winning hand".
- **Each seat reads as one line:** "Dũng, aggressive. 1,140 chips. Bet 120." Accessible names never include hidden cards, and the e2e tests check that.
- **Announcements:** a polite live region says each action as it happens ("Dũng bets 120") and "Your turn. 120 to call." With Fast speed, actions between your turns are said together. New cards are said with the street ("Flop: King of hearts, …"; after an all-in, "Turn and river: …"), and at the end, who won each pot and the hands shown.
- **Keyboard:** F fold, C check or call, R raise (opens the panel), A all in. In the panel, the arrow keys move the slider by one big blind, 1–5 pick a quick size, Enter confirms and Escape goes back. After a hand, Enter goes to the next one. Targets are at least 44px.
- **The buttons stay in place** between your turns, unavailable, so focus stays where it was and nothing jumps. Each new hand moves focus to its heading ("Hand 15"), and the summary to its own ("You win 950").
- **No time limit,** and the pace of the opponents can be changed.
- **Forced colours:** cards keep their edges, and the turn ring and winning cards use system highlight colours.
- **Small screens:** at 320px the four seats sit two by two above the board, as in the prototype. Laying it out there moved the dealer and blind tags off the name line, so a style as long as "Conservative" still fits, and made the felt's corners less round, so the top seats sit on the rail.

## Legal and brand: settle before release

**Vietnam.** Decree 147/2024/ND-CP, effective 25 December 2024, sorts online games into G1–G4:

- **G1:** players play each other through the publisher's servers.
- **G2:** a player plays against the publisher's server.
- **G3:** players play each other without a server.
- **G4:** downloaded, with no interaction with other players or a server.

Its Article 43(1) lists conditions for licensing a G1 game. Among them, the game must not simulate prize games in a casino or use images of playing cards ("Mô phỏng trò chơi có thưởng trong casino; Sử dụng hình ảnh lá bài"). This game has one player and no server, so it is nearer G4 than G1. **No source found says whether those conditions reach G2–G4.** All the sources are secondary, and the decree itself wasn't read:

- [Luật Việt An, the G1 licence](https://luatvietan.vn/giay-phep-game-online-g1.html): Article 43(1)
- [Pháp luật phát triển](https://phapluatphattrien.vn/quy-dinh-ve-vat-pham-ao-diem-thuong-trong-tro-choi-dien-tu-tu-25-12-2024-d2659.html): the G1–G4 definitions (Article 37)
- [Thư viện pháp luật](https://thuvienphapluat.vn/chinh-sach-phap-luat-moi/vn/ho-tro-phap-luat/chinh-sach-moi/75526/chinh-thuc-khong-duoc-phat-hanh-game-danh-bai-giai-tri-tai-viet-nam-tu-25-12-2024): its headline says card games may no longer be released in Vietnam from 25 December 2024

**So:** the game is private. The owner plays it alone on their own machine, and the site has no page for it. It would go public only after the owner has asked a lawyer, or decided to accept the risk.

**Brand:** poker on a site for growing professionals can read as gambling. The game says "Chips are only for play: no money, nothing to buy, nothing to win" on its detail page and in How to play, and the learning goal (pot odds) leads its copy.

## MVP scope

| In | Out (later, or never) |
|---|---|
| You and four opponents, no-limit hold'em, side pots | Multiplayer, accounts, chat, leaderboards (spec §24) |
| Four styles, three difficulties, reasons after each hand | Real money, buying chips, cashing out: never |
| Pot odds, your hand in words, a note on your biggest decision | Tournaments and rising blinds |
| Sessions, buy-ins, stats, the last 20 sessions | An "odds to win" coach shown during the hand |
| Keyboard and screen reader play, Web Audio sounds | Opponents powered by a language model, a GTO solver (spec §24) |
| Phone and desktop, portrait and landscape | A daily deal, replays of past hands, a four-colour deck, a Vietnamese interface (after version 1, open question 2) |

## How the spec maps to the repo

| The spec says | Here |
|---|---|
| React, Zustand, CSS Modules (§9) | Svelte 5 and a session class, like the other games |
| Under 300 KB gzipped (§19) | The repo's 120 KB budget for a game chunk |
| An SPA route with a fallback (§21) | The static detail page `/games/strategy/poker/` and play page `/games/strategy/poker/play/`, through the game contract (`mount(el, ctx)`) |
| Its own localStorage adapter and migrations (§18) | The platform's `ctx.storage`, versioned by `storageVersion` |
| `docs/poker-prd.md`, `-architecture`, `-implementation-plan`, `-test-plan`, `docs/decisions/` (§26) | This concept, the Poker plan in implementation-roadmap.md M7, and decision rows in README.md, as for every game |
| Phases 0–5 (§22) | The concept and three parts, each its own pull request: engine, opponents, screens |
| Subtle shadows and lighting (§5.1) | Flat light and depth, as above |

## Example player journey

1. Minh opens Poker on his phone, reads How to play, picks Normal and starts a session.
2. **Hand 14:** Minh is in the big blind with the ace and queen of hearts. Dũng raises to 60, Mai calls, and Minh calls 40 more.
3. **The flop** is K♥ 8♥ 4♣. Minh checks, Dũng bets 120 and Mai calls. Under Minh's buttons: "call 120 to win 430. You need to win 22% of the time." His hand reads "Ace high, with a flush draw". He calls.
4. **The river** is the jack of hearts. Minh bets 200, Dũng folds and Mai calls with a pair of kings. Minh wins 950 with an ace-high flush.
5. **The summary:** Dũng "raised before the flop and bet the flop to put the table under pressure"; Mai "called every bet with top pair". On the flop call: "A flush draw comes in about 35% of the time by the river, so the call paid."
6. Twenty hands later Minh leaves the table at +510. The next evening he continues the session on Hard.

## Playtest questions

Not planned while the game is private.

1. Without help, do players know when it's their turn, and what each button will cost?
2. Do they read the pot odds line? Does it change a call?
3. After 15 hands, can they tell the four styles apart? Which do they notice first?
4. After a summary, can they say why they won or lost the hand?
5. Does Normal feel fair? Does anyone suspect the opponents see their cards?
6. How long do they play, and would they come back?
7. Does a poker game feel out of place on this site to them?
