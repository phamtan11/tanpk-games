<!--
  A fragment in the player's hands: what it is, and one line. The thing itself turns in the scene
  beside the words.
-->
<script lang="ts">
  import type { FragmentId } from '../content/ids.ts';
  import { focusIf } from './focus.ts';
  import Panel from './Panel.svelte';
  import type { Session } from './session.svelte.ts';

  let { session, id }: { session: Session; id: FragmentId } = $props();
  const uid = $props.id();

  const t = $derived(session.t);
  const fragment = $derived(t.fragments[id]);

  /** The key that picked it up may still be down, and mustn't put it away at once. */
  const onkeydown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const keeps = event.code === 'KeyE' || event.code === 'Enter';
    if (event.repeat && keeps) event.preventDefault();
    else if (event.code === 'KeyE') session.keep();
  };
</script>

<Panel {session} label="name-{uid}" {onkeydown}>
  <h2 id="name-{uid}">{fragment.name}</h2>
  <p id="line-{uid}">{fragment.line}</p>
  <button
    type="button"
    class="go"
    aria-describedby="name-{uid} line-{uid}"
    use:focusIf={true}
    onclick={() => session.keep()}
  >
    {t.keep}
  </button>
</Panel>
