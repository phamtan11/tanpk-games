<!-- Halvorne's arms: a crown over an emerald shield with three gold bars. -->
<script lang="ts">
  let { class: className = 'emblem' }: { class?: string } = $props();
  const id = $props.id();
  const shield = 'M5 15h38v17c0 13-19 22-19 22S5 45 5 32z';
</script>

<svg class={className} viewBox="0 0 48 56" aria-hidden="true">
  <defs><clipPath id="em-{id}"><path d={shield} /></clipPath></defs>
  <path d="M11 11 9 3l7 5 8-7 8 7 7-5-2 8z" fill="#E8CF8E" />
  <path d={shield} fill="#12503C" />
  <g clip-path="url(#em-{id})" fill="#E8CF8E">
    <rect x="0" y="21" width="48" height="4" /><rect x="0" y="29" width="48" height="4" /><rect
      x="0"
      y="37"
      width="48"
      height="4"
    />
  </g>
  <path d={shield} fill="none" stroke="#E8CF8E" stroke-width="1.5" />
</svg>
