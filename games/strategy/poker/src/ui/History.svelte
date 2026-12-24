<!-- The hand's history, folded away: each street's cards and actions, in words. -->
<script lang="ts">
  import { cardName, type Card } from '../logic/cards.ts';
  import type { Hand, Street } from '../logic/hand.ts';
  import { actionText } from '../logic/words.ts';

  let { hand }: { hand: Hand } = $props();

  const NAMES: Partial<Record<Street, string>> = {
    preflop: 'Before the flop',
    flop: 'Flop',
    turn: 'Turn',
    river: 'River',
  };
  const CARDS: Partial<Record<Street, readonly [number, number]>> = {
    flop: [0, 3],
    turn: [3, 4],
    river: [4, 5],
  };
  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  // U+FE0E keeps the suits as text, not emoji.
  const SUITS = { spades: '♠\uFE0E', hearts: '♥\uFE0E', diamonds: '♦\uFE0E', clubs: '♣\uFE0E' };
  const short = (c: Card) => `${RANKS[c.rank - 2]}${SUITS[c.suit]}`;

  const streets = $derived.by(() => {
    const out: { street: Street; shown: string; said: string; text: string }[] = [];
    for (const street of ['preflop', 'flop', 'turn', 'river'] as const) {
      const range = CARDS[street];
      const cards = range ? hand.board.slice(...range) : [];
      const actions = hand.log.filter((a) => a.street === street);
      if (street !== 'preflop' && cards.length === 0) continue;
      const text = actions.map((a) => `${actionText(a)}.`).join(' ');
      const name = NAMES[street]!;
      out.push({
        street,
        // On screen "Flop K♥ 8♥ 4♣", and in words "Flop, King of hearts, …".
        shown: [name, ...cards.map(short)].join(' '),
        said: [name, ...cards.map(cardName)].join(', '),
        text: text || 'No betting.',
      });
    }
    return out;
  });
</script>

<details class="history">
  <summary>Hand history</summary>
  <div class="streets">
    {#each streets as s (s.street)}
      <p>
        <strong>
          <span aria-hidden="true">{s.shown}:</span><span class="visually-hidden">{s.said}:</span>
        </strong>
        {s.text}
      </p>
    {/each}
  </div>
</details>

<style>
  .history {
    padding: 0 10px;
    border-radius: 10px;
    background: var(--pk-seat);
  }
  summary {
    padding: 11px 0;
    font-weight: 600;
    cursor: pointer;
  }
  .streets {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-bottom: 10px;
    color: #dce4df;
    font-size: 0.875rem;
  }
  strong {
    color: var(--pk-text);
  }
</style>
