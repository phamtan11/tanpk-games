<!-- Mastery as five dots (docs/first-games-concept.md, "Spaced repetition"), with the number in words. -->
<script lang="ts">
  import { TOP_BOX } from '../logic/scheduler.ts';

  let { filled }: { filled: number } = $props();

  const dots = Array.from({ length: TOP_BOX }, (_, i) => i);
</script>

<span class="dots" role="img" aria-label="Mastery {filled} of {TOP_BOX}">
  {#each dots as dot (dot)}
    <span class="dot" class:on={dot < filled}></span>
  {/each}
</span>

<style>
  .dots {
    display: inline-flex;
    gap: 4px;
  }
  .dot {
    width: 11px;
    height: 11px;
    border: 2px solid var(--ink);
    border-radius: 50%;
    background: var(--vc-white);
  }
  .on {
    background: var(--ink);
  }
</style>
