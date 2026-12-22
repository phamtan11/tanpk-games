# First games: concepts

Both games are DOM games built with Svelte 5 (see technical-architecture.md §5). They share only the platform contract and the shell controls (back, pause, sound). The UI direction for each is on the design canvas, on the "Game UI" boards.

---

## Game 1: Engineering Manager Simulator

*Management & Leadership. Working title. Alternatives: "The Manager's Week", "One Team".*

**Pitch:** You've just become engineering manager of a six-person team, five weeks before a launch. Every choice moves trust, delivery and morale, and some come back to you days later.

**Player fantasy:** being the manager you wish you'd had, and finding out how hard that is.

**Learning goal:** players get better at choosing an approach to fit the person and the situation:

- feedback (SBI)
- coaching (GROW)
- delegation levels
- conflict
- managing stakeholders
- protecting focus

We'd notice the improvement when players replay and choose differently for a stated reason, and when they can name the principle in the coach's notes.

### Setting and cast

- **The company:** a product company in Hồ Chí Minh City, building a logistics app for a client in Australia. The team is "Atlas".
- **The cast:** each member has traits that make the right approach different for each person:

| Character | Role | Traits (can vary per run) |
|---|---|---|
| Linh | Senior engineer | Strongest on the team, quietly overloaded, private |
| Minh | Mid-level engineer | Eager, wants more scope, under-estimates work |
| Trang | QA engineer | Precise, avoids conflict, spots risks early |
| Huy | Junior engineer | Six months in, needs direction, afraid to ask |
| Sarah | Product manager (client side) | Deadline-driven, fair once she trusts you |
| Nam | Your director | Wants no surprises |

- **Variation:** at the start of each run, one or two traits are drawn from a small set. For example, Minh may be "eager" or "coasting", and Linh "overloaded" or "disengaged". So the same scene can need a different response in the next run.

### Systems

| System | What it is | Seen by the player? |
|---|---|---|
| Team meters | Team trust, Delivery (on track to launch), Morale, Stakeholder confidence, each 0–100 | Yes, always |
| Your energy | 6 points a week (*4 since 2026-12-21: with 6, it almost never ran out*). Actions cost 0 to 2. Running out forces cheap (often worse) options. | Yes |
| Relationships | A score with each character, plus states such as "burnout risk" and "flight risk" | Hinted through scene text, shown in full at the end of the week |
| Flags | Recorded decisions that trigger later scenes | No (revealed in the retro) |

### Loops

