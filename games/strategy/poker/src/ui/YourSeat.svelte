<!-- Your seat: your two cards, large and in words, your chips, and your hand in words. -->
<script lang="ts">
  import { sameCard, type Card as CardType } from '../logic/cards.ts';
  import { handWords } from '../logic/evaluate.ts';
  import type { Hand } from '../logic/hand.ts';
  import { YOU } from '../logic/players.ts';
  import Card from './Card.svelte';
  import { fmt } from './words.ts';

  let { hand, winning, won }: { hand: Hand; winning: readonly CardType[]; won: number } = $props();

  const s = $derived(hand.seats[YOU]!);
  /** Chips behind, and once the hand is over, what you collected too. */
  const stack = $derived(s.stack + (hand.result?.won[YOU] ?? 0));
  const hole = $derived(hand.holes[YOU]!);
  const turn = $derived(hand.toAct === YOU);
  const blind = $derived(
    YOU === hand.bigBlind ? 'Big blind' : YOU === hand.smallBlind ? 'Small blind' : '',
  );
  const words = $derived(hole.length === 2 ? handWords(hole, hand.board) : '');
  const inWin = (card: CardType) => winning.some((w) => sameCard(w, card));
</script>

<section class={['you', { turn, won: won > 0 }]} aria-label="Your seat">
  <div class="cards">
    {#each hole as card, i (i)}
      <Card {card} size="hole" win={inWin(card)} />
    {/each}
  </div>
  <div class="about">
    <p class="who">
      <span class="name">You</span>
      {#if YOU === hand.button}
        <span class="dealer" aria-hidden="true">D</span><span class="visually-hidden">
          , dealer
        </span>
      {/if}
      {#if blind}
        <span class="blind">{blind}</span>
      {/if}
    </p>
    <p class="stack">{fmt(stack)} <span class="unit">chips</span></p>
    {#if s.status === 'folded'}
      <p class="words">Folded</p>
    {:else if words}
      <p class="words">{words}</p>
    {/if}
  </div>
</section>

<style>
  .you {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px;
    border: 1px solid #1e3a2c;
    border-radius: 14px;
    background: var(--pk-seat);
  }
  .turn,
  .won {
    border: 3px solid var(--pk-gold);
    padding: 8px;
  }
  .cards {
    display: flex;
    flex: none;
    gap: 6px;
  }
  .about {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .who {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 8px;
  }
  .name {
    font-size: var(--step-1);
    font-weight: 700;
  }
  .dealer {
    display: grid;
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
    padding: 1px 5px;
    border: 1px solid #a9bdb1;
    border-radius: 6px;
    color: var(--pk-muted);
    font-size: var(--step--1);
  }
  .stack {
    font-size: var(--step-1);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .unit {
    font-size: var(--step--1);
    font-weight: 600;
    color: var(--pk-muted);
  }
  .words {
    color: var(--pk-muted);
    font-size: 0.875rem;
  }
  @media (forced-colors: active) {
    .turn,
    .won {
      border-color: Highlight;
    }
    .dealer {
      border: 2px solid CanvasText;
    }
  }
</style>
