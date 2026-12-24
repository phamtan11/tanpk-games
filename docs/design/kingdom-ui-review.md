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

Since stage 4, an interaction test plays each screen by keyboard and by touch, and runs axe in each state. From stage 6 it also checks that every `id` on the page is unique.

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

### Round 1: Royal council, 2026-12-24

First build of the council, on the same page as Realm: the event, three advisors, four options, the decree and the seal, a second matter, and the adjourned council. The chamber is an SVG stand-in for painting A01, and the portraits are silhouettes.

The first shots showed two layout bugs before anything could be judged. Realm stayed on screen under the council, because a `display: grid` rule overrode `hidden`. And the council fell into the 72px column the folded tabs had left. With those fixed, the script found only the advisors' initials at 12px, now 13px. The shots covered the matter as it opens and the decree drafted with key 2.

Five biggest weaknesses, ranked:
1. **The seal has no visible result, and on phones the decree hides its own heading.** The sheet rose to 74% of the screen and slid under the kingdom bar, cutting "The decree" in half. And a player who has scrolled down to the options seals a decree whose effects change a bar that is off screen. The same happens at 1440 × 900, where drafting the decree scrolls the kingdom bar away.
2. **The label for the stand-in painting lands on things.** On phones it sits over "Royal council". On desktop it covers a corner of the options, and later of the decree.
3. **The whole decree gets a focus ring.** Focus moved to the section, so a gold and ink frame drew round it. It reads as a selected state and competes with the seal.
4. **The phone medallions are too small and crowd the name.** They were 84px, under the specification's 96px. Their 12px margin overflowed the 84px column, so the name touched the medallion.
5. **The event is wider than specified, and its text doesn't fill it.** The card was 800px with the narrative held to 62ch, which left an empty band on the right. Also, in forced colours, the stand-in chamber showed through behind every backplate.

Fixes:
1. **The sheet and the result.**
   - On phones the sheet sits between the kingdom bar, while that bar is on screen, and the tabs, at most 70% of the height. It's fitted again on scroll.
   - The page leaves room under the sheet, so every advisor can be scrolled into view above it.
   - After the seal, the decree shows "The realm now", with the new value of each measure that changed: "1,090 gold", "6 months of food", "stability 63".
2. **The label** sits in the room's empty top-right corner on desktop. Phones don't show it, because the footer already says the chamber is a stand-in.
3. **Focus moves to the decree's heading,** as the specification says. A heading that the script focuses draws no ring.
4. **Medallions are 96px, and 72px under 360px,** in a column wide enough for their margin.
5. **The event, the decree and the adjourned card are 760px,** and the narrative fills the card. Forced colours hide the chamber.

### Round 2: Royal council, 2026-12-24

Prototype version `1798110370-3a74`.

Shot in three states at every size:
- the matter as it opens
- an option tapped, after scrolling to it as a player would
- the decree sealed

The script now also checks that, after drafting, the decree's heading is really visible, and that after sealing the next button is. Both must not be under the kingdom bar, the tabs or anything else.

Five biggest weaknesses, ranked:
1. **On phones, the seal's message covered the next button.** The prototype's note toast announced the seal, on top of "The realm now" and "Next matter".
2. **"Change my choice" stayed after sealing.** A class's `display` rule overrode `hidden`, so a sealed decree still offered to change it.
3. **Keys 1 to 4 did nothing while an option had focus.** The page ignored keys typed in any input, radio buttons included. After "Change my choice" returned focus to an option, the specification's keys stopped working.
4. **In WebKit on a phone, the next button stayed below the sheet's fold after sealing.** WebKit didn't scroll the sheet to the focused button.
5. **The gold button on parchment had no edge.** Gold on parchment is 1.9:1, so "Next matter" looked like a highlight, not a button. The announcement also said "Sealed. gold down 150, food up 2", in lower case and without units.

Fixes:
1. **The seal is announced in a visually hidden live region:** "Sealed. Gold down 150, food up 2 months, stability up 2. Stability 63, uneasy." The decree shows the change itself.
2. **Hidden buttons stay hidden.**
3. **The number keys work** unless the focus is in a field that takes text.
4. **After sealing, the sheet scrolls** to the next button.
5. **On paper, the primary button has an ink border.**

After the fixes:
- **The script found nothing** in any of the three states, and Realm's shots are unchanged.
- **Interactions:** 50 checks pass in Chromium at 1440 and WebKit on an iPhone 15, with no page errors:
  - arrow keys move the choice without drafting, and Enter, a number key, a click or a tap drafts it
  - Escape returns to the options with focus on the chosen one, and does nothing once sealed
  - the seal updates the kingdom bar and can't be pressed twice
  - matter 2 has three options, and key 4 does nothing
  - "Close the council" leads to the adjourned council, with both decrees listed
  - back on Realm, the next step has moved on to the season's policy
- **axe:** no violations with the matter open, the decree drafted, the decree sealed, or the council adjourned.

