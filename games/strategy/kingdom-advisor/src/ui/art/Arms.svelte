<!-- A neighbour's arms: Sael's ship on blue, Kerrowan's saltire on gold, Dunmarch's tower on grey. -->
<script lang="ts">
  import type { NeighbourId } from '../../content/types.ts';

  let { of, class: className = 'arms' }: { of: NeighbourId; class?: string } = $props();
  const id = $props.id();
  const shield = 'M2 2h36v18c0 14-18 24-18 24S2 34 2 20z';
  const ground = { sael: '#2F5D8A', kerrowan: '#C08A2E', dunmarch: '#8C8F8A' };
</script>

<svg class={className} viewBox="0 0 40 47" aria-hidden="true">
  <defs><clipPath id="ar-{id}"><path d={shield} /></clipPath></defs>
  <path d={shield} fill={ground[of]} />
  {#if of === 'sael'}
    <g clip-path="url(#ar-{id})">
      <path d="M0 26q5-5 10 0t10 0 10 0 10 0v7q-5-5-10 0t-10 0-10 0-10 0z" fill="#F3EBDD" />
      <path d="M11 17h18l-4 5H15z" fill="#F3EBDD" />
      <path d="M20 7v10" stroke="#F3EBDD" stroke-width="2" />
      <path d="M21 8l6 6h-6z" fill="#F3EBDD" />
    </g>
  {:else if of === 'kerrowan'}
    <g clip-path="url(#ar-{id})" stroke="#7E241D" stroke-width="7">
      <path d="M0 0l40 47M40 0 0 47" />
    </g>
  {:else}
    <g clip-path="url(#ar-{id})" fill="#1E1E1E">
      <path d="M-2 36 20 16l22 20v-9L20 7-2 27z" />
      <path d="M16 30h8v10h-8zM15 28h10v3H15z" />
    </g>
  {/if}
  <path d={shield} fill="none" stroke="#C9A45C" stroke-width="1.5" />
</svg>
