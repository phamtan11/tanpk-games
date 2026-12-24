# Kingdom Advisor: screen specifications

*Stage 2 of the Kingdom Advisor plan. Components and tokens are in [kingdom-design-system.md](kingdom-design-system.md). The game's rules are in [kingdom-advisor-concept.md](../kingdom-advisor-concept.md).*

**Language.** The game is played in Vietnamese. The strings quoted below are in English to show what each one says; the words on screen are in the game's source. Vietnamese stacks accents above and below letters, so a display heading that can wrap takes a line height of at least 1.15.

Six screens. Realm and Royal council are the primary screens: they were prototyped first (stages 3 and 4), and the owner approved their look on 24 December 2026 (gate 1). The other four were drawn in stage 6, and the owner approved them on the same day (gate 2).

Each screen is described at three widths:
- **Desktop,** 1440 × 900
- **Phone,** 390 × 844
- **Small phone,** 320 × 640, which must still work with the reader's own text spacing (WCAG 1.4.12)

## The frame every screen shares

From the top down:

1. **The portal's top bar:** Back, the title "Kingdom Advisor" (the page's `h1`), Sound and Pause. It's the same on every game.
2. **The kingdom bar:** emblem, name, season, the five measures and stability (design system, "Kingdom bar").
3. **The screen's heading,** an `h2`, with a line that sums the screen up.
4. **The next step card,** with the primary button (design system, "Next step card"). On desktop it's at the top of the side panel, and on phones it comes right after the heading.
5. **The screen.**
6. **The kingdom navigation:** on desktop, tabs down the left side with the reign's progress under them; on phones, an oak bar along the bottom.

The game sits inside the portal's `<main>`, so it has no `<main>` of its own.

**The primary button** is always the season's next step:

| Phase | Label |
|---|---|
| A council is due | "Convene the council" |
| The council is done | "Set the season's policy" |
| The policy is set | "End the season" |

**Wide screens.** Diplomacy and the Chronicle use the full width under the heading. Their next step card sits beside the heading and shows only its title, the primary button and what follows. The end of the reign has no next step card.

**The policy step.** "Set the season's policy" opens Treasury: see Treasury, "Interaction".

**The URL.** Moving between screens doesn't change the URL. The screen is part of the saved state, so a reload comes back to it.

**Keyboard:**

| Key | Does |
|---|---|
| Tab / Shift+Tab | Moves through the screen in reading order |
| G | Realm |
| T | Treasury |
| M | Military |
| D | Diplomacy |
| H | Chronicle (history) |
| C | Convene the council, when a council is due |
| 1–4 | Chooses an option in the council |
| Enter | Activates the focused control |
| Escape | Closes a modal or a toggletip, or steps back from the decree |
| ? | Opens How to play |

Letter keys only work when focus isn't in a text field, and while no modal is open. They work from a radio button or a switch. They're listed in How to play. They're single keys without modifiers, so the game has a setting to turn them off (WCAG 2.1.4).

**Screen reader.** Moving to a screen:
1. focus goes to its `h2`
2. the live region announces nothing extra, since the heading is enough

## Title card and How to play

Every game has a title card. Here, it's the title painting (P1 in the manifest) under a night scrim at 75%, with:
- **the title:** "The Crown & The Council"
- **a line:** "Your council always has advice. Work out whose interests it serves."
- **the buttons:**
  - "Begin your reign" as the primary
  - "How to play"
  - when a reign is saved, "Continue: year 2, summer" is the primary instead, with "Begin a new reign" and a note that beginning one ends the reign in progress
- **the last reign,** when one has ended: "Your last reign ended after 12 seasons: the Prudent.", with a link to read its last page

Until the painting arrives, an SVG of the emblem on emerald stands in.

**How to play** is a modal of 5 short steps:
1. Hear the council.
2. Check what each advisor wants.
3. Choose, and seal the decree.
4. Set the season's policy.
5. Read the Chronicle to see who was right.

It closes with the list of keys, and the switch that turns the letter keys off. It opens by itself before the first reign.

---

## 1. Realm (kingdom overview)

**Purpose:** see the state of the kingdom at a glance, and what needs a decision.

**Data shown:**
- the map, with each region's state: unrest, hunger, raids
- the season, with the next step
- threats, with their levels
- neighbours, with relations
- the last decree's effects, and effects still to come ("2 effects due next season")

**Visual priority:**
1. the next step (the next step card: "The council awaits", the two matters, and the primary button)
2. the map and its warnings
3. what changed last season
4. the neighbours

### Desktop, 1440 × 900

