<!-- Whether a meditation says how much time is left. It doesn't, unless someone asks for it. -->
<script lang="ts">
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
</script>

<div class="choices">
  <label>
    <input
      type="checkbox"
      checked={session.save.settings.showTime}
      onchange={(event) => session.setShowTime(event.currentTarget.checked)}
    />
    {session.t.sitting.showTime}
  </label>
</div>
