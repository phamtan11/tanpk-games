<!-- Monday: the focus for the week, which changes what some actions cost or do until Friday. -->
<script lang="ts">
  import { FOCUSES } from '../content/index.ts';
  import { ENERGY_PER_WEEK, SCENES_PER_WEEK, type RunState } from '../logic/run.ts';
  import { startHere } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session, run }: { session: Session; run: RunState } = $props();

  const last = $derived(FOCUSES.find((f) => f.id === run.focuses.at(-1)));
</script>

<section class="screen" aria-labelledby="sim-focus">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">Week {run.week}, Monday</p>
      <h2 id="sim-focus" tabindex="-1" use:startHere={session.moved}>Pick a focus for the week</h2>
      <p class="lead">
        {SCENES_PER_WEEK} situations are coming, and you have {ENERGY_PER_WEEK} energy for them. Your
        focus holds until Friday.
      </p>
      {#if last}
        <p class="muted">Last week's focus: {last.label}.</p>
      {/if}
    </div>
    <ul class="focuses">
      {#each FOCUSES as focus (focus.id)}
        <li>
          <button type="button" class="option" onclick={() => session.pickFocus(focus.id)}>
            <span class="label">{focus.label}</span>
            <span class="muted">{focus.effect}</span>
          </button>
        </li>
      {/each}
    </ul>
  </div>
</section>

<style>
  .head {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .focuses {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .option {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    height: 100%;
    min-height: 64px;
    padding: 16px;
    border: 2px solid var(--sim-line);
    border-radius: 14px;
    background: var(--sim-panel);
    color: var(--sim-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .option:hover {
    border-color: var(--sim-orange);
  }
  .label {
    font-family: var(--sim-display);
    font-size: var(--step-1);
    font-weight: 700;
  }
</style>
