# Game design guidelines

These rules apply to every TANPK Play game. Read them before writing a game's one-page concept (template at the end).

## 1. Principles

1. **Find the fun before the content.** Prototype the core loop with placeholder content and play it. If choosing, guessing or planning isn't satisfying with dummy text, more content won't fix it.
2. **One core verb per game.** Decide, match, place, allocate, sequence. The player should understand it within 30 seconds.
3. **Learning is the mechanic, not a quiz bolted onto it.** In the Engineering Manager Simulator the skill being trained *is* the decision. In Vocabulary Challenge, retrieval *is* the move.
4. **No single right answer where real life has none.** Management and strategy games show trade-offs. Puzzle and vocabulary games can have right answers, but must explain them.
5. **Respect time and attention.** A first session lasts 5 to 15 minutes, and every session ends at a natural stopping point.
6. **Fair and transparent.** The player can always find out why they scored what they scored or got the outcome they got.

## 2. Loops

Design each game at four time scales:

| Loop | Length | Question it answers | Example (Vocabulary Challenge) |
|---|---|---|---|
| Moment | 1–10 s | "Was that right, and why?" | Pick a word, then see it in place with its meaning |
| Round | 3–15 min | "How did I do this time?" | 10 words, then a summary |
| Return | Days | "Why come back tomorrow?" | Words you missed are due for review |
| Mastery | Weeks | "Am I getting better?" | Mastery level per word, pack stars |

## 3. Game lifecycle

```mermaid
stateDiagram-v2
  [*] --> Loading
  Loading --> Title: assets ready
  Title --> HowToPlay: first visit
  Title --> Playing: Start or Continue
  HowToPlay --> Playing
  Playing --> Paused: pause, tab hidden, phone locked
  Paused --> Playing: resume
  Playing --> Result: round or run ends
  Result --> Playing: play again
  Result --> [*]: back to TANPK Play
```

| Screen or feature | Include? | Rule |
|---|---|---|
| Loading screen | Only when needed | DOM games load in under a second, so show a skeleton of the title card. Phaser games with assets over about 300 KB show a branded progress bar. |
| Title (start) screen | **Always** | Game art, one-line goal, Start or Continue, and settings. The tap on Start also unlocks audio, as browsers require a user gesture. |
| How to play | **First run, then on demand** | Teach by playing: the first round is a guided round with no failure. At most three short tips. A "How to play" entry in the pause menu. |
| Pause and resume | **Timed or real-time games: yes. Turn-based: implicit.** | Pause automatically when the tab is hidden. The pause menu has resume, restart, how to play, sound and quit. |
| Sound controls | **Every game with audio** | Mute toggle in the top bar, remembered on the device. Sound is never the only feedback. |
| Levels and progression | **When the game has a skill curve** | See section 5 |
| Scores and achievements | **Only when they mean something** | Scores for skill games. Outcome profiles instead of scores for decision games. A handful of achievements that recognise real feats. |
| Result screen | **Always** | What happened, what you learned, your best, and one clear next step |
| Replay | **Always** | "Play again" is the primary button on the result screen |
| Local saving | **Always** | Save after every meaningful step. Reopening the play page offers Continue. |

## 4. Feedback

- **Respond to every input within 100 ms:** a press state, a sound or a highlight. Slow logic is no excuse for a slow response.
- **Feedback comes in layers:**
  1. Input: the press itself.
  2. Outcome: right or wrong, or the consequence.
  3. Explanation: why.
  4. Session: summary and trends.
  5. Mastery: long-term progress.
- **Explain, don't just mark.** Every wrong answer or poor outcome comes with an explanation the player can act on. In learning games this matters more than the score.
- **Delay some consequences on purpose** in decision games. A choice on Monday can come back on Thursday. That's how leadership works, and it's what makes replays interesting.
- **Juice in proportion.** Small pops and tweens for routine moves. Save the big celebration for real milestones, such as a perfect round or a run ending well.
- **Every signal has two channels.** Colour plus a shape or word. Sound plus something visible.

## 5. Difficulty and progression

- **The first 60 seconds must be winnable.** Early success builds the trust needed for harder material.
- **Keep players in the flow channel.** Raise the challenge as skill grows, using one lever at a time:
  - time pressure
  - plausibility of the wrong options
  - amount of information hidden
  - number of things happening at once
  - scarcity of resources
