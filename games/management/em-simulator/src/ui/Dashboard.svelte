<!--
  The week planner and the team-health dashboard (visual-design-system.md §5): the week strip
  from Monday to the Friday demo, your energy, and the four team meters, which tween after
  each decision.
-->
<script lang="ts">
  import { METERS } from '../content/types.ts';
  import { currentScene, ENERGY_PER_WEEK, sceneById, WEEKS, type RunState } from '../logic/run.ts';
  import Meter from './Meter.svelte';
  import type { Session } from './session.svelte.ts';
  import { DAYS, dayOf, METER_LABELS } from './text.ts';

  let { session, run }: { session: Session; run: RunState } = $props();

  const scene = $derived(session.shown ? sceneById(session.shown.sceneId) : currentScene(run));
  const today = $derived(run.phase === 'focus' ? 0 : scene ? dayOf(scene.time) : DAYS.length - 1);
  const situation = $derived(scene ? run.plan.indexOf(scene.id) + 1 : 0);
  // On Monday the week's energy is still to come: it's refilled when the focus is picked.
  const energy = $derived(run.phase === 'focus' ? ENERGY_PER_WEEK : run.energy);
  const reduced = $derived(session.settings.reducedMotion);
</script>

<section aria-label="Your team">
  <div class="inner">
    <div class="status">
      <p class="week">
        {#if run.phase === 'ended'}
          The run is over
        {:else}
          Week {run.week} of {WEEKS}
          {#if situation > 0}
            <span class="muted">· situation {situation} of {run.plan.length}</span>
          {/if}
        {/if}
      </p>
      {#if run.phase !== 'ended'}
        <div
          class="energy"
          role="meter"
          aria-label="Your energy"
          aria-valuemin="0"
          aria-valuemax={ENERGY_PER_WEEK}
          aria-valuenow={energy}
          aria-valuetext="{energy} of {ENERGY_PER_WEEK}"
        >
          <span class="label">Energy</span>
          <span class="pips" aria-hidden="true">
            {#each { length: ENERGY_PER_WEEK }, i (i)}
              <span class={['pip', i < energy && 'full']}></span>
            {/each}
          </span>
          <span class="value">{energy} of {ENERGY_PER_WEEK}</span>
        </div>
      {/if}
    </div>

    <ol class="days" aria-label="Week {run.week}">
      {#each DAYS as day, i (day)}
        <li
          class={['day', i === today && 'today', i < today && 'past', i === 4 && 'demo']}
          aria-current={i === today ? 'step' : undefined}
        >
          <span aria-hidden="true">
            {day.slice(0, 3)}{#if i === 4}&nbsp;demo{/if}
          </span>
          <span class="visually-hidden">
            {day}{#if i === 4}, demo day{/if}
          </span>
        </li>
      {/each}
    </ol>

    <div class="meters">
      {#each METERS as meter (meter)}
        <Meter id={meter} label={METER_LABELS[meter]} value={run.meters[meter]} {reduced} />
      {/each}
    </div>
  </div>
</section>

<style>
  section {
    padding: 12px var(--margin) 14px;
  }
  .inner {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: min(760px, 100%);
    margin-inline: auto;
  }
  .status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 16px;
  }
  .week {
    font-family: var(--sim-display);
    font-size: var(--step-1);
    font-weight: 700;
  }
  .week .muted {
    font-family: var(--font-text);
    font-size: var(--step--1);
    font-weight: 600;
  }
  .energy {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--step--1);
    font-weight: 600;
    color: var(--sim-text-2);
  }
  .pips {
    display: flex;
    gap: 4px;
  }
  .pip {
    width: 12px;
    height: 12px;
    border: 2px solid var(--sim-amber);
    border-radius: 50%;
    box-sizing: border-box;
  }
  .pip.full {
    background: var(--sim-amber);
  }
  .value {
    color: var(--sim-text);
    font-weight: 700;
  }
  .days {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .day {
    padding: 7px 0;
    border: 1px solid transparent;
    border-radius: 10px;
    background: var(--sim-panel);
    color: var(--sim-muted);
    font-size: var(--step--1);
    font-weight: 600;
    text-align: center;
    white-space: nowrap;
  }
  .day.past {
    color: var(--sim-text-2);
  }
  .day.demo {
    border: 1px dashed var(--sim-orange-soft);
    color: var(--sim-text);
  }
  .day.today {
    border-color: var(--sim-orange);
    background: var(--sim-orange);
    color: var(--sim-bg);
    font-weight: 700;
  }
  .meters {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px 16px;
  }
  /* On a phone the dashboard stays in view, so it keeps to about a fifth of the screen. */
  @media (max-width: 639px) {
    .meters {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 16px;
    }
    .week {
      font-size: var(--step-0);
    }
    .energy .value {
      display: none;
    }
    .day {
      padding: 5px 0;
    }
  }
  /* High contrast modes drop fills: keep energy left and today visible in system colours. */
  @media (forced-colors: active) {
    .pip.full {
      forced-color-adjust: none;
      border-color: CanvasText;
      background: CanvasText;
    }
    .day.today {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }
  }
</style>
