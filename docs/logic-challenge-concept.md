# Logic Challenge: concept

*Puzzle & Logic. Working title. Alternatives: "Missing Piece", "The Ninth Piece".*

The third game, and the first in Puzzle & Logic (product-vision.md). It follows the template in game-design-guidelines.md §10.

**Prototype:** "Logic Challenge prototype", https://claude.ai/artifact/NPQ5KJ4UsJcHmvakzwtM7S. It plays rounds of ten generated grids and today's five grids, with the hint, the explanations and the share text. It's private to you until you share it.

**Pitch:** One missing piece per grid. Find the rule, then break your own record.

**Core verb:** complete. Find the rules a grid follows, then pick the one piece of four that fits all of them.

**Player fantasy:** the click when a rule shows itself, and being sure of an answer instead of guessing.

**Learning goal:** spotting the rule behind a pattern, and checking it against all the evidence before you commit. We'd notice it when:

- the level a player settles at rises over sessions
- they can say a rule in their own words after a round (playtests)

## Pieces and rules

A grid is 3 by 3, and each cell holds a piece: one to four shapes on a white card. A piece has four features:

| Feature | Values |
|---|---|
| Shape | circle, square, triangle, hexagon (the portal's four category shapes) |
| Number | 1, 2, 3 or 4 shapes |
| Size | small, medium, large |
| Fill | empty, half-filled (the lower half), filled |

There is no colour in the puzzle. Every piece can be said in words: "2 small half-filled triangles".

Each feature either follows a rule or is the same in every piece. A rule holds along every row, or, at the higher levels, down every column:

| Rule | Features | Example |
|---|---|---|
| Stays the same | all | Along each row, the shape stays the same. |
| Steps | number, size, fill | Along each row, the number of shapes goes up by one. |
| Takes turns | all | Each row and each column has one circle, one square and one triangle. |
| Adds up | number | In each row, the last piece has as many shapes as the first two together, or the first minus the middle. |

## Loops

| Loop | Length | Content |
|---|---|---|
| Moment | 20–90 s | Read the grid, pick one of four pieces, then see it drop into the gap with the rules in plain words |
| Round | about 6 min | Ten grids that climb as you win, then a summary: points, grids right, highest level, best, rules found |
| Return | Days | Today's grids: the same five for everyone, with a result to share |
| Mastery | Weeks | Highest level and best round, and the 13 rules to find (each rule-and-feature pair, such as "Numbers add up") |

## Levels

One lever changes at each level (guidelines §5):

| Level | What changes | Lever |
|---|---|---|
| 1 | Two features follow rules: one stays the same along each row, one steps. The gap is at the bottom right. | |
| 2 | "Takes turns" joins. | New rule |
| 3 | The gap can be anywhere. | Information hidden |
| 4 | Three features follow rules. | Things at once |
| 5 | "Adds up" joins. | New rule |
| 6 | One rule runs down the columns. | Direction |
| 7 | All four features follow rules, along rows or down columns. | Things at once |

**The staircase:** each round starts at level 1, so the first minute is winnable. Every right answer climbs a level until the first miss. A grid answered after a hint counts as right here, though it scores half. After that, two right in a row climb one level, and a miss drops one. A perfect round goes 1, 2, 3, 4, 5, 6, 7, 7, 7, 7.

## Every grid is fair

Grids are generated, not written, so the generator checks every grid before showing it, and throws away any that fails:

1. **One answer.** The eight pieces settle every feature of the missing one. A solver tries each value against every rule the game knows, and some looser ones a player might use: rows holding the same values in any order, and steps that differ from row to row. It reads along rows and down columns. Exactly one value may fit.
2. **No copying.** The answer never repeats a piece in its row or column.
3. **Balanced options.** The wrong pieces differ from the answer in one or two features, and each feature that varies among the four pieces is right in exactly two of them. So the odd one out, or the most common value, gives nothing away. Puzzle sets built for AI research had this flaw: in RAVEN (2019), the answer could be found from the options alone, as the one sharing the most common values. I-RAVEN (Hu et al., 2021) fixed it the same way, by splitting each feature evenly across the options.
4. **Plausible wrong values.** A wrong value is one the grid shows, seen as often and as near the gap as the right one where possible.
5. **No habit solves most grids.** The tests play shallow habits on thousands of grids per level:
   - copy the neighbours, or avoid them
   - pick the most or least familiar features
   - count to three
   - pick what's missing from the row

   From level 2, none may be right more than half the time (guessing is a quarter). Counting to three is fair reasoning when values take turns, so it may find one feature of a grid, but never two.

**What the prototype found:** the first version could be solved by counting. A value that appears only twice in the grid was the answer in 96–100% of grids from level 3. Rules 3 to 5 above fixed that. Over 70,000 grids (10,000 per level):

- no grid had two answers
- from level 2, no habit was right more than 50% of the time
- at level 1, the warm-up, copying the neighbours was right 55% of the time

A grid takes about a millisecond to make on a laptop, and 30 ms at worst.

## Feedback

- **Every pick:** the piece drops into the gap. Right or wrong comes with a sign and a word, then the grid's rules in plain words.
- **A wrong pick names the rule it breaks:** "Your piece has filled shapes; the gap needs empty shapes. Along each row, the fill stays the same." Then the next grid is a level easier.
- **Hint:** shows one rule and crosses off the two pieces that break it. The grid then scores half.
- **Sound** (Web Audio, as in Vocabulary Challenge): right, wrong, a new level, end of round. Never the only signal.

## Scoring

| Event | Points |
|---|---|
| Right | 100 × the grid's level |
| Right after a hint | 50 × the grid's level |
| Wrong | 0, and nothing is taken away |

A perfect round scores 4,900. There's no timer: there's time to check every row, and speed isn't scored. The "How to play" screen shows this table, generated from the same constants that unit tests check.

## Screens

| Screen | Content |
|---|---|
| Title card | Play a round, Today's grids, How to play. Best round, highest level, rules found (for example 6 of 13). |
| How to play | Shown before the first round, then on demand. Three tips and the scoring table. Level 1 is the guided start: two simple rules, a gap at the bottom right. |
| Grid | The board, four pieces (keys 1–4), Hint (H), the round's progress, level and points |
| After a pick | The answer in place, the rules, why a wrong pick is wrong, Next grid (Enter) |
| Result | Points, grids right, highest level, best, new rules found. Play another round is the main button. |

- **Pause:** a grid has no timer, so pausing is implicit. The shell's pause still saves.
- **Saving:** after every grid. A round is saved as its seed and results, and rebuilt by replaying them, as the Simulator does. Reopening offers Continue.
- **Shelf:** "Grid 4 of 10, level 3" during a round, "3,400 points, level 6" after it, "4 of 5, Today's grids" for the day.

## Today's grids

- Five grids, levels 3 to 7, the same for everyone that day: the date seeds them, so no server is needed.
- A day's first finish is its result. Best round and highest level don't change.
- **Share text:** `Logic Challenge, 24 Dec 2026: 4/5, 1,900 points`, then a square for each grid, then the detail page's address. The squares are 🟦 right, 🟨 right after a hint and ⬜ missed. It never shows a grid.
- The date is written as in Vocabulary Challenge's share text. The date and the copy and share helpers are in the platform (`shortDay`, `longDay`, `copyText`, `shareTextSheet`), shared by both games. The copy button itself stays in each game, as each has its own look.

## Replayability

From strongest to weakest (guidelines §6):

1. **Mastery:** the level a player reaches, and their best round
2. **Variation:** grids are endless, and today's are shared
3. **Collection:** the 13 rules to find

## Content model

Grids are generated from a seed, so there are no words, sentences or scenes to review. The only text is the rule sentences and How to play. The quality bar is held by tests, not reviewers.

```ts
type Feature = 'shape' | 'count' | 'size' | 'fill';
interface Piece { shape: 0 | 1 | 2 | 3; count: 1 | 2 | 3 | 4; size: 0 | 1 | 2; fill: 0 | 1 | 2 }
interface Rule {
  feature: Feature;
  kind: 'same' | 'steps' | 'turns' | 'adds';
  along: 'row' | 'column';
  step?: 1 | -1;                 // steps
  op?: 'plus' | 'minus';         // adds
}
interface Grid {
  level: number;
  seed: number;
  rules: Rule[];                 // the features that follow a rule; the rest are the same everywhere
  cells: Piece[];                // 9, row by row
  gap: number;                   // 0–8
  options: Piece[];              // 4
  answer: number;                // index into options
}
```

## Tech

- **DOM and SVG with Svelte 5** (technical-architecture.md §5). Each piece is a small inline SVG drawn in `currentColor`. The board is a CSS grid, and the pieces to choose from are buttons. No canvas.
- **Logic:** the generator, solver, levels, staircase, scoring, today's grids, saved data and rules found, as pure functions in `src/logic`, unit-tested at 90% coverage. Randomness comes from the platform's `createRng`.
- **Size:** the chunk should be around 30–40 KB gzipped, against the 120 KB budget.

## Visual identity

- **Palette:** puzzle blue `#0078BF` as the field, with faint drafting lines around the board; a navy board; white cards with navy shapes. Yellow `#FFE800` outlines the answer and fills the main button. Results use the portal's green and orange chips, each with a sign.
- **Type:** Chakra Petch for headings and numbers (its cut corners echo the square, Puzzle's shape; it has Vietnamese, checked on Fontsource), with Be Vietnam Pro.
- **Signature element:** the 3 × 3 board with a dashed gap, and the right piece dropping into it. The pieces are the portal's four shapes, so the game is built from the brand.
- **Contrast:** white text on the blue is 4.7:1, and any line behind it drops that below 4.5:1. So text sits on plain blue, navy or white, never on the drafting lines.

## Accessibility notes

- **Playable with a screen reader.** Every cell is described ("Row 2, column 3: 2 small half-filled triangles"), and so is every piece ("Piece 1: …"). The rules are about features with names, so a listener can solve a grid from the words alone.
- **Keyboard:** keys 1–4 to pick, H for the hint, Enter for the next grid. Targets are at least 44px.
- **No colour in the puzzle,** so colour blindness doesn't matter, and forced colours keep every shape (`currentColor`). The level ladder and the answer outline switch to system colours.
- **No timer at all.**
- **Motion:** with reduced motion, the drop into the gap is an instant swap.
- **Small screens:** at 320px, the board's cells are about 80px, and the four pieces sit two by two. The smallest shape is 22% of a card, so a half fill is still visible.
- After a pick, focus moves to the result ("Not this one"), which reads the rule the pick broke with it. A polite `aria-live` region announces the hint and the next grid's level, which don't move focus.

## MVP scope

| In | Out (later) |
|---|---|
| 4 features, 4 kinds of rule, 7 levels | More features: position, rotation, lines that add or cancel out |
| Rounds of 10 on the staircase, the hint, explanations | Pieces with two layers, each with its own rules |
| Today's grids with a result to share | A timed mode |
| Best round, highest level, 13 rules to find | A level picker, practice on one chosen rule |
| Keyboard and screen reader play, Web Audio sounds | A Vietnamese interface (after version 1, open question 2) |

## Example player journey

1. Lan opens Logic Challenge on a phone and taps "Play a round".
2. **Grid 1, level 1:** each row keeps one shape, and the number of shapes goes up by one. Lan picks 3 triangles: right, +100, and the next grid is level 2.
3. **Grid 5, level 5:** "Adds up" appears for the first time. Lan takes the hint, which says "In each row, the last piece has as many shapes as the first two together" and crosses off two pieces. Lan finds the fill rule: right, +250.
4. **Grid 6, level 6:** one rule runs down the columns. Lan picks a piece that fits its row but not its column. The explanation shows "Down each column, the shapes get bigger", and the next grid is a level easier.
5. **End of round:** 2,750 points, 8 of 10 right, highest level 6, and "Numbers add up" is a new rule found. Lan plays another round.
6. **The next day:** Today's grids, 4 of 5. Lan copies the result into the team chat: `🟦🟦🟨🟦⬜`.

## Playtest questions

1. Without help, do players see within 30 seconds that every row follows the same rules?
2. After a wrong pick, do they read the explanation, and does it change their next pick?
3. Does anyone defend a different answer with a reason? Each one is a rule the solver doesn't know yet, so it gets added.
4. Where does the staircase settle, and does a round feel too long or too short?
5. Can they put a rule into their own words after a round?
6. Would they come back for today's grids?
