<!--
  An advisor's portrait: a head-and-shoulders silhouette lit from the upper left, standing in
  for paintings A02 to A07 until they arrive.
-->
<script lang="ts">
  import type { AdvisorId } from '../../content/types.ts';

  let { who }: { who: AdvisorId } = $props();
  const id = $props.id();
  const KIND = {
    tomas: 'broad',
    odran: 'specs',
    wren: 'hood',
    ilse: 'veil',
    brenna: 'mail',
    ancel: 'wimple',
  } as const;
  const kind = $derived(KIND[who]);
  const broad = $derived(kind === 'broad' || kind === 'mail');
</script>

<svg viewBox="0 0 160 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <radialGradient id="pg-{id}" cx=".3" cy=".25" r=".9">
      <stop offset="0" stop-color="#5B3B26" /><stop offset=".55" stop-color="#2E2016" /><stop
        offset="1"
        stop-color="#140E0A"
      />
    </radialGradient>
  </defs>
  <rect width="160" height="200" fill="url(#pg-{id})" />
  <path
    d={broad
      ? 'M0 200C4 150 40 128 80 128S156 150 160 200Z'
      : 'M14 200C18 156 48 134 80 134S142 156 146 200Z'}
    fill="#1A120C"
  />
  <rect x="68" y="104" width="24" height="30" fill="#1A120C" />
  {#if kind !== 'hood'}<ellipse cx="80" cy="80" rx="27" ry="34" fill="#1E150E" />{/if}
  {#if kind === 'hood'}
    <path
      d="M38 140C34 80 52 38 80 36s46 44 42 104C110 120 96 112 80 112S50 120 38 140Z"
      fill="#0F0A07"
    />
  {:else if kind === 'veil'}
    <path
      d="M44 150C38 90 50 40 80 38s42 52 36 112C108 126 96 118 80 118S54 126 44 150Z"
      fill="#14202E"
      opacity=".9"
    />
  {:else if kind === 'wimple'}
    <path
      d="M50 66c4-22 18-32 30-32s26 10 30 32"
      fill="none"
      stroke="#E9DFC8"
      stroke-opacity=".35"
      stroke-width="6"
    />
    <path d="M52 104c8 14 48 14 56 0v30H52z" fill="#2A221A" />
  {:else if kind === 'specs'}
    <g fill="none" stroke="#C9A45C" stroke-opacity=".7" stroke-width="2.2">
      <circle cx="69" cy="80" r="7" /><circle cx="91" cy="80" r="7" /><path d="M76 80h8" />
    </g>
  {:else if kind === 'mail'}
    <path
      d="M30 168C44 150 62 144 80 144s36 6 50 24"
      fill="none"
      stroke="#5E6A63"
      stroke-width="10"
      stroke-dasharray="3 3"
      opacity=".7"
    />
  {:else}
    <path d="M62 116c6 8 30 8 36 0" fill="none" stroke="#3A2819" stroke-width="10" />
  {/if}
  <path
    d="M55 70a27 34 0 0 1 30-23"
    fill="none"
    stroke="#E8B865"
    stroke-opacity=".45"
    stroke-width="3"
    stroke-linecap="round"
  />
  <path
    d="M12 196C18 160 42 140 66 136"
    fill="none"
    stroke="#E8B865"
    stroke-opacity=".25"
    stroke-width="3"
  />
</svg>