```
┌ Portal top bar ─────────────────────────────────────────────────────────┐
├ Kingdom bar: emblem · Halvorne · Spring, year 1 │ 5 measures · stability ┤
├──────┬────────────────────────────────────────────────┬─────────────────┤
│ Tabs │  Realm · Five regions: one hungry, one raided.  │ The council     │
│ Realm│  The map (SVG, 16:10)                           │  awaits         │
│ Treas│   regions washed in soft colour, names and      │  2 matters, the │
│ Milit│   warnings as text over it                      │  advisors' faces│
│ Diplo│                                                  │ [Convene the   ]│
│ Chron│                                                  │ [council       ]│
│ ──── │                                                  │ ─────────────── │
│ The  │ ┌Fenlands┐┌Northmarch┐┌Crown Vale┐┌River…┐┌Salt…┐│ Last season     │
│ reign│ └Hungry──┘└Raided────┘└Calm──────┘└──────┘└─────┘│  effects chips  │
│ ■■□□ │                                                  │ Neighbours      │
└──────┴────────────────────────────────────────────────┴─────────────────┘
```

- **Columns:** the tabs are 208px, and the side panel is 372px. The map takes the rest, about 800px at this width.
- **The map:**
  - sits on parchment, in an oak frame with a gold rule, with a compass rose in the sea
  - regions are washed in soft colour, and the neighbours are darker and hatched, so the kingdom stands out
  - the kingdom's border is a solid Strategy green line, and the borders between regions are dashed
  - region and neighbour names are text over the map, in Cormorant 22px, so they stay readable at any size. Neighbours have their arms beside their names.
  - a warning on a region is a red wax tag with an icon and a word ("Hungry")
- **Under the map:** the five regions as a row of buttons, each with its name over its state. Warnings come first.
- **Below the fold at 900px:** the neighbours, at the bottom of the side panel.

### Phone, 390 × 844

- **Kingdom bar:** the name and season on one line. Gold, food and stability, plus "More".
- **The screen scrolls:**
  1. the heading and its line
  2. the next step card, compact: each matter on one line with the advisors' medallions and names ("will speak" is for screen readers only)
  3. the map, at full width and 16:10, with only the warning tags over it
  4. the regions, in two columns
  5. last season
  6. neighbours
- **Bottom:** the navigation bar. No button floats above it: the next step card already holds the primary button, and a floating one took a fifth of a small screen.

### Small phone, 320 × 640

- **The map** is still shown, at 288px wide. Its warning tags give way to the region list below 360px.
- **Must work:**
  - no sideways scrolling
  - the primary button visible without scrolling
  - the navigation bar doesn't cover the last item, since the content has bottom padding equal to the bar

### Interaction

