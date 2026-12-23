<!--
  End of a round: the points, the grids right, the highest level, the best round, and the rules
  found for the first time. After today's grids, the result to share instead of the best round.
-->
<script lang="ts">
  import { longDay } from '@tanpk-games/platform';
  import { TOP_LEVEL } from '../logic/generator.ts';
  import { staircase, DAILY_LEVELS } from '../logic/round.ts';
  import { RULE_IDS, RULE_NAMES } from '../logic/rules.ts';
  import ShareResult from './ShareResult.svelte';
  import Squares from './Squares.svelte';
  import { focusIf } from './focus.ts';
  import type { Finished, Session } from './session.svelte.ts';

  let { session, finished }: { session: Session; finished: Finished } = $props();

  const summary = $derived(finished.summary);
  const daily = $derived(finished.daily);
  const levels = $derived(daily ? DAILY_LEVELS : staircase(summary.results));
  const newBest = $derived(!daily && summary.score > finished.previousBest);
  const format = (n: number) => n.toLocaleString('en');
</script>

<section class="band" aria-labelledby="lc-done">
  <div class="wrap">
    <h2 id="lc-done" tabindex="-1" use:focusIf={true}>
      {daily ? 'Today’s grids, done' : 'Round complete'}
    </h2>
    <p class="intro">
      {daily ? `The grids for ${longDay(daily.day)}` : `${summary.total} grids, from level 1`}
    </p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    <div class="panel result">
      <p class="score">
        <span class="value">{format(summary.score)}</span>
        <span class="label">points</span>
      </p>
      {#if newBest}
        <p class="chip positive">
          New best round{#if finished.previousBest > 0}&nbsp;(was {format(
              finished.previousBest,
            )}){/if}
        </p>
      {/if}
      <Squares results={summary.results} {levels} />
      <ul class="stats">
        <li><strong>{summary.right} of {summary.total}</strong> right</li>
        <li>Highest level: <strong>{summary.topLevel} of {TOP_LEVEL}</strong></li>
        {#if !daily}
          <li>
            Best round: <strong>
              {format(Math.max(summary.score, finished.previousBest))} points
            </strong>
          </li>
        {/if}
        <li>
          Rules found: <strong>
            {session.save.found.length} of {RULE_IDS.length}
          </strong>{#if finished.newRules.length > 0}. New this time: {finished.newRules
              .map((id) => RULE_NAMES[id])
              .join(', ')}.{/if}
        </li>
      </ul>
    </div>

    {#if daily}
      <section class="panel shared" aria-labelledby="lc-share">
        <h3 id="lc-share">Share your result</h3>
        <p>It shows your points and a square for each grid, but not the grids.</p>
        <ShareResult result={daily} url={session.shareUrl} preview primary />
      </section>
    {/if}

    <div class="actions">
      <button type="button" class="btn primary" onclick={() => session.play('round')}>
        Play another round
      </button>
      <button type="button" class="btn" onclick={() => session.show('title')}>
        Back to the start
      </button>
    </div>
  </div>
</div>

<style>
  .result,
  .shared {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }
  .shared {
    align-items: stretch;
  }
  .shared h3 {
    font-size: var(--step-2);
  }
  .score {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 12px;
    font-family: var(--lc-display);
  }
  .score .value {
    font-size: var(--step-hero);
    line-height: 0.95;
    font-weight: 700;
  }
  .score .label {
    font-size: var(--step-2);
    font-weight: 700;
  }
  .stats {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding-left: 1.2em;
    font-size: var(--step-1);
  }
</style>
