<!--
  One decision in the retro or the report: what you chose and what it did, the odds when luck
  played a part, the coach's note and its principle, and what the other choices would have
  done at that moment. In the report it can be replayed ("what if").
-->
<script lang="ts">
  import { PRINCIPLES } from '../content/index.ts';
  import { choiceOf, type KeyMoment } from '../logic/report.ts';
  import { sceneById } from '../logic/run.ts';
  import Chips from './Chips.svelte';
  import { DAYS, dayOf, energyText, percent } from './text.ts';

  let {
    moment,
    open = false,
    replay,
  }: { moment: KeyMoment; open?: boolean; replay?: (index: number) => void } = $props();

  const decision = $derived(moment.decision);
  const scene = $derived(sceneById(decision.sceneId));
  const choice = $derived(choiceOf(decision));
  const principle = $derived(PRINCIPLES[choice.principle]);
  const id = $derived(`sim-moment-${moment.index}`);
</script>

<article class="panel moment" aria-labelledby={id} data-moment={decision.sceneId}>
  <p class="eyebrow">Week {decision.week}, {DAYS[dayOf(scene.time)]} · {scene.title}</p>
  <h4 {id}>You chose: {choice.label}</h4>
  <p>{decision.outcome}</p>
  <Chips change={decision.change} energy={decision.cost} />
  {#if moment.chance !== undefined}
    <p class="luck">Luck played a part: this outcome had a {percent(moment.chance)} chance.</p>
  {/if}
  <div class="note">
    <p><strong>Coach's note.</strong> {choice.note}</p>
    <p><strong>{principle.title}:</strong> {principle.summary}</p>
  </div>
  <details {open}>
    <summary>What the other choices would have done</summary>
    <ul class="others">
      {#each moment.alternatives as other (other.choiceId)}
        <li>
          <p class="other">
            <span class="label">{other.label}</span>
            <span class="cost">{energyText(other.cost)}</span>
          </p>
          <p>{other.outcome}</p>
          <Chips change={other.change} />
          {#if other.chance !== undefined}
            <p class="luck">Luck played a part: a {percent(other.chance)} chance of this.</p>
          {/if}
        </li>
      {/each}
    </ul>
    <p class="lesson"><strong>The lesson here.</strong> {scene.note}</p>
  </details>
  {#if replay}
    <div class="actions">
      <button type="button" class="btn" onclick={() => replay(moment.index)}>
        Replay from here<span class="visually-hidden">: {scene.title}</span>
      </button>
    </div>
  {/if}
</article>

<style>
  .moment {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .luck {
    color: var(--sim-amber);
    font-weight: 600;
  }
  details {
    border-top: 1px solid var(--sim-line);
    padding-top: 12px;
  }
  summary {
    display: flex;
    align-items: center;
    min-height: 44px;
    font-weight: 700;
    cursor: pointer;
  }
  .others {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin: 8px 0 16px;
    padding: 0;
    list-style: none;
  }
  .others li {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-left: 14px;
    border-left: 3px solid var(--sim-line);
    color: var(--sim-text-2);
  }
  .other {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
    color: var(--sim-text);
    font-weight: 600;
  }
  .cost {
    color: var(--sim-orange-soft);
    font-size: var(--step--1);
    font-weight: 700;
  }
  .lesson {
    color: var(--sim-text-2);
  }
  .lesson strong {
    color: var(--sim-text);
  }
</style>
