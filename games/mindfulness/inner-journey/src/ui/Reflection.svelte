<!--
  One question after a meditation, whether it went on to its end or not. An answer is only saved
  when the player says so, and going on without one is just as good.
-->
<script lang="ts">
  import { MAX_TEXT, tidy } from '../logic/journal.ts';
  import type { MeditationKind } from '../logic/meditation.ts';
  import { focusIf } from './focus.ts';
  import Panel from './Panel.svelte';
  import type { Session } from './session.svelte.ts';

  let { session, kind }: { session: Session; kind: MeditationKind } = $props();
  const id = $props.id();

  const t = $derived(session.t);
  const empty = $derived(!tidy(session.answer));
</script>

<Panel {session} label="ask-{id}" left={session.indoors}>
  <p>{t.reflection.after[kind]}</p>
  <h2 id="ask-{id}" tabindex="-1" use:focusIf={true}>{t.reflection.questions[kind]}</h2>
  {#if session.full}
    <p class="note">{t.reflection.full}</p>
    <button type="button" class="go" onclick={() => session.goOn()}>{t.reflection.goOn}</button>
  {:else}
    <div class="write">
      <textarea
        rows="4"
        maxlength={MAX_TEXT}
        aria-labelledby="ask-{id}"
        aria-describedby="note-{id}"
        bind:value={session.answer}></textarea>
      <p id="note-{id}" class="note">{t.reflection.note}</p>
    </div>
    <div class="ways">
      <button type="button" class="go" disabled={empty} onclick={() => session.keepAnswer()}>
        {t.reflection.save}
      </button>
      <button type="button" class="quiet" onclick={() => session.goOn()}>
        {t.reflection.without}
      </button>
    </div>
  {/if}
</Panel>
