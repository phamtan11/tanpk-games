<!-- The crown's wax seal: large on the decree, small in lists of sealed decrees. -->
<script lang="ts">
  let { small = false }: { small?: boolean } = $props();
</script>

{#if small}
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#8E2A22" /><circle cx="12" cy="12" r="7" fill="#7A2019" />
    <path
      d="M8 15h8M8.5 14l-.7-5 2.4 1.7L12 7.5l1.8 3.2 2.4-1.7-.7 5z"
      fill="none"
      stroke="#3E0D09"
      stroke-width="1.3"
    />
  </svg>
{:else}
  <svg viewBox="0 0 72 72" aria-hidden="true">
    <path
      d="M36 2c5 0 7 3 11 4s8 0 11 3 2 7 5 10 5 6 5 11-3 7-3 11 2 8-1 12-7 3-10 6-5 6-10 7-7-1-11 0-8 4-12 2-4-6-8-8-8-2-10-6 0-8-2-12-5-6-4-11 4-7 4-11-2-8 2-11 8-1 11-4 5-7 10-8 7 1 9 1z"
      fill="#8E2A22"
    />
    <circle cx="36" cy="36" r="22" fill="#7A2019" />
    <path
      d="M24 44h24M25 41l-2-13 7 5 6-9 6 9 7-5-2 13z"
      fill="none"
      stroke="#5C140F"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <path
      class="gloss"
      d="M16 22c4-8 12-12 20-12"
      fill="none"
      stroke="#E9998C"
      stroke-opacity=".55"
      stroke-width="4"
      stroke-linecap="round"
    />
  </svg>
{/if}
