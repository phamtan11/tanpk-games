# Engineering Manager Simulator: scenes in full (draft)

<!-- Made by `pnpm --filter @tanpk-games/em-simulator scenes` from src/content. Edit the TypeScript, not this file. -->

Every scene, choice and number in the game, for review. The outlines and the questions for the reviewer are in [scene-outlines.md](scene-outlines.md).

## Rules

- **Run:** 3 weeks. Each week: a Monday focus, 4 scenes, then the Friday retro.
- **Meters** start at Trust 55, Delivery 35, Morale 60, Stakeholder 50, and stay within 0–100. A small change (+) is 5, a large one (++) 10, a very large one (+++) 15.
- **Energy:** 4 a week. A choice the player can't afford is shown but can't be picked. Every decision has a free choice.
- **Drawing scenes:** scenes "drawn every run" and scenes whose condition holds are always in the week. The rest of the week is drawn at random.
- **Monday focus:**
  - Invest in 1:1s: 1:1 actions cost 1 less.
  - Protect focus time: Actions that cut meetings or interruptions cost 1 less, and actions with stakeholders cost 1 more.
  - Push for the date: Delivery gains are larger, and so are Morale losses.

## Week 1

### 1.1 Linh goes quiet

_Monday, 9:40 · Team area · Linh · feedback, wellbeing · drawn every run · draft_

Linh, your strongest engineer and your peer until last month, has missed two stand-ups. Her review queue has gone from 2 to 9. Sprint review is on Friday.

1. **Book a 1:1 with her today**  
   1 energy · Coach · Situation, behaviour, impact (SBI) · 1:1 action
   - Trust +10, Delivery −5; sets `linh_heard`. Her father is in hospital, and she didn't want to make it your problem. You agree on a lighter load for two weeks.
   - _If Linh is disengaged:_ Trust +10, Delivery −5; sets `linh_heard`, `linh_flight_risk`. She admits she's bored. The work stopped stretching her months ago, and she has been interviewing.
   - Coach: Raise a change in someone's work privately and early, and ask before you diagnose.
2. **Quietly move her tickets to someone else**  
   0 energy · Director · Radical Candor
   - Trust −10, Delivery +5; sets `linh_bypassed`, `linh_flight_risk`. The queue clears by Wednesday. Linh notices, and takes it as a verdict on her work.
   - Coach: Fixing the work without talking to the person solves this week and costs you the next ten.
3. **Ask her about the review queue in front of the team at stand-up**  
   0 energy · Driver · Radical Candor
   - Trust −15, Morale −5; sets `linh_called_out`. The room goes silent. Linh apologises in front of everyone, and nobody looks at her.
   - _If Linh is disengaged:_ Trust −15, Morale −5; sets `linh_called_out`, `linh_flight_risk`.
   - Coach: A question about one person's work, asked in public, lands as a verdict however kindly you mean it.
4. **Send her a private message: "Everything OK?"**  
   0 energy · Coach · 1:1s
   - Trust +5; sets `linh_pinged`. "Fine, just busy," she replies. Nothing changes.
   - _If Linh is disengaged:_ Trust +5; sets `linh_pinged`, `linh_flight_risk`. No reply until Thursday, and then only a thumbs-up.
   - Coach: A message is easy to answer without saying anything. Some questions need a room and time.

**Coach's note:** Raise a change in someone's work privately and early, and ask before you diagnose.

### 1.2 Minh wants the payments module

_Monday, 14:00 · 1:1 room · Minh · delegation, coaching · drawn at random · draft_

Minh asks to lead the new payments integration, the riskiest work before launch. He has never led a module.

1. **Yes, it's yours**  
   0 energy · Director · Delegation levels
   - Delivery −5, Morale +10; sets `minh_owns_payments`. He dives in that afternoon. His estimate is half of what it should be.
   - _If Minh is coasting:_ Delivery −5, Morale +5; sets `minh_owns_payments`. He's surprised, and starts slowly.
   - Coach: Full ownership for someone new to the work is a bet: make it on purpose, with a way to see early if it goes wrong.
2. **Yes, with a design review on Wednesday and a check-in every two days**  
   2 energy · Coach · Situational leadership · 1:1 action
   - Delivery +5, Morale +5; sets `minh_owns_payments`, `payments_reviewed`. He's slightly deflated. On Wednesday, the design review catches a missing refund flow.
   - Coach: Match how much you delegate to the person's experience with this kind of task, not to their ambition.
3. **Pair him with Linh as the lead**  
   1 energy · Director · Delegation levels
   - Delivery +5, Morale −5; sets `linh_load_up`. It's safe. Minh learns from Linh, and Linh's load goes up again.
   - Coach: A safe pairing still has a cost: check who pays it. Here, it is your busiest engineer.
4. **Not this cycle. Promise him the next big module.**  
   0 energy · Driver · Situational leadership
   - Trust −5, Morale −5; sets `minh_promised`. He accepts, and he remembers the promise.
   - _If Minh is coasting:_ Trust −5, Morale −10; sets `minh_promised`. He accepts with a shrug. It was the first thing he'd asked for in months.
   - Coach: A no can be right. The promise you add to soften it becomes a debt.

**Coach's note:** Match how much you delegate to the person's experience with this kind of task, not to their ambition.

### 1.3 Trang's quiet risk

