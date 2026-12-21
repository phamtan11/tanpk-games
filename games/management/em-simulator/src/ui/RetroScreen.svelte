<!--
  Friday: the demo and the slow effects of earlier choices, then the retro, the core teaching
  moment (first-games-concept.md): the decisions that moved the meters most, each with what the
  other choices would have done, then the rest of the week. Real mode's notes all wait for here.
-->
<script lang="ts">
  import { keyMoments } from '../logic/report.ts';
  import { WEEKS, type RunState } from '../logic/run.ts';
  import Chips from './Chips.svelte';
  import Moment from './Moment.svelte';
  import { startHere } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session, run }: { session: Session; run: RunState } = $props();

  const KEY_MOMENTS = 3;
  const friday = $derived(run.fridays.find((f) => f.week === run.week));
  const moments = $derived(keyMoments(run, run.week, Infinity));
</script>

<section class="screen" aria-labelledby="sim-retro">
  <div class="wrap">
    <div class="head">
      <p class="eyebrow">Week {run.week}, Friday</p>
      <h2 id="sim-retro" tabindex="-1" use:startHere={session.moved}>The week in review</h2>
    </div>

    <section class="panel friday" aria-labelledby="sim-friday">
      <h3 id="sim-friday">Friday</h3>
      {#if friday && friday.effects.length > 0}
        <ul class="effects">
          {#each friday.effects as effect (effect.ruleId)}
            <li>{effect.text}</li>
          {/each}
        </ul>
        <Chips change={friday.change} />
      {:else}
        <p class="muted">A quiet Friday: nothing from earlier in the run came back.</p>
      {/if}
    </section>

    <section class="moments" aria-labelledby="sim-key">
      <h3 id="sim-key">Key moments</h3>
      <p class="muted">The decisions that moved the meters most this week.</p>
      {#each moments.slice(0, KEY_MOMENTS) as moment (moment.index)}
        <Moment {moment} open />
      {/each}
    </section>

    {#if moments.length > KEY_MOMENTS}
      <section class="moments" aria-labelledby="sim-rest">
        <h3 id="sim-rest">The rest of the week</h3>
        {#each moments.slice(KEY_MOMENTS) as moment (moment.index)}
          <Moment {moment} />
        {/each}
      </section>
    {/if}

    <div class="actions">
      <button type="button" class="btn primary" onclick={() => session.nextWeek()}>
        {run.week < WEEKS ? `Start week ${run.week + 1}` : 'See how it ended'}
      </button>
    </div>
  </div>
</section>

<style>
  .head {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .friday {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .effects {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding-left: 1.2em;
  }
  .moments {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
</style>
