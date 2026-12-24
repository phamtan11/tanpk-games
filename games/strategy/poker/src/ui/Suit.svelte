<!-- A suit, drawn: spades and clubs navy, hearts and diamonds red, each its own shape. -->
<script lang="ts">
  import type { Suit } from '../logic/cards.ts';

  let { suit }: { suit: Suit } = $props();

  const PATHS: Record<Suit, string> = {
    hearts:
      'M12 21.5C12 21.5 2 15 2 8.6 2 5.5 4.4 3 7.4 3c1.9 0 3.6 1 4.6 2.6C13 4 14.7 3 16.6 3 19.6 3 22 5.5 22 8.6 22 15 12 21.5 12 21.5z',
    diamonds: 'M12 1.5 20.5 12 12 22.5 3.5 12z',
    spades:
      'M12 1.5S2.5 8.6 2.5 14a4.6 4.6 0 0 0 8 3.1L9 22.5h6l-1.5-5.4A4.6 4.6 0 0 0 21.5 14C21.5 8.6 12 1.5 12 1.5z',
    clubs:
      'M12 1.8a4.6 4.6 0 0 0-3.9 7A4.6 4.6 0 1 0 10.6 17L9 22.5h6L13.4 17a4.6 4.6 0 1 0 2.5-8.2A4.6 4.6 0 0 0 12 1.8z',
  };
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path d={PATHS[suit]} fill="currentColor" />
</svg>
