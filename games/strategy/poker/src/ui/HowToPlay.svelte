<!--
  How to play: shown before the first session, then on demand (docs/poker-concept.md, Screens):
  the rules in short, the hand rankings with example cards, pot odds, the keys, the reload rule,
  and that chips are only for play.
-->
<script lang="ts">
  import { cardName } from '../logic/cards.ts';
  import { RANKING_EXAMPLES } from '../logic/examples.ts';
  import manifest from '../manifest.ts';
  import Card from './Card.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
</script>

<section class="band" aria-labelledby="pk-how">
  <div class="wrap">
    <h2 id="pk-how" tabindex="-1" use:focusIf={true}>How to play</h2>
    <p class="intro">No-limit Texas Hold’em: you and four computer players, 1,000 chips each.</p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    <section class="panel" aria-labelledby="pk-how-hand">
      <h3 id="pk-how-hand">A hand</h3>
      <ul>
        {#each manifest.howToPlay as tip (tip)}
          <li>{tip}</li>
        {/each}
        <li>
          Everyone gets two cards that only they can see. Five cards come face up in the middle:
          three (the flop), then one (the turn), then one more (the river).
        </li>
        <li>
          Before the flop and after each new card, there’s a round of betting. Fold to give up the
          hand, check when there’s nothing to call, call to match the bet, or bet and raise to make
          the others pay more. You can always go all in.
        </li>
        <li>
          The best five cards out of your two and the five in the middle win the pot. If everyone
          else folds, you win it without showing.
        </li>
        <li>
          The blinds, 10 and 20, are posted by the two players left of the dealer button, which
          moves one seat each hand.
        </li>
      </ul>
    </section>

    <section class="panel" aria-labelledby="pk-how-rank">
      <h3 id="pk-how-rank">Hand rankings, strongest first</h3>
      <ol class="ranks">
        {#each RANKING_EXAMPLES as example (example.category)}
          <li>
            <span class="rank-name">{example.name}</span>
            <span
              class="cards"
              role="img"
              aria-label={`For example: ${example.cards.map(cardName).join(', ')}`}
            >
              {#each example.cards as card, i (i)}
                <Card {card} size="example" labelled={false} />
              {/each}
            </span>
          </li>
        {/each}
      </ol>
      <p class="meta">
        An ace counts high, or low in A-2-3-4-5. Equal hands go to the next highest cards, and hands
        that are still equal split the pot.
      </p>
    </section>

    <section class="panel" aria-labelledby="pk-how-odds">
      <h3 id="pk-how-odds">Pot odds</h3>
      <p>
        When you face a bet, the table shows the price of a call against what it can win: “Pot odds:
        call 120 to win 430. You need to win 22% of the time for the call to pay.” That’s 120 out of
        550, the pot after your call.
      </p>
      <p>
        If your hand wins more often than that, the call pays over time. After each hand, the
        summary says how each opponent played, and looks back at your biggest call or fold.
      </p>
    </section>

    <section class="panel" aria-labelledby="pk-how-keys">
      <h3 id="pk-how-keys">Keys</h3>
      <ul>
        <li>F fold, C check or call, R raise, A all in.</li>
        <li>
          In the raise panel: the arrow keys change the amount by 20, keys 1 to 5 pick a quick size,
          Enter confirms and Escape goes back.
        </li>
        <li>After a hand, Enter deals the next one.</li>
      </ul>
    </section>

    <section class="panel" aria-labelledby="pk-how-save">
      <h3 id="pk-how-save">Saving, and leaving a hand</h3>
      <ul>
        <li>
          Your session is saved after every hand. Continue on the title card goes back to the table.
        </li>
        <li>
          Leaving or reloading in the middle of a hand counts as a fold: the chips you put in that
          hand are lost.
        </li>
        <li>
          When an opponent runs out of chips, they buy in again. When you run out, you can buy in
          again or leave the table.
        </li>
        <li>Chips are only for play: no money, nothing to buy, nothing to win.</li>
      </ul>
    </section>

    <div class="actions">
      {#if session.startsAfterHow}
        <button type="button" class="btn primary" onclick={() => session.newSession()}>
          Start the session
        </button>
      {:else}
        <button type="button" class="btn primary" onclick={() => session.back()}>Back</button>
      {/if}
    </div>
  </div>
</div>

<style>
  ul {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding-left: 20px;
  }
  .ranks {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ranks li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 12px;
    padding: 6px 10px;
    border-radius: 8px;
    background: var(--pk-felt);
    color: var(--pk-text);
  }
  .rank-name {
    font-weight: 700;
  }
  .cards {
    display: inline-flex;
    gap: 4px;
  }
</style>
