# Kingdom Advisor: design system

*Stage 2 of the Kingdom Advisor plan. The look and its reasons are in [kingdom-art-direction.md](kingdom-art-direction.md). The screens are in [kingdom-screen-specifications.md](kingdom-screen-specifications.md).*

These tokens are for this game only. They live as CSS variables under the game's root element, `.kingdom`, with a `--k-` prefix, so nothing leaks into the portal. The portal's top bar stays the portal's: paper, with the Strategy shape beside the title (visual-design-system.md §3). Everything below sits under it.

**What this game keeps from the portal** (visual-design-system.md §5):
1. **Strategy green** `#00A95C` as a visible thread: the active tab, the map's borders, the reign's progress
2. **The shared top bar**
3. **The contrast, touch-target and reduced-motion rules**
4. **Vietnamese in every typeface**
5. **Original art, with recorded provenance:** raster illustration is allowed under the change to rule 5 that came with this game

## Colour

Every pair a screen uses for text is listed, with its contrast ratio, computed with the WCAG 2.2 formula. Normal text needs 4.5:1. Large text (24px, or 19px bold) and the edges of controls need 3:1.

### Surfaces

| Token | Hex | Use |
|---|---|---|
| `--k-night` | `#0E1411` | The room: page background, the vignette's edge, scrims |
| `--k-emerald` | `#0B3D2E` | The main dark surface: the kingdom bar, side panels |
| `--k-emerald-raised` | `#12503C` | A raised dark surface: a hovered tab, a selected row on dark |
| `--k-wood` | `#2A1D14` | Frames, the navigation, the council table |
| `--k-leather` | `#4A2E1F` | Tabs, the Chronicle's cover, nameplates on dark |
| `--k-parchment` | `#EFE4CC` | Paper: events, decrees, the ledger, modals |
| `--k-parchment-shade` | `#E2D3B3` | A recessed area on paper: options, table rows |

### Text and lines

| Token | Hex | Use |
|---|---|---|
| `--k-ivory` | `#F3EBDD` | Text on dark |
| `--k-ivory-soft` | `#BDB5A4` | Secondary text on dark |
| `--k-gold-text` | `#E8CF8E` | Titles and numbers on dark, and the focus ring on dark |
| `--k-gold` | `#C9A45C` | Ornament: frames and rules. Also the main button's fill. Never text on paper. |
| `--k-ink` | `#2B2118` | Text on paper, and the focus ring on paper |
| `--k-ink-soft` | `#5C4B3A` | Secondary text on paper, and the edges of controls on paper |
| `--k-strategy` | `#00A95C` | The category thread. A fill or a line, never text on paper. |

### Meaning

| Token | Hex | Use |
|---|---|---|
| `--k-gain-ink` | `#1A5F3C` | A gain, on paper |
| `--k-gain` | `#6FD69A` | A gain, on dark |
| `--k-wax` | `#8E2A22` | A loss or a warning on paper, and the seal |
| `--k-wax-text` | `#F0AA9C` | A loss or a warning, on dark |

Colour never carries meaning alone. A gain has a "+" and a word, a loss has a "−" and a word, a warning has an icon and a word.

### Contrast of each pair

**Text on dark:**

| Text | Night | Emerald | Emerald raised | Wood | Leather |
|---|---|---|---|---|---|
| Ivory | 15.74 | 10.31 | 7.92 | 13.81 | 10.42 |
| Ivory soft | 9.15 | 5.99 | 4.61 | 8.03 | 6.06 |
| Gold text | 12.20 | 7.99 | 6.14 | 10.70 | 8.08 |
| Gold (large text only) | 7.94 | 5.20 | 4.00 | 6.97 | 5.26 |
| Gain | 10.44 | 6.83 | 5.25 | 9.16 | 6.91 |
| Wax text | 9.70 | 6.35 | 4.89 | 8.51 | 6.43 |
| Strategy (lines and fills) | 6.06 | 3.97 | 3.05 | 5.32 | 4.01 |