_Tuesday, 10:15 · After stand-up · Trang · stakeholder, prioritisation · drawn at random · draft_

After stand-up, Trang tells you privately that offline sync drops deliveries on bad networks in one of her tests. She didn't mention it in the meeting.

1. **Ask her to show it at planning, and back her up there**  
   1 energy · Coach · Radical Candor
   - Trust +10, Delivery −5; sets `sync_risk_fixed`, `trang_voice`. She's nervous, but the team takes it seriously. Linh adds a fix to the sprint.
   - Coach: People who avoid conflict raise risks in private. Make it safe to say them in public, and make it worth it.
2. **Raise it yourself at planning, crediting her**  
   0 energy · Director · Radical Candor
   - Trust +5, Delivery −5; sets `sync_risk_fixed`. The fix is planned. Trang is relieved, and stays silent in meetings.
   - Coach: The risk gets fixed, and next time she'll bring it to you again instead of to the room.
3. **Ask Linh to look at it when she has time**  
   0 energy · Director · High Output Management
   - No meter change; sets `sync_risk_parked`. Linh is busy, so it slides. Trang doesn't mention it again.
   - Coach: "When you have time" means "never" to your busiest person.
4. **Log it as a known issue for after launch**  
   0 energy · Driver · High Output Management
   - Delivery +5; sets `sync_risk_parked`. It's a reasonable call on the evidence you have. The sprint stays as planned.
   - Coach: Deferring a risk is fine once you know how big it is. Nobody has checked this one.

**Coach's note:** People who avoid conflict raise risks in private. Make it safe to say them in public, and make it worth it.

### 1.4 First sync with Sarah

_Wednesday, 9:00 · Video call, 13:00 in Sydney · Sarah · stakeholder · drawn at random · draft_

It's your first call with Sarah, the client's product manager. She asks you to confirm that the launch date holds.

1. **"Yes, it holds."**  
   0 energy · Driver · High Output Management
   - Stakeholder +10; sets `date_promised`. She's pleased. The date is now your promise.
   - Coach: A date without its risks is a promise that someone else will have to keep.
2. **Give her a range, your confidence in it, and the top two risks**  
   1 energy · Shield · High Output Management · stakeholder action
   - Trust +5, Stakeholder −5; sets `sarah_trusts_range`. She's unsettled at first, then thanks you for being straight with her.
   - Coach: A date with its risks attached is a forecast. A date without them is a promise someone else will keep.
3. **"Give me a week with the team, then I'll confirm."**  
   0 energy · Shield · High Output Management
   - Stakeholder −5; sets `sarah_waiting`. She accepts it, and books a follow-up with Nam.
   - Coach: Asking for time is honest, but a silent week lets people fill the gap with their own worries.
4. **Ask what matters most to her about the launch**  
   1 energy · Coach · GROW coaching · stakeholder action
   - Stakeholder +5; sets `sarah_priority_known`. Driver onboarding matters more to her than the reporting screens. Now you know what to protect.
   - Coach: Knowing what a stakeholder values most gives you something to trade later.

**Coach's note:** A date with its risks attached is a forecast. A date without them is a promise someone else will keep.

### 1.5 Nam wants a status report

_Wednesday, 16:30 · Nam's office · Nam · stakeholder · drawn at random · draft_

Nam, your director, asks for a weekly status update. "No surprises," he says.

1. **Write a detailed weekly report**  
   2 energy · Shield · High Output Management · stakeholder action
   - Stakeholder +5. Nam reads the first paragraph. You lose an evening.
   - Coach: Effort isn't the same as clarity: most readers stop after the first paragraph.
2. **Send a red, amber or green status with one line on each risk**  
   0 energy · Director · High Output Management
   - Stakeholder +5; sets `status_light`. It's quick, and it works until something turns red without warning.
   - Coach: A colour hides how fast things are changing. Without the trend, red arrives as a surprise.
3. **Propose a 15-minute walk-through every Friday**  
   1 energy · Shield · High Output Management · stakeholder action
   - Stakeholder +10; sets `nam_weekly`. He likes it, and it becomes the place to raise bad news early.
   - Coach: Managing up is mostly managing surprise: agree how bad news will travel before there is any.
4. **Ask Linh to write it, since she knows the details**  
   0 energy · Director · Delegation levels
   - Trust −5, Stakeholder +5; sets `linh_load_up`. It's accurate, and it adds to Linh's load.
   - Coach: Handing your own reporting to your strongest engineer puts your work on top of hers.

**Coach's note:** Managing up is mostly managing surprise: agree how bad news will travel before there is any.

### 1.6 Huy's pull request goes the wrong way

_Thursday, 11:00 · Code review · Huy · coaching, feedback · drawn at random · draft_

Huy's pull request is 600 lines into an approach that won't work with the offline cache. He hasn't asked anyone for help.

1. **Pair with him for 30 minutes and ask how he chose the approach**  
   1 energy · Coach · Situational leadership · 1:1 action
   - Trust +5, Delivery +5; sets `huy_coached`. He explains, finds the problem himself, and restarts with a better plan.
   - Coach: A beginner needs direction more than freedom. Ask before you tell, but don't wait for them to ask.
2. **Comment the right approach on the pull request**  
   0 energy · Director · Situational leadership
   - Delivery +5. He follows it exactly. He learns the fix, but not the reason.
   - Coach: Telling is fast and right when time is short. It teaches the answer, not the thinking.
