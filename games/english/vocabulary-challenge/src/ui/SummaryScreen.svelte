<!--
  End of a round: the score and stars, how many were right first time, the longest streak,
  new words learned, the words that come back, and a personal best when it's beaten. After the
  daily challenge, the result to share instead of a personal best.
-->
<script lang="ts">
  import { longDay } from '@tanpk-games/platform';
  import { findPack } from '../content/index.ts';
  import type { Finished } from '../logic/save.ts';
  import ShareResult from './ShareResult.svelte';
  import Stars from './Stars.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { wordById } from './words.ts';

  let { session, finished }: { session: Session; finished: Finished } = $props();

  const summary = $derived(finished.summary);
  const daily = $derived(finished.daily);
  const pack = $derived(findPack(summary.packId));
  const newBest = $derived(
    finished.previousBest !== undefined && summary.score > finished.previousBest,
  );
  const missed = $derived(summary.missed.flatMap((id) => wordById(id)?.lemma ?? []));
  const mode = $derived(summary.mode === 'sprint' ? 'Sprint' : 'Relaxed');
  const format = (n: number) => n.toLocaleString('en');
</script>

<section class="band" aria-labelledby="vc-done">
  <div class="wrap">
    <h2 id="vc-done" tabindex="-1" use:focusIf={true}>
      {daily ? 'Challenge complete' : 'Round complete'}
    </h2>
    <p class="intro">
      {daily ? `Daily challenge, ${longDay(daily.day)}` : `${pack?.title}, ${mode}`}
    </p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    <div class="panel result">
      <p class="score">
        <span class="label">Score</span>
        <span class="value">{format(summary.score)}</span>
      </p>
      {#if newBest}
        <p class="chip positive best">
          New personal best (was {format(finished.previousBest ?? 0)})
        </p>
      {/if}
      <Stars count={summary.stars} large />
      <ul class="stats">
        <li><strong>{summary.correct} of {summary.total}</strong> right first time</li>
        <li>Longest streak: <strong>{summary.bestStreak}</strong></li>
        <li>New words learned: <strong>{summary.learned}</strong></li>
        <li>
          {#if missed.length === 0}
            No words missed.
          {:else if daily}
            Back in their packs’ next rounds: <strong>{missed.join(', ')}</strong>
          {:else}
            Back in your next round: <strong>{missed.join(', ')}</strong>
          {/if}
        </li>
      </ul>
    </div>

    {#if daily}
      <section class="panel shared" aria-labelledby="vc-share">
        <h3 id="vc-share">Share your result</h3>
        <p>It shows your score and which words you got right first time, but not the words.</p>
        <ShareResult result={daily} url={session.shareUrl} preview primary />
      </section>
    {/if}

    <div class="actions">
      {#if !daily}
        <button type="button" class="btn primary" onclick={() => session.start()}>
          Play another round
        </button>
      {/if}
      <button type="button" class="btn" onclick={() => session.show('title')}>
        Choose a pack
      </button>
    </div>
  </div>
</div>

<style>
  .shared {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .shared h3 {
    font-size: var(--step-2);
  }
  .result {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }
  .score {
    display: flex;
    align-items: baseline;
    gap: 12px;
    font-family: var(--vc-display);
  }
  .score .label {
    font-size: var(--step-1);
  }
  .score .value {
    font-size: var(--step-hero);
    line-height: 0.95;
  }
  .best {
    font-size: var(--step-0);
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
