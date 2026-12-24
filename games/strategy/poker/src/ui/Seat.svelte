<!--
  An opponent's seat: avatar, name and style, chips, dealer and blind tags, cards and last action.
  Screen readers hear it as one line ("Dũng, aggressive. 1,140 chips. Two cards. Bet 120."), so
  the drawn parts are hidden from them. A hidden card is never in the page: an opponent's cards
  are drawn face up only when they show them.
-->
<script lang="ts">
  import { cardName, sameCard, type Card as CardType } from '../logic/cards.ts';
  import { describe } from '../logic/evaluate.ts';
  import type { Hand } from '../logic/hand.ts';
  import type { Opponent } from '../logic/players.ts';
  import { tagText } from '../logic/words.ts';
  import Avatar from './Avatar.svelte';
  import Card from './Card.svelte';
  import { fmt, STYLE_NAMES } from './words.ts';

  let {
    hand,
    seat,
    opponent,
    won,
    winning,
  }: {
    hand: Hand;
    seat: number;
    opponent: Opponent;
    /** Chips this seat won, once the hand is over. */
    won: number;
    winning: readonly CardType[];
  } = $props();

  const s = $derived(hand.seats[seat]!);
  /** Chips behind, and once the hand is over, what it collected too. */
  const stack = $derived(s.stack + (hand.result?.won[seat] ?? 0));
  const thinking = $derived(hand.toAct === seat);
  const shown = $derived(hand.result?.shown[seat] ?? null);
  const cards = $derived(shown ? hand.holes[seat]! : []);
  const holding = $derived(s.status === 'active' || s.status === 'all-in');
  const blind = $derived(seat === hand.bigBlind ? 'BB' : seat === hand.smallBlind ? 'SB' : '');
  const tag = $derived.by(() => {
    if (s.status === 'folded') return 'Folded';
    if (shown) return describe(shown);
    if (thinking) return 'Thinking…';
    const street = hand.result ? undefined : hand.street;
    const last = hand.log.findLast((a) => a.seat === seat && (!street || a.street === street));
    if (last) return tagText(last);
    return s.status === 'all-in' ? 'All in' : '';
  });
  const line = $derived.by(() => {
    const parts = [`${opponent.name}, ${STYLE_NAMES[opponent.style].toLowerCase()}.`];
    parts.push(`${fmt(stack)} chips.`);
    if (seat === hand.button) parts.push('Dealer.');
    if (blind) parts.push(blind === 'BB' ? 'Big blind.' : 'Small blind.');
    if (cards.length === 2) parts.push(`Shows ${cardName(cards[0]!)} and ${cardName(cards[1]!)}.`);
    else if (holding) parts.push('Two cards.');
    if (thinking) parts.push('To act.');
    else if (tag) parts.push(`${tag}.`);
    if (won > 0) parts.push(`Wins ${fmt(won)}.`);
    return parts.join(' ');
  });
  const inWin = (card: CardType) => winning.some((w) => sameCard(w, card));
</script>

<li class={['seat', `at-${seat}`, { thinking, out: s.status === 'folded', won: won > 0 }]}>
  <span class="visually-hidden">{line}</span>
  <div class="drawn" aria-hidden="true">
    <div class="who">
      <Avatar {opponent} faded={s.status === 'folded'} />
      <div class="names">
        <span class="name">{opponent.name}</span>
        <span class="style">{STYLE_NAMES[opponent.style]}</span>
      </div>
    </div>
    <div class="row">
      <span class="stack">{fmt(stack)}</span>
      {#if seat === hand.button}<span class="dealer">D</span>{/if}
      {#if blind}<span class="blind">{blind}</span>{/if}
      <span class="cards">
        {#if cards.length === 2}
          {#each cards as card, i (i)}
            <Card {card} size="seat" win={inWin(card)} labelled={false} />
          {/each}
        {:else if holding}
          <Card down size="seat" />
          <Card down size="seat" />
        {/if}
      </span>
    </div>
    <div class="tag">
      {#if won > 0}<span class="wins">Wins {fmt(won)}</span>{/if}
      <span>{tag}</span>
    </div>
  </div>
</li>

<style>
  .seat {
    min-width: 0;
    padding: 6px;
    border: 1px solid #1e3a2c;
    border-radius: 12px;
    background: var(--pk-seat);
    list-style: none;
  }
  /* Clockwise from you: Hà bottom left, Dũng top left, Mai top right, Quân bottom right. */
  .at-1 {
    grid-area: s1;
  }
  .at-2 {
    grid-area: s2;
  }
  .at-3 {
    grid-area: s3;
  }
  .at-4 {
    grid-area: s4;
  }
  .thinking,
  .won {
    border: 3px solid var(--pk-gold);
    padding: 4px;
  }
  .drawn {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .who {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .names {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .name {
    font-weight: 700;
    line-height: 1.15;
  }
  .style {
    color: #a9bdb1;
    font-size: var(--step--1);
    line-height: 1.2;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-height: 24px;
  }
  .stack {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .dealer {
    display: grid;
    flex: none;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--pk-gold);
    color: var(--pk-navy);
    font-size: var(--step--1);
    font-weight: 700;
  }
  .blind {
    flex: none;
    padding: 1px 5px;
    border: 1px solid #a9bdb1;
    border-radius: 6px;
    color: var(--pk-muted);
    font-size: var(--step--1);
  }
  .cards {
    display: inline-flex;
    gap: 3px;
    margin-left: auto;
  }
  .tag {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 8px;
    min-height: 1.4em;
    color: var(--pk-gold);
    font-size: var(--step--1);
    font-weight: 600;
  }
  .out .tag {
    color: #a9bdb1;
  }
  .wins {
    color: var(--pk-text);
    font-weight: 700;
  }
  @media (forced-colors: active) {
    .thinking,
    .won {
      border-color: Highlight;
    }
    .dealer {
      border: 2px solid CanvasText;
    }
  }
</style>