**Text on paper:**

| Text | Parchment | Parchment shade |
|---|---|---|
| Ink | 12.48 | 10.65 |
| Ink soft | 6.60 | 5.63 |
| Gain ink | 6.06 | 5.17 |
| Wax | 6.64 | 5.67 |
| Gold | 1.86: never | Never |
| Strategy | 2.44: never | Never |

**Text on fills:**

| Text on fill | Ratio |
|---|---|
| Night on gold (the main button) | 7.94 |
| Night on gold text (the main button, hovered) | 12.20 |
| Night on `#B8934C` (the main button, pressed) | 6.49 |
| Ivory on wax | 7.08 |
| Night on strategy (a selected tab's marker, if it has a label) | 6.06 |

**Two values were changed to pass.** The first draft had gain ink `#1E6B43` (4.38 on parchment shade) and wax text `#E9998C` (4.20 on emerald raised). Both are now darker or lighter, as above, so every pair passes 4.5:1.

### Text over images

Text never sits on a painting directly. It sits on one of two surfaces:
- **A scrim:** night at **75% or more**. Over the brightest possible pixel (white), that gives `#4A4F4C`, and ivory on it is 7.06:1. 63% is the floor for 4.5:1, so 75% leaves room.
- **A panel:** parchment, emerald or wood, fully opaque.

The scrim's edge may fade, but only outside the text's box plus 16px. The e2e test for gameplay will take each text node over an image and sample the image's pixels under the scrim.

## Type

Two families. Both have full Vietnamese:
- **Cormorant Garamond:** the `vietnamese` subset ships in `@fontsource/cormorant-garamond` 5.3.1, under the OFL licence
- **Be Vietnam Pro:** the portal's own

| Role | Family and weight | Desktop | Phone | Line height |
|---|---|---|---|---|
| Title card | Cormorant Garamond 600 | `clamp(44px, 6vw, 80px)` | 40px at 390, 34px at 320 | 1.0 |
| Screen title (h2) | Cormorant Garamond 600 | 40px | 30px | 1.1 |
| Panel title (h3) | Cormorant Garamond 600 | 28px | 24px | 1.15 |
| Narrative (events, Chronicle) | Cormorant Garamond 500 | 21px | 20px | 1.45 |
| Advisor's speech | Cormorant Garamond 500 italic | 22px | 20px | 1.4 |
| Body and help text | Be Vietnam Pro 400 | 16px | 16px | 1.55 |
| Labels, buttons | Be Vietnam Pro 600 | 15px | 15px | 1.3 |
| Small labels | Be Vietnam Pro 500 | 13px | 13px | 1.35 |
| Numbers, large | Be Vietnam Pro 600, lining figures | 28px | 22px | 1.1 |
| Numbers, inline | Be Vietnam Pro 600, lining figures | 16px | 16px | 1.3 |

- **Smallest size:** 13px for any text, and 20px for Cormorant. Below 20px its hairlines thin out, so anything smaller uses Be Vietnam Pro.
- **Line length:** at most 65 characters for narrative.
- **Font files:** three Cormorant faces: 600 normal, 500 normal, 500 italic.
  - Each is about 23 KB for Latin and 7 KB for Vietnamese, as `woff2`.
  - They load with the game chunk, through `unicode-range`, so a page in English doesn't fetch the Vietnamese file.
  - They're never preloaded on portal pages.
- **Lining figures everywhere.** Cormorant's default figures are old-style, so "year 1" reads as "year ı".
  - Every `font` shorthand resets `font-variant-numeric`, so a setting on `body` doesn't reach the headings.
  - The game sets `lining-nums` on every element, with `!important`.
- **No tabular figures.** Be Vietnam Pro has no `tnum`: it was measured in the prototype, both from Google Fonts and from `@fontsource/be-vietnam-pro` 5.3.1.
  - In tables, numbers are right-aligned, so their last digits line up.
  - A number that changes in place, such as a measure in the kingdom bar, sits in a box wide enough for its largest value, so nothing around it shifts.

## Space, size and layout

- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48, 64 px (`--k-space-1` to `--k-space-8`).
- **Breakpoints,** the same as the portal's: phone under 700px, tablet 700 to 1079px, desktop 1080px and up. Screens are specified at 1440, 390 and 320 px.
- **Width:**
  - the game area fills the window under the top bar, up to 1600px, then centres on night
  - text columns stop at 65 characters
- **Touch targets:** at least 44 × 44 px, with 8px between targets.
- **Safe areas:** padding includes `env(safe-area-inset-*)` on phones.

## Borders, corners and depth

- **Corners:**
  - 2px on panels and buttons
  - square on parchment sheets, which have a torn-edge mask instead
  - 6px on the top of tabs
  - nothing is round except the seal, portraits' medallions and status dots
- **Rules:** a 1px gold rule inset 6px inside frames, as on a manuscript. It's decorative. The edge a control needs for 3:1 comes from something else:
  - on dark, the gold-text border (6.14:1 or more)
  - on paper, ink soft (5.63:1 or more)
- **Depth:**

| Level | Use | Shadow |
|---|---|---|
| 0 | The room | None. Vignette only. |
| 1 | Panels on the room | `0 8px 24px rgb(0 0 0 / 45%)` |
| 2 | Modals, the decree | `0 24px 64px rgb(0 0 0 / 60%)`, over a night backdrop at 70% |
| Press | **The seal only** | `4px 4px 0 var(--k-ink)`. Pressing moves it 3px into the shadow. |

The portal's rule is that hard offset shadows mean "you can press this". The soft shadows only lift surfaces off a dark room, and they never sit under a button. The one hard shadow is on the seal, so the most important press in the game looks it.

## Icons

- **Grid:** 24px, with a 2px stroke, square caps and mitred joins. They look engraved, not rounded.
- **Small fills:** for weight, such as the coin's face or the grain in the sheaf.
- **Inline SVG,** with `currentColor`, `aria-hidden` and a visible label or `aria-label` next to them. Under 1 KB each.

**The set:**
- **Measures:** gold (a coin), food (a sheaf), military (a shield and spear), happiness (a sun over a roof), stability (a column)
- **Seasons:** spring (a bud), summer (a sun), autumn (a leaf), winter (a snowflake)
- **Effects:**
  - up (▲, with "+")
  - down (▼, with "−")
  - uncertain ("?" in a circle)
  - later (an hourglass, with "in 2 seasons")
- **Navigation:** Realm (a map), Treasury (a chest), Military (crossed spears), Diplomacy (a sealed letter), Chronicle (a book), Council (a crown)
- **Relations:** allied (two joined rings), friendly (an open circle), wary (a triangle), hostile (crossed swords). Always with the word.

## Components

### Buttons

| Kind | Look | States |
|---|---|---|
| **Primary** ("Convene the council", "Set the season's policy", "End the season") | Gold fill, night text in Be Vietnam Pro 600 16px, 2px gold-text border, 48px tall. On paper the border is ink: gold on parchment is 1.9:1, so without it the button reads as a highlight. | Hover: gold-text fill. Pressed: `#B8934C`, moved down 1px. Disabled: emerald-raised fill, ivory-soft text, a dashed border, and the reason in text beside it. |
| **Secondary** | On dark: no fill, a 1px gold-text border, gold-text text. On paper: no fill, a 1px ink-soft border, ink text. | Hover: emerald-raised fill on dark, parchment-shade fill on paper |
| **Seal the decree** | A 72px red wax disc with the crown emblem. "Seal the decree" is written beside it in Be Vietnam Pro, never only inside it. Hard offset shadow. | Pressed: into its shadow, then sealed: the disc flattens, wax spreads, and the label changes to "Sealed" |
| **Text link** | Underlined, gold-text on dark, ink on paper | — |

Only one primary button shows at a time: the next step of the season.

### Focus

A 3px solid ring with a 3px offset, on every interactive element:
- gold text on dark (6.14:1 or more against every dark surface)
- ink on paper (10.65:1 or more)

`:focus-visible` only. Focus is never hidden by a sticky bar: scroll padding equals the bar's height.

### Kingdom bar

The game's own header, under the portal's top bar, on emerald with a 2px Strategy green line along its bottom:
- **Left:** the kingdom's emblem, its name, and the season and year ("Spring, year 1")
- **Then:** the five measures, each with an icon, a value and the last change ("Gold 1,240 ▼ 80")
- **Stability:** a meter with a word as well as a number (see "Status indicators")

On phones, the name and the season share one line, and gold, food and stability sit in one row with a "More" button that shows military and happiness. The stability word ("uneasy") shows at every width, because the number alone has no meaning. Each measure is a `<dl>` row, so a screen reader hears "Gold, 1,240 crowns, down 80".

### Kingdom navigation

- **Desktop:** a column of oak along the left edge, with a tab for each screen: an icon, a label and its key. Realm, Treasury, Military, Diplomacy, Chronicle.
  - A hovered tab is leather. The active tab is emerald-raised, with a 4px Strategy green bar at its edge.
  - **The reign** sits under the tabs: 12 squares, in three years of four. Seasons gone are Strategy green, and this season has a gold-text ring. The words say it too: "Season 3 of 12, year 1 of 3".
- **Phone:** an oak bar at the bottom of the screen with the same five tabs, each with an icon over a 13px label. With a reader's wider text spacing at 320px, a label may break inside a word, but it's never cut off.
- The primary button isn't in the navigation. It's in the next step card (below).
- It's a `<nav aria-label="Kingdom">` of links, with `aria-current="page"` on the active one. Each screen is a view inside the game, not a portal page, and the URL doesn't change.

### Next step card

The season's next step, on parchment, with the primary button. It's the same on every screen:
- **Desktop:** at the top of the side panel, beside the screen's heading.
- **Phone:** under the screen's heading, before the screen itself.

It says what's next ("The council awaits", with each matter and the advisors who will speak), holds the primary button, and says what follows ("Then set the season's policy"). Review round 1 moved the button here, from the foot of the navigation, where it was out of sight at 1440 × 900.

### Panels

- **Parchment sheet:** grain texture, a torn-edge mask on large sheets, a level 1 shadow, and 24px padding (16px on phones).
- **Dark panel:** emerald, with a 1px gold rule inset 6px.
- **Ledger table:** parchment, ruled like an account book.
  - Ink-soft hairlines run across every row and down between the money columns. A 2px ink rule sits over the total, and a double rule under it.
  - Numbers are right-aligned. Spending is in wax, with a true minus sign (−).
  - It's a real `<table>`, with a `<caption>`, row headers, and a heading for each group ("Income", "Spending").
  - Gold and food are two tables, one above the other. Side by side, their labels wrapped (review round 2 of stage 6).

### Event card

A parchment sheet:
1. **Top:** a season glyph and a kind label ("Harvest", "Border", "Envoy").
2. **Title:** h3, in Cormorant 600.
3. **What happened:** narrative, 2 to 4 sentences.
4. **What led here:** "Because you closed trade with Sael in winter", in Be Vietnam Pro 14px, ink soft, with a link to that Chronicle entry.
5. **Vignette (optional):** a painted image of the event's kind, at 16:9, above the title on desktop. On phones it's hidden, so the text comes first.

### Advisor

- **Portrait:** 4:5, in a gold-ruled frame, with a medallion crop on phones.
- **Nameplate:** leather.
  - The name, in Cormorant 600 20px, ivory.
  - The role, in Be Vietnam Pro 13px, ivory soft.
  - The agenda, always visible: "Wants: a full treasury", in Be Vietnam Pro 14px with a small key icon.
- **Speech:** a parchment slip beside or below the portrait, in Cormorant 500 italic 22px, with the advisor's name as the speaker.
  - It's a `<blockquote>` with a `<cite>`.
- **Until the portraits arrive:** a leather medallion with the advisor's initial in Be Vietnam Pro 600 13px, ringed in gold.
- **States:**
  - speaking: full brightness and a 2px gold-text frame
  - silent: 70% brightness, through a filter on the image only, never on the text

### Option

A choice on an event, on parchment shade:
- **A numeral badge** for its key (1 to 4).
- **The option's text,** in Be Vietnam Pro 600 16px.
- **Its effects,** as chips.
- **Who backs it:** small medallions of the advisors who recommended it.

**Behaviour:**
- It's a radio button inside a `<fieldset>` whose legend is the event's title.
- Selected: a 2px ink border, a parchment fill, and a ribbon reading "Chosen".
- The edge is ink soft, at 5.63:1 on its own surface.

### Effect chip

Be Vietnam Pro 600 14px, with an icon, a sign and a word:
- **Known:** "+120 gold", "−8 happiness". Gain ink or wax on paper, gain or wax text on dark.
- **Uncertain:** "? happiness", in ink soft, with a dotted underline. A toggletip explains it: "Could go either way. Ilse thinks up, Wren thinks down."
- **Later:** an hourglass and "in 2 seasons", added to the known or uncertain chip.

### Decree

A parchment sheet at level 2, with three parts:
1. **The draft:** "By order of the crown: buy half the grain from Sael now", in Cormorant 500 italic.
2. **Its effects,** as chips, and a line for what is uncertain, saying who expects what.
3. **The seal,** with one secondary button, "Change my choice".

Once sealed, "Change my choice" goes, and the decree gains a fourth part under a rule:

4. **The realm now:** the new value of each measure that changed, as chips, then the primary button to the next matter.

It's a non-modal region. When it appears, focus moves to its heading, which draws no focus ring because the script put it there. Escape goes back to the options until the seal. On phones it's a sheet: see the screen specifications.

### Status indicators

- **Stability meter:** a bar from 0 to 100 in four marked zones:
  - Revolt (under 15)
  - Unrest (15 to 39)
  - Uneasy (40 to 64)
  - Steady (65 and up)

  The word is always shown. The fill is gold-text on dark, and turns wax text with a warning icon in Unrest or Revolt. It's an element with `role="meter"` and `aria-valuetext` ("64, uneasy"), because a native `<meter>` doesn't let screen readers hear the word.
- **Threat level:** five square pips plus a word and a count: "Raids, 3 of 5". The levels are Quiet, Watchful, Raids, Danger and War. Pips for the level are filled; the rest are outlined. On the war map, the same pips sit in the label on the border.
- **Relation:** an icon from the relation set, plus a word.

### Policy controls

The season's policy is set on dark panels (Treasury and Military):
- **A policy option** is a radio card, like an option in the council, but on emerald:
  - the setting's name, with a "now" tag on the current one
  - its effects as chips, or "No change"
  - "Backed by Brenna", with her medallion, when an advisor recommends it
- **A switch** is a real checkbox with `role="switch"`. It's square, with 2px corners like every control, and its thumb is gold-text when on.
  - A disabled switch has a dashed border and says why: "Decided in the council this autumn".
- **Every control says when it takes effect:** "It takes effect when the season ends. You can change it until then."

### Chart

A small line chart on a dark panel (Treasury and the end of the reign):
- **Above it:** the measure's icon and name, its value now ("1,240 now"), and its value at the start ("1,200 at the start").
- **The chart:** SVG, 300 × 96, with a rule for each year and a tick for each season.
  - The line is gold-text for gold and gain for food, with markers of different shapes (circles and squares), so colour isn't the only cue.
  - The seasons still to come are shaded and labelled ("Ten seasons to come"), so a chart early in the reign doesn't look broken.
- **For screen readers:** the SVG has a `<title>`, and a visually hidden table holds the values.
  - The table sits inside a visually hidden `<div>`, because WebKit lets a table grow past a 1px width, and the page scrolled sideways.

### Letter

One per neighbour, in Diplomacy:
- **A parchment sheet,** sealed at the top with the neighbour's arms on a wax disc.
- **The name** (h3) and its character, in Cormorant italic.
- **The relation:** its icon and word, and the trend ("Warming").
- **The last four seasons,** as a timeline of relation icons. The current season is in bold, with "(now)".
- **"In force"** and **"Last asked",** with a link to where the matter is decided: "Open it in the Treasury", or "Hear it in the council".

### Book

The Chronicle, as an open book on wood:
- **Two tabs above it,** "The decrees" and "The council's record". They're ARIA tabs: arrow keys move between them, and only the selected one is a tab stop.
- **The left page** lists the seasons as buttons, each with its count ("2 decrees"). The chosen one has `aria-current`.
- **The right page** shows the chosen season's entries.

**An entry** is an `<article>` with an h4:
1. the decree, in Cormorant
2. the advice, one line per advisor:
   - a medallion, the advisor's name and role, and "You followed this" when you did
   - the verdict, right after the name: an icon and a word ("Held up", "Didn't hold up", "Mixed" or "Still to come")
   - what they said, in Cormorant italic
3. "What happened", or "Still to come" with when it will be known
4. the principle, with a lamp icon, on a parchment-shade band

The first entry of a year opens with an illuminated initial on wax.

### Modal

- A parchment sheet at level 2, over a night backdrop at 70%.
- A `<dialog>` with `showModal()`, a heading, and a close button. Escape closes it, and focus returns to the control that opened it.
- **Used for:** How to play, the end of a year, and confirming "Abdicate and start again". The end of the reign is a page of the Chronicle, not a modal.

### Toggletip

A small "?" button that opens a popover on click, Enter or Space. Hover alone shows nothing. Escape closes it. Used for uncertain effects and the terms on the measures.

### Announcements

One polite `aria-live` region per game, for outcomes: "Sealed. Gold down 300, food up 2 months. Stability 66, steady." It's visually hidden: the screen already shows the outcome, and a toast would cover the next button.

## Forced colours

In Windows high contrast mode, the browser drops background colours and images behind text. Meaning must survive:
- **Panels and option cards** get a 1px `CanvasText` border, so their shape stays. So do policy options, switches, letters, the book's pages, the ledger and the end-of-year page.
- **The selected option** gets a 2px `Highlight` border and keeps its "Chosen" ribbon.
- **The active tab** gets `Highlight` with `forced-color-adjust: none` on its marker bar.
- **The stability meter** and threat pips draw in `CanvasText` with `forced-color-adjust: none`. Their words are already there.
- **Effect chips** keep their sign, word and icon. That's why colour was never the only cue.
- **The seal** gets a `ButtonText` border, and its label is outside the disc.
- **Painted backgrounds** stay, since they're `<img>` and the browser keeps them. Text sits on panels, which become `Canvas`.

The e2e checks for forced colours are Chromium only, as with the other games.

## Reduced motion

With `prefers-reduced-motion: reduce`:
- **No movement:** no drift of the background, no candle pulse, no counting numbers, no panning of the map.
- **Panels** appear in one step.
- **The seal** goes straight from "Seal the decree" to "Sealed".
- **The season** changes in one step.

## Sound

Web Audio, short and quiet:
- a quill's scratch when choosing
- a seal's thud when sealing
- coins on a change in gold
- a low bell at a new season

Off until the player turns sound on, with the top bar's toggle. Sound is never the only feedback.

## Assets in code

- **SVG components** (emblem, heraldry, frames, seal, dividers, icons) are Svelte components with inline SVG, so they inherit colour and cost nothing extra.
- **Painted images** are served through `<picture>`, AVIF first and WebP second:
  - each has a `width`, `height` and `alt`
  - `fetchpriority="high"` only on the screen's main background
  - `loading="lazy"` for vignettes
- The sizes and budgets are in [the artwork manifest](kingdom-artwork-manifest.md).
