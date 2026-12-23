<!--
  After a pick (docs/logic-challenge-concept.md, "Feedback"): right or not with a sign and a word,
  why a wrong piece is wrong, the grid's rules in plain words, the next grid's level, and
  "Next grid". The heading takes focus, and reads the reason with it.
-->
<script lang="ts">
  import type { Grid } from '../logic/generator.ts';
  import { explain, whyWrong } from '../logic/round.ts';
  import { focusIf } from './focus.ts';
  import type { Picked, Session } from './session.svelte.ts';

  let { session, grid, picked }: { session: Session; grid: Grid; picked: Picked } = $props();

  const right = $derived(picked.result !== 'wrong');
  const why = $derived(whyWrong(grid, picked.pick));
  const rules = $derived(explain(grid));
  const title = $derived(
    picked.result === 'right'
      ? 'Right'
      : picked.result === 'hint'
        ? 'Right, with the hint'
        : 'Not this one',
  );
  const reason = $derived.by(() => {
    if (why) return `Your piece has ${why.has}; the gap needs ${why.needs}. ${why.rule}`;
    return '';
  });
  const next = $derived.by(() => {
    const level = picked.nextLevel;
    if (level === undefined) return 'That was the last grid.';
    if (level > grid.level) return `Next grid: level ${level}, a level harder.`;
    if (level < grid.level) return `Next grid: level ${level}, a level easier.`;
    return `Next grid: level ${level}.`;
  });
</script>

<section class="panel feedback" class:right aria-labelledby="lc-result" data-feedback>
  <h3 id="lc-result" tabindex="-1" aria-describedby="lc-why" use:focusIf={true}>
    <span class="sign" aria-hidden="true">
      {#if right}
        <svg viewBox="0 0 24 24" focusable="false"><path d="M4 12.5l5 5L20 6.5" /></svg>
      {:else}
        <svg viewBox="0 0 24 24" focusable="false"><path d="M6 6l12 12M18 6L6 18" /></svg>
      {/if}
    </span>
    <span>{title}</span>
    <span class={['chip', right ? 'positive' : 'negative']}>
      {right ? `+${picked.points.toLocaleString('en')}` : '0'} points
    </span>
  </h3>

  <p id="lc-why">{right ? next : `${reason} ${next}`}</p>

  <div class="rules">
    <h4>The rules of this grid</h4>
    <ul>
      {#each rules as rule (rule)}
        <li>{rule}</li>
      {/each}
    </ul>
  </div>

  <div class="actions">
    <button
      type="button"
      class="btn primary"
      aria-keyshortcuts="Enter"
      onclick={() => session.next()}
    >
      {picked.nextLevel === undefined ? 'See how you did' : 'Next grid'}
    </button>
  </div>
</section>

<style>
  .feedback {
    display: flex;
    flex-direction: column;
    gap: 12px;
    border-top: 10px solid var(--negative);
  }
  .feedback.right {
    border-top-color: var(--positive);
  }
  h3 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    font-size: var(--step-2);
  }
  .sign {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: var(--border);
    background: var(--negative);
  }
  .right .sign {
    background: var(--positive);
  }
  .sign svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: var(--ink);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .rules {
    padding: 12px 14px;
    background: var(--tint-blue);
  }
  h4 {
    margin: 0 0 6px;
    font-size: var(--step-0);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding-left: 1.2em;
  }
  @media (forced-colors: active) {
    .sign svg {
      stroke: CanvasText;
    }
  }
</style>
