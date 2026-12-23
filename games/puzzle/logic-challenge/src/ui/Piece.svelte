<!--
  One piece, drawn in currentColor. It's a picture only: the cell or button it's on says it in
  words (describe() in src/logic/pieces.ts).
-->
<script lang="ts">
  import type { Piece } from '../logic/pieces.ts';
  import { draw } from './draw.ts';

  let { piece }: { piece: Piece } = $props();

  const shapes = $derived(draw(piece));
</script>

<svg class="piece" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
  {#each shapes as shape, i (i)}
    <path class="outline" class:full={piece.fill === 2} d={shape.outline} />
    {#if piece.fill === 1}
      <path class="half" d={shape.half} />
    {/if}
  {/each}
</svg>

<style>
  .piece {
    display: block;
    width: 100%;
    height: 100%;
  }
  .outline {
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linejoin: round;
  }
  .outline.full,
  .half {
    fill: currentColor;
  }
</style>
