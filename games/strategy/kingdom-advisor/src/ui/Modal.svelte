<!--
  A modal page (<dialog>): it opens as it appears, Escape closes it, and focus goes back to
  where it was. Its heading takes focus, so screen readers start there.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    class: className,
    labelledby,
    onclose,
    children,
  }: { class: string; labelledby: string; onclose: () => void; children: Snippet } = $props();

  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    const from = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    document.getElementById(labelledby)?.focus();
    return () => {
      const inside = dialog?.contains(document.activeElement) ?? false;
      if (dialog?.open) dialog.close();
      // Back to what opened it, unless the next screen has taken focus already.
      if (from?.isConnected && (inside || document.activeElement === document.body)) from.focus();
    };
  });
</script>

<dialog
  class={className}
  aria-labelledby={labelledby}
  bind:this={dialog}
  {onclose}
  oncancel={(e) => {
    e.preventDefault();
    onclose();
  }}
>
  {@render children()}
</dialog>
