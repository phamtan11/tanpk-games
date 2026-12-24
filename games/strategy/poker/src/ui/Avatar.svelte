<!--
  An opponent's avatar: one of the portal's four shapes, in its category's ink, with the initial.
  Decorative: the seat says the name.
-->
<script lang="ts">
  import type { Opponent } from '../logic/players.ts';

  let { opponent, faded = false }: { opponent: Opponent; faded?: boolean } = $props();

  const INKS = {
    circle: ['var(--pink)', 'var(--ink)'],
    hexagon: ['var(--orange)', 'var(--ink)'],
    square: ['var(--blue)', 'var(--white)'],
    triangle: ['var(--green)', 'var(--ink)'],
  } as const;
  const [fill, text] = $derived(INKS[opponent.shape]);
</script>

<svg class={['avatar', { faded }]} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
  {#if opponent.shape === 'circle'}
    <circle cx="16" cy="16" r="15" {fill} />
  {:else if opponent.shape === 'hexagon'}
    <polygon points="8.5,2 23.5,2 31,16 23.5,30 8.5,30 1,16" {fill} />
  {:else if opponent.shape === 'square'}
    <rect x="2" y="2" width="28" height="28" rx="4" {fill} />
  {:else}
    <polygon points="16,1 31,30 1,30" {fill} />
  {/if}
  <text x="16" y={opponent.shape === 'triangle' ? 25 : 21.5} text-anchor="middle" fill={text}>
    {opponent.name.charAt(0)}
  </text>
</svg>

<style>
  .avatar {
    flex: none;
    width: 32px;
    height: 32px;
  }
  text {
    font-family: var(--font-text);
    font-size: 14px;
    font-weight: 700;
  }
  .faded {
    opacity: 0.45;
  }
  @media (forced-colors: active) {
    .avatar :is(circle, polygon, rect) {
      fill: Canvas;
      stroke: CanvasText;
      stroke-width: 2;
    }
    text {
      fill: CanvasText;
    }
  }
</style>
