<!-- A pack's or a round's stars, out of three, with the number in words. -->
<script lang="ts">
  let { count, large = false }: { count: number; large?: boolean } = $props();

  const stars = [0, 1, 2];
</script>

<span class="stars" class:large role="img" aria-label="{count} of 3 stars">
  {#each stars as star (star)}
    <svg class:on={star < count} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
    </svg>
  {/each}
</span>

<style>
  .stars {
    display: inline-flex;
    gap: 2px;
  }
  svg {
    width: 20px;
    height: 20px;
    fill: var(--vc-white);
    stroke: var(--ink);
    stroke-width: 2;
    stroke-linejoin: round;
  }
  .large svg {
    width: 40px;
    height: 40px;
  }
  .on {
    fill: var(--yellow);
  }
</style>