What still needs work:
- **The chamber and the portraits are stand-ins.** The round after paintings A01 to A07 arrive will judge the screen's atmosphere, which the stand-ins can't.
- **LCP on a phone** waits for painting A01.
- **At 1440 × 900,** drafting the decree scrolls the kingdom bar out of view. Accepted: "The realm now" shows the effect where the player is looking.
- **On phones, the options start three advisors down.** Accepted: hearing the advisors before choosing is the game's learning goal.
- **With text spacing at 320px,** the seal is reached by scrolling inside the sheet, as the specification allows.

**Next:** gate 1. The owner looks at both screens in the prototype and approves their visual direction, or asks for changes.

### Gate 1, 2026-12-24

The owner approved the visual direction of Realm and the Royal council, and asked for stage 6 to start.

### Round 1: Treasury, Military, Diplomacy and Chronicle, 2026-12-24

First build of the four screens, on the same page as Realm and the council. The Chronicle includes the end of a year, a modal, and the end of the reign, a page. Shot at every size in seven states: Treasury, Military, Diplomacy, the Chronicle, its record tab, the end of a year, and the end of the reign.

Two bugs came first:
- **Military couldn't be found.** Its screen and the kingdom bar's military measure had the same id. The measures' ids changed.
- **On phones, Military showed under every screen.** A `display: flex` rule overrode `hidden`.

Five biggest weaknesses, ranked:
1. **The Treasury's charts look broken.** Three seasons on a twelve-season axis, with no starting value, read as missing data, not an early reign. And the ledger reads like a spreadsheet.
2. **Military shows the army's strength, but not whether it's enough.** 48 means nothing without the size of the threat. And Brenna's advice sits at the foot of the side panel, far from the spending she argues about.
3. **The Chronicle's entries are hard to scan.**
   - Default `h4` margins open large gaps between entries.
   - Each verdict sits at the far right, away from the advisor it judges.
   - The sample buttons wrap.
   - Cormorant's old-style figures make "year 1" read as "year ı".
4. **In WebKit on a phone, the end of the reign scrolls sideways.** The visually hidden tables behind the charts grow past their 1px width.
5. **The end of the reign's advice panel is half empty,** beside a full council's record.

Also seen:
- Diplomacy's timeline marked the current season with a class the council already used, so it took the council's styles.
- Kerrowan's letter mentions its offer of trade, with no way to act on it.
- In forced colours, the current tab's icon stayed gold.
- The ledger's total had no colour until the policy changed.

Fixes:
1. **The charts** show the value at the start beside the value now, and shade the seasons still to come, labelled "Ten seasons to come". The ledger's two tables went side by side.
2. **Military** gained a line under the army: "The raids need about 55 to stop, by Brenna's count. Wren puts it at 45." Two advisors' estimates, so the player weighs them. The option Brenna recommends says "Backed by Brenna".
3. **The Chronicle:**
   - heading margins are reset
   - verdicts come right after the advisor's name
   - the sample pages have their own section, "Samples", with full-width buttons
   - lining figures are set on `body`
4. **The hidden tables** sit inside a visually hidden `<div>`.
5. **The advice panel** gained a bar for each advisor: how often you followed them.

Also fixed:
- the timeline's class has its own name
- Kerrowan's letter links to the Treasury, and Dunmarch's to the council
- forced colours draw the current tab's icon in `CanvasText`
- the ledger is worked out once on load

### Round 2: the same four, 2026-12-24

Same sizes, browsers and states. The script found no errors, no sideways scrolling and no text cut off.

Five biggest weaknesses, ranked:
1. **The old-style figures are still there.** The setting on `body` doesn't reach the Cormorant headings, because their `font` shorthand resets `font-variant-numeric`.
2. **Side by side, the ledger's tables are cramped.** "The harvest" and "The season" wrap in the food table, and "Interest to Kerrowan's bankers" takes three lines.
3. **Military's "need" line is below the fold at 1440 × 900.**
4. **With text spacing at 320, the primary button is below the fold** on Treasury (at 739px) and Military (at 716px).
5. **At 1440, Diplomacy has an empty band** under its heading, beside the next step card.

Fixes:
1. **`lining-nums` on every element,** with `!important`.
2. **The ledger's tables are one above the other again,** ruled like an account book: hairlines between the money columns, and a double rule under the total. The line is now "Interest on Kerrowan's loan".
3. **Accepted.** The heading's line says the same thing above the fold ("Strength 48 against raids in Northmarch"), and the map's labels show each threat's level.
4. **Accepted,** as on Realm. The checklist asks for the button to be in sight at 1440, and reachable at 320.
5. **Accepted.** On wide screens the card is short, and the letters start right under it.

### Round 3: the same four, 2026-12-24

Prototype version `1798115777-9944`.

