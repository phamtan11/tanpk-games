<!--
  Vocabulary Challenge: picks the screen, and handles the keyboard (keys 1 to 4 answer, Enter
  goes to the next word). The play page's top bar is the h1, so screens start at h2.
-->
<script lang="ts">
  import HowToPlay from './HowToPlay.svelte';
  import ReviewScreen from './ReviewScreen.svelte';
  import RoundScreen from './RoundScreen.svelte';
  import SummaryScreen from './SummaryScreen.svelte';
  import TitleScreen from './TitleScreen.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  function onKey(event: KeyboardEvent) {
    const round = session.round;
    if (session.screen !== 'round' || session.paused || !round) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (!round.answered && /^[1-9]$/.test(event.key)) {
      const choice = Number(event.key) - 1;
      if (choice < round.question.options.length) {
        event.preventDefault();
        session.pick(choice);
      }
      return;
    }
    // Enter on a button already presses it.
    const target = event.target instanceof Element ? event.target : null;
    if (round.answered && event.key === 'Enter' && !target?.closest('button, a, input')) {
      event.preventDefault();
      session.next();
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="vocab" class:motion={!session.settings.reducedMotion} data-vocab={session.screen}>
  {#if session.screen === 'round' && session.round}
    <RoundScreen {session} round={session.round} />
  {:else if session.screen === 'summary' && session.finished}
    <SummaryScreen {session} finished={session.finished} />
  {:else if session.screen === 'how'}
    <HowToPlay {session} />
  {:else if session.screen === 'review'}
    <ReviewScreen {session} />
  {:else}
    <TitleScreen {session} />
  {/if}
  <p class="visually-hidden" aria-live="polite">{session.announcement}</p>
</div>
