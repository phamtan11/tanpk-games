<!--
  Your stats across sessions (docs/poker-concept.md, Session, chips and stats), and the last 20
  sessions. Reset asks first, and keeps the session going.
-->
<script lang="ts">
  import { shortDay } from '@tanpk-games/platform';
  import { YOU } from '../logic/players.ts';
  import { winRate } from '../logic/stats.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { DIFFICULTY_NAMES, fmt, signed } from './words.ts';

  let { session }: { session: Session } = $props();

  const stats = $derived(session.save.stats);
  const stack = $derived(session.table?.stacks[YOU]);
  let asking = $state(false);
  const hands = (n: number) => `${fmt(n)} ${n === 1 ? 'hand' : 'hands'}`;
</script>

<section class="band" aria-labelledby="pk-stats">
  <div class="wrap">
    <h2 id="pk-stats" tabindex="-1" use:focusIf={true}>Your stats</h2>
    <p class="intro">Every hand you’ve played, across sessions.</p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    <section class="panel" aria-labelledby="pk-stats-hands">
      <h3 id="pk-stats-hands">Hands</h3>
      <dl class="stats">
        <div>
          <dt>Played</dt>
          <dd>{fmt(stats.played)}</dd>
        </div>
        <div>
          <dt>Won</dt>
          <dd>{fmt(stats.won)}</dd>
        </div>
        <div>
          <dt>Lost</dt>
          <dd>{fmt(stats.lost)}</dd>
        </div>
        <div>
          <dt>Win rate</dt>
          <dd>{Math.round(100 * winRate(stats))}%</dd>
        </div>
        <div>
          <dt>Net chips</dt>
          <dd>{signed(stats.net)}</dd>
        </div>
        <div>
          <dt>Biggest pot won</dt>
          <dd>{fmt(stats.biggestPot)}</dd>
        </div>
        {#if stack !== undefined}
          <div>
            <dt>Your chips now</dt>
            <dd>{fmt(stack)}</dd>
          </div>
        {/if}
      </dl>
      <p class="meta">
        Won: you took all or part of a pot. Lost: you put chips in and won nothing. Hands where you
        folded without putting chips in count as neither.
      </p>
    </section>

    <section class="panel" aria-labelledby="pk-stats-sessions">
      <h3 id="pk-stats-sessions">Your last sessions</h3>
      {#if stats.history.length}
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Difficulty</th>
                <th scope="col">Hands</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {#each stats.history as record, i (i)}
                <tr>
                  <td>{shortDay(record.day)}</td>
                  <td>{DIFFICULTY_NAMES[record.difficulty]}</td>
                  <td>{fmt(record.hands)}</td>
                  <td>{signed(record.result)} chips</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <p>No sessions yet. A session is recorded when you leave the table.</p>
      {/if}
    </section>

    <section class="panel" aria-labelledby="pk-stats-reset">
      <h3 id="pk-stats-reset">Start again</h3>
      {#if asking}
        <p role="status">
          Reset your stats and your last sessions? {hands(stats.played)} will be forgotten. Your session
          at the table goes on.
        </p>
        <div class="actions">
          <button
            type="button"
            class="btn"
            onclick={() => {
              session.resetStats();
              asking = false;
            }}
          >
            Reset statistics
          </button>
          <button type="button" class="btn primary" onclick={() => (asking = false)}>
            Keep them
          </button>
        </div>
      {:else}
        <p>Resetting keeps your session at the table going.</p>
        <div class="actions">
          <button type="button" class="btn" onclick={() => (asking = true)}>
            Reset statistics…
          </button>
        </div>
      {/if}
    </section>

    <div class="actions">
      <button type="button" class="btn primary" onclick={() => session.back()}>
        {session.table ? 'Back to the table' : 'Back'}
      </button>
    </div>
  </div>
</div>

<style>
  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
    gap: 10px;
    margin: 0;
  }
  .stats div {
    padding: 10px 12px;
    background: var(--tint-green);
  }
  dt {
    font-size: var(--step--1);
    font-weight: 600;
  }
  dd {
    margin: 0;
    font-family: var(--pk-display);
    font-size: var(--step-1);
    font-weight: 700;
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 6px 8px;
    border-bottom: 1px solid var(--neutral);
    text-align: left;
  }
  th {
    font-size: var(--step--1);
  }
</style>