- **The script found nothing** in any of the seven states, at any size. The only targets under 44px are links inside sentences, which WCAG 2.5.8 exempts.
- **Looking at the shots:** the figures are lining, and the ledger reads as an account book at every width.
- **Interactions:** a new test of 105 checks passes in Chromium at 1440 and in WebKit on an iPhone 15, with no page errors:
  - G, T, M, D and H open each screen and put focus on its heading. They work from a switch, and wait while the end of a year is open.
  - Each policy setting changes the ledger's expected column, and the army's spending reaches the Treasury.
  - After the council, "Set the season's policy" opens Treasury with focus on the policy. The next step card follows the policy as it changes.
  - The council's sealed decrees appear under autumn, "Still to come".
  - The seasons, the tabs by arrow keys, and the disclosures on phones work.
  - The end of a year opens, closes with Escape, and returns focus. The end of the reign opens, and leads back.
  - The letters lead to the Treasury and the council.
  - The Royal council's 50 checks and Realm's checks still pass.
- **axe:** no violations on any of the seven screens, in Chromium at 1440 and in WebKit on a phone.
  - In forced colours, axe reports contrast failures. It compares the authored text colours with the forced white background; the shots show black text on white.

Found and fixed in this round:
1. **The Sael letter was named "120".** Its heading's id was also the id of the ledger's Sael cell, so `aria-labelledby` found the cell. The letters' ids changed, and the test now checks that every id on the page is unique.
2. **The kingdom bar's "More" button sat inside the measures' `<dl>`,** which axe reports on phones. It had been there since Realm's first round. It now sits beside the list, and the bar looks the same.
3. **Letter keys did nothing when focus was on a switch.** They now work from switches, as from radio buttons.
4. **A balanced season would have shown in green.** A total of 0 is now neither colour.
5. **Be Vietnam Pro has no tabular figures.** This was measured both from Google Fonts and from the portal's own `@fontsource` copy. Right-aligned columns already line up. The design system now says how a number that changes in place keeps its width.

Also: the epitaph on the end of the reign left its last word alone on a line. It's balanced now.

What still needs work:
- **The stand-ins:** Brenna's portrait on Military, and the medallions in the Chronicle, until the paintings arrive.
- **The charts** are drawn from sample numbers. Stage 7 draws them from the saved reign.
- **"End the season", "Begin year 2" and "Begin a new reign"** only say that they're gameplay, for stage 7.
- **With text spacing at 320,** the primary button is reached by scrolling on Treasury and Military.

**Next:** gate 2. The owner looks at the four screens in the prototype and approves them, or asks for changes.

### Gate 2, 2026-12-24

The owner approved Treasury, Military, Diplomacy and the Chronicle, and asked for no changes. The design stages are done.

**Next:** the paintings. When A01 to A07 arrive, the screens that show them get one more round: the Royal council, Military and the Chronicle. Gameplay (stage 7) comes after the Simulator's playtests.

### The game, stage 7 part 2, 2026-12-24

The prototype ported to Svelte, and reviewed in the real game rather than the artifact.

- **Shots:** a whole reign played by a script in the production build, every screen shot in Chromium at 1440 and in WebKit at 390. They match the approved prototype: the title card, How to play, Realm, the council, the decree before and after the seal, the adjourned council, Treasury, Military, Diplomacy, the Chronicle and its record, the end of a year, and the end of the reign.
- **Checks:** `e2e/kingdom.spec.ts` runs axe on every screen, in Chromium and WebKit, and checks Realm, the council, the decree and Treasury at 320px with wider text spacing, and the seal, the options and the stability meter in forced colours.

Found and fixed in this round:
1. **After a reload in the policy step,** the next step's card asked to set the policy again. The save now keeps the policy being set, and the card offers "End the season".
2. **At 320px with wider text spacing, "Stability" ran out of the kingdom bar.** Below 360px, gold and food share a row, and stability takes the next.
3. **Diplomacy's letters stretched to the height of the frame,** and left a gap under the last one. They now sit at the top.
4. **Spaces went missing** between a name and the next word, as in "Wren will speak", once the markup was reformatted. Each needed space is now written out.
5. **A threat's trend began with a lowercase name.** It's reworded: "The ships of Sael patrol while Sael trades with Halvorne."

What still needs work:
- **The stand-ins:** the council chamber, the portraits and the title painting, until the paintings arrive. Each screen that shows one gets one more round then.
- **Screen readers:** still to try with VoiceOver and NVDA.
- **LCP** on a throttled phone, once the council has its painting.

**Next:** a playtest of 5 players.

### Vietnamese, 2026-12-25

The game's text is now Vietnamese. A whole reign was played by a script in the production build, and every screen shot at 1440, 390 and 320.

Found and fixed:
1. **The game's name broke inside "Hội đồng"** on the title card at 390. The heading now balances its lines, with more room between them for the accents. The title at the end of the reign does the same.
2. **"Vương quốc" wrapped in the phone's tab bar** at 390. A longer name now takes more of the bar.
3. **The council's key hint split** as "Phím 1 đến / 3" at 320. It now moves to the next line whole.
4. **The pause menu split "Âm thanh", "Rời trò chơi" and "tạm dừng"** at 320. Its row wraps instead, and "tạm dừng" holds together.
5. **"Năm 1" broke under the end-of-reign charts** at 320. Below 360px, they're one to a row.

Found, older than this change, and left: on a phone, the season's policy card on Military is narrower than the screen.

**Next:** the owner proofreads the Vietnamese.
