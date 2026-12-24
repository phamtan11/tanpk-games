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
5. **Log** the round below. Screenshots aren't kept: the log says what they showed, and any version of the prototype can be shot again.

**How many rounds:**
- each primary screen gets at least two rounds before gate 1
- when the real paintings replace the placeholders, one more round
- the other four screens get the same treatment before gate 2

**Checked by the script as well,** at every size:
- console errors
- sideways scrolling
- text cut off by its box
- text under 13px, and Cormorant under 20px
- controls smaller than 44 × 44 px
- whether the primary button is in sight without scrolling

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

**The prototype:** "Kingdom Advisor prototype", https://claude.ai/artifact/EAL5iYqKZ8wu3QETiPjUaR, a private Claude artifact. It's one page of HTML, CSS and SVG with the design system's tokens. Fonts come from Google Fonts there; the game will serve its own.

### Round 1: Realm, 2026-12-24

First build. Shot in Chromium at 1440 × 900, 390 × 844 (iPhone 15), 320 × 640, 320 × 640 with text spacing, forced colours at 1440 and 390, and reduced motion. Shot in WebKit at 1440 and 390. No console errors, and no sideways scrolling anywhere.

Five biggest weaknesses, ranked:
1. **The next step is out of sight.** At 1440 × 900, "Convene the council" sits at the foot of the navigation, 80px below the fold. The council card that announces it has no action. The screen's first priority is the one thing a player can't see.
2. **On a small phone, the chrome takes the screen.** At 320 × 640, the kingdom bar (228px), the floating button and the navigation bar leave about 200px for the screen. The council card comes after the map, against the specification's order.
3. **The measures are broken.** Military and happiness lay out differently from the others, and the stability meter is squeezed into the icon's 24px column. On phones the word "uneasy" is hidden, so stability is a bare number.
4. **The map's labels collide.** The neighbours' arms sit on top of their names ("nmarch", "rrowan"). Warning icons cover their words. Rivers run through "Crown Vale", "Northmarch" and "Riverholds". The field marks look like menu icons. Foreign land is barely darker than the kingdom, so the kingdom doesn't stand out.
5. **The small text breaks its own rules.** Navigation labels are 12px, under the 13px floor. At 320px with text spacing, "Diplomacy" runs into "Chronicle". The placeholder initials are Cormorant at 16px.

Also seen:
- in forced colours, the gold icons are pale on white
- the regions take two rows, with Saltmere alone on the second

Fixes:
1. **The next step card.** The primary button moved into the council card. The card became the next step card, at the top of the side panel on desktop and first on phones. The floating button on phones is gone.
2. **A compact kingdom bar on phones.** The name and season share one line, and three measures and More share one row. The kingdom bar went from 228px to about 115px at 320.
3. **The measures.** One grid for all five, the meter in the value's column, and the stability word always shown.
4. **The map.**
   - Arms and icons no longer take the map's full size: a CSS selector matched them by mistake.
   - Labels moved off the rivers.
   - Furrows replaced the field marks, and Kerrowan has farmsteads.
   - Foreign land is darker and more strongly hatched, and the kingdom's washes are lighter.
   - The map has an engraved inner edge.
5. **The small text.** The navigation labels are 13px and may break inside a word when spaced wider. The initials are Be Vietnam Pro 13px.

Also fixed: forced colours draw the icons in `CanvasText`, and the regions are one row of five, with the name over the state.

### Round 2: Realm, 2026-12-24

Same sizes and browsers. The script found nothing: no errors, no sideways scrolling, no text under its floor, and every control at least 44px. The primary button is in sight at 1440, 390 and 320.

Five biggest weaknesses, ranked:
1. **On a phone, the next step card fills the first screen.** At 390 the card's lede, the matters' wrapped lines and the button push the map, which is this screen's picture, entirely out of sight.
2. **The navigation column is a plank.** Under five tabs, the oak runs empty to the bottom of the page. The category's green appears only in the map's borders.
3. **The card repeats itself.** "Two matters before the council this autumn" says what the list under it shows. It also pushes the neighbours further below the fold.
4. **Forced colours: the navigation's icons stay pale.** A more specific rule kept their colour.
5. **A town marker sits on "Saltmere".** And the reign has no visible progress anywhere, though the concept leans on "a year is a natural stopping point".

Fixes:
1. **A compact card on phones.** Each matter takes one line, with "will speak" for screen readers only, and smaller icons.
2. **The reign's progress.** 12 squares in three years of four, in Strategy green, sit under the tabs, with "Season 3 of 12, year 1 of 3" in words. This also fixes weakness 5's second half.
3. **The lede is cut.** The list keeps an accessible name, "Two matters this autumn".
4. **The forced-colours rule** now reaches the navigation's icons.
5. **The town moved.**

### Round 3: Realm, 2026-12-24

The script found nothing. Looking at the shots:

1. **The reign's progress isn't visible.** It sat at the foot of the navigation column, which runs the full height of the page.
2. **"Will speak" breaks into a column of its own on desktop.** The visually hidden span became a separate flex item.
3. **On phones the next step card comes before the screen's heading.** A screen reader would hear the card before "Realm, heading level 2", against the specification's order.
4. **The prototype had a `<main>` of its own.** The portal's play page already has one, and the game must not add a second.
5. **The neighbours start below the fold at 1440 × 900.** They're the fourth priority, so this is accepted. Space would have to come from the map, the first screen's picture.

Fixes:
1. **The reign** sits under the tabs, after a rule.
2. **The names and "will speak"** are one item.
3. **A new grid.** The heading, the next step card, the map and the side panel each have a place: heading and card side by side on desktop, one after another on phones. The DOM order is heading, card, map, side panel.
4. **The game is a `<div>`** inside the portal's `<main>`.

### Round 4: Realm, 2026-12-24

Prototype version `1798108940-e82b`.

- **The script found nothing.** That includes the 320 × 640 shot with text spacing, where the next step card's button is reached by scrolling, as expected.
- **Interactions,** in Chromium and WebKit:
  - choosing a region opens its panel, outlines it on the map in ink, and sets `aria-expanded`
  - Escape closes the panel and returns focus to the region's button
  - the screen keys and C work
  - More shows military and happiness on a phone
- **Fixed in this round:** pressing T, M, D or H marked that tab as current, though only Realm is drawn. Now the keys only announce that the screen comes in stage 6.
- **What still needs work:**
  - **The advisors' medallions** are lettered placeholders until the portraits arrive. Then there will be one more round.
  - **With text spacing at 320px,** the navigation labels break inside words ("Diplo-macy"). Nothing is lost, and only the most spaced-out reading does it.
  - **At 1440 × 900,** the band under the region buttons is empty, and the neighbours are below the fold.
  - **LCP on a phone** waits for the council screen, which has the paintings. Realm has none.

**Next:** the Royal council prototype (stage 4), then gate 1.
