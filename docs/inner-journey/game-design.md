# Inner Journey: game design

## Concept

*The one-page template from game-design-guidelines.md §10.*

- **Pitch:** Walk a quiet river upstream, and leave a few things behind.
- **Core verb:** wander.
- **Player fantasy:** a traveller with a paper lantern, alone in a beautiful place, with nowhere to be.
- **Learning goal:** two small practices: slowing the breath on purpose, and noticing a thought and letting it pass. We'd notice it when playtesters describe either one in their own words. The game makes no health claim.
- **Loops:**
  - moment (seconds): see something glow, walk to it, hear what it says
  - round (10 to 15 minutes): the walk from the shore to the falls
  - return (days): sit down for two minutes of breathing, from the menu or by the river
  - mastery: none, on purpose
- **Lifecycle:** title, a first walk that teaches the controls, exploring, pause, chapter ending. No result screen with a score: the ending is a place and a question.
- **Difficulty:** none. Two gentle puzzles with no way to fail.
- **Scoring and outcomes:** none. The shelf says "The River: on the Whispering Path" or "The River, walked to its beginning".
- **Replayability:** the place itself, the two meditations, and the fragments a player missed.
- **Content:** one chapter, 5 fragments, 2 puzzles, 2 meditations, 6 lines for the Guide. All in two languages.
- **Tech:** 3D, with Three.js ([technical-spec.md](technical-spec.md)).
- **Visual identity:** [below](#look). The signature element is the paper lantern that glows brighter with each fragment.
- **Accessibility:** [below](#accessibility).
- **MVP scope and playtest questions:** [prd.md](prd.md).

## Story

A river runs through a valley of floating islands and falls off the edge of the last one into the clouds. The Wanderer wakes on that last shore and walks **upstream**. Along the way are small things other travellers set down: a paper boat, a letter, a key. At the end of the walk is the beginning of the river.

**Theme:** letting go. *Some things become lighter when we stop holding them.*

Nobody explains this. It comes from what the player finds, from the Guide's few lines, and from the river, which carries things past the player and over the edge all through the game.

## The world

The river falls from island to island, each a few metres lower than the last. The great waterfall at the top stands in view from the first moment, pale in the mist: it's always clear where the walk leads.

The light follows the walk: early morning at the shore, a clear morning on the path, gold in the afternoon by the river, lavender dusk at the falls.

Units are metres. x is east, z is south, y is up. These are the numbers as built (IJ1 and IJ2). `src/content/river.ts` is where they live.

| Area | Centre (x, z) | Size | Ground | What's there |
|---|---|---|---|---|
| **Awakening Shore** | 0, −5 | 48 × 49 | 0 to 3 | The start, at 2, 12, facing the falls. A small beach where the river spreads out and pours over the edge. A big tree in blossom on a rise at 11, 4. Fragment 1, by the driftwood at 9, 10. A path to a knoll at 13, −13, over the lagoon to the north, 14 m across, which will hold the stepping stones. |
| **Whispering Path** | −8, −49 | 42 × 46 | 3 to 6 | A path winding between trees, with an empty swing (−11, −43), a chair that looks out over the clouds (−21, −41) and a tree with ribbons in its branches (−8, −54). Fragment 2, the letter, lies on the chair. Fragment 3, the key, on a stone by the stream (−3, −55). |
| **Flowing River** | 2, −93 | 54 × 50 | 7 to 10 | Up old stairs through the mist. The widest water, with a ford of shallow water in the middle (around −5, −97) and eight flat stones across it. The Memory Point, a flat stone above the bend (−15, −87). The jetty for Let It Go (−5 to 0, −80). The Silent Stones, on the east bank: ripple (16, −85), leaf (20, −83), wave (24, −86). |
| The islet, part of the river | 42, −96 | 20 × 22 | 8 | Across a gap of about 6 m to the east. The spring of light (48, −90), the first two crystals (44, −90 and 36, −98) and fragment 4, the watch (45, −100). |
| **Quiet Falls** | 0, −141 | 54 × 50 | 12 to 14 | Up stone stairs from the arch (8, −108). A path along the water to the pool, with the great waterfall behind it, over 30 m high, and a ford below the pool. Fragment 5, the cup, across the water (−9, −140). The place to sit, for the ending (9, −142). |

Walking from the start to the falls without stopping takes about two minutes. Everything else is looking around.

### Gates

Each gate opens for something the player did, and always shows it: stones rise, mist thins, light grows.

| Gate | Opens when | What the player sees |
|---|---|---|
| Stepping stones, shore to path | Fragment 1 is found | Flat stones rise out of the lagoon, one after another, and stay in the air like stairs |
| Mist on the old stairs, path to river | Two fragments are found, of the three within reach | The mist gets thinner with each fragment, and lifts at the second |
| Bridge of light, river to islet | Silent Stones is solved | A bridge of light grows from the east bank, plank by plank |
| The arch, river to falls | Flowing Light is solved | The light runs down both sides of the arch, and the curtain of vines draws back |

The camera leaves the Wanderer for a few seconds to show it, with one line of text, and comes back. "Skip", or E, ends that early. With reduced motion the picture fades from one view to the other instead of gliding.

**A closed way can be looked at.** Its line says what it waits for ("Vines keep the arch closed. They would make way for light."), so nobody has to guess where to go next.

**A save someone has edited** can put the Wanderer behind a closed gate. Whatever has been found or visited opens the ways that lead there, so it always goes on.

A unit test proves that no player can get stuck: from the start, each gate's condition can always be met in the areas already open, and the ending can be reached **without any meditation**.

### Walking and looking

| | Keyboard and mouse | Touch |
|---|---|---|
| Walk | W, A, S, D, relative to the camera. Shift to hurry. | A stick under the left thumb |
| Look | Move the mouse after clicking the scene, or use the arrow keys | Drag on the right side |
| Interact | E or Enter, or click the prompt | Tap the prompt |
| Camera behind the Wanderer | C | Two-finger tap |
| Menu (journal, settings, back to the title) | M | The menu button |
| Pause | Esc, which also gives the mouse back, or the Pause button in the top bar | The Pause button |

Walking is 1.9 m/s, hurrying 3.8 m/s: the first numbers, 2.6 and 4.2, looked like a march. The camera sits 5.5 m behind and a little above, follows smoothly, and slides closer instead of passing through the ground, trees or rocks.

**The first minute teaches the controls**, one line at a time, each gone as soon as the player has done it: look around, walk, and then where the first light is, by the driftwood. The prompt itself teaches E. No tutorial screen.

### Interactions

One prompt at a time, for the nearest thing the player faces, within 3.2 m, because the camera looks from behind the Wanderer, who covers what's right in front of them. A seat is large, and is used from 2.5 m. The prompt is a button near the bottom of the screen, with its key: "E Pick up the paper boat". Between two things close together, the one that's meant stays meant until the other is clearly nearer, so the prompt never flickers. While a card is open or a gate is opening, there's no prompt.

Types: a Memory Fragment, a stone or a crystal, a way that's still closed, something to look at, and a place to sit down.

**Things to look at** say one line and change nothing:

| | English | Tiếng Việt |
|---|---|---|
| The swing | It still sways a little, as if someone had just got up. | Nó vẫn khẽ đung đưa, như thể ai đó vừa đứng dậy. |
| The chair | Whoever sat here wasn't in a hurry either. | Người từng ngồi đây chắc cũng không vội. |
| The ribbons | Each one was tied for someone. The wind goes through them all. | Mỗi dải được buộc vì một ai đó. Gió đi qua tất cả. |

## Memory Fragments

Each is a small object, half turned to light. Its light is pale and cool, and nothing else in the valley has that colour: the lantern, the Guide and the sun are gold, and what the puzzles move is lavender. Seven sparks at a time go up from it to 2.7 m, over the head of whoever walks straight at it. With reduced motion they hang still. Picking one up plays a chord, brightens the lantern, and opens a card with its name and one line. "Keep it" closes the card, and only then does a gate open, so nothing happens behind the player's back.

| | Name | Line | Tên | Dòng chữ |
|---|---|---|---|---|
| 1 | The paper boat | Someone folded this with care, and never let it sail. | Chiếc thuyền giấy | Ai đó gấp nó rất cẩn thận, rồi không bao giờ thả nó trôi. |
| 2 | The unsent letter | Every word is still here. Only the reason to send it has gone. | Lá thư chưa gửi | Từng chữ vẫn còn đây. Chỉ lý do để gửi là không còn nữa. |
| 3 | The small key | The door it opened is long gone. It still fits the hand. | Chiếc chìa khoá nhỏ | Cánh cửa nó từng mở đã mất từ lâu. Nó vẫn vừa lòng bàn tay. |
| 4 | The stopped watch | Its hands stopped. The river didn't. | Chiếc đồng hồ đã dừng | Kim đồng hồ dừng lại. Dòng sông thì không. |
| 5 | The empty cup | It has room for something now. | Chiếc cốc trống | Giờ nó có chỗ cho một điều gì đó. |

Texts here are drafts. The owner reads both languages before release.

## The Guide

A small light with a trail of sparks, about the size of an apple. It appears at a few places, drifts ahead for a moment, and leaves. It never blocks the way, follows for long or says a line twice. At a puzzle that's still unsolved it can come again, without a word. Its line shows as a caption for as long as it takes to read twice, and a pause holds it.

| Where | English | Tiếng Việt |
|---|---|---|
| The shore, at the start | Good morning. There's no hurry. | Chào buổi sáng. Không có gì phải vội. |
| The path | People leave things here. Not lost. Set down. | Người ta để lại nhiều thứ ở đây. Không phải đánh mất, chỉ là đặt xuống. |
| The Flowing River, until the Silent Stones are solved | Where the river is widest, it is easiest to cross. Follow the flat stones. | Chỗ sông rộng nhất lại dễ qua nhất. Cứ theo những phiến đá phẳng. |
| The Silent Stones, after a while | They always speak in the same order. | Chúng luôn lên tiếng theo cùng một thứ tự. |
| The crystals, after a while | Light goes where it's turned. Start with the first one. | Ánh sáng đi theo hướng ta xoay. Hãy bắt đầu từ viên đầu tiên. |
| The falls | The end of the walk is the start of the river. | Cuối con đường lại là đầu dòng sông. |

By the river it flies ahead to the ford and waits there, so its line and its light say the same.

**Deep water** stops the Wanderer at its edge. Whoever keeps walking into it for a little over a second is told so, at most once in 40 seconds: by the river, "It's too deep here. Flat stones lead across where the river is widest." ("Chỗ này sâu quá. Ở quãng sông rộng nhất có những phiến đá phẳng dẫn sang bờ kia."), and at the falls, "It's too deep here. Below the pool, the water is shallow enough to wade." ("Chỗ này sâu quá. Phía dưới hồ, nước đủ nông để lội qua.").

## Puzzles

### Silent Stones

Three standing stones, carved with a ripple, a leaf and a wave. Each has its own note.

- **The clue:** when the player comes near, the stones answer one another in order, each with its note and a pulse of light on its carving, then rest for a few seconds and begin again.
- **The move:** touch them in that order. A stone touched in turn stays lit.
- **Out of order:** the stones go dark with a soft low note, and the clue starts again. Nothing is lost.
- **Reset:** touching a lit stone puts them all out.
- **Help:** after 45 seconds near the stones without solving them, the Guide flies the order, and again after every 45 more.
- **Solved:** the three notes sound together and the bridge of light grows. It stays solved.

The order is seen as well as heard, so the puzzle works with the sound off.

### Flowing Light

A spring of light on the islet, three crystals, and the arch to the falls. Each crystal turns in eighths of a circle and sends on whatever light reaches it.

- **Positions:** the spring at 48.4, −90.5; the first crystal at 44, −90.5; the second at 36, −98.5; the third at 18, −98.5, back on the main bank; the arch at 8, −108.5. Each crystal has exactly one direction that passes the light on (north-west, west, north-west), checked by a test.
- **The move:** E turns the crystal one eighth, clockwise. The beam moves with it.
- **Feedback:** a lit crystal glows and hums, one tone higher for each crystal reached. The beam fades into the air where it hits nothing.
- **Reset:** none needed; every turn can be undone by turning on.
- **Help:** after 60 seconds, the Guide rests on the first crystal that points the wrong way.
- **Solved:** the light runs down the arch from its keystone, and the vines draw back.

## Meditation

Both are places, not tasks: the Wanderer sits down only if the player presses E there. River Breathing is on the main menu too.

**Lifecycle:** ready → active ⇄ paused → completed or **ended early** → reflection. Ending early is a normal way out, with the same kind words as finishing. The journal lists it as what it is: a shorter session.

### River Breathing

- Default 2 minutes. 1, 3 and 5 minutes can be chosen.
- An orb of light over the water grows for 4 seconds (breathe in) and shrinks for 6 (breathe out). No holding.
- Four soft notes carry the same rhythm for people who'd rather close their eyes: they join one by one as the light grows, and leave as it shrinks.
- The session ends at the end of a breath, not in the middle of one.
- **Reduced motion:** the orb keeps its size. Its light brightens and dims, and the words "Breathe in" and "Breathe out" change with it.
- **Before starting:** "Follow the light, or don't. Breathe at your own pace. If you feel light-headed, breathe normally."
- The time left is only shown to whoever asks for it.
- No microphone, no accuracy, no score.

### Let It Go

1. The player picks a leaf: Worry, Regret, Expectation, Attachment (Lo lắng, Tiếc nuối, Kỳ vọng, Níu giữ), or a leaf with no word.
2. They may write a line or two, up to 500 characters. The text is on the leaf for a moment (the first words of a long one), then only the leaf remains. It isn't saved anywhere, and the screen says so.
3. They let it go. It drifts down the whole river, over each small fall, and off the edge of the shore, in 3 minutes, with the camera above it. Three lines come up on the way. With reduced motion, the camera waits at eight places instead of travelling, and the leaf drifts through each of them.
4. The question: **"What are you ready to release today?"** ("Hôm nay bạn sẵn lòng buông điều gì?") They can write an answer, save it to the journal, or go on without saving.

The three lines on the way:

| | English | Tiếng Việt |
|---|---|---|
| 1 | You don't have to push. The river does the carrying. | Bạn không cần đẩy. Dòng sông đang mang nó đi. |
| 2 | You can watch it go without following. | Bạn có thể nhìn nó trôi mà không cần đi theo. |
| 3 | It can still matter. You're just not holding it right now. | Nó vẫn có thể quan trọng. Chỉ là lúc này bạn không cầm nó. |

## The ending

At the falls, by the pool, the prompt says "Sit by the water". The Wanderer sits, and looks at the falls for a few seconds. Then the camera rises over the edge of the falls and turns back, until the whole river is in view, down to the shore where the walk began. The theme line comes up on the way, after 20 seconds. The whole river is there after 25, and after 28 comes one last question, optional like the others: **"What will you leave with the river?"** ("Bạn sẽ để lại điều gì cho dòng sông?")

After it: "Stay a while" (keep walking; everything is open) or "Back to the title". While there's an answer that isn't saved, both say that they go on without saving it.

"Skip" goes to the question at once. With reduced motion the picture fades from the pool to the whole river instead of travelling. The walk counts as finished once the Wanderer sits down, so nobody has to see it through. It can be sat down for again, any time; Your shelf counts it once.

It doesn't matter how many fragments were found or whether the player ever sat down to breathe. The ending is the same for everyone.

## The journal

- **Memories:** the fragments found, with their lines and where they were. Missing ones aren't listed. One line says "There may be more along the river."
- **Places:** the areas visited, with a small drawing of the river. It shows only what has been walked, and that the river comes from further on.
- **Reflections:** saved texts with their dates and what they followed, the newest first, and a delete button on each. It asks once more before it deletes.
- **Walks and sittings:** each one's date, activity and length, the newest first. No totals and no streaks. A walk is from Begin or Continue until the player goes, and is written down from one minute on. An early end is only a shorter line: nothing marks it.
- A note says all of it is only in this browser, and in the file if the player exports their progress.

It's on the title and in the walk's menu, and needs no WebGL 2.

## The menu and the settings

M, or the Menu button, opens a menu over the walk: back to the walk, Journal, Settings, back to the title. Escape goes back one step at a time. The walk stands still behind it, and the river goes on.

| Settings | |
|---|---|
| Language | English, Tiếng Việt |
| Sound | On or off (the same switch as in the top bar). Volumes: all sounds; music; river, wind and birds; steps, notes and breathing tones. One note sounds when a volume it belongs to is let go. |
| Looking around | Speed, up and down the other way round, whether the view follows softly |
| Picture | Graphics (Auto, Low, Medium, High), less motion |
| Start over | Asks first. It takes the walk back to its first step. The journal is emptied only if the player ticks that too, and the settings stay. |

Everything counts at once; there's no Save button. Language, sound and less motion belong to every game on the site.

## Screens

| Screen | What's on it |
|---|---|
| **Title** | The real river behind it. "Inner Journey", the pitch, Continue or Begin, Breathe, Journal, Settings, About, and a language switch (English, Tiếng Việt). |
| **Exploring** | Almost nothing: the area's name for 4 seconds on arrival, the prompt, the Guide's captions, a mark at the edge of the screen while the Guide is near but out of view, a menu button. How to walk is said at once, under the area's name, and stays until the player has walked; how to look around comes after it. The lantern shows progress. On a phone also the stick, at the lower left, with the prompt at the lower right and the lines at the top. |
| **Fragment card** | The object turning slowly, its name, its line, and "Keep it" |
| **Breathing, Let It Go** | First the choices, with "Not now". Then the orb or the leaf, one line of text, the time left if switched on, and "End here". Pause and Sound are in the page's own bar. |
| **Reflection** | The question, a text box, Save, "Go on without saving" |
| **Menu, Journal, Settings, About** | One panel over the dimmed world, with its name and the way back at the top. About says what the game is and isn't, and thanks the makers of everything that isn't our own. |
| **Ending** | The way up over the river and the theme line, with Skip. Then the question, a text box, Stay a while, Back to the title |

On a phone the ways on, like Begin and Not now, stay in sight at the foot of a panel while the rest is scrolled.

The panels are dark teal with pale text, square-cornered with a soft edge. Titles in Philosopher, text in Be Vietnam Pro; both have Vietnamese.

## Look

**Mood:** the first quiet hour of the day, somewhere that doesn't exist. Warm light, cool shade, wet air.

**The references** in the brief (Journey, Sky, ABZÛ, Ori) are for mood only. Nothing is copied, and the Wanderer must not look like Journey's traveller: no red robe, no long scarf.

| Element | Direction |
|---|---|
| Shapes | Soft low-poly. Rounded rocks, full leafy trees, long grass. |
| Light | A low, warm sun that rims everything, cool blue-green shade, soft shadows |
| Depth | Three layers at all times: something close and dark, the place itself, and pale islands far away. Mist gets denser with distance and in low places, and glows towards the sun. |
| Water | Clear at the edges, deep teal in the middle, with foam along banks and rocks, and the sky on its surface. It always visibly flows towards the edge of the world. |
| Air | Dust and pollen in the sun, fireflies at dusk, a few drifting leaves. Always slow. |
| Movement | Wind through grass and leaves in slow waves. Nothing flashes, and nothing moves suddenly. |

**Palette**

| Name | Hex | Use |
|---|---|---|
| Night | `#10292F` | Panels, text on light |
| Mist | `#E9F3F0` | Text on Night (13.4:1), far islands |
| Teal | `#1F5C63` | The Wanderer's cloak, deep water |
| River | `#4FA3A5` | Water, edges of controls on Night (5.2:1) |
| Moss | `#7E9B6A` | Grass and leaves, with lighter and darker steps |
| Gold | `#F2C46D` | The lantern, the sun, the main button (Night text on it: 9.3:1) |
| Lavender | `#A98BE0` | The category's ink: the arch, the dusk, a thread through the menus. Text on Night uses `#B9A2E8` (6.8:1). |
| Earth | `#8A6B4E` | Paths, bark, rock in the light |
| Blossom | `#E09AC8` | Only the big tree on the shore, and its petals |

Every surface in the world takes its colour from this palette, whatever its source, so assets from different makers belong together.

**Two small islands downstream** lie lower than the shore and can't be reached. They're there so the river has somewhere to go when the player looks back.

**The Wanderer:** small, hooded, in a teal cloak down to the ankles that swings with the walk and moves with the wind. The face stays in the hood's shadow. A paper lantern hangs from the hand, dim at first, and glows a little brighter with each fragment. That's the only progress display in the world.

## Sound

- Four layers, each fading in and out over 2 seconds as the player moves: the river, louder near the water; wind; birds, on the shore and the path; the waterfall, near the falls.
- **Music:** slow chords, a few notes over them, and as much silence as sound, generated as it plays, in one scale. The Silent Stones, the crystals and the breathing tones use the same scale, so everything the player touches is in tune with it. Each day has its own music, and each area its own manner: the least on the shore, the most by the river. The ending has a tune of its own. During River Breathing the music rests, because the breath has its own notes.
- Short sounds for footsteps (grass, sand, earth, water; later stone and wood), a fragment, a gate, a crystal, sitting down.
- Nothing plays before the first tap or key. Pausing stops everything.

## Accessibility

- **Keyboard:** the whole game, including the camera, on arrow keys. Letter keys work only while the scene has the focus, never while typing a reflection.
- **Screen reader:** the menus, journal, settings, both meditations and every text. The 3D world itself can't be explored with a screen reader. That's the game's known limit, and it's why River Breathing is on the menu.
- **Sound off:** everything heard is also seen (the stones' pulses, the crystals' beams, the breathing orb and its words).
- **Reduced motion:** follows the system until the player changes it. Drops the camera's glide, sway, the leaf's journey shot and the orb's growing; keeps slow water and wind at half speed.
- **Motion sickness:** no head bob, no camera roll, a 50° field of view, and a choice between smooth and direct camera.
- **Text:** real text over the scene, on panels with at least 4.5:1 contrast. 320 px wide, with wider letter spacing, nothing is cut off.
- **Forced colours:** every menu, card and meditation screen keeps its meaning.
- **No time limits** anywhere.
- **The screen stays on** while the player sits, where the browser allows it. During the walk it goes dark as the phone is set to.
