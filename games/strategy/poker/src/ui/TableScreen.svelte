<!--
  The table (docs/poker-concept.md, Screens): the status line with Stats and Menu; the felt with
  the four opponents, the pot and the board; your seat, the buttons and the pot odds, or the
  summary once the hand is over; and the hand's history. From 700px wide, the felt sits on the
  left and the rest in a column on the right.
-->
<script lang="ts">
  import { boardText, winningCards, winnings } from '../logic/explain.ts';
  import { potSize } from '../logic/hand.ts';
  import { OPPONENTS, SEATS, YOU } from '../logic/players.ts';
  import { BUY_IN } from '../logic/session.ts';
  import Card from './Card.svelte';
  import Controls from './Controls.svelte';
  import HandSummary from './HandSummary.svelte';
  import History from './History.svelte';
  import Menu from './Menu.svelte';
  import Seat from './Seat.svelte';
  import YourSeat from './YourSeat.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { DIFFICULTY_NAMES, fmt } from './words.ts';

  let { session }: { session: Session } = $props();

  const hand = $derived(session.hand);
  const table = $derived(session.table);
  const won = $derived(hand ? winnings(hand) : []);
  const winning = $derived(hand ? winningCards(hand) : []);
  const slots = [0, 1, 2, 3, 4];
  const status = $derived.by(() => {
    if (!hand || hand.result) return '';
    const legal = session.legal;
    if (legal) return legal.call ? `Your turn. ${fmt(legal.call)} to call.` : 'Your turn.';
    const you = hand.seats[YOU]!;
    if (you.status === 'folded') return 'You folded. The others play the hand out.';
    if (you.status === 'all-in') return 'You’re all in.';
    const seat = hand.toAct;
    return seat === null ? '' : `${SEATS[seat]!.name} is thinking…`;
  });
</script>

<div class="room">
  <div class="topline">
    {#key table?.hands}
      <h2 tabindex="-1" use:focusIf={session.moved}>
        {table && table.hands > 0 ? `Hand ${table.hands}` : 'The table'}
      </h2>
    {/key}
    <p class="blinds">
      Blinds 10/20 · {DIFFICULTY_NAMES[
        session.playing ? session.handDifficulty : session.save.difficulty
      ]}
    </p>
    <div class="top-buttons">
      <button type="button" class="btn dark small" onclick={() => session.show('stats')}>
        Stats
      </button>
      <button
        type="button"
        class="btn dark small"
        aria-expanded={session.menuOpen}
        aria-controls="pk-menu"
        onclick={() => (session.menuOpen = !session.menuOpen)}
      >
        Menu
      </button>
    </div>
  </div>

  {#if session.menuOpen}
    <Menu {session} />
  {/if}

  {#if session.notice}
    <p class="notice" role="status">{session.notice}</p>
  {/if}

  {#if hand}
    <div class="layout">
      <section class="felt" aria-label="The table">
        <div class="light" aria-hidden="true"></div>
        <ul class="seats" aria-label="Opponents">
          {#each OPPONENTS as opponent, i (opponent.id)}
            <Seat {hand} seat={i + 1} {opponent} won={won[i + 1] ?? 0} {winning} />
          {/each}
        </ul>
        <div class="middle">
          <p class="pot">
            <span class="chips" aria-hidden="true"><span></span><span></span></span>
            Pot {fmt(potSize(hand))}
          </p>
          <div class="board" role="img" aria-label={`The board: ${boardText(hand)}`}>
            {#each slots as i (i)}
              {@const card = hand.board[i]}
              <Card
                {card}
                labelled={false}
                win={!!card && winning.some((w) => w.rank === card.rank && w.suit === card.suit)}
              />
            {/each}
          </div>
          <p class="bets">
            {#if (won[YOU] ?? 0) > 0}
              You win {fmt(won[YOU]!)}
            {:else}
              Your bets: {fmt(hand.seats[YOU]!.total)}
            {/if}
          </p>
        </div>
      </section>

      <div class="side">
        <YourSeat {hand} {winning} won={won[YOU] ?? 0} />
        {#if status}
          <p class="status">{status}</p>
        {/if}
        {#if session.summary && hand.result}
          <HandSummary {session} summary={session.summary} />
        {:else}
          <Controls {session} />
        {/if}
        <History {hand} />
      </div>
    </div>
  {:else if session.broke}
    <section class="summary-out light" aria-labelledby="pk-out">
      <h2 id="pk-out" tabindex="-1" use:focusIf={true}>You’re out of chips</h2>
      <p>Buy in again for {fmt(BUY_IN)} to keep playing, or leave the table.</p>
      <div class="actions">
        <button type="button" class="btn primary" onclick={() => session.buyIn()}>
          Buy in again
        </button>
        <button type="button" class="btn" onclick={() => session.leave()}>Leave table</button>
      </div>
    </section>
  {/if}
</div>

<style>
  .room {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: min(1100px, 100%);
    margin-inline: auto;
    padding: 8px 10px 0;
  }
  .topline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
  }
  .topline h2 {
    font-size: var(--step-1);
  }
  .blinds {
    flex: 1 1 140px;
    color: var(--pk-muted);
    font-size: 0.875rem;
  }
  .top-buttons {
    display: flex;
    gap: 8px;
  }
  .small {
    min-height: 44px;
    padding: 4px 12px;
  }
  .notice {
    padding: 8px 10px;
    border-left: 4px solid var(--pk-gold);
    background: #15281f;
    font-size: 0.875rem;
  }

  .layout {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .side {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  /* The felt: a rail, the Strategy green line inside it, and a flat light oval. */
  .felt {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px 4px;
    border: 8px solid var(--pk-rail);
    border-radius: 100px / 80px;
    outline: 2px solid var(--green);
    outline-offset: -2px;
    background: var(--pk-felt);
  }
  .felt > .light {
    position: absolute;
    inset: 22% 14%;
    border-radius: 50%;
    background: var(--pk-light);
  }
  .seats {
    position: relative;
    display: grid;
    grid-template-areas:
      's2 s3'
      's1 s4';
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 6px;
    margin: 0;
    padding: 0;
  }
  .middle {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .pot {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--pk-gold-text);
    font-family: var(--pk-display);
    font-size: 1.3125rem;
    font-weight: 700;
  }
  /* Two flat chips with striped edges. */
  .chips {
    display: inline-flex;
  }
  .chips span {
    width: 16px;
    height: 16px;
    border: 3px dashed #7a5a12;
    border-radius: 50%;
    background: var(--pk-gold);
  }
  .chips span + span {
    margin-left: -5px;
    border-color: #8b1e2e;
    background: var(--pk-text);
  }
  .board {
    display: flex;
    justify-content: center;
    gap: 5px;
  }
  .bets {
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--pk-seat);
    color: var(--pk-gold-text);
    font-size: var(--step--1);
    font-weight: 600;
  }
  .status {
    color: var(--pk-gold-text);
    font-weight: 700;
  }

  .summary-out {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
    border-radius: 14px;
    background: var(--pk-paper);
    color: var(--ink);
  }
  .summary-out .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  /* At 320px the felt's corners are less round, so the top seats sit on the rail. */
  @media (max-width: 359px) {
    .felt {
      border-radius: 48px / 40px;
      padding-top: 10px;
    }
  }

  @media (min-width: 700px) {
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 3fr) minmax(300px, 2fr);
      align-items: start;
      gap: 16px;
    }
    .felt {
      padding: 28px 18px;
    }
  }

  @media (forced-colors: active) {
    .felt {
      border-color: CanvasText;
    }
  }
</style>