- Each region is a button in the list under the map (`aria-expanded`, controlling the region's panel). Hovering or focusing a list item highlights its region. Clicking a region on the map does the same as clicking it in the list: it opens a small panel for the region, with its state and the related screen ("Hungry: see the Treasury's food stores").
- The map itself is a figure, labelled by the line under the heading: "Five regions: one hungry, one raided." Its drawing is hidden from screen readers, since the list says the same.
- Escape closes the region's panel and returns focus to its button.

### Screen reader

In order:
1. "Realm, heading level 2"
2. the council's summary and its button
3. the map's caption
4. the list of regions
5. last season's effects
6. the neighbours

### Empty and edge states

- **No council due:** the side panel says "No matters before the council this season. Set the policy."
- **The first season:** "Last season" says "Your reign begins this spring."

---

## 2. Royal council

**Purpose:** hear the advisors on one event, choose, and seal the decree. This is the heart of the game, and the screen the brief most wants to impress.

**Data shown:**
- the event: title, season, kind, what happened, what led here
- 2 or 3 advisors, each with a portrait, their agenda and their advice
- 2 to 4 options, each with effects and who backs it
- the decree, once an option is chosen
- the count of matters ("Matter 1 of 2")

**Visual priority:**
1. the event
2. the advisors' faces and words
3. the options
4. the seal, once chosen

### Desktop, 1440 × 900

```
┌ Portal top bar ─────────────────────────────────────────────────────────┐
├ Kingdom bar ────────────────────────────────────────────────────────────┤
│ ░░░░░ painted council chamber (background, night scrim at the edges) ░░ │
│ ┌ Royal council · Matter 1 of 2 ┐  (a plaque, top left)                 │
│ └───────────────────────────────┘                                       │
│         ┌─ Event (parchment, centre, 760px) ───────────┐                │
│         │ Harvest                                      │                │
│         │ Grain for the Fenlands                       │                │
│         │ narrative…                                   │                │
│         │ Because the Fenlands' harvest failed.        │                │
│         └──────────────────────────────────────────────┘                │
│  ┌Portrait┐ "Buy now, before…"   ┌Portrait┐ "Wait. Prices…"  ┌Portrait┐ │
│  │ Tomas  │ Wants: full          │ Odran  │ Wants: a full    │ Wren   │ │
│  └────────┘ granaries            └────────┘ treasury         └────────┘ │
│ ┌ Options (parchment shade, a row of 2–4) ────────────────────────────┐ │
│ │ 1 Buy all now  │ 2 Buy half now │ 3 Wait for prices │ 4 Ask Kerrowan│ │
│ │ −300 gold ...  │ −150 gold ...  │ ? gold, in winter │ ? Kerrowan    │ │
│ └─────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Tabs:** the navigation tabs collapse to icons on this screen, to give the room space, but keep their labels as tooltips and accessible names. The council is a moment, not a place to browse.
- **The background** is the painted chamber, with a vignette. Every text sits on parchment or a scrim.
- **The heading** is a plaque at the top left: "Royal council" in Cormorant, and "Matter 1 of 2 · Autumn, year 1" beside it.
- **When an option is chosen,** the decree takes the options' place, with the seal at its foot. "Change my choice" returns to the options.
- **After the seal,** the decree shows "The realm now": the new value of each measure that changed, as chips ("1,090 gold", "6 months of food"). Then a primary button, "Next matter: …", or "Close the council" after the last. At 1440 × 900 the decree can push the kingdom bar off screen, so this line is where the player sees the effect.
- **The painting's placeholder label,** while there is one, sits in the room's empty top-right corner, and isn't shown on phones.

### Phone, 390 × 844

1. **Matter 1 of 2,** and the event on parchment, at full width, with the vignette hidden.
2. **The advisors,** one after another, each with:
   - a medallion portrait (96px)
   - the name and role, then the agenda
   - the advice in italic
3. **The options,** stacked, each at full width.
4. **The decree,** as a sheet rising from the bottom, at most 70% of the height, with the seal and "Change my choice". It sits between the tabs and the kingdom bar, while that bar is on screen, and is fitted again on scroll. The page leaves room under it, so every advisor can still be scrolled into view above it.

The background painting uses its 4:5 crop, darkened behind the scroll.

### Small phone, 320 × 640

- Portraits drop to 72px. On every phone, the speech goes under the name instead of beside it.
- Option effects wrap onto a second line. No chip is cut.
- The decree sheet scrolls inside itself if the text is spaced wider. The seal is always reachable.

### Interaction

- **Reading order:** the event, then the advisors, then the options. Choosing is a radio group, so arrow keys and 1–4 both work, the number keys also while an option has focus. Arrow keys only move the choice; Enter, Space, a click or a tap drafts the decree. Hovering or focusing an option outlines the advisors who back it and dims the others' portraits.
- **Choosing:** opens the decree, and focus moves to its heading. Escape, before the seal, returns to the options with focus on the chosen one. Sealing applies the effects and announces them in a visually hidden live region, not a toast, since the decree already shows them. Then the next matter appears, or the council closes with "The council is adjourned" and the primary button moves on to the policy.
- **Undo:** nothing happens until the seal. Once sealed, the decision is in the Chronicle and can't be changed.

### Screen reader

In order:
1. "Royal council, heading level 2. Matter 1 of 2."
2. "The northern granaries are half empty, heading level 3." Then the narrative.
3. Each advisor: "Tomas, the Steward. Wants: full granaries. Says: …"
4. "Your decision, radio group, 4 options. Buy half now: minus 150 gold, plus 3 months of food. Backed by Tomas."
5. After sealing: "Sealed. Gold down 150, food up 3 months."

### Edge states

- **One advisor silent:** if an advisor has no view, they aren't shown.
- **A forced choice:** some events have one option, "Accept". It's still sealed, so the ritual stays the same.

---

## 3. Treasury

**Purpose:** see where the gold comes from and goes, and set taxes and trade for the season.

**Data shown:**
- **Gold:** the balance, and the season's income and spending, by line: taxes, trade, tolls and markets, the army, the court, interest on loans
- **Food:** stores in months, and the season's harvest and what is eaten
- **Two columns:** last season, and this season as expected. The expected column follows the policy as it's changed, and decrees are added when they're sealed.
- **Uncertain amounts** show as a range with "?", such as "? 1 to 3" for a harvest, with a dotted underline. A note under the ledger says what is uncertain and who expects what.
- **Over the reign:** gold and food, one chart each
- **The season's policy:** taxes and trade

### Desktop, 1440 × 900

```
┌ Treasury · 1,240 crowns. Spending outruns… ─────────┬ Next step card ───┐
├ The ledger (parchment) ─────────────────────────────┼ Policy (dark) ────┤
│  Gold, in crowns          Summer │ Autumn, expected │  Taxes            │
│  Income …                        │                  │   Low, Fair, High │
│  Spending …                      │                  │  Trade            │
│  The season                  −80 │ −80              │   a switch each   │
│  Food, in months of stores …                        │  Army: Military   │
├ Over the reign (dark): gold │ food ─────────────────┤                   │
│  two charts, the seasons to come shaded             │                   │
└─────────────────────────────────────────────────────┴───────────────────┘
```

- **The left column:** the ledger on parchment, with gold and food as two tables, one above the other. Under it, "Over the reign", on dark.
- **The right column:** the next step card, then the season's policy on emerald.

### Phone, 390 × 844, and small phone, 320 × 640

The heading, the next step card, the ledger, the charts, then the policy, in one column. The ledger keeps both columns at 320; long labels wrap.

### The season's policy

- **Taxes:** a radio group (Low, Fair, High). Each has its effects as chips, and the current one says "now".
- **Trade:** a switch per neighbour, each a real checkbox with `role="switch"`:
  - "Trade with Sael", described by "+120 gold a season"
  - "Trade with Kerrowan", described by "? up to +60 gold. If Kerrowan agrees. Ilse thinks it will."
  - "Trade with Dunmarch" is disabled while the council decides it, and says so
- **Army spending** is part of the same policy, set in Military. A link says so.
- **When it applies:** the policy can be changed all season, and takes effect when the season ends. The panel says so.

### Interaction

- Changing the policy updates the ledger's expected column at once, total included.
- **The policy step.** After the council, "Set the season's policy" opens Treasury with focus on "The season's policy".
  - The next step card becomes "The season's policy". It lists the taxes, trade and army settings, each with a link to where it's changed, then "End the season" and "Then winter begins."
  - The card follows the policy as it's changed.

### Screen reader

- **The ledger** is a table with a caption ("Gold, in crowns"), column headers, row headers, and a heading for each group of rows.
- **Each switch's effect** is its description (`aria-describedby`), so it's heard after its name and state.
- **The charts:** see the design system, "Chart".

---

## 4. Military

**Purpose:** weigh the army against threats, and set military spending.

**Data shown:**
- **The army:** its strength, its cost per season, its morale, and its garrisons
- **What the threat needs:** "The raids need about 55 to stop, by Brenna's count. Wren puts it at 45." Two advisors' estimates, so the player weighs them, as in the council.
- **Effects to come:** "Brenna's new levies: +6 in 2 seasons"
- **Threats:** each with its level (pips, a word and a count), its source, and its trend
- **Spending:** cut, hold or raise, with effects as chips
- **The Marshal:** her standing advice and what she wants

The heading's line says it in one sentence: "Strength 48 against raids in Northmarch."

### Desktop, 1440 × 900

```
┌ Military · Strength 48 against raids. ──────────────┬ Next step card ───┐
├ The war table (the map, darker) ────────────────────┼ Threats (dark) ───┤
│  threat labels with pips on the borders             │  Raiders ■■■□□    │
│  garrisons as numbers                               │  Pirates ■■□□□    │
│                                                     │  Kerrowan ■□□□□   │
├ The army (wood) ─────────┬ Spending (dark) ─────────┼ Brenna ───────────┤
│  strength, cost,         │  Cut · Hold · Raise      │  her portrait,    │
│  morale, garrisons       │  "Backed by Brenna"      │  standing advice  │
│  what the raids need     │                          │  and what she     │
│  levies to come          │                          │  wants            │
└──────────────────────────┴──────────────────────────┴───────────────────┘
```

- **The war table** is the Realm map, darker, with each threat as a label on its border and each garrison as a number.
- **Under it,** the army on wood and the spending on emerald, side by side, so the strength and the choice that changes it are read together.
- **The right column:** the next step card, the threats, then Brenna's standing advice.

### Phone, 390 × 844, and small phone, 320 × 640

Under 700px the war table is hidden: the threats list says everything it shows. The order is the heading, the next step card, the army, the threats, the spending, then Brenna.

### Interaction

- **Spending** is a radio group inside the season's policy. It changes the army's cost here and the ledger in Treasury.
- **"Backed by Brenna"** sits on the option she recommends, so this screen shows her bias too.

### Screen reader

- **The war table** is a `<figure>` whose caption sums it up: "The war table: raids on the Dunmarch border, a quiet Kerrowan border, and a watch on the Narrow Sea. 48 soldiers in four garrisons."
- **The army's numbers** are a `<dl>`, and the garrisons a list.

---

## 5. Diplomacy

**Purpose:** see each neighbour's relation, its trend and its promises.

**Data shown, for each neighbour:**
- its arms, its name and its character
- its relation (icon and word) and its trend
- the last four seasons of the relation, as a timeline
- agreements in force, and what it last asked for

### Layout

A wide screen: the letters take the full width under the heading, and the next step card sits beside the heading, without its list of matters.
- **Desktop:** three letters side by side (design system, "Letter").
- **Phone:** the three letters stacked.

### Interaction

This screen is for reading. Diplomatic actions happen in the council, as events, or in the policy step, through trade:
- **A note under the heading** says so: "Offers and requests come to the council. Trade is set in the Treasury."
- **Each request links to where it's decided:** "Open it in the Treasury" for an offer of trade, "Hear it in the council" for an envoy waiting there.

### Screen reader

The letters are a list, "The neighbours". Each letter is named by its heading, the neighbour's name.

---

## 6. Chronicle

**Purpose:** look back.
- what was decided, who advised what, and how it turned out
- the principle behind each turn
- at the end, the summary of the reign

This is where the learning happens.

**Data shown:**
- **Entries,** one per sealed decree, by season:
  - the decision
  - the advice given, with each verdict
  - the outcome when known
  - the principle
- **Effects still pending,** marked "Still to come".
- **Each advisor's record:** right, wrong or mixed, by domain.

The heading's line counts them: "Year 1: 6 decrees, 3 effects still to come."

### Layout

A wide screen, like Diplomacy. Two tabs sit over the book: "The decrees" and "The council's record".
- **Desktop:** an open book on wood (design system, "Book").
  - The left page lists the year's seasons with their counts, and the current one says "(now)". Years still to come say "Still to be written."
  - The right page shows the chosen season's entries. At first, that's the latest season with entries.
- **Phone:** each season is a disclosure (`<details>`) with its count in the summary. The chosen season is open.
- **The council's record,** on its tab: each advisor with what they want, how often you heard them, and their record by domain.

**Prototype only:** the left page has "Samples", to open the end of a year and the end of the reign early. In the game, those pages come when the year or the reign ends.

### Interaction

- **Decrees sealed in the council** appear at once under the current season, with every verdict "Still to come".
- **A season with no decree** says so, with a link: "No decree yet this autumn. The council awaits."
- **Choosing a season** keeps focus on its button.
- **The tabs:** arrow keys move between them.

### End of a year

A modal (`<dialog>`), over the Chronicle:
- the four seasons, one line each
- whose advice held up: each advisor, with an icon and "2 of 2"
- the year's principle, with the reason it fits this year
- "Begin year 2" (the primary button) and "Close"

Escape closes it, and focus returns to what opened it. Letter keys wait while it's open.

### End of the reign

The last page of the Chronicle. It's a page, not a modal: the Chronicle tab stays current, and there's no next step card.
1. **The title page:** "Here ends the reign of Halvorne's ruler," then the title ("the Prudent"), the span of seasons, and the epitaph.
2. **The kingdom over twelve seasons:** the five measures as charts with tables.
3. **The advice you followed:** "17 of 29 pieces of advice". A bar shows how many held up, were mixed or didn't, with a key in words. Under it, bars show whose advice was followed and how often, then the principle used most.
4. **The council's record:** one line per advisor, with their accuracy by domain.
5. **"Begin a new reign"** (the primary button), and "Back to the Chronicle".

An early end (a revolt or bankruptcy) uses the same page, with the reason first.

### Screen reader

Each entry is an `<article>` with a heading: "Spring, year 1: The northern granaries." The season is visually hidden, since the page already shows it.

---

## Checklist for every screen

Checked in every review round (see [the UI review](kingdom-ui-review.md)):

- **The primary button** is visible without scrolling at 1440 × 900, and reachable at 390 and 320.
- **Text:**
  - no text sits on a painting without a scrim or panel
  - no text below 13px, and no Cormorant below 20px
- **Contrast:** every pair is from the design system's contrast tables.
- **Width:** no sideways scrolling at 320px, and nothing cut off with text spacing.
- **Focus** is visible, and never under a sticky bar.
- **Forced colours:** in Chromium, every meaning survives.
- **Reduced motion:** nothing moves on its own.
- **No `style` attributes:** the widths of bars and meters are set from script, because the site's CSP blocks `style` attributes.
- **Unique ids:** every `id` on the page is unique, since a label that points at a repeated id names the wrong thing.
