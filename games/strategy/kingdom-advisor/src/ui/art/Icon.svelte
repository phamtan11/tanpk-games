<!-- A line icon from icons.ts. Decorative: the words beside it say the same. -->
<script lang="ts">
  import { ICONS, type IconName } from './icons.ts';

  let { name, class: className = '' }: { name: IconName; class?: string } = $props();
  const icon = $derived(ICONS[name]);
</script>

<svg class={className} viewBox="0 0 24 24" fill="none" stroke-width={icon[0]} aria-hidden="true">
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own art, never player text -->
  {@html icon[1]}
</svg>
