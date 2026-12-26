# Visual design system

The visual concepts are on a design canvas: the Claude artifact "TANPK Play visual concepts" (https://claude.ai/artifact/1zwdMGUHujewTxvrRTv62W). It holds two full portal concepts and the UI direction for both first games, and all four boards respond to taps.

## 1. The two concepts, and the recommendation

### The directions in the brief

| Direction | Assessment |
|---|---|
| A: Modern indie arcade (dark, vibrant accents, geometry) | Right energy. A dark background with one bright accent has become a default look for generated sites, so it would need a stronger idea to stand out. |
| B: Premium learning playground (warm, illustrated, friendly) | Right for learners. The warm cream look with a serif headline is also a default, and it can drift toward "course website". |
| C: Futuristic digital playground (deep navy, electric lime, cyan, purple) | Strong but the most generic of the three. Animated backgrounds cost battery and performance on phones. |

The two concepts I explored take the strengths of these directions and avoid the defaults.

### Concept A: Overprint (recommended)

The portal is a **shelf of riso-printed game boxes**. Cool paper, navy ink, and four bright inks that **overprint**: where two inks overlap they mix, like real risograph printing. Each category owns one ink and one shape. The first four:

| Category | Ink | Shape |
|---|---|---|
| Puzzle & Logic | Blue `#0078BF` | Square |
| English | Fluorescent pink `#FF48B0` | Circle |
| Strategy & Simulation | Green `#00A95C` | Triangle |
| Management & Leadership | Orange `#FF6C2F` | Hexagon |

The fifth, **Mindfulness**, came with Inner Journey (decision of 2026-12-25): lavender `#A98BE0` and a drop.

Overprinted together, the first four shapes form the TANPK Play logo. The logo stays as it is: it's the mark of the four categories the site started with. In the hero, the four shapes are the full stops of "Play. Learn. Think. Grow." and slide into register once on load. Beside the tagline is a **playable teaser** of the featured game: the first decision from the Engineering Manager Simulator, with its consequence.

**Why recommend it:**

- **It frames different games well.** A printed shelf works like a gallery wall. A dark navy management game and a hot-pink word game both look at home on it, which a strongly themed portal can't offer.
- **It's distinctive.** Print texture, overprinting and hard offset shadows on pressable things read as an indie studio, not a SaaS template.
- **It's light and accessible.** The art is SVG made of four shapes, so it's tiny, scalable and generated in code with no stock imagery. The text is navy on paper.
- **It's warm enough for learners and bold enough for gamers.** That covers both B and A.

### Concept B: Overworld

The portal is a **level-select map** on deep indigo. Categories are regions (Leadership Heights, Logic Labs, English Bay, Strategy Fields), games are nodes, and local progress lights up the trail. A list below the map scales to many games.

**Why not as the main direction:**

- **The map breaks down past about 20 games.** It needs either a curated map or the list it falls back to.
- **It's harder to read and tap on a phone.** It also needs placement work every time a game is added.
- **It's dark and game-like, so the portal competes with the games** instead of framing them.

**What's worth keeping from B:** a progress trail, used on the "Your shelf" page as a small map of what you've played.

### Hybrid option

Concept A can have a dark "night print" theme later: navy paper, with inks overprinted using `screen` blending instead of `multiply`. Not in version 1.

## 2. Concept A tokens

### Colour

| Token | Hex | Use |
|---|---|---|
| `paper` | `#EDEEF2` | Page background (a cool paper, deliberately not cream) |
| `card` | `#F8F8FB` | Box and card surfaces |
| `ink` | `#1C2140` | Text, borders, keylines, offset shadows |
| `ink-2` | `#2E3354` | Long body text on paper |
| `ink-3` | `#3A3F5C` | Secondary text (about 9:1 on `paper`) |
| `blue` | `#0078BF` | Puzzle & Logic. White text on it passes (4.7:1). |
| `pink` | `#FF48B0` | English. Navy text on it (5.1:1). |
| `green` | `#00A95C` | Strategy & Simulation. Navy text on it (5.1:1). |
| `orange` | `#FF6C2F` | Management & Leadership. Navy text on it (5.6:1). |
| `lavender` | `#A98BE0` | Mindfulness. Navy text on it (5.6:1). |
| `yellow` | `#FFE800` | Brand highlight and the main call to action. Navy text on it. |
| Tints | `#EAF3FA`, `#FFE9F4`, `#E9F6EF`, `#FFF1E8`, and `#F2EEFB` for Mindfulness | Backgrounds for box art, one per category |
| Feedback | positive `#7FD6A8`, negative `#FFB48F`, neutral `#E3E4EC` | Chips and answer states, always with a sign or word as well |

Rules:

- **Inks are fills, never text on paper.** Pink text on paper is 2.6:1 and fails contrast.
- **Overprint (`mix-blend-mode: multiply`) only in art and the logo,** never behind text.
- **At most two inks plus navy per illustration.**
- **Colour is never the only signal.** Difficulty has bars and a word, results have a sign and a word, and categories have a shape.
- **Meaning survives forced colours** (Windows high contrast mode), where the browser drops background colours. A fill or sign that carries meaning, such as a timer, a meter or the ✓ on an answer, switches to system colours there (`CanvasText`, `Highlight`) with `forced-color-adjust: none`.

### Type

Every typeface below supports Vietnamese, which I checked against Google Fonts metadata.

| Role | Family | Settings |
|---|---|---|
| Display | **Anybody** (variable: width 50–150, weight 100–900) | Headlines at width 110–140 and weight 850–900. The width axis is the personality: wide for the brand, narrower for card titles. |
| Text and UI | **Be Vietnam Pro** (400, 500, 600, 700) | Designed by Vietnamese type designers. Clear diacritics at small sizes. |

- **Scale (px):** 13, 14, 16 (body), 19 (lead), 24, 30, 38, 50, and the hero at `clamp(60px, 7.6vw, 118px)`. Below 358px, page titles shrink with the screen (`9.5vw`), so a word as long as "Management" fits at 320px.
- **Line height:** 1.5–1.6 for body, 0.92–1.1 for display. Measure up to 70 characters.
- **Sentence case everywhere.** No all-caps labels and no tracked-out eyebrow text.
- **Self-host with Fontsource,** subset to `latin`, `latin-ext` and `vietnamese`. Use `font-display: swap` and preload only the display font.

### Shape, texture and depth

- **Borders and corners:** 2px ink borders and square corners on portal surfaces (print). Games may use their own corner radius.
- **Hard offset shadows** (`4–10px 4–10px 0 ink`) only on things you can press or pick: buttons, the featured box, answer tiles. Pressing moves the element into its shadow.
- **Halftone dots** (7px grid, 10% opacity) only on box art. The one exception is Vocabulary Challenge's pink header, at 6%: faint enough that its text keeps 4.5:1 even where a dot sits right under it.
- **Misregistration:** a navy keyline offset from a shape, used sparingly on category tiles.
- **No gradients, glassmorphism or soft grey drop shadows.**

### Layout

- Mobile first. Breakpoints at 700px and 1080px. Content up to 1320px wide, with 32px side margins (16px on phones).
- **No text is lost.** Nothing scrolls sideways at 320px, and no text runs out of its box. A box that crops art crops it in a layer of its own, so text a reader has spaced wider (WCAG 1.4.12) spills past the edge instead of being cut off. e2e checks every page for all three.
- **Home:** header, then the hero (tagline, intro and buttons beside the featured box with the playable teaser), then the five category tiles (one column; from 701px two, with the last tile across both; from 1081px three over two), then "On the shelf" with game boxes in a 3-column grid. The newest game spans two columns.
- **Navigation:** three destinations (All games, Categories, Your shelf). They fit on a phone as a wrapping top bar, so there's no hamburger menu. Game pages have no portal navigation, only the game's own top bar.

## 3. Components

| Component | Anatomy | Notes |
|---|---|---|
| Game box (card) | Art panel (two-ink SVG, category tint background, halftone), status tag, title (Anybody), one-line pitch, meta row (difficulty, playtime, category), play button in the category ink | Boxes vary in size: the featured and newest boxes are larger. Art is unique to each game. |
| Difficulty indicator | Three rising bars, filled to the level, plus a word ("Easy", "Medium", "Hard", "Adapts to you") | Never bars alone. `aria-label` carries the full wording. |
| Playtime | Clock icon and "5 min" or "15 min a week" | Gives the unit when it isn't a single sitting |
| Status tag | Bordered label: "New", "Featured", "In the workshop" | "In the workshop" means visible but not playable, which signals an active studio |
| Category tile | Large cropped shape in the category ink, game count, name, promise | Links to the category page |
| Buttons | Primary: yellow with ink border and offset shadow. Game play button: category ink, with navy text, or white on blue (`--cat-on-ink`). Secondary: outline. | At least 44px tall. Labels say what happens ("Play Vocabulary Challenge"). |
| Focus | 3px blue outline, 3px offset | On every interactive element |
| Game shell top bar | Back to TANPK Play (left), game title or progress (centre), pause and sound (right) | The only chrome every game shares |

## 4. Motion

**One orchestrated moment.** On the first home-page load, the four tagline shapes slide into register (1s, staggered 120ms). Nothing else on the portal moves by itself.

**Motion that answers the player** is encouraged:

| Interaction | Motion | Duration |
|---|---|---|
| Press a button or tile | Moves 2px into its shadow | 120ms |
| Hover a pressable box | Lifts 2px and its shadow grows | 120ms |
| Answer feedback | Scale pop (0.9 to 1) with a colour change | 250ms |
| Meters and score | Value tweens to the new number | 400–500ms |
| Moving between portal pages | View transitions: the game box art expands into the detail page header | 300ms |

- **Easing:** `cubic-bezier(.2,.8,.2,1)` for entering, a springier curve for pops.
- **Reduced motion:** with `prefers-reduced-motion`, drop translation, scale and view transitions, and keep instant state changes. No looping ambient animation anywhere on the portal.

## 5. Each game's own look

The portal is consistent. Games are not, but every game must:

1. Keep its **category ink** somewhere visible, as a thread back to the shelf.
2. Use the **shared top bar** placement for back, pause and sound. The bar, the loading card and the pause menu are paper, unless the game's manifest says `shell: 'night'`: then they're Night `#10292F` with Mist `#E9F3F0` text, teal borders, a gold main button and gold focus, and no offset shadows. That's for a dark, quiet game that paper would glare beside (so far Inner Journey). The colours are in `tokens.css`, and box art keeps the paper ones.
3. Meet the same **contrast, touch-target and reduced-motion** rules.
4. Use **typefaces that support Vietnamese.**
5. Have **original art.** Box art on the shelf is always made of the portal's simple geometric forms, so it sits well there. Inside a game, painted or AI-generated illustration is allowed when the game records where every image came from (§6).

The first five games show how far apart they can be:

| | Engineering Manager Simulator | Vocabulary Challenge | Logic Challenge | Poker | Kingdom Advisor (in design) |
|---|---|---|---|---|---|
| Mood | Late office, a week planner and a team-health dashboard | A fast, bright card game | A drafting table: calm, exact, no timer | A card room at night: calm and exact, with no flashing lights | A royal council chamber at night: an old manuscript and an engraved map, lit by candles |
| Palette | Graphite `#1E2128`, panels `#2A2E37`, orange `#FF6C2F` accent, blue, green and amber meters | Pink `#FF48B0` header with halftone, white tilted card, navy ink, green and orange answer states | Puzzle blue `#0078BF` field with drafting lines around the board only, navy board, white cards with navy shapes, yellow answer outline and main button | Room `#101613`, felt `#0E5A38` with a flat light oval `#116641`, rail `#2A1F17` with a Strategy green `#00A95C` line, gold `#E2B54A` for the dealer button, the turn ring and the main button, cards `#FBFAF6` with navy and red `#B3122E` suits | Night `#0E1411` and emerald `#0B3D2E`, parchment `#EFE4CC` with ink `#2B2118`, antique gold `#C9A45C` used sparingly, red wax `#8E2A22`, oak and leather for frames, a Strategy green `#00A95C` line. Painted backgrounds and portraits. |
| Type | Familjen Grotesk with Be Vietnam Pro | Rowdies with Be Vietnam Pro | Chakra Petch with Be Vietnam Pro | Playfair Display with Be Vietnam Pro | Cormorant Garamond with Be Vietnam Pro |
| Signature element | Week strip (Mon–Fri, Friday demo) and four team meters that tween after each decision | Tilted word card with offset shadow, 2×2 answer tiles, streak badge, timer bar | 3 × 3 board with a dashed gap that the right piece drops into, and a square for each grid of the round | The oval table with the portal's four shapes seated around it, and the gold ring that moves to whoever's turn it is | The decree on parchment, closed with a red wax seal: the only control with a hard offset shadow |

## 6. Art and assets

- **Box art:** SVG made from the four shapes plus one motif per game (people, a word bubble, a grid). At most two inks plus navy. About 2 KB each.
- **Social images:** at build time, render each game's box art with its title, category, difficulty and playtime to a 1200×630 PNG. Every other page uses a site card: the tagline with its four shapes, and the logo.
- **Icons:** stroke icons with a 2.2px stroke on a 24px grid. Keep the set small, inline SVG, no icon font.
- **No stock photos or emoji.** Character avatars in the games are geometric (a coloured circle with an initial), unless the game has its own illustration.
- **Illustration in a game.** A game may use painted or AI-generated images (backgrounds, portraits, scenes), on three conditions:
  - **Provenance.** Its artwork manifest records each image: the tool and that its terms allow public use, the prompt, the date, and who chose it.
  - **Credit.** The About page says which games use AI-made images.
  - **Weight.** Images are AVIF with a WebP fallback, within the budgets in technical-architecture.md §6.

  Kingdom Advisor is the first ([its artwork manifest](design/kingdom-artwork-manifest.md)). Box art stays SVG in the portal's style, under 4 KB.
- **3D models, sounds and other files made by someone else** follow the same three conditions. They must be CC0, because the public repo shares every file in it. Inner Journey is the first ([its asset manifest](inner-journey/asset-manifest.md), [its look](inner-journey/game-design.md#look)).
