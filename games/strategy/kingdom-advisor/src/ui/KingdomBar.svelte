<!--
  The kingdom bar (design system, "Kingdom bar"): the emblem, the season, the five measures with
  their last change, and stability with its meter. On phones, military and happiness fold under
  "More".
-->
<script lang="ts">
  import type { Measure } from '../content/types.ts';
  import { stabilityWord } from '../logic/kingdom.ts';
  import { amount, fmt, seasonLabel } from '../logic/present.ts';
  import type { ReignState } from '../logic/reign.ts';
  import Emblem from './art/Emblem.svelte';
  import Icon from './art/Icon.svelte';
  import type { Session } from './session.svelte.ts';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();
  let open = $state(false);

  const m = $derived(reign.kingdom.measures);
  const word = $derived(stabilityWord(m.stability));
  const ITEMS: {
    id: Exclude<Measure, 'stability'>;
    label: string;
    unit?: string;
    more?: boolean;
  }[] = [
    { id: 'gold', label: 'Gold', unit: 'crowns' },
    { id: 'food', label: 'Food', unit: 'months' },
    { id: 'military', label: 'Military', more: true },
    { id: 'happiness', label: 'Happiness', more: true },
  ];
  const unitFor = (item: (typeof ITEMS)[number]) =>
    item.id === 'food' && m.food === 1 ? 'month' : item.unit;
</script>

{#snippet change(measure: Measure)}
  {@const v = session.changes[measure] ?? 0}
  {#if v}
    <span class="chg {v > 0 ? 'up' : 'down'}">
      <span aria-hidden="true">{v > 0 ? '▲' : '▼'}</span><span class="vh">
        {v > 0 ? 'up' : 'down'}
      </span>
      {fmt(v)}
    </span>
  {/if}
{/snippet}

<section class="kbar" aria-label="The kingdom">
  <div class="realm-id">
    <Emblem />
    <div>
      <span class="name">Halvorne</span>
      <span class="season"><Icon name="leaf" />{seasonLabel(reign.season)}</span>
    </div>
  </div>
  <div class="mwrap">
    <dl class="measures" class:open id="measures-{id}">
      {#each ITEMS as item (item.id)}
        <div class="m" class:mx={item.more}>
          <Icon name={item.id} />
          <dt>{item.label}</dt>
          <dd>
            <span>{amount(m[item.id])}</span>{#if unitFor(item)}<span class="unit">
                {unitFor(item)}
              </span>{/if}
            {@render change(item.id)}
          </dd>
        </div>
      {/each}
      <div class="m stab">
        <Icon name="stability" />
        <dt>Stability</dt>
        <dd>
          <span>{m.stability}</span> <span class="word">{word}</span>{@render change('stability')}
        </dd>
        <dd>
          <span
            class="meter"
            role="meter"
            aria-label="Stability"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={m.stability}
            aria-valuetext="{m.stability}, {word}"
          >
            <i style:width="{m.stability}%"></i><b class="t15"></b><b class="t40"></b><b class="t65"
            ></b>
          </span>
        </dd>
      </div>
    </dl>
    <button
      type="button"
      class="more"
      aria-expanded={open}
      aria-controls="measures-{id}"
      onclick={() => (open = !open)}
    >
      {open ? 'Less' : 'More'}
    </button>
  </div>
</section>