3. **Let him finish, then discuss it in review**  
   0 energy · Coach · Situational leadership
   - Delivery −5; sets `huy_shaken`. He loses two days, and some of his confidence with them.
   - Coach: Learning from a mistake works when the mistake is cheap. Two lost days this close to launch aren't.
4. **Ask Linh to help him**  
   0 energy · Director · Delegation levels
   - Delivery +5; sets `linh_load_up`. It works. Huy is unblocked, and Linh's load goes up.
   - Coach: Sending every question to your best engineer makes her the team's help desk.

**Coach's note:** A beginner needs direction more than freedom. Ask before you tell, but don't wait for them to ask.

## Week 2

### 2.1-heard Linh, a week later

_Monday, 10:00 · 1:1 room · Linh, Huy · wellbeing, delegation · drawn when `linh_heard` · draft_

Linh is steadier this week. In your 1:1, she offers to mentor Huy for an hour a day.

1. **Accept, gratefully**  
   0 energy · Director · Situational leadership
   - Trust +5, Delivery +5; sets `huy_mentored`, `linh_load_up`. Huy improves fast. Linh stays late twice to catch up on her own work.
   - _If Linh is disengaged:_ Trust +5, Delivery +5, Morale +5; sets `huy_mentored`; clears `linh_flight_risk`. Teaching gives her something new to stretch for. She stops answering recruiters.
   - Coach: More scope is a gift to someone who is bored, and a weight on someone who is stretched.
2. **Accept, but cap it at three days a week**  
   1 energy · Coach · Delegation levels · 1:1 action
   - Trust +5, Morale +5; sets `huy_mentored`. She agrees. Huy gets help, and Linh keeps two afternoons for her own work.
   - Coach: Saying yes with a limit protects the person and keeps the offer.
3. **Decline: her load needs to stay light**  
   0 energy · Shield · Situational leadership
   - Trust +5, Delivery −5. She's relieved, though she wanted to help.
   - _If Linh is disengaged:_ Trust −5, Delivery −5. She shrugs. It was the first thing she'd volunteered for in months.
   - Coach: Protecting someone's load is right when they're stretched, and wrong when they're bored.

**Coach's note:** The same offer needs a different answer depending on why the person was struggling.

### 2.1-repair Linh, a week later

_Monday, 10:00 · 1:1 room · Linh · wellbeing, feedback · drawn when not `linh_heard` and (`linh_bypassed` or `linh_called_out`) · draft_

Linh asks for 15 minutes. She's calm and formal, and wants to know why you handled last week the way you did.

1. **Apologise, and say what you would do differently**  
   1 energy · Coach · Radical Candor · 1:1 action
   - Trust +5; clears `linh_flight_risk`. You name what you did, and what you should have done. She nods, and the meeting ends early.
   - Coach: Repair is a skill. Name what you did, say what you'd do differently, and don't over-explain.
2. **Explain the delivery pressure you were under**  
   0 energy · Driver · Radical Candor
   - Trust −5, Delivery +5. It's true, and it sounds like a reason why it was fine.
   - Coach: Context explains a decision. It doesn't repair how the decision landed.
3. **Offer her a bigger role after launch**  
   0 energy · Director · Radical Candor
   - Trust +5; sets `linh_promised`. She's interested, and she notices that you didn't answer her question.
   - Coach: An offer can be generous and still avoid the conversation she asked for.

**Coach's note:** Repair is a skill. Name what you did, say what you'd do differently, and don't over-explain.

### 2.1-quiet Linh, a week later

_Monday, 10:00 · Team area · Linh · wellbeing · drawn when not (`linh_heard` or `linh_bypassed` or `linh_called_out`) · draft_

Linh's review queue is back to normal, and she's at stand-up again. Nothing comes up unless you ask.

1. **Book a proper 1:1 and ask how she really is**  
   1 energy · Coach · 1:1s · 1:1 action
   - Trust +10, Delivery −5; sets `linh_heard`. Her father has been in hospital. She's coping, just. You agree on a lighter load for two weeks.
   - _If Linh is disengaged:_ She admits she has been interviewing. The work stopped stretching her months ago.
   - Coach: When someone goes quiet and then recovers, the reason is usually still there. Ask.
2. **Leave it: she seems fine now**  
   0 energy · Driver · 1:1s
   - Delivery +5. She keeps going. You notice that she's always the last to leave.
   - _If Linh is disengaged:_ She does her work well, and nothing more.
   - Coach: No news isn't good news from someone who has gone quiet once.
3. **Thank her for clearing the queue**  
   0 energy · Coach · Radical Candor
   - Morale +5. She smiles, and says it was nothing.
   - Coach: Thanks are welcome, but they close a conversation instead of opening one.

**Coach's note:** When someone goes quiet and then recovers, the reason is usually still there. Ask.

### 2.2 The CSV export for Huy

_Monday, 15:00 · Planning · Huy, Minh · delegation · drawn at random · draft_

The client's dispatchers need a CSV export of deliveries. It's a good first feature for Huy.

1. **Write the acceptance criteria with him, and book a check-in on Wednesday**  
   1 energy · Coach · Delegation levels · 1:1 action
   - Trust +5, Delivery +5; sets `huy_clear`. He knows what "done" means, and on Wednesday he asks a good question.
   - Coach: Delegating to someone new means agreeing on the outcome, the limits and the next check-in. Leave the steps to them.
