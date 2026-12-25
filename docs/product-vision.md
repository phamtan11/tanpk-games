# Product vision

**TANPK Play**: play.tanpk.id.vn
**Tagline:** Play. Learn. Think. Grow.

## Vision

A small, carefully made collection of single-player browser games that leave you a little sharper: better at leading people, at reasoning, at English used at work, and at planning under constraints.

It should feel like an indie studio's shelf of games, not a course catalogue and not a page of embedded HTML5 games. Each game is short, has its own look and plays well on a phone.

## Who it's for

These segments are assumptions, to be checked in the playtests (question 2 in [README.md](README.md)). Version 1 is in English, with Vietnamese hints inside the games.

| Segment | Who | What they want | Where they play |
|---|---|---|---|
| Primary: growing tech professionals | Vietnamese engineers, QA, product people, aged roughly 22–40. Some are stepping into tech lead or manager roles. Many work with international clients or teams. | Practice hard situations without real consequences. English they can use in stand-ups, reviews and with clients. | Phone, in short gaps (commute, lunch). Desktop during breaks. |
| Secondary: new managers anywhere | Engineering managers and leads in their first two years, in any country | Realistic practice in feedback, delegation and conflict | Desktop, longer sessions |
| Secondary: learners of English | B1–C1 learners, students and new graduates | Vocabulary that sticks, in context | Phone, 5-minute sessions |
| Casual: puzzle players | Anyone who likes logic puzzles | A satisfying puzzle, a personal best | Phone |

Three sketches to design against:

- **Minh, 29**, a senior backend engineer who was made tech lead last month. He has never given hard feedback. He plays the Engineering Manager Simulator on his laptop on Sunday evening and replays a week to see what happens if he delegates instead.
- **Trang, 26**, a QA engineer at B1 English with a daily stand-up with an Australian client. She plays a 5-minute Vocabulary Challenge round on the bus. Words she missed come back the next day.
- **Huy, 35**, an engineering manager. He opens the Simulator to try the conflict scenarios before a real difficult conversation, then reads the coach's notes.

## Value proposition

**Short games that train real skills: free, with no sign-up, no ads and no personal data collected.**

| Compared with | TANPK Play is different because |
|---|---|
| General English apps | Work English in real work sentences, with a Vietnamese gloss when needed. No streak guilt or "lives". |
| Corporate e-learning | Decisions with trade-offs and consequences instead of slides and quizzes. 5 to 15 minutes, not 45. |
| HTML5 game portals | Original games, no ads, consistent quality, and each game teaches something. |
| Management books | You practise the decision, see what it costs, and then get the principle. |

## Product principles

1. **The game comes first.** If a mechanic isn't fun without the learning label, change the mechanic.
2. **Teach through consequences.** Players learn from what happens after their choice, not from being told the answer.
3. **Short sessions, real depth.** A first session takes 5 to 15 minutes. Mastery takes weeks.
4. **Each game has its own identity.** The portal is the shelf. Games are the boxes, and each box looks different.
5. **Respect the player.** No dark patterns, no accounts, no data leaves the device unless the player exports it.
6. **Mobile first, keyboard friendly, accessible.** WCAG 2.2 AA for the portal and the DOM games.
7. **Static first and cheap.** If a feature needs a server, it needs a strong reason.

## Scope

### Categories

| Category | Promise | First game | Later candidates |
|---|---|---|---|
| Management & Leadership | Make the call in situations real teams face | Engineering Manager Simulator | 1:1 Coach, Incident Commander, Hiring Loop |
| Puzzle & Logic | Simple rules, hard to put down | Logic Challenge (after the first two) | Sequence Lab, Memory Grid |
| English | Words and phrases for work, learned by using them | Vocabulary Challenge | Meeting English, Sentence Builder, Listening Stand-up |
| Strategy & Simulation | Plan with too little time and too many options | Kingdom Advisor (in design, see kingdom-advisor-concept.md). Poker is built but private: the owner plays it alone. | Release Planner, Server Room, Startup Runway |
| Mindfulness (joins with Inner Journey) | Slow down, breathe, and notice | Inner Journey (planned, see inner-journey/prd.md) | Its later chapters |

Mindfulness is a deliberate exception to "games that train a work skill" (the owner's decision, 2026-12-25). It keeps the same principles: the game comes first, sessions are short, and nothing leaves the device.

### In scope for version 1

- Portal: home, all games, a page per category, a detail page and a play page per game, a "Your shelf" page showing local progress, and About and Privacy pages.
- Two playable games: Vocabulary Challenge and Engineering Manager Simulator.
- Progress, settings and best scores saved on the device.
- Deploys to play.tanpk.id.vn with CI, PR previews and automated production deploys.

### Out of scope for version 1

Accounts, leaderboards, multiplayer, servers or databases, payments, ads, user-generated content, a native app, and a Vietnamese-language portal (pending the language question).

### Later, if wanted

Offline play (PWA), exporting and importing progress as a file, daily challenges with shareable results (no backend needed), a Vietnamese portal, and more games in each category.

## How we'll know it works

There's no backend, so measurement stays light and private:

- **Playtests (main signal).** Five people per game before launch, from the target segments. Success means they finish a session without help, say they'd play again, and can name one thing they learned.
- **Cookie-free page analytics (on since 2026-12-20).** Cloudflare Web Analytics: visits, and the share of detail-page visits that open the play page.
- **Quality gates.** Lighthouse 95 or higher for performance, accessibility and best practices on the portal. Home page LCP under 2 seconds on a mid-range phone over 4G.
