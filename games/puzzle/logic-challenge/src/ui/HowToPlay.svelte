<!--
  How to play: shown once before the first round, then on demand. The tips are the manifest's,
  and the scoring part is SCORING_RULES, which test/round.test.ts checks against the scoring
  code, so the explanation can't drift from the rules.
-->
<script lang="ts">
  import { TOP_LEVEL } from '../logic/generator.ts';
  import { DAILY_LEVELS, ROUND_LENGTH } from '../logic/round.ts';
  import { SCORING_RULES } from '../logic/scoring.ts';
  import manifest from '../manifest.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  const starts = $derived(session.startsAfterHow);
</script>

<section class="band" aria-labelledby="lc-how">
  <div class="wrap">
    <h2 id="lc-how" tabindex="-1" use:focusIf={true}>How to play</h2>
    <p class="intro">A 3 × 3 grid of pieces with one missing. Find the piece that belongs there.</p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    <section class="panel" aria-labelledby="lc-how-grid">
      <h3 id="lc-how-grid">Each grid</h3>
      <ul>
        {#each manifest.howToPlay as tip (tip)}
          <li>{tip}</li>
        {/each}
        <li>
          A piece has a shape, a number of shapes, a size and a fill. Each of them keeps the same
          value, steps, takes turns, or adds up.
        </li>
        <li>Tap a piece, or press keys 1 to 4. H shows a hint, and Enter goes to the next grid.</li>
        <li>
          There are {TOP_LEVEL} levels. Grid 1 is level 1: two simple rules, and the gap at the bottom
          right.
        </li>
      </ul>
    </section>

    <section class="panel" aria-labelledby="lc-how-score">
      <h3 id="lc-how-score">Scoring</h3>
      <ul>
        {#each SCORING_RULES.lines as line (line)}
          <li>{line}</li>
        {/each}
      </ul>
      <table>
        <caption>Examples</caption>
        <thead>
          <tr><th scope="col">What happened</th><th scope="col">Points</th></tr>
        </thead>
        <tbody>
          {#each SCORING_RULES.examples as example (example.case)}
            {@const [sum, points] = example.sum.split(' = ')}
            <tr>
              <td>{example.case}</td>
              <!-- On a narrow screen the sum breaks before "=". -->
              <td>
                <span class="part">{sum}</span>
                {#if points}<span class="part">= {points}</span>{/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>

    <section class="panel" aria-labelledby="lc-how-daily">
      <h3 id="lc-how-daily">Today’s grids</h3>
      <ul>
        <li>
          {DAILY_LEVELS.length} grids a day, levels {DAILY_LEVELS[0]} to {DAILY_LEVELS.at(-1)}, the
          same for everyone.
        </li>
        <li>Your first finish of the day is your result. Copy it or share it as a short text.</li>
        <li>A round is {ROUND_LENGTH} grids; today’s grids don’t change your best round.</li>
      </ul>
    </section>

    <div class="actions">
      {#if starts}
        <button type="button" class="btn primary" onclick={() => session.play(starts)}>
          {starts === 'daily' ? 'Play today’s grids' : 'Play the round'}
        </button>
      {/if}
      <button type="button" class="btn" onclick={() => session.show('title')}>Back</button>
    </div>
  </div>
</div>

<style>
  section.panel {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  h3 {
    font-size: var(--step-2);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding-left: 1.2em;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 6px;
  }
  caption {
    padding-bottom: 6px;
    font-weight: 700;
    text-align: left;
  }
  th,
  td {
    padding: 8px 10px;
    border: var(--border);
    text-align: left;
    vertical-align: top;
  }
  th {
    background: var(--tint-blue);
  }
  td:last-child {
    font-variant-numeric: tabular-nums;
  }
  .part {
    white-space: nowrap;
  }
</style>