2. **"It's simple. Follow the pattern in the reports module."**  
   0 energy · Director · Delegation levels
   - Delivery +5; sets `huy_vague`. He nods, and goes back to his desk.
   - Coach: "It's simple" tells a beginner that questions would be embarrassing.
3. **Pair him with Minh**  
   0 energy · Director · Delegation levels
   - Delivery +5. Minh takes over the keyboard within an hour. It ships fast, and Huy mostly watched.
   - _If Minh is coasting:_ Morale +5. It works fine. They take it slowly, together.
   - Coach: Pairing works when both people know who's there to learn.
4. **Write him a step-by-step plan**  
   2 energy · Director · Delegation levels
   - Delivery +10, Morale −5; sets `you_bottleneck`. It ships on time. Huy learns less, and you lose an evening.
   - Coach: Writing the steps yourself makes you the limit on how much the team can do.

**Coach's note:** Delegating to someone new means agreeing on the outcome, the limits and the next check-in. Leave the steps to them.

### 2.3 Disagreement in code review

_Tuesday, 14:20 · Pull request comments · Linh, Minh · conflict · drawn at random · draft_

Linh has blocked Minh's pull request for the order queue: "This design won't survive retries." Minh replied: "It's fine for MVP." There are 23 comments, and the tone is getting sharp.

1. **Decide yourself, and pick Linh's design**  
   0 energy · Director · High Output Management
   - Delivery +5, Morale −5. It's settled fast. Minh feels overruled, and stops commenting.
   - Coach: Deciding fast is sometimes right. Here it teaches the team that you're the tiebreaker.
2. **Get them in a room to agree what "good enough for MVP" means first**  
   1 energy · Coach · High Output Management
   - Trust +5, Delivery +5; sets `conflict_resolved`. They agree on retry tests as the bar. Both designs pass, and they pick Minh's because it's simpler.
   - Coach: Turn a fight about solutions into an agreement about criteria, and the solutions often sort themselves out.
3. **Let them sort it out**  
   0 energy · Coach · High Output Management
   - Delivery −5, Morale −5; sets `conflict_festering`. The thread reaches 40 comments. Trang mutes the channel.
   - Coach: Leaving two people to settle it works when they share the criteria. These two don't, yet.
4. **Ask for a short design note, with a decision by Thursday**  
   1 energy · Director · High Output Management
   - Trust +5, Delivery +5; sets `conflict_resolved`. It's slower, but you get a written record and a decision.
   - Coach: A written decision with a deadline takes the heat out of a thread.

**Coach's note:** Turn a fight about solutions into an agreement about criteria, and the solutions often sort themselves out.

### 2.4 Sarah's new feature

_Wednesday, 9:00 · Video call · Sarah · stakeholder, prioritisation · drawn at random · draft_

Sarah asks for delivery-time notifications to drivers before launch. "It's small," she says.

1. **"Yes, we'll fit it in."**  
   0 energy · Driver · High Output Management
   - Delivery −10, Morale −5, Stakeholder +10; sets `scope_added`. She's delighted. The team hears about it from you afterwards.
   - Coach: A yes before you know the cost spends the team's time without asking them.
2. **"Yes. Which feature should it replace?"**  
   1 energy · Shield · High Output Management · stakeholder action
   - Delivery +5, Stakeholder +5; sets `scope_swapped`. She thinks for a while, and picks the reporting screens.
   - _If `sarah_priority_known`:_ costs 0 You suggest the reporting screens, since you know they matter least to her. She agrees at once.
   - Coach: Say what it would cost before you say yes.
3. **"Not before launch. It's first on the list after."**  
   0 energy · Shield · High Output Management
   - Delivery +5, Stakeholder −5; sets `sarah_escalated`. It's fair, and she escalates it to Nam.
   - Coach: A clear no protects the date. Without a reason she can repeat to her boss, it moves the fight upstairs.
4. **"Let me estimate it with the team and come back on Thursday."**  
   1 energy · Coach · High Output Management · stakeholder action
   - Trust +5, Stakeholder +5; sets `scope_estimated`. The estimate is five days. Sarah drops it for launch, and puts it first on the list after.
   - Coach: An estimate turns a request into a trade both sides can see.

**Coach's note:** Say what it would cost before you say yes.

### 2.5 Meetings everywhere

_Thursday, 9:00 · Your calendar · Linh, Minh · prioritisation, wellbeing · drawn at random · draft_

Linh has 14 hours of meetings this week, and Minh has 11. The burndown chart is flat.

1. **Make afternoons meeting-free until launch**  
   1 energy · Shield · High Output Management · cuts meetings
   - Delivery +10, Morale +5, Stakeholder −5; sets `focus_protected`. Nam's afternoon staff meeting has to move, and he isn't pleased. The team gets four quiet hours a day.
   - Coach: A manager's job includes guarding the team's time, including from the manager.
2. **Cancel the recurring meetings you own**  
   0 energy · Shield · High Output Management · cuts meetings
   - Delivery +5. It helps a little. Most of the meetings belong to other people.
   - Coach: Start with your own meetings, but don't stop there.
