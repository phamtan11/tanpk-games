<!--
  The title card: play a round or today's grids, or carry on with the round in progress. Below,
  the best round, the highest level and the rules found so far.
-->
<script lang="ts">
  import { longDay } from '@tanpk-games/platform';
  import { TOP_LEVEL } from '../logic/generator.ts';
  import { DAILY_LEVELS, levelAt, roundLength } from '../logic/round.ts';
  import { RULE_IDS, RULE_NAMES } from '../logic/rules.ts';
  import ShareResult from './ShareResult.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { today } from './today.ts';

  let { session }: { session: Session } = $props();

  const day = today();
  const round = $derived(session.round);
  const save = $derived(session.save);
  const done = $derived(session.todayDone);
  const format = (n: number) => n.toLocaleString('en');
  const roundName = $derived.by(() => {
    if (!round) return '';
    if (round.mode === 'round') return 'a round';
    return round.day === day ? 'today’s grids' : `the grids for ${longDay(round.day ?? day)}`;
  });
  const progress = $derived(
    round
      ? `grid ${round.results.length + 1} of ${roundLength(round)}, level ${levelAt(round, round.results.length)}`
      : '',
  );
</script>

<section class="band" aria-labelledby="lc-title">
  <div class="wrap">
    <h2 id="lc-title" tabindex="-1" use:focusIf={session.moved}>Find the missing piece</h2>
    <p class="intro">
      Every row follows the same rules. Work them out, then pick the piece that fits the gap.
    </p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    {#if round}
      <div class="panel resume">
        <p>You have {roundName} in progress: {progress}.</p>
        <button type="button" class="btn primary" onclick={() => session.continueRound()}>
          Continue
        </button>
      </div>
    {/if}

    <section class="panel play" aria-labelledby="lc-round">
      <h3 id="lc-round">A round</h3>
      <p>Ten grids. They start easy and climb a level each time you’re right.</p>
      <div class="actions">
        <button
          type="button"
          class={['btn', !round && 'primary']}
          onclick={() => session.play('round')}
        >
          {round ? 'Start a new round' : 'Play a round'}
        </button>
        <button type="button" class="btn" onclick={() => session.show('how')}>How to play</button>
      </div>
      {#if round}
        <p class="meta">Starting one ends the round in progress.</p>
      {/if}
    </section>

    {#if !(round?.mode === 'daily' && round.day === day)}
      <section class="panel daily" aria-labelledby="lc-daily">
        <h3 id="lc-daily">Today’s grids</h3>
        {#if done}
          <p>
            You got <strong>{done.right} of {done.total}</strong> for
            <strong>{format(done.score)}</strong> points. New grids come tomorrow.
          </p>
          <ShareResult result={done} url={session.shareUrl} />
        {:else}
          <p>
            {DAILY_LEVELS.length} grids, levels {DAILY_LEVELS[0]} to {DAILY_LEVELS.at(-1)}, the same
            for everyone today.
          </p>
          <div class="actions">
            <button type="button" class="btn" onclick={() => session.play('daily')}>
              Play today’s grids
            </button>
          </div>
        {/if}
      </section>
    {/if}

    <section class="panel record" aria-labelledby="lc-record">
      <h3 id="lc-record">Your record</h3>
      <dl class="stats">
        <div>
          <dt>Best round</dt>
          <dd>{save.best > 0 ? `${format(save.best)} points` : 'None yet'}</dd>
        </div>
        <div>
          <dt>Highest level</dt>
          <dd>{save.topLevel > 0 ? `${save.topLevel} of ${TOP_LEVEL}` : 'None yet'}</dd>
        </div>
        <div>
          <dt>Rules found</dt>
          <dd>{save.found.length} of {RULE_IDS.length}</dd>
        </div>
      </dl>
      <details>
        <summary>See the rules</summary>
        <p class="meta">A rule is found when you get a grid right that tests it.</p>
        <ul class="rules">
          {#each RULE_IDS as id (id)}
            {@const found = save.found.includes(id)}
            <li class:found>
              <span class="tick" aria-hidden="true">{found ? '✓' : ''}</span>
              <span>
                {RULE_NAMES[id]}<span class="visually-hidden">
                  {found ? ': found' : ': not found yet'}
                </span>
              </span>
            </li>
          {/each}
        </ul>
      </details>
    </section>
  </div>
</div>

<style>
  .resume {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    background: var(--tint-yellow);
    font-weight: 600;
  }
  section.panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h3 {
    font-size: var(--step-2);
  }
  .meta {
    color: var(--ink-3);
    font-size: var(--step--1);
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
    gap: 12px;
    margin: 0;
  }
  .stats div {
    padding: 10px 12px;
    background: var(--tint-blue);
  }
  dt {
    font-size: var(--step--1);
    font-weight: 600;
  }
  dd {
    margin: 0;
    font-family: var(--lc-display);
    font-size: var(--step-1);
    font-weight: 700;
  }
  summary {
    padding: 10px 0;
    font-weight: 700;
    cursor: pointer;
  }
  .rules {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 6px 16px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }
  .rules li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 32px;
    color: var(--ink-3);
  }
  .rules li.found {
    color: var(--ink);
    font-weight: 600;
  }
  .tick {
    display: grid;
    flex: none;
    place-items: center;
    width: 24px;
    height: 24px;
    border: var(--border);
    font-size: var(--step--1);
  }
  .found .tick {
    background: var(--positive);
  }
</style>
