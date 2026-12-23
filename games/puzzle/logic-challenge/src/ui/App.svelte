<!--
  Logic Challenge: picks the screen, and handles the keyboard (keys 1 to 4 pick a piece, H shows
  the hint, Enter goes to the next grid). The play page's top bar is the h1, so screens start at h2.
-->
<script lang="ts">
  import GridScreen from './GridScreen.svelte';
  import HowToPlay from './HowToPlay.svelte';
  import ResultScreen from './ResultScreen.svelte';
  import TitleScreen from './TitleScreen.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  function onKey(event: KeyboardEvent) {
    if (session.screen !== 'grid' || !session.grid) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select')) return;
    if (!session.picked && /^[1-4]$/.test(event.key)) {
      event.preventDefault();
      session.pick(Number(event.key) - 1);
      return;
    }
    if (!session.picked && (event.key === 'h' || event.key === 'H')) {
      event.preventDefault();
      session.useHint();
      return;
    }
    // Enter on a button already presses it.
    if (session.picked && event.key === 'Enter' && !target?.closest('button, a')) {
      event.preventDefault();
      session.next();
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="logic" class:motion={!session.settings.reducedMotion} data-logic={session.screen}>
  {#if session.screen === 'grid' && session.grid}
    <GridScreen {session} grid={session.grid} />
  {:else if session.screen === 'result' && session.finished}
    <ResultScreen {session} finished={session.finished} />
  {:else if session.screen === 'how'}
    <HowToPlay {session} />
  {:else}
    <TitleScreen {session} />
  {/if}
  <p class="visually-hidden" aria-live="polite">{session.announcement}</p>
</div>