3. **Go to the meetings in their place and send notes**  
   2 energy · Shield · High Output Management
   - Delivery +5, Morale +5; sets `you_bottleneck`. It works, and you become the team's inbox.
   - Coach: Taking every meeting yourself trades the team's time for yours, and yours runs out first.
4. **Leave it. It's launch season.**  
   0 energy · Driver · High Output Management
   - Delivery −5, Morale −5. It's honest, and the team notices that nothing changes.
   - Coach: Accepting the calendar as it is tells the team their focus isn't yours to defend.

**Coach's note:** A manager's job includes guarding the team's time, including from the manager.

### 2.6 Minh's estimate slips

_Friday, 11:00 · 1:1 room · Minh, Trang · feedback, coaching · drawn at random · draft_

Minh said the delivery search would take two days. It's day five, and he says "almost done" again.

1. **Give specific feedback: the estimate, the slip, and the effect on Trang's testing**  
   1 energy · Coach · Situation, behaviour, impact (SBI) · 1:1 action
   - Trust +5, Delivery +5; sets `minh_feedback`. He's stung. Then he asks how to estimate better.
   - _If Minh is coasting:_ Delivery +5; sets `minh_feedback`. He shrugs. "Estimates are always wrong."
   - Coach: Feedback describes what happened and its impact, so the person can act on it.
2. **Ask how he got to two days, and what he'd do differently**  
   1 energy · Coach · GROW coaching · 1:1 action
   - Trust +5, Morale +5; sets `minh_coached`. He realises he never estimated the testing. He offers to re-plan with Trang.
   - _If Minh is coasting:_ Trust +5; sets `minh_coached`. He realises he never estimated the testing, and says he'll pad the next one.
   - Coach: Coaching helps someone find the next step themselves. Know whether you are giving feedback or coaching.
3. **Take the task over and finish it yourself**  
   2 energy · Director · Delegation levels
   - Trust −10, Delivery +10; sets `you_bottleneck`. It ships. The team sees that you don't trust them with hard work.
   - Coach: Doing the work yourself fixes this week and teaches the team to wait for you.
4. **Quietly double his estimates from now on**  
   0 energy · Driver · Situation, behaviour, impact (SBI)
   - Delivery +5. It works for now. Minh never learns why.
   - Coach: A private workaround protects the plan and leaves the person exactly where they were.

**Coach's note:** Feedback describes what happened and its impact. Coaching helps them find the next step. Know which one you're giving.

## Week 3

### 3.1 Huy has been stuck for four days

_Monday, 9:50 · Stand-up · Huy, Trang · coaching, delegation · drawn when `huy_vague` and not (`huy_clear` or `huy_mentored`) · draft_

At stand-up, Huy says "still working on the export" for the fourth day. Afterwards, Trang tells you he has been stuck since Thursday.

1. **Sit with him and ask him to walk you through where he is**  
   1 energy · Coach · Situational leadership · 1:1 action
   - Trust +5, Delivery +5; sets `huy_coached`. The format is wrong because the criteria were never clear. He's relieved that someone asked.
   - Coach: Silence from a junior engineer usually means fear, not progress.
2. **Reassign the export to Minh**  
   0 energy · Director · Situational leadership
   - Delivery +5, Morale −5; sets `huy_shaken`. It ships. Huy stops asking for work.
   - Coach: Taking the work away solves the export, and tells Huy what you think of him.
3. **Tell the team that asking for help is expected**  
   0 energy · Coach · Situational leadership
   - Morale +5. It's a good message. It doesn't help Huy today.
   - Coach: A message to the whole team is right, and it isn't a substitute for talking to the person.
4. **Ask Linh to unblock him today**  
   0 energy · Director · Delegation levels
   - Delivery +5; sets `linh_load_up`. She does, in an hour. She's tired.
   - Coach: Vague delegation in week 2 shows up as silence in week 3, and someone else pays for it.

**Coach's note:** Silence from a junior engineer usually means fear, not progress. Vague delegation in week 2 shows up as silence in week 3.

### 3.1-demo Huy demos the export

_Monday, 9:50 · Stand-up · Huy · feedback, delegation · drawn when `huy_clear` or `huy_mentored` · draft_

Huy demos the CSV export at stand-up, a day early. The format is exactly what the client's dispatchers asked for.

1. **Thank him at stand-up, saying exactly what was good**  
   0 energy · Coach · Situation, behaviour, impact (SBI)
   - Trust +5, Morale +5. He goes red, and picks up the next ticket before the meeting ends.
   - Coach: Clear delegation in week 2 shows up as early delivery in week 3. Say so, specifically.
2. **Give him a bigger feature straight away**  
   0 energy · Director · Situational leadership
   - Delivery +5. He takes it on, and asks for a check-in before you can offer one.
   - Coach: Momentum is a good time to stretch someone, if the next task is as clear as the last.
3. **Ask him to show it to Sarah on Wednesday**  
   1 energy · Shield · Radical Candor · stakeholder action
   - Morale +5, Stakeholder +5. Sarah's dispatchers love it, and Huy hears it from them directly.
   - Coach: Letting people present their own work builds their confidence and the client's at once.

**Coach's note:** Clear delegation in week 2 shows up as early delivery in week 3.

### 3.2 Sync loses deliveries

_Tuesday, 7:30 · Phone call · Sarah, Linh, Trang · stakeholder, conflict · drawn when not `sync_risk_fixed` · draft_

