<!--
  Engineering Manager Simulator: picks the screen from the run's phase, and handles the
  keyboard (keys 1 to 4 choose, Enter moves on from a consequence). The play page's top bar is
  the h1, so screens start at h2.
-->
<script lang="ts">
  import { options } from '../logic/run.ts';
  import Dashboard from './Dashboard.svelte';
  import FocusScreen from './FocusScreen.svelte';
  import ReportScreen from './ReportScreen.svelte';
  import RetroScreen from './RetroScreen.svelte';
  import SceneScreen from './SceneScreen.svelte';
  import TitleScreen from './TitleScreen.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  const run = $derived(session.view === 'run' ? session.run : undefined);
  const screen = $derived(!run ? 'title' : session.shown ? 'scene' : run.phase);
  let dashboard = $state(0);

  function onKey(event: KeyboardEvent) {
    if (!run || session.paused) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (screen === 'scene' && !session.shown && /^[1-9]$/.test(event.key)) {
      const option = options(run)[Number(event.key) - 1];
      if (option?.affordable) {
        event.preventDefault();
        session.choose(option.choice.id);
      }
      return;
    }
    // Enter on a button or a disclosure already presses it.
    const target = event.target instanceof Element ? event.target : null;
    if (session.shown && event.key === 'Enter' && !target?.closest('button, a, summary')) {
      event.preventDefault();
      session.next();
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div
  class="sim"
  class:motion={!session.settings.reducedMotion}
  data-sim={screen}
  style:--sim-dash="{dashboard}px"
>
  {#if run}
    <div class="dashboard" bind:clientHeight={dashboard}>
      <Dashboard {session} {run} />
    </div>
    {#if screen === 'focus'}
      <FocusScreen {session} {run} />
    {:else if screen === 'scene'}
      <SceneScreen {session} {run} />
    {:else if screen === 'friday'}
      <RetroScreen {session} {run} />
    {:else}
      <ReportScreen {session} {run} />
    {/if}
  {:else}
    <TitleScreen {session} />
  {/if}
  <p class="visually-hidden" aria-live="polite">{session.announcement}</p>
</div>

<style>
  .dashboard {
    z-index: 1;
    background: var(--sim-bg);
    border-bottom: 2px solid var(--sim-line);
  }
  /* The meters stay in view while the player reads a consequence, where there's room. */
  @media (min-height: 600px) {
    .dashboard {
      position: sticky;
      top: 0;
    }
  }
</style>
