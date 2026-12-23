<!--
  How to play. The scoring part is SCORING_RULES, which test/scoring.test.ts checks against the
  scoring code, so the explanation can't drift from the rules.
-->
<script lang="ts">
  import { INTERVAL_DAYS } from '../logic/scheduler.ts';
  import { ROUND_SIZE } from '../logic/round.ts';
  import { SCORING_RULES } from '../logic/scoring.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  // Box 1 is due the same day, then the gaps grow: "1, 3, 7 and 16".
  const days = INTERVAL_DAYS.slice(2);
  const spacing = `${days.slice(0, -1).join(', ')} and ${days.at(-1)}`;
</script>

<section class="band" aria-labelledby="vc-how">
  <div class="wrap">
    <h2 id="vc-how" tabindex="-1" use:focusIf={true}>How to play</h2>
    <p class="intro">Each round has {ROUND_SIZE} words, each in a real work sentence.</p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    <section class="panel" aria-labelledby="vc-how-play">
      <h3 id="vc-how-play">Each word</h3>
      <ul>
        <li>
          Pick the word that fills the gap, the word that completes a pairing, or the meaning of the
          highlighted word.
        </li>
        <li>Tap an answer, or press keys 1 to 4.</li>
        <li>
          After each answer you see the word’s meaning, a common pairing and, if you like, the
          Vietnamese.
        </li>
      </ul>
    </section>

    <section class="panel" aria-labelledby="vc-how-score">
      <h3 id="vc-how-score">Scoring</h3>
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
              <!-- On a narrow screen the sum breaks before "=", never inside a bracket. -->
              <td>
                <span class="part">{sum}</span>
                {#if points}<span class="part">= {points}</span>{/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>

    <section class="panel" aria-labelledby="vc-how-back">
      <h3 id="vc-how-back">Words come back</h3>
      <ul>
        <li>
          A word you get right comes back later the same day, then after {spacing} days. Each right answer
          moves it on.
        </li>
        <li>Miss it and it starts again: it’s in your next round.</li>
        <li>The dots on each pack show how well you know its words.</li>
      </ul>
    </section>

    <section class="panel" aria-labelledby="vc-how-daily">
      <h3 id="vc-how-daily">Today’s challenge</h3>
      <ul>
        <li>
          Each day has a challenge: the same {ROUND_SIZE} words for everyone, from every pack, with no
          timer.
        </li>
        <li>Your first finish of the day is your result. Copy it or share it as a short text.</li>
        <li>Its words count for your progress, like any round.</li>
      </ul>
    </section>

    <div class="actions">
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
    background: var(--tint-pink);
  }
  td:last-child {
    font-variant-numeric: tabular-nums;
  }
  .part {
    white-space: nowrap;
  }
</style>
