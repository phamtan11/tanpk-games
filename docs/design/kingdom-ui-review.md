# Kingdom Advisor: UI review

*Stages 3 to 6 of the Kingdom Advisor plan. Every round of review on the prototypes, and later on the game, is logged here.*

## How a round works

The brief asks for review by screenshot: look, find the biggest problems, fix them, and look again. A round goes like this:

1. **Shoot.** Playwright takes screenshots of the screen under review, in Chromium and in WebKit:
   - 1440 × 900 (desktop)
   - 390 × 844 (phone, the iPhone 15 profile)
   - 320 × 640 (small phone), plus the same with WCAG 1.4.12 text spacing applied
   - forced colours, in Chromium only
   - reduced motion
2. **Judge.** Check each shot against the criteria below, and against [the art direction](kingdom-art-direction.md). Name **the five biggest weaknesses**, ranked, each with the reason it matters.
3. **Fix** them in the prototype.
4. **Shoot again** at the same sizes, and compare. A fix that breaks something else is a weakness for the next round.
5. **Log** the round below. The screenshots are kept with the prototype, not in git.

**How many rounds:**
- each primary screen gets at least two rounds before gate 1
- when the real paintings replace the placeholders, one more round
- the other four screens get the same treatment before gate 2

**Measured as well:**
- contrast of every text pair (against the design system's tables)
- the council screen's LCP on a phone, in Lighthouse with 4G and CPU throttling. The target is under 2.5 s.

## Criteria

From the brief, in the order it lists them:

| Criterion | What we look for |
|---|---|
| A premium strategy game, not a dashboard | Could this pass for a screen from a well-made commercial strategy game? Is anything a stock web component? |
| Visual hierarchy | Does the eye land first on the next step, then the main information? |
| Atmosphere | Does it feel like a candlelit council chamber at night? |
| Readability | Is every line easy to read at its size, over its surface? |
| Consistency | Do the same things look the same on every screen? |
| Spacing | Even rhythm from the spacing scale, with no cramped or floating elements |
| Typography | Cormorant for voice and titles, Be Vietnam Pro for data. Line length. Sizes from the scale. |
| Use of artwork | Does the painting add mood without fighting the text? |
| Colour harmony | Within the proportions in the art direction: gold sparing, one Strategy line |
| Mobile | Does the phone layout feel designed, not squeezed? |
| Accessibility | Contrast, focus, keyboard order, the screen reader's order, 44px targets, forced colours, reduced motion |

## Gates

| Gate | When | Who | What is approved |
|---|---|---|---|
| Gate 1 | After stages 3 to 5 | The owner | The visual direction of Realm and Royal council |
| Gate 2 | After stage 6 | The owner | Treasury, Military, Diplomacy and Chronicle |
| Stage 7 | After the Engineering Manager Simulator's playtests, about 18 January 2027 | The owner | Starting gameplay |

## Log

No rounds yet. The first is on the Realm prototype, in stage 3.

Each round is logged in this shape:

```
### Round N: <screen>, <date>

Prototype version: <artifact version id>
Sizes shot: …

Five biggest weaknesses, ranked:
1. … (why it matters)
…

Fixes:
1. …

After: <what improved, what still needs work, anything new that broke>
```
