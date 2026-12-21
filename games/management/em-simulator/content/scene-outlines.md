# Engineering Manager Simulator: scene outlines (draft)

**Status:** draft for review. This is the MVP's pool of 18 scenes, 6 for each of 3 weeks. A week draws 4 of its 6 scenes, so replays differ. Each outline has the situation, the choices, which way each choice moves the meters, the coach's note and the flags it sets.

**Written in full (2026-12-21):** every scene now has its full text and meter numbers in `src/content`, still as drafts. [scenes.md](scenes.md) shows them all in one readable page, made from the code. Writing them changed a few things in these outlines: see [Changes made while writing in full](#changes-made-while-writing-in-full) at the end.

**For the reviewer (an experienced engineering manager):** for each scene, please check:

1. Is it something that really happens?
2. Is every choice something a reasonable manager might do?
3. Can at least two of the choices be defended?
4. Does the coach's note say something true?

The rules come from [docs/first-games-concept.md](../../../../docs/first-games-concept.md).

## Setting

- **Company:** a product company in Hồ Chí Minh City, building a logistics app for a client in Sydney. Sydney is 3 to 4 hours ahead, so the client's afternoon is the team's morning.
- **Team:** Atlas, five weeks before launch. The MVP plays weeks 1 to 3.
- **You:** the new engineering manager, promoted from inside the company.

| Character | Role                          | Traits drawn at the start of a run            |
| --------- | ----------------------------- | --------------------------------------------- |
| Linh      | Senior engineer               | _overloaded_ or _disengaged_                  |
| Minh      | Mid-level engineer            | _eager_ or _coasting_                         |
| Trang     | QA engineer                   | Precise, avoids conflict, spots risks early   |
| Huy       | Junior engineer               | Six months in, needs direction, afraid to ask |
| Sarah     | Product manager (client side) | Deadline-driven, fair once she trusts you     |
| Nam       | Your director                 | Wants no surprises                            |

## How to read an outline

**Meters:**

| Letter | Meter                  |
| ------ | ---------------------- |
| T      | Team trust             |
| D      | Delivery               |
| M      | Morale                 |
| S      | Stakeholder confidence |

- `+` is a small rise, `++` a large one and `+++` a very large one. `−`, `−−` and `−−−` are falls of the same sizes.
- **Cost** is energy: 4 points a week (6 until the first review).
- **Flags** are decisions remembered for later scenes.
- **Principles:**
  - **SBI:** situation, behaviour, impact
  - **GROW:** goal, reality, options, way forward
  - **SL:** situational leadership
  - **DL:** delegation levels
  - **HOM:** _High Output Management_
  - **RC:** _Radical Candor_

**Monday focus**, picked at the start of each week, makes one kind of action cheaper:

| Focus              | Effect                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------- |
| Invest in 1:1s     | 1:1 actions cost 1 less                                                                     |
| Protect focus time | Actions that cut meetings or interruptions cost 1 less, and stakeholder actions cost 1 more |
| Push for the date  | Delivery gains are larger, and Morale losses are larger                                     |

---

## Week 1: one issue at a time

### 1.1 Linh goes quiet

_Monday, 9:40 · Team area · Linh · feedback, wellbeing. This is the scene in the home page teaser._

**Setup:** Linh, your strongest engineer, has missed two stand-ups. Her review queue has gone from 2 to 9. Sprint review is on Friday.

| Choice                                       | Cost | Meters   | Outcome                                                                                                                                              | Flag                                                                   |
| -------------------------------------------- | ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Book a 1:1 with her today                    | 1    | T++, D−  | _Overloaded:_ her father is in hospital, and you agree a lighter load for two weeks. _Disengaged:_ she admits she's bored and has been interviewing. | `linh_heard` (_disengaged_ also sets `linh_flight_risk`, known to you) |
| Quietly move her tickets to someone else     | 0    | T−−, D+  | She notices and takes it as a verdict on her.                                                                                                        | `linh_bypassed`, `linh_flight_risk`                                    |
| Bring it up at tomorrow's stand-up           | 0    | T−−−, M− | The room goes silent, and she apologises in front of everyone.                                                                                       | `linh_called_out`                                                      |
| Send her a private message: "Everything OK?" | 0    | T+       | _Overloaded:_ "Fine, just busy." Nothing changes. _Disengaged:_ no reply until Thursday.                                                             | `linh_pinged`                                                          |

**Coach's note:** Raise a change in someone's work privately and early, and ask before you diagnose. _(SBI, RC)_

### 1.2 Minh wants the payments module

_Monday, 14:00 · 1:1 room · Minh · delegation, coaching_

**Setup:** Minh asks to lead the new payments integration, which is the riskiest work before launch. He has never led a module.

| Choice                                                               | Cost | Meters                   | Outcome                                                                                                          | Flag                                      |
| -------------------------------------------------------------------- | ---- | ------------------------ | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Yes, it's yours                                                      | 0    | M++, D−                  | _Eager:_ he dives in, and his estimate is half what it should be. _Coasting:_ he's surprised, and starts slowly. | `minh_owns_payments`                      |
| Yes, with a design review on Wednesday and a check-in every two days | 1    | M+, D+                   | He's slightly deflated, but the design review catches a missing refund flow.                                     | `minh_owns_payments`, `payments_reviewed` |
| Pair him with Linh as the lead                                       | 1    | M−, D+                   | It's safe, but Linh's load goes up.                                                                              | `linh_load_up`                            |
| Not this cycle. Promise him the next big module.                     | 0    | M−, T− (_coasting:_ M−−) | He accepts, and he remembers the promise.                                                                        | `minh_promised`                           |

**Coach's note:** Match how much you delegate to the person's experience with _this kind_ of task, not to their ambition. _(SL, DL)_

### 1.3 Trang's quiet risk

_Tuesday, 10:15 · After stand-up · Trang · stakeholder, prioritisation_

**Setup:** After stand-up, Trang tells you privately that the offline sync drops deliveries on bad networks in one of her tests. She didn't mention it in the meeting.

| Choice                                                | Cost | Meters | Outcome                                                                            | Flag                             |
| ----------------------------------------------------- | ---- | ------ | ---------------------------------------------------------------------------------- | -------------------------------- |
| Ask her to show it at planning, and back her up there | 1    | T+, D− | She's nervous, but the team takes it seriously, and Linh adds a fix to the sprint. | `sync_risk_fixed`, `trang_voice` |
| Raise it yourself at planning, crediting her          | 0    | D−, T+ | The fix is planned. Trang is relieved but stays silent in meetings.                | `sync_risk_fixed`                |
| Ask Linh to look at it when she has time              | 0    | —      | Linh is busy, so it slides.                                                        | `sync_risk_parked`               |
| Log it as a known issue for after launch              | 0    | D+     | It's a reasonable call on the evidence you have.                                   | `sync_risk_parked`               |

**Coach's note:** People who avoid conflict raise risks in private. Make it safe to say them in public, and make it worth it. _(RC)_

### 1.4 First sync with Sarah

_Wednesday, 9:00 (12:00 in Sydney) · Video call · Sarah · stakeholder_

**Setup:** It's your first call with Sarah. She asks you to confirm that the launch date holds.

| Choice                                                         | Cost | Meters | Outcome                                                           | Flag                   |
| -------------------------------------------------------------- | ---- | ------ | ----------------------------------------------------------------- | ---------------------- |
| "Yes, it holds."                                               | 0    | S++    | She's pleased, and the date is now your promise.                  | `date_promised`        |
| Give her a range, your confidence level, and the top two risks | 1    | S−, T+ | She's unsettled at first, then thanks you for being straight.     | `sarah_trusts_range`   |
| "Give me a week with the team, then I'll confirm."             | 0    | S−     | She accepts it, but she books a follow-up with Nam.               | `sarah_waiting`        |
| Ask what matters most to her about the launch                  | 1    | S+     | Driver onboarding matters more to her than the reporting screens. | `sarah_priority_known` |

**Coach's note:** A date with its risks attached is a forecast. A date without them is a promise someone else will keep. _(HOM)_

### 1.5 Nam wants a status report

_Wednesday, 16:30 · Nam's office · Nam · stakeholder_

**Setup:** Nam asks for a weekly status update. "No surprises," he says.

| Choice                                                       | Cost | Meters | Outcome                                                        | Flag           |
| ------------------------------------------------------------ | ---- | ------ | -------------------------------------------------------------- | -------------- |
| Write a detailed weekly report                               | 2    | S+     | Nam reads the first paragraph. You lose an evening.            | —              |
| Send a red, amber or green status with one line on each risk | 0    | S+     | It works until something turns red without warning.            | `status_light` |
| Propose a 15-minute walk-through every Friday                | 1    | S++    | He likes it, and it becomes the place to raise bad news early. | `nam_weekly`   |
| Ask Linh to write it, since she knows the details            | 0    | T−, S+ | It's accurate, and it adds to Linh's load.                     | `linh_load_up` |

**Coach's note:** Managing up is mostly managing surprise: agree how bad news will travel before there is any. _(HOM)_

### 1.6 Huy's pull request goes the wrong way

_Thursday, 11:00 · Code review · Huy · coaching, feedback_

**Setup:** Huy's pull request is 600 lines into an approach that won't work with the offline cache. He hasn't asked anyone.

| Choice                                                         | Cost | Meters | Outcome                                                       | Flag           |
| -------------------------------------------------------------- | ---- | ------ | ------------------------------------------------------------- | -------------- |
| Pair with him for 30 minutes and ask how he chose the approach | 1    | T+, D+ | He explains, finds the problem himself, and restarts.         | `huy_coached`  |
| Comment the right approach on the pull request                 | 0    | D+     | He follows it exactly, and learns the fix but not the reason. | —              |
| Let him finish, then discuss it in review                      | 0    | D−     | He loses two days and his confidence.                         | `huy_shaken`   |
| Ask Linh to help him                                           | 0    | D+     | It works, and Linh's load goes up.                            | `linh_load_up` |

**Coach's note:** A beginner needs direction more than freedom. Ask before you tell, but don't wait for them to ask. _(SL, GROW)_

---

## Week 2: one issue at a time, with less slack

### 2.1 Linh, a week later

_Monday, 10:00 · 1:1 room · Linh · wellbeing, delegation. The scene depends on week 1._

- **If `linh_heard`:** Linh is steadier. She offers to mentor Huy for an hour a day.
  - Accept: T+, D+, and sets `huy_mentored`.
  - Accept, but cap it at three days a week: T+, M+.
  - Decline, because her load must stay light: T+, D−.
- **If `linh_bypassed` or `linh_called_out`:** Linh asks for 15 minutes. She's calm and formal, and asks why her work was moved or why it was raised in public.
  - Apologise and explain your thinking: T+, and clears `linh_flight_risk`.
  - Explain the delivery pressure: D+, T−.
  - Offer a bigger role after launch: T+, and sets `linh_promised`.
- **Otherwise:** Linh's queue is back to normal. Nothing comes up unless you ask.

**Coach's note:** Repair is a skill. Name what you did, say what you'd do differently, and don't over-explain. _(RC)_

### 2.2 The CSV export for Huy

_Monday, 15:00 · Planning · Huy · delegation_

**Setup:** The client's dispatchers need a CSV export of deliveries. It's a good first feature for Huy.

| Choice                                                                   | Cost | Meters  | Outcome                                                           | Flag                          |
| ------------------------------------------------------------------------ | ---- | ------- | ----------------------------------------------------------------- | ----------------------------- |
| Write the acceptance criteria with him, and book a check-in on Wednesday | 1    | D+, T+  | He knows what "done" means, and asks a question on Wednesday.     | `huy_clear`                   |
| "It's simple. Follow the pattern in the reports module."                 | 0    | D+      | He nods.                                                          | `huy_vague` (pays off in 3.1) |
| Pair him with Minh                                                       | 0    | M+      | _Eager:_ Minh takes over the keyboard. _Coasting:_ it works fine. | —                             |
| Write him a step-by-step plan                                            | 2    | D++, M− | It ships on time. He learns less, and you lose an evening.        | `you_bottleneck`              |

**Coach's note:** Delegating to someone new means agreeing on the outcome, the limits and the next check-in. Leave the steps to them. _(DL)_

### 2.3 Disagreement in code review

_Tuesday, 14:20 · Pull request comments · Linh, Minh · conflict_

**Setup:** Linh has blocked Minh's payments pull request, saying "this design won't survive retries". Minh replied "it's fine for MVP". There are 23 comments so far, and the tone is getting sharp.

| Choice                                                              | Cost | Meters | Outcome                                                                        | Flag                 |
| ------------------------------------------------------------------- | ---- | ------ | ------------------------------------------------------------------------------ | -------------------- |
| Decide yourself, and pick Linh's design                             | 0    | D+, M− | It's settled fast, and Minh feels overruled.                                   | —                    |
| Get them in a room and agree what "good enough for MVP" means first | 1    | T+, D+ | They agree on retry tests as the bar. Both designs pass, and they pick Minh's. | `conflict_resolved`  |
| Let them sort it out                                                | 0    | D−, M− | The comments reach 40, and Trang mutes the channel.                            | `conflict_festering` |
| Ask for a short design note, with a decision by Thursday            | 1    | D+, T+ | It's slower, but you get a record and a decision.                              | `conflict_resolved`  |

**Coach's note:** Turn a fight about solutions into an agreement about criteria, and the solutions often sort themselves out. _(HOM)_

### 2.4 Sarah's new feature

_Wednesday, 9:00 · Video call · Sarah · stakeholder, prioritisation_

**Setup:** Sarah asks for delivery-time notifications to drivers before launch. "It's small," she says.

| Choice                                                        | Cost | Meters       | Outcome                                                                             | Flag                               |
| ------------------------------------------------------------- | ---- | ------------ | ----------------------------------------------------------------------------------- | ---------------------------------- |
| "Yes, we'll fit it in."                                       | 0    | S++, D−−, M− | She's delighted, and the team hears about it from you afterwards.                   | `scope_added`                      |
| "Yes. Which feature should it replace?"                       | 1    | S+, D+       | She picks the reporting screens. (`sarah_priority_known` makes this choice cost 0.) | `scope_swapped`                    |
| "Not before launch. It's first on the list after."            | 0    | S−, D+       | It's fair, and she escalates it to Nam.                                             | `sarah_escalated` (smaller in 3.3) |
| "Let me estimate it with the team and come back on Thursday." | 1    | S+, T+       | The estimate is 5 days, and the conversation is now about numbers.                  | `scope_estimated`                  |

**Coach's note:** Say what it would cost before you say yes. _(HOM)_

### 2.5 Meetings everywhere

_Thursday, 9:00 · Your calendar · Team · prioritisation, wellbeing_

**Setup:** Linh has 14 hours of meetings this week, and Minh has 11. The burndown is flat.

| Choice                                       | Cost | Meters      | Outcome                                                         | Flag              |
| -------------------------------------------- | ---- | ----------- | --------------------------------------------------------------- | ----------------- |
| Make afternoons meeting-free until launch    | 1    | D++, M+, S− | Sarah has to move her calls to the morning.                     | `focus_protected` |
| Cancel the recurring meetings you own        | 0    | D+          | It helps a little: most of the meetings belong to other people. | —                 |
| Go to meetings in their place and send notes | 2    | D+, M+      | It works, and you become the team's inbox.                      | `you_bottleneck`  |
| Leave it. It's launch season.                | 0    | D−, M−      | It's honest, and the team notices.                              | —                 |

**Coach's note:** A manager's job includes guarding the team's time, including from the manager. _(HOM)_

### 2.6 Minh's estimate slips

_Friday, 11:00 · 1:1 room · Minh · feedback, coaching_

**Setup:** Minh said the refund flow would take two days. It's day five, and he says "almost done" again.

| Choice                                                                            | Cost | Meters   | Outcome                                                                       | Flag             |
| --------------------------------------------------------------------------------- | ---- | -------- | ----------------------------------------------------------------------------- | ---------------- |
| Give specific feedback: the estimate, the slip, and the effect on Trang's testing | 1    | T+, D+   | _Eager:_ he's stung, then asks how to estimate better. _Coasting:_ he shrugs. | `minh_feedback`  |
| Coach: "How did you arrive at two days? What would you do differently?"           | 1    | T+, M+   | He realises he never estimated the testing.                                   | `minh_coached`   |
| Take the task over and finish it yourself                                         | 2    | D++, T−− | It ships, and the team sees that you don't trust them.                        | `you_bottleneck` |
| Quietly double his estimates from now on                                          | 0    | D+       | It works for now. Minh never learns.                                          | —                |

**Coach's note:** Feedback describes what happened and its impact. Coaching helps them find the next step. Know which one you're giving. _(SBI, GROW)_

---

## Week 3: overlapping issues and a client escalation

### 3.1 Huy has been stuck for four days

_Monday, 9:50 · Stand-up · Huy · coaching, delegation. Appears if `huy_vague` and not `huy_mentored`._

**Setup:** At stand-up, Huy says "still working on the export" for the fourth day. Afterwards, Trang tells you he's been stuck since Thursday.

| Choice                                                   | Cost | Meters | Outcome                                                                   | Flag           |
| -------------------------------------------------------- | ---- | ------ | ------------------------------------------------------------------------- | -------------- |
| Sit with him and ask him to walk you through where he is | 1    | T+, D+ | The format is wrong because the criteria were never clear. He's relieved. | `huy_coached`  |
| Reassign the export to Minh                              | 0    | D+, M− | It ships. Huy stops asking for work.                                      | `huy_shaken`   |
| Tell the team that asking for help is expected           | 0    | M+     | It's a good message, and it doesn't help Huy today.                       | —              |
| Ask Linh to unblock him today                            | 0    | D+     | She does, and she's tired.                                                | `linh_load_up` |

**Coach's note:** Silence from a junior engineer usually means fear, not progress. Vague delegation in week 2 shows up as silence in week 3. _(SL)_

_If `huy_clear` or `huy_mentored`:_ Huy demos the export early instead (M+, T+). No decision is needed. The scene shows the delayed effect of the earlier choice.

### 3.2 Sync loses deliveries

_Tuesday, 7:30 · Phone call · Sarah, Linh, Trang · stakeholder, conflict. Appears if `sync_risk_parked`._

**Setup:** In the client's pilot, drivers on bad networks lost 40 deliveries overnight. Sarah calls you before the office opens. It's the risk Trang raised in week 1.

| Choice                                                                               | Cost | Meters      | Outcome                                                             | Flag               |
| ------------------------------------------------------------------------------------ | ---- | ----------- | ------------------------------------------------------------------- | ------------------ |
| Make Linh the incident lead. You handle Sarah and Nam, with updates every two hours. | 1    | S+, T+, D−  | The fix ships on Wednesday, and Sarah gets updates before she asks. | `incident_handled` |
| Lead the fix yourself                                                                | 2    | D+, T−      | You're good at it, and nobody else is learning.                     | `you_bottleneck`   |
| Promise Sarah a fix by tonight                                                       | 0    | S+ then S−− | The fix takes until Wednesday.                                      | `promise_broken`   |
| Pull the whole team onto it                                                          | 0    | D−−, M−     | It's fixed by noon, and everything else stops.                      | —                  |

**After the fix:** credit Trang in the blameless review (T+, sets `trang_voice`), or move on to the backlog (D+).

**Coach's note:** In an incident, separate fixing from communicating, and give each one an owner. _(Incident command practice)_

_If `sync_risk_fixed`:_ a near miss instead. Trang's test catches the bug in the pilot build. Credit her in public (T+, M+) or in private (T+).

### 3.3 Sarah goes to Nam

_Wednesday, 13:00 · Email · Sarah, Nam · stakeholder. Stronger if `promise_broken`, `date_promised` or `sarah_escalated`._

**Setup:** Sarah emails Nam directly: the demo slipped, and she's "losing confidence in the date". Nam forwards it to you with one line: "Call me."

| Choice                                                                | Cost | Meters  | Outcome                                                                       | Flag            |
| --------------------------------------------------------------------- | ---- | ------- | ----------------------------------------------------------------------------- | --------------- |
| Set up a joint call, and bring a recovery plan with two scope options | 2    | S++, D+ | It's hard work, and Sarah picks an option.                                    | `recovery_plan` |
| Tell Nam that the scope kept changing                                 | 0    | S−, T+  | It's true, and it sounds defensive.                                           | —               |
| Take the blame and promise the date                                   | 0    | S+, D−  | It buys calm and costs the team.                                              | `date_promised` |
| Call Sarah first and ask what changed for her                         | 1    | S+      | Her own director is pressuring her, so you are both solving the same problem. | `sarah_ally`    |

**Coach's note:** Escalations are usually about uncertainty more than the slip. Bring options, not explanations. _(HOM)_

### 3.4 Linh has an offer

_Wednesday, 18:10 · Team area, after hours · Linh · wellbeing. Appears if `linh_flight_risk`._

**Setup:** Linh tells you she has an offer from another company, and that she has to answer by Friday.

| Choice                                               | Cost | Meters | Outcome                                                              | Flag                                      |
| ---------------------------------------------------- | ---- | ------ | -------------------------------------------------------------------- | ----------------------------------------- |
| Ask what would make staying the right choice for her | 1    | T++    | It's scope and recognition, not money. You can offer one of the two. | `linh_stays` (50%; 80% with `linh_heard`) |
| Talk to Nam about a counter-offer                    | 1    | S−, T+ | Nam agrees reluctantly, and money alone may not be enough.           | `linh_stays` (40%)                        |
| Wish her well and plan a handover                    | 0    | D−−    | It's respectful, and launch gets harder.                             | `linh_leaves`                             |
| Ask her to stay until launch                         | 0    | T−     | She agrees, and starts counting the days.                            | `linh_leaves_after`                       |

**Coach's note:** By the time an offer arrives, the conversation that mattered happened weeks ago. Listen for the reason now. _(1:1 practice)_

### 3.5 A Saturday to catch up

_Thursday, 17:00 · Team area · Minh, the team · wellbeing, prioritisation_

**Setup:** Minh proposes that the team works Saturday to catch up. Some people nod. Trang says nothing.

| Choice                                | Cost | Meters   | Outcome                                                  | Flag                |
| ------------------------------------- | ---- | -------- | -------------------------------------------------------- | ------------------- |
| Volunteers only, and you'll be there  | 1    | D+, M−   | Three come. Trang feels she should have come.            | —                   |
| No. Cut scope with Sarah instead.     | 1    | M++, S−  | It's a harder call with Sarah, and a rested team.        | `scope_cut`         |
| You work Saturday alone               | 2    | D+       | It's a quiet weekend for them and an empty week for you. | `you_bottleneck`    |
| Everyone comes in. It's one Saturday. | 0    | D++, M−− | It works this time.                                      | `crunch_normalised` |

**Coach's note:** Overtime borrows from next week's team. Make the trade on purpose, and only once. _(Sustainable pace)_

### 3.6 Recognition

_Friday, 15:30 · Before the retro · Trang · feedback_

**Setup:** Trang spent her evenings building a test harness for bad networks. Nobody asked her to, and nobody has mentioned it.

| Choice                                                                    | Cost | Meters | Outcome                                           | Flag             |
| ------------------------------------------------------------------------- | ---- | ------ | ------------------------------------------------- | ---------------- |
| Thank her specifically in the retro: what she built and what it prevented | 0    | T+, M+ | She's embarrassed and pleased.                    | `trang_voice`    |
| Mention it in your update to Nam                                          | 0    | S+     | Nam notices her, and she never hears about it.    | —                |
| Ask her privately how she'd like it recognised                            | 1    | T++    | She'd like to present it to the client's QA team. | `trang_presents` |
| Tell her not to work evenings                                             | 0    | M+     | It's caring, and it misses the work itself.       | —                |

**Coach's note:** Specific praise teaches the team what good looks like. Vague praise only says that you were there. _(RC, SBI)_

---

## Endings (MVP: 4)

Endings are checked after week 3 against the meters and flags. Thresholds will be tuned in playtests.

| Ending                           | Condition (draft)                                        |
| -------------------------------- | -------------------------------------------------------- |
| The team that trusts you         | D ≥ 50, T ≥ 70, and not `linh_leaves`                    |
| Shipped, but at a cost           | D ≥ 70, and M < 40, `linh_leaves` or `crunch_normalised` |
| Late, but the team held together | D < 50, T ≥ 60                                           |
| You became the bottleneck        | `you_bottleneck` set three or more times, and D < 50     |

**Style profile** (Coach, Director, Shield or Driver): each choice above is tagged with one style when written in full. 1:1s and questions count as Coach, deciding and assigning as Director, protecting the team from outside as Shield, and pushing for the date as Driver.

## Questions for the reviewer

1. Is a promoted-from-inside manager the right player role, or should the player be hired from outside?
2. Are the costs fair? In particular, is "Write a detailed weekly report" worth 2 energy?
3. Scene 3.4 uses chance (`linh_stays` 50%). Should the outcome be fixed instead, so the retro can explain it?
4. Is any character written unfairly? The aim is no villains: Sarah and Nam are pressured, not difficult.

## Changes made while writing in full

These are in [scenes.md](scenes.md) and the code, and are open to the reviewer like everything else.

**Drawing scenes:**

- 1.1 opens every run. One version of 3.3 is in every week 3: Sarah goes to Nam if Delivery is below 55 on Monday or she has escalated before, and otherwise she only checks in.
- One version of 2.1 is in every week 2, and one version of 3.2 in every week 3. A version of 3.1 appears when its condition holds, and so does 3.4. The rest of each week is drawn at random.

**Scenes:**

- **2.1, "Otherwise":** Linh's queue is back to normal, and you can book a proper 1:1, leave it, or thank her.
- **2.1, after a 1:1 in week 1:** accepting her offer to mentor Huy is right for a _disengaged_ Linh, because it gives her something new and she stops interviewing. For an _overloaded_ Linh it adds to her load.
- **Linh as a flight risk:** a _disengaged_ Linh has been interviewing, so she is a flight risk however 1.1 goes. An _overloaded_ Linh becomes one if her tickets are moved, or if her load goes up twice (a Friday rule). The repair in 2.1, or mentoring for a disengaged Linh, takes the risk away.
- **3.1, if `huy_clear` or `huy_mentored`:** the early demo is a decision too: praise it at stand-up, give Huy a bigger feature, or ask him to show it to Sarah.
- **3.2:** "After the fix" is a second decision in the same scene. The incident happens unless the sync fix was planned in 1.3, including when 1.3 wasn't drawn. The near miss adds a third choice: note it in the release log and move on.
- **3.3 is stronger** after `promise_broken`, `date_promised` or `sarah_escalated`: the recovery plan and the call to Sarah win back less confidence, and promising the date a second time loses it.
- **3.4 (question 3 below):** chance stays for now, but it is seeded, so a replay of the same run gives the same answer. Asking what would make staying right: Linh stays 80% of the time after `linh_heard`, 50% otherwise. A counter-offer: 40%. If she goes, Delivery falls by 10.
- **2.3 and 2.6** are about the order queue and the delivery search, so they make sense whatever happened with payments in 1.2.

**Numbers:**

- A `+` is 5 points, `++` is 10 and `+++` is 15.
- The meters start at Trust 55, Delivery 35 (the team starts behind), Morale 60 and Stakeholder confidence 50.
- **Friday rules** apply the slow effects of earlier choices: the demo going well or slipping, a status colour that hid bad news, the walk-through with Nam, work queuing behind you, Linh running on empty, the payments estimate, the open code review thread, the extra feature, quiet afternoons, and Huy no longer asking.

**Endings:** five instead of four, so that every run ends somewhere. They are checked in this order:

1. _You became the bottleneck:_ `you_bottleneck` set twice or more (not three times), and Delivery < 50.
2. _The team that trusts you:_ as before, and also Morale ≥ 40 and no `crunch_normalised`.
3. _Shipped, but at a cost:_ any other run with Delivery ≥ 50.
4. _Late, but the team held together:_ Trust ≥ 60 and Morale ≥ 40.
5. _Lost the room:_ every other run.

The balance simulator (`test/balance.test.ts`) plays 10,000 random runs: each ending happens in 6% to 47% of them.

## Changes after the first review

On 2026-12-21 Claude reviewed [scenes.md](scenes.md) in the role of an experienced engineering manager. Claude also wrote the scenes, so this was a self-review: it checked the logic and the numbers, but it doesn't replace the review by a real engineering manager (open question 8). The changes:

**The game taught the wrong lesson in places.** Good practice rarely paid off later, while bad practice had delayed penalties, so cheap choices often beat the right ones.

- New Friday rules reward good practice once:
  - Trang raises a risk herself (`trang_voice`).
  - Huy asks for help early (`huy_coached`).
  - Minh's next estimate holds (`minh_coached`, or `minh_feedback` for an eager Minh).
  - Linh and Minh review calmly (`conflict_resolved`).
  - Sarah defends your plan (`sarah_ally`).
  - Sarah expected the slip (`sarah_trusts_range`).
- A promised date that slips now costs Stakeholder confidence (`date_promised`, from week 2).
- 1.3: backing Trang in the room is now Trust +10.
- 2.1, "Otherwise": the proper 1:1 is now Trust +10, and the thanks only Morale +5.
- 2.2: pairing Huy with an eager Minh no longer raises Morale.
- 3.2: a two-hour update rhythm takes time: making Linh the incident lead costs 2 and no longer lowers Delivery. Leading the fix yourself no longer raises it.

**Endings:** "The team that trusts you" now also needs Morale ≥ 40 and no `crunch_normalised`. "Late, but the team held together" also needs Morale ≥ 40. Before, a fifth of the trusting endings came after a forced Saturday or with low morale.

**Energy:** 4 a week, down from 6, so a manager's time is scarce. With 6, a choice was out of reach in 0.5% of decisions. Now it is about 6% in random play and 12% for a player who weighs every meter. The design review and check-ins in 1.2 cost 2. Delivery starts at 35, down from 40.

**3.3:** an escalation only when there is something to escalate: Delivery below 55 on Monday of week 3, or an earlier escalation. Otherwise Sarah checks in (the new 3.3-check-in). A forecast with its risks from week 1 makes the recovery plan stronger. "Call Nam back briefly, then ask Sarah what changed" replaces calling Sarah first. Telling Nam the scope kept changing no longer raises team Trust, since the team never hears it.

**Scenes:**

- **1.1:** Linh was your peer until last month (question 1). The stand-up choice now says what you do: "Ask her about the review queue in front of the team at stand-up".
- **1.4:** 9:00 in Hồ Chí Minh City is 13:00 in Sydney in December.
- **2.5:** the team's afternoon is after Sydney's working day, so the cost of quiet afternoons is Nam's staff meeting, not Sarah's calls.
- **1.6:** the note says "this close to launch", not "two days before a launch".
- **2.4:** the estimate closes the loop: Sarah drops the feature for launch.
- **3.2:** the review can open with you owning your part: parking Trang's risk, or nobody asking about her tests.
- **3.4:** an overloaded Linh leaves because of the load, not for scope and recognition. A bigger role promised in 2.1 counts like being heard: 80%.
- **3.5:** "someone" suggests the Saturday, since a coasting Minh wouldn't. If `trang_voice` is set, Trang speaks up. Cutting scope now raises Delivery.
- **2.3:** "Let them sort it out" is a Coach's choice, not a Driver's. "Let him finish" in 1.6 stays a Coach's choice: letting someone learn from a mistake is a coaching technique.