- **Use adaptive difficulty where content allows it.** A staircase works well: two successes in a row step up one notch, one failure steps down.
- **Offer modes, not a hidden difficulty setting.** For example "Relaxed" (no timer, hints shown) versus "Real" (timer, no hints). Name them by experience, not "Easy" and "Hard".
- **Never block content behind grinding.** Unlocks follow from playing, not from repeating.

## 6. Scoring, rewards and replay

- **The scoring formula is public** (on the "How to play" screen) and simple.
- **Learning games never take points away for a wrong answer.** Wrong answers already cost the streak and the bonus. Taking points away teaches players to stop trying.
- **Compare players with their own past,** not with a leaderboard. Personal bests, mastery levels and stars per pack. This also needs no server.
- **Sources of replayability, from strongest to weakest:**
  1. Different outcomes from different choices: multiple endings and "what if" replays
  2. Mastery: getting visibly better
  3. Variation: shuffled order, varied scenario details, seeded daily challenges
  4. Collection: words mastered, endings seen
- **Daily challenge without a backend:** seed the random generator with the date, so everyone gets the same set that day. Result sharing is a plain text line.

### Anti-patterns we don't use

- Streak loss shaming, "lives" that block play, or countdowns to make you return
- Fake currency, loot boxes or ads
- Notifications or email
- Tracking that leaves the device. Games send nothing. The portal's anonymous page-visit counts (Cloudflare Web Analytics) are the only measurement.
- Rewards for time spent rather than skill shown

## 7. Learning design

| Technique | Source | How games use it |
|---|---|---|
| Retrieval practice | *Make It Stick* | Recall the answer (pick it from plausible options, or type it), not just recognise it on a list |
| Spacing | *Make It Stick*, Leitner system | Missed items come back later in the session and on later days |
| Interleaving | *Make It Stick* | Mix question types and topics within a round |
| Elaborative feedback | | Meaning, example, a common pairing, and a Vietnamese gloss when it helps |
| Situated practice | Gee | Every word is shown in a real work sentence. Every management decision comes in a concrete scene. |
| Reflection | | End-of-week retro in the Simulator: key moments, alternatives, and the principle involved |

Management content must:

- **Rest on recognised practice** (SBI feedback, GROW coaching, situational leadership, delegation levels).
- **Name the principle** in the coach's notes.
- **Be reviewed by at least one experienced engineering manager** before release.

## 8. Accessibility

Following the Game Accessibility Guidelines (basic and intermediate) and WCAG 2.2 AA:

- **Every action works by keyboard;** answer tiles also map to keys 1 to 4. Touch targets are at least 44px.
- **Text is real DOM text** in DOM games, resizable to 200% without breaking.
- **Every screen fits 320px and the reader's own text spacing** (WCAG 1.4.10 and 1.4.12). Nothing scrolls sideways, and no text is cut off.
- **Meaning survives forced colours** (Windows high contrast mode). Timers, meters and answer signs switch to system colours there (visual-design-system.md §2).
- **No time limit without a no-timer mode.**
- **Reduced motion is respected.** No flashing more than 3 times a second.
- **Colour is never the only cue.** Text contrast is at least 4.5:1.
- **Screen readers announce outcomes** through `aria-live`. Turn-based games are fully playable with a screen reader. A 3D world can't be, so its menus, texts and every activity that doesn't need the world must be, and at least one of those activities is on the title screen.

## 9. Playtesting

- **Every game is playtested before it's listed as playable,** with 5 people from the target segment and the think-aloud method. Watch, don't help.
- **Record:**
  - whether they finished a session without help
  - where they hesitated
  - whether they'd play again (yes or no, and why)
  - one thing they learned, in their own words
- **Fix the top three problems, then test again.**

## 10. One-page concept template (for each new game)

```markdown
# <Game name>, <Category>
Pitch: one sentence a player would understand.
Core verb:
Player fantasy (what the player gets to be or feel):
Learning goal (what improves, and how we'd notice):
Loops: moment / round / return / mastery
Lifecycle: which screens from §3, and why
Difficulty: levers and curve
Scoring and outcomes:
Replayability sources:
Content model and how much content the MVP needs:
Tech: DOM / Canvas / Phaser, and why (see technical-architecture.md §5)
Visual identity: palette, type, signature element
Accessibility notes:
MVP scope / out of scope:
Playtest questions:
```
