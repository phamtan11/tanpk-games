<!--
  The start: what the game is, carrying on with a run, picking Mentor or Real for a new one,
  how a week works, the team, and the endings found so far.
-->
<script lang="ts">
  import { CAST, ENDINGS } from '../content/index.ts';
  import type { CharacterId } from '../content/types.ts';
  import { ENERGY_PER_WEEK, MODES, SCENES_PER_WEEK, WEEKS } from '../logic/run.ts';
  import Avatar from './Avatar.svelte';
  import { focusIf, startHere } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { MODE_TEXT } from './text.ts';

  let { session }: { session: Session } = $props();

  const run = $derived(session.run);
  const ending = $derived(ENDINGS.find((e) => e.id === run?.ending));
  const team = Object.entries(CAST) as [CharacterId, (typeof CAST)[CharacterId]][];
  let confirming = $state(false);
</script>

<section class="intro" aria-labelledby="sim-title">
  <div class="wrap">
    <p class="eyebrow">Atlas, {WEEKS} weeks to launch</p>
    <h2 id="sim-title" tabindex="-1" use:startHere={session.moved}>
      Your first weeks as a manager
    </h2>
    <p class="lead">
      Last month you were one of the engineers on Atlas. Now you lead the team, and the launch is
      {WEEKS} weeks away. Every choice moves trust, delivery, morale and stakeholder confidence, and some
      come back days later.
    </p>
  </div>
</section>

<div class="screen">
  <div class="wrap">
    {#if run && ending}
      <div class="panel resume">
        <p>Your last run ended: <strong>{ending.title}</strong>.</p>
        <button type="button" class="btn" onclick={() => session.continueRun()}>
          See the report
        </button>
      </div>
    {:else if run}
      <div class="panel resume">
        <p>
          You have a run in progress: week {run.week} of {WEEKS}, {MODE_TEXT[run.mode].name}
          mode{#if run.phase === 'friday'}, with the Friday retro waiting{/if}.
        </p>
        <button type="button" class="btn primary" onclick={() => session.continueRun()}>
          Continue week {run.week}
        </button>
      </div>
    {/if}

    <fieldset>
      <legend>Mode</legend>
      <div class="modes">
        {#each MODES as mode (mode)}
          <label class="mode">
            <input
              type="radio"
              name="sim-mode"
              value={mode}
              checked={session.mode === mode}
              onchange={() => (session.mode = mode)}
            />
            <span class="name">{MODE_TEXT[mode].name}</span>
            <span class="muted">{MODE_TEXT[mode].note}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    {#if confirming}
      <div class="panel confirm">
        <p tabindex="-1" use:focusIf={true}>
          Start again from week 1? The run in progress ends here. The endings you've found are kept.
        </p>
        <div class="actions">
          <button type="button" class="btn primary" onclick={() => session.start()}>
            Start a new run
          </button>
          <button type="button" class="btn" onclick={() => (confirming = false)}>
            Keep my run
          </button>
        </div>
      </div>
    {:else}
      <div class="actions">
        <button
          type="button"
          class={['btn', !session.inProgress && 'primary']}
          onclick={() => (session.inProgress ? (confirming = true) : session.start())}
        >
          {run ? 'Start a new run' : 'Start a run'}
        </button>
      </div>
    {/if}

    <section aria-labelledby="sim-how">
      <h3 id="sim-how">How a week works</h3>
      <ol class="steps">
        <li>
          <strong>Monday:</strong> pick a focus for the week. It changes what some actions cost.
        </li>
        <li>
          <strong>Monday to Friday:</strong>
          {SCENES_PER_WEEK} situations with your team, your boss and the client. Actions cost energy,
          and you have {ENERGY_PER_WEEK} a week.
        </li>
        <li>
          <strong>Friday:</strong> the demo, the slow effects of earlier choices, and the retro: the decisions
          that mattered most, and what else you could have done.
        </li>
      </ol>
      <p class="muted">
        After week {WEEKS}, the meters and a few of your choices decide how the run ends. There's no
        score, and no single right answer.
      </p>
    </section>

    <section aria-labelledby="sim-team">
      <h3 id="sim-team">The people</h3>
      <ul class="team">
        {#each team as [id, person] (id)}
          <li>
            <Avatar {id} />
            <span class="person">
              <span class="name">{person.name}</span>
              <span class="muted">{person.role}</span>
            </span>
          </li>
        {/each}
      </ul>
    </section>

    <section aria-labelledby="sim-endings">
      <h3 id="sim-endings">Endings found: {session.save.endings.length} of {ENDINGS.length}</h3>
      <ul class="endings">
        {#each ENDINGS as e (e.id)}
          <li class={[session.save.endings.includes(e.id) && 'found']}>
            {session.save.endings.includes(e.id) ? e.title : 'Not found yet'}
          </li>
        {/each}
      </ul>
    </section>
  </div>
</div>

<style>
  .intro {
    padding: 32px var(--margin) 28px;
    border-bottom: 2px solid var(--sim-line);
  }
  .intro .wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .resume {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    border-color: var(--sim-orange);
  }
  .confirm {
    display: flex;
    flex-direction: column;
    gap: 14px;
    border-color: var(--sim-orange);
    font-weight: 600;
  }
  .modes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
    gap: 12px;
  }
  .mode {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    border: 2px solid var(--sim-line);
    border-radius: 14px;
    background: var(--sim-panel);
    cursor: pointer;
  }
  .mode input {
    position: absolute;
    top: 14px;
    right: 14px;
    width: 22px;
    height: 22px;
    margin: 0;
    accent-color: var(--sim-orange);
  }
  .mode:has(input:checked) {
    border-color: var(--sim-orange);
  }
  .mode:has(input:focus-visible) {
    outline: 3px solid var(--sim-blue);
    outline-offset: 3px;
  }
  .mode input:focus-visible {
    outline: none;
  }
  .name {
    padding-right: 30px;
    font-family: var(--sim-display);
    font-size: var(--step-1);
    font-weight: 700;
  }
  section > h3 {
    margin-bottom: 12px;
  }
  .steps {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0 0 12px;
    padding-left: 1.4em;
    color: var(--sim-text-2);
  }
  .steps strong {
    color: var(--sim-text);
  }
  .team {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .team li {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .person {
    display: flex;
    flex-direction: column;
    font-size: var(--step--1);
  }
  .person .name {
    padding: 0;
    font-family: var(--font-text);
    font-size: var(--step-0);
  }
  .endings {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0;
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
    border: 1px solid var(--sim-orange);
    color: var(--sim-text);
  }
</style>
