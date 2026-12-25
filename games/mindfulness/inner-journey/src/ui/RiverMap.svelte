<!--
  A small drawing of the river, from the shore on the left to the falls on the right. Only what
  the walk has come to is in it. The names are written below it, so the drawing itself is silent.
-->
<script lang="ts">
  import type { AreaId, FragmentId } from '../content/ids.ts';
  import { CHART, chartOf } from '../logic/chart.ts';

  let { visited, fragments }: { visited: readonly AreaId[]; fragments: readonly FragmentId[] } =
    $props();
  const id = $props.id();

  const chart = $derived(chartOf(visited, fragments));
</script>

<svg viewBox="0 0 {CHART.width} {CHART.height}" aria-hidden="true">
  {#if chart.beyond}
    {@const { x, y } = chart.beyond}
    <!-- The river comes from somewhere: it goes off into the mist. -->
    <linearGradient id="mist-{id}" gradientUnits="userSpaceOnUse" x1={x - 2} x2={x + 26}>
      <stop offset="0" stop-color="#4fa3a5" stop-opacity="0.75" />
      <stop offset="1" stop-color="#4fa3a5" stop-opacity="0" />
    </linearGradient>
    <path
      d="M{x - 1} {y}q9 -3 14 0t14 1"
      fill="none"
      stroke="url(#mist-{id})"
      stroke-width="4"
      stroke-linecap="round"
    />
  {/if}
  {#each chart.islands as island (island.id)}
    <g>
      <path class="under" d={island.coast} transform="translate(0 2.6)" />
      <path class="land" d={island.coast} />
      <!-- Where the river goes over an edge, the drawing of it ends. -->
      <clipPath id="{island.id}-{id}"><path d={island.coast} /></clipPath>
      {#if island.river}
        <path class="water" d={island.river} clip-path="url(#{island.id}-{id})" />
      {/if}
      {#if island.path}<path class="path" d={island.path} />{/if}
    </g>
  {/each}
  {#each chart.found as { id: fragment, x, y } (fragment)}
    <circle class="halo" cx={x} cy={y} r="3.4" />
    <circle class="found" cx={x} cy={y} r="1.5" />
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .under {
    fill: #0b1f24;
  }
  .land {
    fill: #7e9b6a;
  }
  .water {
    fill: #4fa3a5;
    stroke: #cfe0da;
    stroke-width: 0.7;
    stroke-linejoin: round;
  }
  .path {
    fill: none;
    stroke: #e9f3f0;
    stroke-width: 0.9;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 0.1 2.4;
    opacity: 0.8;
  }
  .found {
    fill: #f2c46d;
  }
  .halo {
    fill: #f2c46d;
    opacity: 0.32;
  }
</style>
