<!--
  The summary after a hand (docs/poker-concept.md, Explaining the game): who won each pot and
  with what, how each opponent played, and a note on your biggest call or fold. Next hand is the
  main button; out of chips, Buy in again.
-->
<script lang="ts">
  import type { Summary } from '../logic/explain.ts';
  import { OPPONENTS } from '../logic/players.ts';
  import { BUY_IN } from '../logic/session.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { fmt, STYLE_NAMES } from './words.ts';

  let { session, summary }: { session: Session; summary: Summary } = $props();

  const note = $derived.by(() => {
    if (!summary.note) return null;
    const at = summary.note.indexOf(': ');
    return { head: summary.note.slice(0, at + 1), rest: summary.note.slice(at + 2) };
  });
</script>

<section class="summary light" aria-labelledby="pk-result">
  <h2 id="pk-result" tabindex="-1" use:focusIf={true}>{summary.headline || 'Hand over'}</h2>
  {#each summary.pots as pot (pot.label)}
    <p>
      {#if summary.pots.length > 1}<strong>{pot.label}, {fmt(pot.amount)}:</strong>{/if}
      {pot.text}
    </p>
  {/each}
  {#if summary.shown.length}
    <p>{summary.shown.join(' ')}</p>
  {/if}
  <h3>How the table played</h3>
  <ul>
    {#each summary.table as row (row.seat)}
      {@const opponent = OPPONENTS[row.seat - 1]!}
      <li>
        <strong>{opponent.name}, {STYLE_NAMES[opponent.style].toLowerCase()}:</strong>
        {row.text}
      </li>
    {/each}
  </ul>
  {#if note}
    <p class="note"><strong>{note.head}</strong> {note.rest}</p>
  {/if}
  {#if session.broke}
    <p class="out">You’re out of chips. Buy in again for {fmt(BUY_IN)} to keep playing.</p>
    <div class="actions">
      <button type="button" class="btn primary" onclick={() => session.buyIn()}>
        Buy in again
      </button>
      <button type="button" class="btn" onclick={() => session.leave()}>Leave table</button>
    </div>
  {:else}
    <div class="actions">
      <button type="button" class="btn primary" onclick={() => session.nextHand()}>
        Next hand
      </button>
      <button type="button" class="btn" onclick={() => session.leave()}>Leave table</button>
    </div>
  {/if}
</section>

<style>
  .summary {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
    border-radius: 14px;
    background: var(--pk-paper);
    color: var(--ink);
  }
  h2 {
    font-size: var(--step-2);
  }
  h3 {
    margin-top: 4px;
    font-family: var(--font-text);
    font-size: var(--step-0);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding-left: 18px;
    font-size: 0.875rem;
  }
  .note {
    padding: 8px 10px;
    border-radius: 10px;
    background: #e3e0d5;
    font-size: 0.875rem;
  }
  .out {
    font-weight: 700;
  }
  .actions {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 8px;
  }
  .actions .btn {
    min-height: 56px;
    padding: 6px 10px;
  }
</style>
