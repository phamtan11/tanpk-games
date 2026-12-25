<!--
  River Breathing: how long, and then a light that grows for four seconds and shrinks for six,
  with the same rhythm in words and in tones. By the river the light hangs over the water, in the
  scene. From the title it's here.
-->
<script lang="ts">
  import { breathAt } from '../logic/breathing.ts';
  import type { Meditation } from '../logic/meditation.ts';
  import { BREATH_MINUTES } from '../logic/save.ts';
  import { focusIf } from './focus.ts';
  import Orb from './Orb.svelte';
  import Panel from './Panel.svelte';
  import ShowTime from './ShowTime.svelte';
  import Sitting from './Sitting.svelte';
  import type { Session } from './session.svelte.ts';

  let { session, one }: { session: Session; one: Meditation } = $props();
  const id = $props.id();

  const t = $derived(session.t);
  const breath = $derived(breathAt(one.active));
  const way = $derived(breath.way);
</script>

{#if one.state === 'ready'}
  <Panel {session} label="name-{id}" left={session.indoors}>
    <h2 id="name-{id}" tabindex="-1" use:focusIf={true}>{t.breathing.name}</h2>
    <p>{t.breathing.text}</p>
    <fieldset class="choices">
      <legend>{t.breathing.howLong}</legend>
      {#each BREATH_MINUTES as minutes (minutes)}
        <label>
          <input
            type="radio"
            name="minutes-{id}"
            value={minutes}
            checked={session.save.settings.breathMinutes === minutes}
            onchange={() => session.setMinutes(minutes)}
          />
          {t.breathing.minutes[minutes]}
        </label>
      {/each}
    </fieldset>
    <ShowTime {session} />
    <div class="ways">
      <button type="button" class="go" onclick={() => session.start()}>{t.begin}</button>
      <button type="button" class="quiet" onclick={() => session.leave()}>
        {t.sitting.notNow}
      </button>
    </div>
  </Panel>
{:else}
  {#if session.indoors}
    <Orb full={breath.full} motion={!session.settings.reducedMotion} />
  {/if}
  <Sitting
    {session}
    {one}
    name={t.breathing.name}
    line={t.breathing[way]}
    dusk={!session.indoors}
  />
{/if}
