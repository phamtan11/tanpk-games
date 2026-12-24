<!--
  Poker: picks the screen, and handles the keyboard (docs/poker-concept.md, Accessibility notes).
  At the table, F folds, C checks or calls, R opens the raise panel and A goes all in. In the
  panel, the arrow keys move the amount by one big blind, 1 to 5 pick a quick size, Enter
  confirms and Escape goes back. After a hand, Enter deals the next one. The play page's top bar
  is the h1, so screens start at h2.
-->
<script lang="ts">
  import { quickSizes } from '../logic/explain.ts';
  import HowToPlay from './HowToPlay.svelte';
  import SessionOver from './SessionOver.svelte';
  import StatsScreen from './StatsScreen.svelte';
  import TableScreen from './TableScreen.svelte';
  import TitleScreen from './TitleScreen.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  function onKey(event: KeyboardEvent) {
    if (session.screen !== 'table') return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    const onControl = !!target?.closest('button, a, summary');
    const key = event.key;

    if (session.raising) {
      const legal = session.legal;
      if (!legal) return;
      const step = session.hand?.blinds.big ?? 20;
      const moves: Record<string, number> = {
        ArrowLeft: -step,
        ArrowDown: -step,
        ArrowRight: step,
        ArrowUp: step,
        PageDown: -5 * step,
        PageUp: 5 * step,
      };
      if (key in moves) {
        event.preventDefault();
        session.setAmount(session.amount + moves[key]!);
      } else if (/^[1-5]$/.test(key) && !event.repeat) {
        const size = quickSizes(session.hand!, legal)[Number(key) - 1];
        if (size) {
          event.preventDefault();
          session.setAmount(size.to);
        }
      } else if (key === 'Escape') {
        event.preventDefault();
        session.closeRaise();
      } else if (key === 'Enter' && !onControl) {
        event.preventDefault();
        session.confirmRaise();
      }
      return;
    }

    if (event.repeat || target?.closest('input, textarea, select')) return;
    if (session.summary && !session.playing) {
      if (key === 'Enter' && !onControl) {
        event.preventDefault();
        if (session.broke) session.buyIn();
        else session.nextHand();
      }
      return;
    }
    if (!session.legal) return;
    const actions: Record<string, () => void> = {
      f: () => session.fold(),
      c: () => session.checkOrCall(),
      r: () => session.openRaise(),
      a: () => session.allIn(),
    };
    const run = actions[key.toLowerCase()];
    if (run) {
      event.preventDefault();
      run();
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="poker" class:motion={!session.settings.reducedMotion} data-poker={session.screen}>
  {#if session.screen === 'table'}
    <TableScreen {session} />
  {:else if session.screen === 'how'}
    <HowToPlay {session} />
  {:else if session.screen === 'stats'}
    <StatsScreen {session} />
  {:else if session.screen === 'over' && session.ended}
    <SessionOver {session} ended={session.ended} />
  {:else}
    <TitleScreen {session} />
  {/if}
  <p class="visually-hidden" aria-live="polite">{session.announcement}</p>
</div>