In the client's pilot, drivers on bad networks lost the records of 40 deliveries overnight. Sarah calls you before the office opens. It's the offline sync bug: Trang had seen it in her tests weeks ago.

1. **Make Linh the incident lead. You handle Sarah and Nam, with an update every two hours.**  
   2 energy · Shield · Incident command · stakeholder action
   - Trust +5, Stakeholder +5; sets `incident_handled`. The fix ships on Wednesday. Sarah gets each update before she asks for it.
   - Coach: In an incident, separate fixing from communicating, and give each one an owner.
2. **Lead the fix yourself**  
   2 energy · Director · Incident command
   - Trust −5; sets `you_bottleneck`. You're good at it, and the fix ships on Wednesday. Nobody else learned anything.
   - Coach: Leading the fix yourself leaves nobody talking to Sarah, and nobody else learning.
3. **Promise Sarah a fix by tonight**  
   0 energy · Driver · Incident command
   - Stakeholder −5; sets `promise_broken`. She's calmer for a day. The fix takes until Wednesday.
   - Coach: A promise made to end a hard call becomes the next hard call.
4. **Pull the whole team onto it**  
   0 energy · Driver · Incident command
   - Delivery −10, Morale −5. It's fixed by noon, and everything else stops for the day.
   - Coach: Everyone on one fix is fast, and it leaves nobody on the rest of the launch.

**Then:** The fix is out. Before the blameless review, you decide what to bring to it.

1. **Open the review by owning your part in the miss**  
   0 energy · Coach · Incident command
   - Trust +5, Morale +5. You say you parked Trang's risk in week 1. The room relaxes, and the review gets honest.
   - _If not `sync_risk_parked`:_ You say nobody, you included, asked what Trang's tests showed. The room relaxes, and the review gets honest.
   - Coach: When the manager names their own part first, everyone else can be honest too.
2. **Credit Trang in the review for finding it first**  
   0 energy · Coach · Radical Candor
   - Trust +5; sets `trang_voice`. Trang is quiet, and pleased. Next time she may say it in the room.
   - Coach: A blameless review is the place to show that raising a risk pays off.
3. **Skip the review and get back to the backlog**  
   0 energy · Driver · Incident command
   - Delivery +5. You gain a day. The lesson stays in a few people's heads.
   - Coach: Skipping the review saves a day and spends the lesson.

**Coach's note:** In an incident, separate fixing from communicating, and give each one an owner.

### 3.2-near-miss A near miss

_Tuesday, 7:30 · Team chat · Trang · feedback · drawn when `sync_risk_fixed` · draft_

Overnight, Trang's test caught a sync bug in the pilot build before it reached any driver. The fix the team planned in week 1 did its job.

1. **Credit her in front of the team**  
   0 energy · Coach · Radical Candor
   - Trust +5, Morale +5; sets `trang_voice`. The team claps. Trang turns pink, and says it was everyone's fix.
   - Coach: Praise a risk raised early in public, so the team learns it's worth doing.
2. **Thank her privately**  
   0 energy · Coach · Radical Candor
   - Trust +5. She thanks you back. The rest of the team never hears about it.
   - Coach: Private thanks reach the person. Public thanks also teach the team.
3. **Note it in the release log and move on**  
   0 energy · Driver · Incident command
   - Delivery +5. The pilot continues on schedule.
   - Coach: A near miss is free evidence that your process works. Take the lesson while it costs nothing.

**Coach's note:** Praise a risk raised early in public, so the team learns it's worth doing.

### 3.3 Sarah goes to Nam

_Wednesday, 13:00 · Email · Sarah, Nam · stakeholder · drawn when Delivery < 55 or `sarah_escalated` · draft_

Sarah emails Nam directly: she is "losing confidence in the date" and wants a plan she can trust. Nam forwards it to you with one line: "Call me."

1. **Set up a joint call, and bring a recovery plan with two scope options**  
   2 energy · Shield · High Output Management · stakeholder action
   - Delivery +5, Stakeholder +10; sets `recovery_plan`. It's hard work. Sarah picks an option, and the call ends on a plan.
   - _If `sarah_trusts_range` and not `promise_broken`:_ Delivery +5, Stakeholder +15; sets `recovery_plan`. Sarah has had straight forecasts from you since week 1. She picks an option in ten minutes.
   - _If `promise_broken` or `date_promised` or `sarah_escalated`:_ Delivery +5, Stakeholder +5; sets `recovery_plan`. It's hard work, and Sarah is wary: she has heard plans from you before. She picks an option anyway.
   - Coach: Escalations are usually about uncertainty more than the slip. Bring options, not explanations.
2. **Tell Nam that the scope kept changing**  
   0 energy · Shield · High Output Management
   - Stakeholder −5. It's true, and it sounds defensive.
   - Coach: Being right about the cause doesn't give anyone back their confidence.
3. **Take the blame and promise the date**  
   0 energy · Driver · High Output Management
   - Delivery −5, Stakeholder +5; sets `date_promised`. It buys calm, and the team pays for it.
   - _If `date_promised`:_ Delivery −5, Stakeholder −5; sets `date_promised`. You promised this date once already. Nam asks what's different this time.
   - Coach: A promise buys calm today with the team's next three weeks.
