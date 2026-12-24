# Kingdom Advisor: screen specifications

*Stage 2 of the Kingdom Advisor plan. Components and tokens are in [kingdom-design-system.md](kingdom-design-system.md). The game's rules are in [kingdom-advisor-concept.md](../kingdom-advisor-concept.md).*

Six screens. Realm and Royal council are the primary screens: they're prototyped first (stages 3 and 4), and the owner approves their look before the other four are drawn (gate 1).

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

Letter keys only work when focus isn't in a text field, and they're listed in How to play. They're single keys without modifiers, so the game has a setting to turn them off (WCAG 2.1.4).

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
  - "Continue: year 2, summer", when a reign is saved

Until the painting arrives, an SVG of the emblem on emerald stands in.

**How to play** is a modal of 5 short steps:
1. Hear the council.
2. Check what each advisor wants.
3. Choose, and seal the decree.
4. Set the season's policy.
5. Read the Chronicle to see who was right.

It closes with the list of keys.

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

**Purpose:** see where the gold comes from and goes, and set taxes and trade in the policy step.

**Data shown:**
- **Gold:** the balance, and the income and spending for the season, by line (taxes, trade, the army, the court, debts)
- **Taxes:** the current rate, and its effect on happiness
- **Trade:** each agreement and its income
- **Food:** stores in months, and the season's harvest and use
- **History:** gold and food over the reign so far

**Layout:**
- **Desktop:** a ledger on parchment on the left, with income and spending as a real table and a total line. On the right, the policy controls, on emerald, and two small charts: gold and food over seasons.
- **Phone:** the ledger, then the charts, then the policy, stacked.

**Policy controls:**
- **Taxes:** a radio group (Low, Fair, High), with the effect of each shown as chips.
- **Trade:** a switch per neighbour. Each is a real checkbox with its label: "Trade with Sael: +40 gold a season".

**Charts:**
- SVG with a `<title>` and a table beside them, readable by screen readers.
- Gold in gold-text and food in gain, each also with a marker shape (a circle or a square).

---

## 4. Military

**Purpose:** weigh the army against threats, and set military spending.

**Data shown:**
- **The army:** its strength, its cost per season, and its morale
- **Threats:** each threat with its level (5 pips and a word), its source, and how it's changing
- **Spending:** the current level (cut, hold or raise), with effects shown as chips

**Layout:**
- **Desktop:** a war table. The kingdom map is darker, with threats as markers on the borders, a list of threats beside it, and the army's summary on wood.
- **Phone:** the army summary, the list of threats, then the spending control. The map is shown small, or not at all.

**Note:** this screen is the Marshal's ground. Her portrait sits with her standing advice and agenda, so the bias stays visible here too.

---

## 5. Diplomacy

**Purpose:** see each neighbour's relation, its trend and its promises, and respond to envoys.

**Data shown, for each neighbour:**
- its arms, its name and its character
- its relation (icon and word) and the trend over the last 4 seasons
- agreements in force, and what it last asked for

**Layout:**
- **Desktop:** three letters on parchment side by side, one per neighbour, sealed at the top with that kingdom's arms. Each letter has the history of the relation as a short timeline.
- **Phone:** the three letters stacked.

**Interaction:** diplomatic actions happen in the council, as events, or in the policy step, through trade. This screen is for reading. A note says where to act ("Offers and requests come to the council").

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
  - the advice given
  - the outcome when known
  - the principle
- **Effects still pending,** marked "Still to come".
- **Each advisor's record:** right, wrong or mixed, by domain.

**Layout:**
- **Desktop:** an open book on wood.
  - The left page lists the seasons. The right page shows the chosen season's entries.
  - An entry is a short paragraph in Cormorant, an illuminated initial on the first entry of each year, and a line in Be Vietnam Pro naming the principle.
  - A tab at the top switches to "The council's record".
- **Phone:** a list of seasons, each expanding into its entries (a disclosure, `<details>`), then the council's record.

### End of a year

A modal page of the Chronicle:
- the four seasons' decisions
- which advice held up
- the year's principle
- the button "Begin year 2"

### End of the reign

The last page of the Chronicle:
- the ruler's title and epitaph
- the measures over the 12 seasons, as small charts with tables
- the advice followed, and how often it was right
- each advisor's record
- the button "Begin a new reign"

An early end (a revolt or bankruptcy) uses the same page, with the reason first.

### Screen reader

Each entry is an `<article>` with a heading: "Spring, year 1: The northern granaries."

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
