<!-- The walk's menu: the way back first, then what else there is. -->
<script lang="ts">
  import { focusIf } from './focus.ts';
  import Sheet from './Sheet.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  const t = $derived(session.t);
</script>

<Sheet {session} name={t.menu} back={t.toWalk} focus={!session.closed} narrow>
  <div class="list">
    <button
      type="button"
      class="quiet"
      use:focusIf={session.closed === 'journal'}
      onclick={() => session.open('journal')}
    >
      {t.journal.name}
    </button>
    <button
      type="button"
      class="quiet"
      use:focusIf={session.closed === 'settings'}
      onclick={() => session.open('settings')}
    >
      {t.settings.name}
    </button>
    <button type="button" class="quiet" onclick={() => session.toTitle()}>{t.toTitle}</button>
  </div>
</Sheet>

<style>
  .list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
</style>