| Loop | Length | Content |
|---|---|---|
| Moment | 30–90 s | A scene (who, where, what's at stake), then 3 or 4 actions with costs, then an immediate consequence and meter changes |
| Week | 10–15 min | **Monday:** pick a weekly focus (for example "Protect focus time", "Invest in 1:1s" or "Push for the date"), which changes some costs. **Mon–Thu:** 3 to 5 scenes. **Friday:** demo result, then the **retro**: key moments, what else you could have done, and the principle behind each. |
| Run | 5 weeks, about 60 min, saved between weeks | Ends in one of several endings, decided by the meters and a few flags |
| Mastery | Replays | Endings discovered, leadership-style profile, "what if" replays of key moments |

### Feedback design

- **Immediate:** what happens next, in two or three plain sentences, plus meter chips. No right or wrong label.
- **Delayed:** flags pay off later. Ignoring Linh in week 1 can mean a resignation conversation in week 3.
- **Coach's note:** one sentence naming the principle, shown after the consequence ("Raise a change in someone's work privately and early, and ask before you diagnose").
  - *Mentor mode* shows it straight away. *Real mode* saves all notes for the Friday retro.
- **The Friday retro is the core teaching moment.** It shows the three decisions that moved the meters most, each with what the other options would have led to.

### Endings and outcome profile

Example endings (MVP has four or five). *Decided 2026-12-21: the MVP has all five, so every run ends somewhere. Their conditions, tuned with the balance simulator, are in games/management/em-simulator/content/scenes.md.*

| Ending | Rough condition |
|---|---|
| The team that trusts you | Shipped with Delivery ≥ 50 and Trust ≥ 70 |
| Shipped, but at a cost | Delivery ≥ 70, Morale < 40, or someone resigned |
| Late, but the team held together | Delivery < 50, Trust ≥ 60 |
| You became the bottleneck | Energy was empty in most weeks and Delivery < 50 |
| Lost the room | Trust < 35 |

There's no single score. The result screen shows:

- the ending and the final meters
- a **style profile**: Coach, Director, Shield or Driver, computed from the kinds of action chosen, with no value judgement
- the key moments
- endings discovered (2 of 5, for example)

### Difficulty

- **Weeks get harder:**
  - Weeks 1–2 have one issue at a time.
  - Weeks 3–4 have overlapping issues and a client escalation.
  - Week 5 is the launch crunch with the least energy.
- **Modes:** *Mentor* (cost and principle hints, notes shown immediately) and *Real* (no hints, notes only in the retro). Both are available from the start.
  - *As built (2026-12-21): Mentor's hints say how the Monday focus changes a choice's cost. There are no principle hints on the choices: a choice's principle often names the practice it breaks, so it would mislead before the choice is made. The coach's note and its principle come after the consequence instead.*

### Content model

```ts
interface Scene {
  id: string;
  weeks: [number, number];            // when it can appear
  tags: ('feedback' | 'conflict' | 'delegation' | 'coaching' | 'stakeholder' | 'prioritisation' | 'wellbeing')[];
  when?: Condition;                    // meters, flags, traits, relationship states
  cast: CharacterId[];
  time: string;                        // "Monday, 9:40"
  place: string;                       // "Team area"
  setup: string;                       // 2–4 sentences
  choices: Choice[];                   // 3–4
}
interface Choice {
  id: string;
  label: string;                       // the action, in the player's voice
  cost: 0 | 1 | 2;                     // energy
  effects: Effects;                    // meter and relationship changes, flags to set
  outcome: string;                     // what happens next (2–3 sentences)
  note: string;                        // coach's note
  principle: PrincipleId;              // links to a short explainer in the retro
  variants?: Partial<Record<TraitKey, Partial<Pick<Choice, 'effects' | 'outcome'>>>>; // same action, different person
}
```

*As built (2026-12-21, games/management/em-simulator/src/content/types.ts):*

- A variant has a condition instead of a trait key, so it can depend on traits, earlier flags or a seeded chance, and it can change the cost too.
- Each choice also has a style, for the style profile, and may say what kind of action it is (a 1:1, cutting meetings, or a stakeholder action), for the Monday focus.
- A scene has a slot (its outline number) and versions, like 2.1 with three versions for the three ways week 1 can go. A scene can be pinned to every run, and can have a second decision (`then`).
- Conditions and effects are data, so tests can check that every flag that is checked is also set somewhere.
- Friday rules apply the slow effects of earlier choices at the end of each week.
- The retro lists every decision of the week, the three that moved the meters most first, each with what the other choices would have done. When luck played a part (scene 3.4), it shows the chance of the outcome the player got.

- **Rules for writing content:**
  - Every choice is something a reasonable manager might do.
  - Each scene has at least two defensible choices.
  - No villains.
  - Characters are written with respect.
- **Review:** each scene is checked by at least one experienced engineering manager. Scenes are tagged with their source principle (SBI, GROW, situational leadership, delegation levels, *High Output Management*, *Radical Candor*).
- **Branching:** custom data instead of ink, because each scene is one decision deep. If scenes become multi-turn conversations, move them to ink (`inkjs`) without changing the rest of the game.

### Example player journey

1. Minh opens the detail page and reads "Run one team for five weeks". He taps Play and picks Mentor mode.
2. **Monday focus:** he picks "Invest in 1:1s", so 1:1 actions cost one energy less this week.
3. **Monday, 9:40:** Linh has missed two stand-ups and her review queue has gone from 2 to 9. He books a 1:1 for 1 energy. She shares a family emergency, and they agree a lighter load. Trust +10, Delivery −6.
   - **Coach's note:** "Ask before you diagnose."
4. **Wednesday:** Sarah asks for a new feature before launch, and Minh agrees in the meeting. Stakeholder +8, Delivery −10, Morale −5.
   - **Coach's note:** "Say what it would cost before you say yes."
5. **Friday demo:** one feature slipped. The retro shows the Sarah decision as the biggest move, and that "Ask which feature it replaces" would have kept Delivery.
6. **Week 3:** Huy, who was given vague tasks in week 2, has been stuck for four days without asking. That was a delayed consequence.
7. **End of run:** "Late, but the team held together", style **Coach**, 1 of 5 endings found. Minh taps "Replay week 2 as a Driver" (the "what if" replay).
   - *As built (2026-12-21): the report offers "Replay from here" on each of the run's three key moments. The run goes back to just before that decision, with the same team and the same luck, and the ending already found is kept.*

### MVP scope

| In | Out (later) |
|---|---|
| 1 team, 6 characters, 2 trait variants each for 2 characters | More teams and companies, custom team setup |
| 3 weeks of 4 scenes each, drawn from a pool of about 18 scenes so replays differ | The full 5-week run (content-heavy, it's milestone M7) |
| 4 meters, energy, flags, delayed consequences | Hiring, performance reviews, reorganisations |
| Mentor and Real modes, Friday retro, 5 endings, style profile | Achievements beyond endings found |
| Save after every scene | Sound design beyond basic UI sounds |

The MVP uses 3 weeks so content quality comes first. Eighteen excellent scenes beat forty thin ones.

---

## Game 2: Vocabulary Challenge

*English. Working title. Alternatives: "Word Sprint", "Context Clues".*

**Pitch:** Ten words a round, each one in a real work sentence. Miss a word and it comes back until it sticks.

**Player fantasy:** the satisfaction of a fast, fair quiz game, and of finally *using* a word you knew only passively.

**Learning goal:** players grow active vocabulary for work English, at CEFR B1–C1, in topic packs. We'd notice it when words reach mastery level 4 or higher across spaced sessions, and when players get the word right in a new sentence they haven't seen.

### Round structure (about 5 minutes)

- **Ten prompts:** due review words first, then new words (about 6 new and 4 review once the player has history).
- **Question types are mixed within a round** (interleaving):

| Type | Prompt | Answer |
|---|---|---|
| Fill the gap | A work sentence with a gap | Pick 1 of 4 words |
| Meaning | A word in a sentence (highlighted) | Pick 1 of 4 short definitions |
| Collocation | "___ a risk" | Pick the word that naturally goes there |
| Odd one out | 4 words | Pick the one that doesn't fit the group |
| Listen (after MVP) | Hear the word (speech synthesis or a recording) | Pick it |
| Type it (after MVP) | Definition and first letter | Type the word |

- **Word options are base forms** ("postpone", not "postponed"), so gap and pairing questions only use sentences and pairings that have the word in its base form. Every word has at least one of each; inflected sentences appear in meaning questions.
- **A round's ten words:** due reviews first, oldest first, up to four while new words remain (more when few are left), then new words, then words that aren't due yet, as early practice.
- **After every answer:**
  - the sentence completed
  - the meaning in plain English
  - the Vietnamese gloss (on by default; a switch on the title card turns it off, and with it the hint. It's a player setting, so it applies to every game)
  - a common pairing
  - "Next word"
- **End of round:**
  - score and accuracy
  - longest streak
  - words learned and words due again
  - a personal best if beaten
  - "Play another round"

### Spaced repetition

- **Leitner boxes 0 to 5 for each word.** Correct moves a word up a box. Wrong sends it back to box 1 and repeats it later in the same round.
- **Due intervals:** box 1 is due the same day, then 1, 3, 7 and 16 days.
- **Mastery** is the box number, shown as five dots on the pack page. Leitner is simple to explain and to test. A smarter scheduler such as FSRS can replace it later behind the same interface.

### Difficulty

- **Packs by topic and level.** Topics: Meetings, Code review, Product and planning, Incidents, Client emails. Levels: B1, B2, C1.
- **In-round staircase:** after two correct answers in a row, the wrong options get more plausible (same part of speech, similar spelling or meaning). One wrong answer steps back.
  - Level 0: other words from the pack, of another part of speech, so they can't fit the gap. Idioms like "on track" are never used here, because they fit many gaps; phrasal verbs count as verbs.
  - Level 1: one of the word's reviewed confusables among them. Level 2: all three.
  - Meaning questions use other words' definitions: another part of speech at level 0, the same from level 1.
- **Modes:** *Relaxed* (no timer) and *Sprint* (a 12-second timer per word with a speed bonus). Missed words that come back for practice aren't timed: there are no points to race for.

### Scoring

| Event | Points |
|---|---|
| Correct | +100 |
| Speed bonus (Sprint only) | Up to +50, scaled by time left |
| Streak multiplier | ×1.5 from 4 in a row, ×2 from 8, capped at ×2 |
| Hint (Vietnamese gloss shown before answering) | −20, at most once per word |
| Wrong | 0 (no penalty) |

A right answer scores (100 + speed bonus − hint) × streak multiplier, rounded. A missed word comes back two prompts later (or at the end) as another question type. That retry is practice: it doesn't score, count for the streak, move the staircase or change the word's box. The "How to play" text is generated from the same constants, and unit tests check its examples.

Stars per pack: one star at 60% accuracy, two at 80%, three at 95% or better in a round (first tries only).

### Replayability

- Packs and mastery: watch the dots fill.
- **Daily challenge:** the same 10 words for everyone each day, chosen by a date seed. The result is shareable as plain text: `Vocabulary Challenge 2026-12-20: 9/10, 1,640`.
  - *As built (M6, `src/logic/daily.ts`):*
    - **Words:** the day's ten come from every pack, in a 9-day cycle that shows each of the 90 words once before any comes back. The packs take turns in the cycle, so a day has 4, 3 and 3 words from the three packs. The date seeds the questions too, so everyone gets the same question types and sentences.
    - **Timing:** always Relaxed, so nobody is rushed and every score can be compared (1,500 at most).
    - **Result:** a day's first finish is its result. The packs' stars and bests don't change, but the words move between boxes as in any round.
    - **Share text:** `Vocabulary Challenge, 23 Dec 2026: 9/10, 1,340 points`, then a square for each word (🟩 right first time, 🟧 not) and the detail page's address. It never names a word.
    - **Sharing:** Copy result, plus the device's share sheet where there is one.
- A review deck of words you've missed.
- Personal bests for each pack and mode.

### Content model

```ts
interface Word {
  id: string;                 // 'mitigate'
  lemma: string;
  pos: 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrase';
  ipa: string;
  level: 'B1' | 'B2' | 'C1';
  topics: TopicId[];
  definition: string;         // plain English, under 15 words
  vi: string;                 // Vietnamese gloss
  collocations: string[];     // 'mitigate a risk', 'mitigate the impact'
  sentences: { text: string; gap: [number, number] }[]; // 2–3 work sentences
  confusables: string[];      // plausible wrong options ('migrate', 'motivate')
}
```

- **Sourcing:** word lists are selected using the frequency lists NGSL and NAWL (CC BY-SA, with attribution on the About page).
  - *As built (2026-12-22): the MVP's 90 words were chosen by topic and CEFR level, not from NGSL or NAWL, so the About page doesn't credit them. If a later pack does draw on those lists, add the attribution then.*
  - Definitions, sentences and Vietnamese glosses are written for TANPK Play: drafted with AI help, then reviewed by a fluent speaker.
  - No copying from commercial dictionaries.
- **Quality bar for sentences:**
  - The sentence is something you'd actually hear at work.
  - Exactly one option fits.
  - No cultural trivia.

### Example player journey

1. Trang taps Vocabulary Challenge on the home page on her phone and lands on the play page.
2. The title card offers "Meetings, B1–B2" and Relaxed or Sprint. She picks Sprint.
3. **First word:** "Could you ___ on that point?" She picks *elaborate*. It's correct, +142, and the card pops.
4. **Word 7:** "We shipped it behind a feature flag to ___ the risk of a bad release." She picks *migrate*, which is wrong. The tile turns orange and *mitigate* turns green.
   - She sees: "Migrate means to move data or users to another system." Then the meaning of *mitigate* and "Tiếng Việt: giảm thiểu".
5. **Word 9:** *mitigate* comes back as a collocation question, "___ the impact". She gets it right.
6. **End of round:** 8/10, best streak 5, 6 new words learned, 2 due tomorrow.
7. **Next day:** the shelf says "2 words due in Vocabulary Challenge". The first round starts with them.

### MVP scope

| In | Out (later) |
|---|---|
| 3 packs (Meetings, Code review, Incidents), 30 words each, 90 in total | More packs, C1 level, Business communication |
| Fill the gap, Meaning, Collocation | Listen, Type it, Odd one out |
| Leitner scheduling, review deck, mastery dots, stars | FSRS scheduler |
| Relaxed and Sprint modes, streaks, personal bests | Daily challenge and sharing (small, milestone M6: built) |
| Vietnamese gloss on or off | Full Vietnamese interface |
| Keys 1–4 for answers, screen reader announcements | Pronunciation practice (microphone) |

---

## What the two games share

| Shared (platform) | Not shared |
|---|---|
| Manifest and `mount` contract, storage wrapper, settings (sound, motion, Vietnamese hints), shell top bar (back, pause, sound), shelf summary (`report()`), seeded random generator | UI components, palettes, typefaces, content formats, scoring, feedback screens |

**A third game decides what gets extracted next:** for example, a result-screen layout if Meeting English needs the same one.
