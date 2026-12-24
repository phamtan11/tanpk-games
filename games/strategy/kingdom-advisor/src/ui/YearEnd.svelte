<!--
  The end of a year (screen specifications, "End of a year"): a page over the Chronicle with
  the year's decrees, whose advice held up, and the year's principle.
-->
<script lang="ts">
  import { advisor, heldUp, principleName, yearLines } from '../logic/present.ts';
  import type { ReignState } from '../logic/reign.ts';
  import { yearOf } from '../logic/season.ts';
  import { heldOf, yearSummary } from '../logic/summary.ts';
  import Icon from './art/Icon.svelte';
  import Modal from './Modal.svelte';
  import type { Session } from './session.svelte.ts';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  const year = $derived(yearOf(reign.season));
  const lines = $derived(yearLines(reign, year));
  const summary = $derived(yearSummary(reign, year));
  const held = $derived(heldUp(summary.decisions));
</script>

<Modal class="yearend" labelledby="ye-{id}" onclose={() => session.closeDialog()}>
  <div class="yein">
    <h2 id="ye-{id}" tabindex="-1">The end of year {year}</h2>
    <ol class="yeseasons">
      {#each lines as l (l.season)}
        <li><b>{l.season}.</b> {l.text}</li>
      {/each}
    </ol>
    <h3>Whose advice held up</h3>
    {#if held.length}
      <ul class="yeheld">
        {#each held as h (h.who)}
          <li class={h.verdict}>
            <Icon name={h.verdict} /><span>
              <b>{advisor(h.who).name}</b>
              {h.tally.right} of {heldOf(h.tally)}
            </span>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="yeprin">No advice was judged this year.</p>
    {/if}
    {#if summary.principle}
      <h3>The year's principle</h3>
      <p class="yeprin">“{principleName(summary.principle)}.” {summary.lesson}</p>
    {/if}
    <div class="yebtns">
      <button type="button" class="primary" onclick={() => session.nextYear()}>
        Begin year {year + 1}
      </button>
      <button type="button" class="secondary" onclick={() => session.closeDialog()}>Close</button>
    </div>
  </div>
</Modal>