4. **Call Nam back briefly, then ask Sarah what changed for her**  
   1 energy · Coach · GROW coaching · stakeholder action
   - Stakeholder +5; sets `sarah_ally`. Her own director is pressuring her. You are both solving the same problem.
   - _If `promise_broken` or `date_promised` or `sarah_escalated`:_ No meter change; sets `sarah_ally`. She is guarded, and tells you about her director only at the end. It is a start.
   - Coach: Asking what changed often shows you the pressure behind the email.

**Coach's note:** Escalations are usually about uncertainty more than the slip. Bring options, not explanations.

### 3.3-check-in Sarah checks in

_Wednesday, 13:00 · Video call · Sarah · stakeholder · drawn when not (Delivery < 55 or `sarah_escalated`) · draft_

Sarah asks for a short call. Her director wants to hear that the launch is on track, and she wants to say so with confidence.

1. **Walk her through the progress, the risks left, and your confidence**  
   1 energy · Shield · High Output Management · stakeholder action
   - Stakeholder +10. She takes notes. She can answer her director's questions without calling you.
   - Coach: Confidence comes from seeing the risks as well as the progress.
2. **Send a short written summary instead of a call**  
   0 energy · Director · High Output Management
   - Stakeholder +5. It is clear, and she forwards it upward. Two follow-up questions arrive that evening.
   - Coach: A summary scales, but a worried stakeholder often needs the conversation.
3. **Tell her the date is safe**  
   0 energy · Driver · High Output Management
   - Stakeholder +5; sets `date_promised`. She relaxes. The date is now your promise.
   - Coach: "It's safe" is a promise. Show her the evidence, and let her decide.

**Coach's note:** When things go well, a stakeholder still needs evidence, not reassurance.

### 3.4 Linh has an offer

_Wednesday, 18:10 · Team area, after hours · Linh, Nam · wellbeing · drawn when `linh_flight_risk` · draft_

Linh tells you she has an offer from another company. She has to answer by Friday.

1. **Ask what would make staying the right choice for her**  
   1 energy · Coach · 1:1s · 1:1 action
   - Trust +5, Delivery −10; sets `linh_leaves`. It's scope and recognition, not money. You offer what you can. On Friday, she tells you she's going.
   - _If Linh is overloaded and (((`linh_heard` or `linh_promised`) and 80% chance) or (not (`linh_heard` or `linh_promised`) and 50% chance)):_ Trust +10; sets `linh_stays`. It's the load: she can't keep doing two people's work. You move half of it, and on Friday she tells you she'll stay.
   - _If Linh is disengaged and (((`linh_heard` or `linh_promised`) and 80% chance) or (not (`linh_heard` or `linh_promised`) and 50% chance)):_ Trust +10; sets `linh_stays`. It's scope and recognition, not money. You offer what you can, and on Friday she tells you she'll stay.
   - _If Linh is overloaded:_ It's the load: she can't keep doing two people's work, and you can't move enough of it before launch. On Friday, she tells you she's going.
   - Coach: By the time an offer arrives, the conversation that mattered happened weeks ago. Listen for the reason now.
2. **Talk to Nam about a counter-offer**  
   1 energy · Shield · 1:1s · stakeholder action
   - Delivery −10, Stakeholder −5; sets `linh_leaves`. Nam agrees reluctantly. On Friday, Linh tells you it was never about the money.
   - _If 40% chance:_ Trust +5, Stakeholder −5; sets `linh_stays`. Nam agrees reluctantly. The money helps, and on Friday she says she will stay.
   - Coach: Money answers a question about money. Find out first what her question is.
3. **Wish her well, and plan a handover**  
   0 energy · Director · 1:1s
   - Delivery −10; sets `linh_leaves`. It's respectful, and the launch just got harder.
   - Coach: Letting someone go gracefully keeps the door open. It still costs the team.
4. **Ask her to stay until launch**  
   0 energy · Driver · 1:1s
   - Trust −5; sets `linh_leaves_after`. She agrees, and starts counting the days.
   - Coach: Asking for more time saves the launch and spends what goodwill is left.

**Coach's note:** By the time an offer arrives, the conversation that mattered happened weeks ago. Listen for the reason now.

### 3.5 A Saturday to catch up

_Thursday, 17:00 · Team area · Trang · wellbeing, prioritisation · drawn at random · draft_

At planning, someone suggests that the team works on Saturday to get ahead of the launch. A few people nod. Trang says nothing.

1. **Volunteers only, and you'll be there too**  
   1 energy · Driver · Sustainable pace
   - Delivery +5, Morale −5. Three people come. Trang feels she should have.
   - _If `trang_voice`:_ Trang says she won't come, and that the real fix is a smaller scope. Three people come anyway.
   - Coach: "Volunteers only" rarely feels optional to the quiet people in the room.
2. **No. Cut scope with Sarah instead.**  
   1 energy · Shield · Sustainable pace · stakeholder action
   - Delivery +5, Morale +10, Stakeholder −5; sets `scope_cut`. It's a harder call with Sarah. The team comes back rested on Monday.
   - Coach: Overtime borrows from next week's team. Make the trade on purpose, and only once.
3. **Work on Saturday yourself, alone**  
   2 energy · Shield · Sustainable pace
   - Delivery +5; sets `you_bottleneck`. The team has a quiet weekend. You start next week already tired.
   - Coach: Covering for the team yourself hides the problem instead of fixing it.
