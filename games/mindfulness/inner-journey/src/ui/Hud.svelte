<!-- What's on the screen during the walk: almost nothing. -->
<script lang="ts">
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
</script>

<div class="hud">
  <button type="button" class="quiet" use:focusIf={true} onclick={() => session.toTitle()}>
    {session.t.toTitle}
  </button>
</div>

<style>
  .hud {
    grid-area: 1 / 1;
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;
    padding: 16px;
  }
</style>
