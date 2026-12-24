<!--
  A playing card, drawn in CSS and SVG: the rank in Playfair Display and the suit as a shape of
  its own, so colour is never the only cue (docs/poker-concept.md, Visual identity). Its name is
  in words ("Ace of hearts"). A card face down has no name here: the seat says "two cards".
  Without a card, it's an empty place on the board.
-->
<script lang="ts">
  import { cardName, type Card } from '../logic/cards.ts';
  import Suit from './Suit.svelte';

  let {
    card,
    size = 'board',
    win = false,
    down = false,
    labelled = true,
  }: {
    card?: Card | undefined;
    size?: 'seat' | 'board' | 'hole' | 'example';
    /** One of the five cards of a winning hand. */
    win?: boolean;
    down?: boolean;
    /** False when the group around it says the cards in words. */
    labelled?: boolean;
  } = $props();

  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const red = $derived(card?.suit === 'hearts' || card?.suit === 'diamonds');
  const label = $derived(
    card && labelled ? `${cardName(card)}${win ? ', in the winning hand' : ''}` : undefined,
  );
</script>

{#if down}
  <span class={['card', 'down', size]} aria-hidden="true"></span>
{:else if card}
  <span
    class={['card', 'face', size, { red, win }]}
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : 'true'}
  >
    <span class="rank">{RANKS[card.rank - 2]}</span>
    <Suit suit={card.suit} />
  </span>
{:else}
  <span class={['card', 'empty', size]} aria-hidden="true"></span>
{/if}

<style>
  .card {
    --w: 44px;
    --h: 62px;
    --rank: 19px;
    --pip: 17px;
    flex: none;
    box-sizing: border-box;
    width: var(--w);
    height: var(--h);
    border-radius: 6px;
  }
  .seat {
    --w: 28px;
    --h: 38px;
    --rank: 14px;
    --pip: 12px;
    border-radius: 4px;
  }
  .hole {
    --w: 58px;
    --h: 82px;
    --rank: 26px;
    --pip: 24px;
    border-radius: 8px;
  }
  .example {
    --w: 34px;
    --h: 46px;
    --rank: 15px;
    --pip: 13px;
    border-radius: 5px;
  }
  .face {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 4px 5px;
    background: var(--pk-card);
    border: 1px solid #d8d4c8;
    color: var(--pk-navy);
    font-family: var(--pk-display);
    font-size: var(--rank);
    font-weight: 700;
    line-height: 1;
  }
  .seat.face,
  .example.face {
    align-items: center;
    justify-content: center;
    gap: 1px;
    padding: 2px;
  }
  .face :global(svg) {
    width: var(--pip);
    height: var(--pip);
    align-self: flex-end;
  }
  .seat.face :global(svg),
  .example.face :global(svg) {
    align-self: center;
  }
  .red {
    color: var(--pk-red);
  }
  .win {
    border: 3px solid var(--pk-gold);
    padding: 2px 3px;
  }
  .seat.win,
  .example.win {
    padding: 0;
  }
  .down {
    background: #123b2a;
    border: 1.5px solid var(--pk-gold);
  }
  .seat.down {
    width: 15px;
    height: 21px;
    border-radius: 3px;
  }
  /* A card still to come: a dashed place at 3:1 or more on the felt and its light. */
  .empty {
    border: 2px dashed #8fbfa3;
  }

  :global(.poker.motion) .face,
  :global(.poker.motion) .down {
    animation: deal var(--dur-feedback) var(--ease-out);
  }
  @keyframes deal {
    from {
      opacity: 0;
      transform: translateY(-10px) scale(0.92);
    }
  }

  @media (forced-colors: active) {
    .face,
    .down,
    .empty {
      border: 2px solid CanvasText;
      background: Canvas;
      color: CanvasText;
    }
    .empty {
      border-style: dashed;
    }
    .win {
      border: 4px solid Highlight;
    }
  }
</style>
