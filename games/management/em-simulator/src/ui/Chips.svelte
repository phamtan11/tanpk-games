<!-- A meter change as chips: "Team trust +10", "Energy −1". -->
<script lang="ts">
  import type { Meters } from '../content/types.ts';
  import { changeChips } from './text.ts';

  let { change, energy = 0 }: { change: Partial<Meters>; energy?: number } = $props();

  const chips = $derived(changeChips(change, energy));
</script>

{#if chips.length > 0}
  <ul class="chips" aria-label="Meter changes">
    {#each chips as chip (chip.label)}
      <li class="chip {chip.tone}">{chip.label}</li>
    {/each}
  </ul>
{:else}
  <p class="muted">No meter moved.</p>
{/if}
