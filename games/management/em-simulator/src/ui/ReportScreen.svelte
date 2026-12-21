<!--
  The end of the run: the ending, the style profile (no value judgement), the key moments of
  the whole run with a "what if" replay of each, and the endings found. The final meters are on
  the dashboard above.
-->
<script lang="ts">
  import { ENDINGS } from '../content/index.ts';
  import { STYLES } from '../content/types.ts';
  import { keyMoments, styleProfile } from '../logic/report.ts';
  import type { RunState } from '../logic/run.ts';
  import Moment from './Moment.svelte';
  import { startHere } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { MODE_TEXT, STYLE_TEXT } from './text.ts';

  let { session, run }: { session: Session; run: RunState } = $props();

  const ending = $derived(ENDINGS.find((e) => e.id === run.ending));
  const profile = $derived(styleProfile(run));
  const total = $derived(run.decisions.length);
  const moments = $derived(keyMoments(run, null));
  const found = $derived(session.save.endings);
</script>

<section class="screen" aria-labelledby="sim-ending">
  <div class="wrap">
    {#if ending}
      <div class="head">
        <p class="eyebrow">How it ended · {MODE_TEXT[run.mode].name} mode</p>
        <h2 id="sim-ending" tabindex="-1" use:startHere={session.moved}>{ending.title}</h2>
        <p class="lead">{ending.text}</p>
      </div>
    {/if}

    <section class="panel style" aria-labelledby="sim-style">
      <h3 id="sim-style">Your style: {STYLE_TEXT[profile.top].name}</h3>
      <p class="muted">
        What you reached for most often. Every style has its place: the retro shows when each one
        worked.
      </p>
      <ul class="styles">
        {#each STYLES as style (style)}
          <li>
            <span class="name">{STYLE_TEXT[style].name}</span>
            <span class="bar" aria-hidden="true">
              <span
                class={['fill', style === profile.top && 'top']}
                style:transform="scaleX({total ? profile.counts[style] / total : 0})"
              ></span>
            </span>
            <span class="count">
              {profile.counts[style]}<span class="visually-hidden"> of {total} decisions</span>
            </span>
            <span class="what muted">{STYLE_TEXT[style].note}</span>
          </li>
        {/each}
      </ul>
    </section>

    <section class="moments" aria-labelledby="sim-run-key">
      <h3 id="sim-run-key">Key moments</h3>
      <p class="muted">
        The decisions that moved the meters most in the whole run. Replay from one to see where
        another choice leads, with the same team and the same luck.
      </p>
      {#each moments as moment (moment.index)}
        <Moment {moment} replay={(index) => session.replayFrom(index)} />
      {/each}
    </section>

    <section class="panel" aria-labelledby="sim-found">
      <h3 id="sim-found">Endings found: {found.length} of {ENDINGS.length}</h3>
      <ul class="endings">
        {#each ENDINGS as e (e.id)}
          <li class={[found.includes(e.id) && 'found', e.id === run.ending && 'this']}>
            {found.includes(e.id) ? e.title : 'Not found yet'}
          </li>
        {/each}
      </ul>
    </section>

    <div class="actions">
      <button type="button" class="btn primary" onclick={() => session.start()}>
        Start a new run
      </button>
      <button type="button" class="btn" onclick={() => session.show('title')}>
        Back to the start
      </button>
    </div>
  </div>
</section>

<style>
  .head {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .style {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .styles {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .styles li {
    display: grid;
    grid-template-columns: 6.5em minmax(0, 1fr) 2em;
    align-items: center;
    gap: 4px 12px;
  }
  .styles .what {
    grid-column: 1 / -1;
    font-size: var(--step--1);
  }
  .name {
    font-weight: 700;
  }
  .bar {
    display: block;
    height: 10px;
    overflow: hidden;
    border-radius: 5px;
    background: var(--sim-line);
  }
  .fill {
    display: block;
    height: 100%;
    background: var(--sim-text-2);
    transform-origin: left;
  }
  .fill.top {
    background: var(--sim-orange);
  }
  .count {
    font-weight: 700;
    text-align: right;
  }
  .moments {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .endings {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }
  .endings li {
    padding: 6px 12px;
    border: 1px dashed var(--sim-line);
    border-radius: 10px;
    color: var(--sim-muted);
    font-size: var(--step--1);
    font-weight: 600;
  }
  .endings li.found {
    border: 1px solid var(--sim-line);
    color: var(--sim-text);
  }
  .endings li.this {
    border-color: var(--sim-orange);
  }
</style>
