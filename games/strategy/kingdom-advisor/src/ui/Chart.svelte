<!--
  A small line chart over the reign: the start, then one point a season, with lines at the turn
  of each year. The figure's caption gives the numbers, and a table for screen readers gives
  every season's value. Each measure has its own marker, so colour isn't the only difference.
-->
<script lang="ts">
  import type { Measure } from '../content/types.ts';
  import { amount, capital, seasonLabel } from '../logic/present.ts';
  import { SEASONS } from '../logic/reign.ts';
  import Icon from './art/Icon.svelte';

  let {
    measure,
    values,
    now,
    start = null,
    toCome = false,
  }: {
    measure: Measure;
    values: readonly number[];
    /** "1,240 now", or "73, steady". */
    now: string;
    /** "1,200 at the start" */
    start?: string | null;
    /** Shade the seasons still to come, while the reign is young. */
    toCome?: boolean;
  } = $props();

  const LOOK: Record<Measure, { label: string; unit: string; cls: string; marker: string }> = {
    gold: { label: 'Gold', unit: 'crowns', cls: 'c-gold', marker: 'circle' },
    food: { label: 'Food', unit: 'months of stores', cls: 'c-food', marker: 'square' },
    military: { label: 'Military', unit: '', cls: 'c-ivory', marker: 'triangle' },
    happiness: { label: 'Happiness', unit: '', cls: 'c-ivory', marker: 'diamond' },
    stability: { label: 'Stability', unit: '', cls: 'c-gold', marker: 'circle' },
  };
  const WORDS = [
    'No',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
  ];

  const look = $derived(LOOK[measure]);
  const W = 300;
  const H = 96;
  const P = 10;
  const step = (W - 2 * P) / SEASONS;
  const x = (i: number) => P + i * step;

  /** The scale: round numbers around the values. */
  const range = $derived.by((): [number, number] => {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    if (measure === 'gold')
      return [Math.floor((lo - 200) / 400) * 400, Math.ceil((hi + 200) / 400) * 400];
    if (measure === 'food') return [0, Math.max(8, hi + 1)];
    return [
      Math.max(0, Math.floor((lo - 10) / 10) * 10),
      Math.min(100, Math.ceil((hi + 10) / 10) * 10),
    ];
  });
  const y = (v: number) => H - P - ((v - range[0]) / (range[1] - range[0])) * (H - 2 * P);
  const points = $derived(values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '));
  const left = $derived(SEASONS - (values.length - 1));
  const restX = $derived(x(values.length - 1) + 14);
  const value = (v: number) => (measure === 'gold' ? amount(v) : String(v));
</script>

<figure class="minichart">
  <figcaption>
    <span class="mc-t"><Icon name={measure} />{look.label}</span><span class="mc-v">
      {now}
    </span>{#if start}<span class="mc-s">{start}</span>{/if}
  </figcaption>
  <div class="cwrap">
    <svg class="chart {look.cls}" viewBox="0 0 {W} {H}" aria-hidden="true">
      {#if toCome && values.length < 7}
        <rect
          x={restX.toFixed(1)}
          y={P - 4}
          width={(W - P - restX).toFixed(1)}
          height={H - P - 4}
          class="rest"
        />
      {/if}
      <path d="M{P} {H - 3}H{W - P}" class="base" />
      {#each [4, 8] as i (i)}<path d="M{x(i).toFixed(1)} {P - 4}V{H - 4}" class="yr" />{/each}
      {#each { length: SEASONS }, i (i)}<circle
          cx={x(i + 1).toFixed(1)}
          cy={H - 3}
          r="1.6"
          class="tick"
        />{/each}
      <polyline {points} class="ln" />
      <g class="mk">
        {#each values as v, i (i)}
          {#if look.marker === 'circle'}
            <circle cx={x(i).toFixed(1)} cy={y(v).toFixed(1)} r="4" />
          {:else if look.marker === 'square'}
            <rect
              x={(x(i) - 3.6).toFixed(1)}
              y={(y(v) - 3.6).toFixed(1)}
              width="7.2"
              height="7.2"
            />
          {:else if look.marker === 'diamond'}
            <path d="M{x(i).toFixed(1)} {(y(v) - 5).toFixed(1)}l5 5-5 5-5-5z" />
          {:else}
            <path d="M{x(i).toFixed(1)} {(y(v) - 5).toFixed(1)}l5 8.5h-10z" />
          {/if}
        {/each}
      </g>
    </svg>
    {#if toCome && values.length < 7}
      <span class="tocome" aria-hidden="true">
        {WORDS[left]}
        {left === 1 ? 'season' : 'seasons'} to come
      </span>
    {/if}
  </div>
  <div class="yrs" aria-hidden="true">
    <span>Year 1</span><span>Year 2</span><span>Year 3</span>
  </div>
  <div class="vh">
    <table>
      <caption>{look.label} over the reign{look.unit ? `, in ${look.unit}` : ''}</caption>
      <thead><tr><th scope="col">Season</th><th scope="col">Value</th></tr></thead>
      <tbody>
        {#each values as v, i (i)}
          <tr>
            <th scope="row">{i === 0 ? 'At the start' : capital(seasonLabel(i - 1))}</th><td>
              {value(v)}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</figure>