4. **Everyone comes in. It's one Saturday.**  
   0 energy · Driver · Sustainable pace
   - Delivery +10, Morale −10; sets `crunch_normalised`. It works this time. Next time, it will be the plan.
   - _If `trang_voice`:_ Trang says, in front of everyone, that a smaller scope would be better. You go ahead. It works this time.
   - Coach: Overtime borrows from next week's team. Make the trade on purpose, and only once.

**Coach's note:** Overtime borrows from next week's team. Make the trade on purpose, and only once.

### 3.6 Recognition

_Friday, 15:30 · Before the retro · Trang · feedback · drawn at random · draft_

Trang spent her evenings building a test harness for bad networks. Nobody asked her to, and nobody has mentioned it.

1. **Thank her in the retro: what she built, and what it prevented**  
   0 energy · Coach · Situation, behaviour, impact (SBI)
   - Trust +5, Morale +5; sets `trang_voice`. She's embarrassed, and pleased.
   - Coach: Specific praise teaches the team what good looks like. Vague praise only says that you were there.
2. **Mention it in your update to Nam**  
   0 energy · Shield · Radical Candor
   - Stakeholder +5. Nam notices her. She never hears about it.
   - Coach: Praise passed upward helps a career, but the person should hear it from you first.
3. **Ask her privately how she'd like it recognised**  
   1 energy · Coach · Radical Candor · 1:1 action
   - Trust +10; sets `trang_presents`. She'd like to present it to the client's QA team. You set it up for next week.
   - Coach: Asking how someone wants to be recognised makes the recognition fit them.
4. **Tell her not to work evenings**  
   0 energy · Shield · Sustainable pace
   - Morale +5. It's caring, and it misses the work itself.
   - Coach: Looking after someone's time is right, and the work still deserves to be seen.

**Coach's note:** Specific praise teaches the team what good looks like. Vague praise only says that you were there.

## Friday

Every Friday, each rule whose condition holds applies once, and the retro shows its text.

- **When Delivery ≥ 60:** Stakeholder +5. "The Friday demo went smoothly, and Sarah said so."
- **When Delivery < 40:** Stakeholder −5. "A feature slipped from the Friday demo."
- **When `status_light` and Delivery < 40:** Stakeholder −5. "Your status for Nam said amber. He heard it was red from the client's side first."
- **When `nam_weekly` and Delivery < 40:** Stakeholder +5. "Nam heard about the slip from you first, at Friday's walk-through, and helped with Sarah."
- **When `sarah_trusts_range` and Delivery < 40:** Stakeholder +5. "Sarah expected the slip: it was inside the range you gave her in week 1."
- **When `date_promised` and Delivery < 45 (week 2 only):** Stakeholder −10. "The date you promised Sarah is slipping, and she can see it."
- **When `sarah_ally`:** Stakeholder +5. "Sarah defended your plan to her own director."
- **When `you_bottleneck` set 2+ times:** Trust −5, Delivery −10. "Decisions and reviews are queuing up behind you. The team waits."
- **When Linh is overloaded and `linh_load_up` set 2+ times and not `linh_flight_risk`:** Morale −5; sets `linh_flight_risk`. "Linh is running on empty. You notice she's started to take calls outside."
- **When Minh is eager and `minh_owns_payments` and not `payments_reviewed` (week 2 only):** Delivery −5. "The payments work needs another week: the estimate was half of what it should have been."
- **When `conflict_festering`:** Morale −5. "The code review thread is still open, and people have taken sides."
- **When `scope_added`:** Delivery −5. "The new notifications are eating the sprint."
- **When `trang_voice`:** Delivery +5. "At planning, Trang raised a test risk herself, before anyone asked."
- **When `huy_coached`:** Delivery +5. "Huy asked for help on his first morning with a new task, not his fourth."
- **When `minh_coached` or (`minh_feedback` and Minh is eager) (week 3 only):** Delivery +5. "Minh's latest estimate included the testing, and it held."
- **When `conflict_resolved`:** Morale +5. "Linh and Minh now review each other's code without the sharp edges."
- **When `focus_protected`:** Delivery +5. "Quiet afternoons are paying off: the burndown is moving again."
- **When `huy_shaken`:** Delivery −5. "Huy has stopped asking questions, and his work is slower for it."

## Endings

Checked in this order after the last Friday. The first that holds is the ending.

1. **You became the bottleneck** (`you_bottleneck` set 2+ times and Delivery < 50)  
   You worked harder than anyone, and the launch still slipped. Every decision, review and late fix went through you, and the team learned to wait.
2. **The team that trusts you** (Delivery ≥ 50 and Trust ≥ 70 and Morale ≥ 40 and not (`linh_leaves` or `linh_leaves_after`) and not `crunch_normalised`)  
   Atlas is on track for launch, and the team brings you problems while they are still small. That is the hardest part of the job, and you did it.
3. **Shipped, but at a cost** (Delivery ≥ 50)  
   Atlas is on track for launch, and it cost something to get there: trust in you, the team's energy, or a colleague. Your key moments show where.
4. **Late, but the team held together** (Trust ≥ 60 and Morale ≥ 40)  
   The launch will slip. The team knows why, trusts you to say so, and is still in one piece to finish it.
5. **Lost the room** (always)  
   The launch will slip, and the team has stopped telling you things. Rebuilding trust starts with a lot of listening.
