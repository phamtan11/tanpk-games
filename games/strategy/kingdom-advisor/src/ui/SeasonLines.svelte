<!-- What a season did, or what's to come, line by line: the change, then why, then when. -->
<script lang="ts">
  import { capital, type Line } from '../logic/present.ts';
  import Icon from './art/Icon.svelte';

  let { lines, empty }: { lines: readonly Line[]; empty: string } = $props();
</script>

{#if lines.length}
  <ul class="effects">
    {#each lines as line, i (i)}
      <li>
        <span class="chip {line.chip.tone}">{line.chip.text}</span><span class="why">
          {line.why}{#if line.chip.when}<span class="when">
              <Icon name="later" />{capital(line.chip.when)}
            </span>{/if}
        </span>
      </li>
    {/each}
  </ul>
{:else}
  <p class="none">{empty}</p>
{/if}
