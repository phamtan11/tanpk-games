<!--
  A situation: the scene card (who, where, what's at stake), then the choices with their costs.
  After a choice, the consequence: what happened next and the meter changes, with the coach's
  note in Mentor mode. The run has already moved on by then (and been saved), so the scene
  shown is the decision's.
-->
<script lang="ts">
  import { CAST, FOCUSES, PRINCIPLES } from '../content/index.ts';
  import {
    currentScene,
    options,
    sceneById,
    stepOf,
    type Option,
    type RunState,
  } from '../logic/run.ts';
  import { choiceOf } from '../logic/report.ts';
  import Avatar from './Avatar.svelte';
  import Chips from './Chips.svelte';
  import { focusIf, startHere } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { energyText } from './text.ts';

  let { session, run }: { session: Session; run: RunState } = $props();

  const decision = $derived(session.shown);
  const scene = $derived(decision ? sceneById(decision.sceneId) : currentScene(run));
  const stepIndex = $derived(decision ? decision.step : run.step);
  const step = $derived(scene ? stepOf(scene, stepIndex) : undefined);
  const choices = $derived(decision ? [] : options(run));
  const choice = $derived(decision ? choiceOf(decision) : undefined);
  const principle = $derived(choice ? PRINCIPLES[choice.principle] : undefined);
  const focus = $derived(FOCUSES.find((f) => f.id === run.focus));
  const nextLabel = $derived(
    run.phase === 'friday'
      ? 'On to Friday'
      : run.step === 1 && run.plan[run.index] === decision?.sceneId
        ? 'Next decision'
        : 'Next situation',
  );

  /** How the Monday focus changed a choice's cost: a hint in Mentor mode. */
  function focusHint(option: Option): string | undefined {
    const base = option.choice.variants?.[option.variant]?.cost ?? option.choice.cost;
    const change = option.cost - base;
    if (change === 0 || !focus) return undefined;
    return `Costs ${Math.abs(change)} ${change < 0 ? 'less' : 'more'} this week: ${focus.label}`;
  }
</script>

{#if scene && step}
  <div class="screen">
    {#key `${scene.id}/${stepIndex}`}
      <div class="wrap">
        <article class="card" aria-labelledby="sim-scene">
          <p class="where">{scene.time} · {scene.place}</p>
          <h2 id="sim-scene" tabindex="-1" use:startHere={session.moved && !decision}>
            {scene.title}
          </h2>
          <ul class="cast" aria-label="Who's involved">
            {#each scene.cast as id (id)}
              <li>
                <Avatar {id} />
                <span class="person">
                  <span class="name">{CAST[id].name}</span>
                  <span class="role">{CAST[id].role}</span>
                </span>
              </li>
            {/each}
          </ul>
          <p class="setup">{scene.setup}</p>
          {#if stepIndex === 1}
            <p class="setup then">{step.setup}</p>
          {/if}
        </article>

        {#if decision && choice}
          <section class="panel consequence" aria-labelledby="sim-result" data-consequence>
            <p class="picked">You chose: {choice.label}</p>
            <h3 id="sim-result" tabindex="-1" use:focusIf={true}>What happened</h3>
            <p class="outcome">{decision.outcome}</p>
            <Chips change={decision.change} energy={decision.cost} />
            {#if session.mentor && principle}
              <div class="note">
                <p><strong>Coach's note.</strong> {choice.note}</p>
                <p><strong>{principle.title}:</strong> {principle.summary}</p>
              </div>
            {:else}
              <p class="note">The coach's note waits for the Friday retro.</p>
            {/if}
            <div class="actions">
              <button type="button" class="btn primary" onclick={() => session.next()}>
                {nextLabel}
              </button>
            </div>
          </section>
        {:else}
          <section class="ask" aria-labelledby="sim-ask">
            <h3 id="sim-ask">What do you do?</h3>
            <ol class="choices">
              {#each choices as option, i (option.choice.id)}
                {@const hint = session.mentor ? focusHint(option) : undefined}
                <li>
                  <button
                    type="button"
                    class="choice"
                    disabled={!option.affordable}
                    onclick={() => session.choose(option.choice.id)}
                  >
                    <span class="key" aria-hidden="true">{i + 1}</span>
                    <span class="text">
                      <span class="label">{option.choice.label}</span>
                      {#if !option.affordable}
                        <span class="why">Not enough energy left this week</span>
                      {:else if hint}
                        <span class="why">{hint}</span>
                      {/if}
                    </span>
                    <span class="cost">{energyText(option.cost)}</span>
                  </button>
                </li>
              {/each}
            </ol>
          </section>
        {/if}
      </div>
    {/key}
  </div>
{/if}

<style>
  /* The scene card is paper on graphite: graphite text on #F2F3F5. */
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 20px;
    border-radius: 18px;
    background: var(--sim-card);
    color: var(--sim-card-text);
  }
  .where {
    color: var(--sim-card-muted);
    font-size: var(--step--1);
    font-weight: 600;
  }
  .card h2 {
    font-size: var(--step-3);
  }
  .cast {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 20px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .cast li {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .person {
    display: flex;
    flex-direction: column;
    line-height: 1.3;
  }
  .name {
    font-weight: 700;
  }
  .role {
    color: var(--sim-card-muted);
    font-size: var(--step--1);
  }
  .setup {
    font-size: var(--step-1);
    line-height: 1.5;
  }
  .then {
    padding-top: 12px;
    border-top: 1px solid #d3d6dd;
    font-weight: 600;
  }
  .ask {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .choice {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 64px;
    padding: 12px 14px;
    border: 2px solid var(--sim-line);
    border-radius: 14px;
    background: var(--sim-panel);
    color: var(--sim-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .choice:hover:enabled {
    border-color: var(--sim-orange);
  }
  .choice:disabled {
    border-style: dashed;
    background: transparent;
    color: var(--sim-muted);
    cursor: not-allowed;
  }
  .key {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border: 1px solid var(--sim-line);
    border-radius: 8px;
    color: var(--sim-muted);
    font-size: var(--step--1);
    font-weight: 700;
  }
  .text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
  }
  .label {
    font-weight: 600;
    line-height: 1.35;
  }
  .why {
    color: var(--sim-orange-soft);
    font-size: var(--step--1);
    font-weight: 600;
  }
  .choice:disabled .why {
    color: var(--sim-muted);
  }
  .cost {
    flex: none;
    padding: 4px 8px;
    border-radius: 8px;
    background: var(--sim-bg);
    color: var(--sim-orange-soft);
    font-size: var(--step--1);
    font-weight: 700;
  }
  .choice:disabled .cost {
    color: var(--sim-muted);
  }
  .consequence {
    display: flex;
    flex-direction: column;
    gap: 12px;
    border-color: var(--sim-orange);
  }
  .picked {
    color: var(--sim-orange-soft);
    font-size: var(--step--1);
    font-weight: 700;
  }
  .outcome {
    font-size: var(--step-1);
    line-height: 1.5;
  }
</style>
