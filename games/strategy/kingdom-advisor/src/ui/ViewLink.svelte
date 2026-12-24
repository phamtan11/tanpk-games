<!-- A link to another screen of the kingdom. Moving between screens keeps the URL, so it's a button. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Session, View } from './session.svelte.ts';

  let {
    session,
    to,
    class: className = 'vlink',
    children,
  }: { session: Session; to: View; class?: string; children: Snippet } = $props();
</script>

<button type="button" class={className} onclick={() => session.go(to)}>{@render children()}</button>
