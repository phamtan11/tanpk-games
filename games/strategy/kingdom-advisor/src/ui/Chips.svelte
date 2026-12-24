<!--
  Effects as signs: "+120 gold", "? food", "+6 military in 2 seasons". A list on parchment, or
  loose chips on the dark panels. The sign and the word carry the meaning, not the colour.
-->
<script lang="ts">
  import type { Chip } from '../logic/present.ts';
  import Icon from './art/Icon.svelte';

  let {
    chips,
    id,
    label,
    loose = false,
  }: { chips: readonly Chip[]; id?: string; label?: string; loose?: boolean } = $props();
</script>

{#if loose}
  {#each chips as chip, i (i)}
    <span class="chip {chip.tone}">
      {#if chip.tone === 'unk'}<Icon name="unk" />{/if}{chip.text}{#if chip.when}
        <span class="when-in"><Icon name="later" />{chip.when}</span>{/if}
    </span>
  {/each}
{:else}
  <ul class="chips" {id} aria-label={label}>
    {#each chips as chip, i (i)}
      <li class={chip.tone}>
        <Icon name={chip.tone === 'up' ? 'up' : chip.tone === 'down' ? 'down' : 'unk'} />
        {#if chip.tone === 'unk'}<b>{chip.text}</b>{:else}{chip.text}{/if}
        {#if chip.when}<span class="when"><Icon name="later" />{chip.when}</span>{/if}
      </li>
    {/each}
  </ul>
{/if}
