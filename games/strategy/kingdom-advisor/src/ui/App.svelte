<!--
  Kingdom Advisor: picks the screen, and handles the keyboard (docs/design/
  kingdom-screen-specifications.md, "Keyboard"). The play page's top bar is the h1, so screens
  start at h2. Letter keys wait while a modal is open or a text field has focus, and the player
  can turn them off in How to play.
-->
<script lang="ts">
  import Chronicle from './Chronicle.svelte';
  import Council from './Council.svelte';
  import Diplomacy from './Diplomacy.svelte';
  import HowToPlay from './HowToPlay.svelte';
  import KingdomBar from './KingdomBar.svelte';
  import Military from './Military.svelte';
  import Realm from './Realm.svelte';
  import ReignEnd from './ReignEnd.svelte';
  import Tabs from './Tabs.svelte';
  import TitleScreen from './TitleScreen.svelte';
  import Treasury from './Treasury.svelte';
  import YearEnd from './YearEnd.svelte';
  import type { Session, View } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  const KEYS: Record<string, View> = {
    g: 'realm',
    t: 'treasury',
    m: 'military',
    d: 'diplomacy',
    h: 'chronicle',
  };

  function onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('textarea, select, input:not([type=radio]):not([type=checkbox])')) return;
    if (session.dialog) return;
    if (event.key === '?') {
      event.preventDefault();
      session.openDialog('how');
      return;
    }
    if (session.screen !== 'game' || !session.reign) return;
    const inCouncil = session.view === 'council';
    if (inCouncil && /^[1-9]$/.test(event.key) && session.matter && session.chosen === undefined) {
      const option = session.matter.event.options[Number(event.key) - 1];
      if (option) {
        event.preventDefault();
        session.choose(option.id);
      }
      return;
    }
    if (event.key === 'Escape') {
      if (inCouncil && session.unchoose()) event.preventDefault();
      return;
    }
    if (!session.letterKeys || event.repeat) return;
    const key = event.key.toLowerCase();
    const view = KEYS[key];
    if (view) {
      event.preventDefault();
      session.go(view);
    } else if (key === 'c' && session.reign.phase === 'council' && !inCouncil) {
      event.preventDefault();
      session.go('council');
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div
  class="kingdom"
  class:motion={!session.settings.reducedMotion}
  data-view={session.screen === 'game' ? session.view : 'title'}
>
  {#if session.screen === 'game' && session.reign}
    {@const reign = session.reign}
    <KingdomBar {session} {reign} />
    <div class="frame">
      <Tabs {session} {reign} />
      {#if session.view === 'council'}
        <Council {session} {reign} />
      {:else if session.view === 'treasury'}
        <Treasury {session} {reign} />
      {:else if session.view === 'military'}
        <Military {session} {reign} />
      {:else if session.view === 'diplomacy'}
        <Diplomacy {session} {reign} />
      {:else if session.view === 'chronicle'}
        <Chronicle {session} {reign} />
      {:else if session.view === 'reign'}
        <ReignEnd {session} {reign} />
      {:else}
        <Realm {session} {reign} />
      {/if}
    </div>
    {#if session.dialog === 'year' && reign.phase === 'year'}
      <YearEnd {session} {reign} />
    {/if}
  {:else}
    <TitleScreen {session} />
  {/if}
  {#if session.dialog === 'how'}
    <HowToPlay {session} />
  {/if}
  <p class="vh" aria-live="polite">{session.announcement}</p>
</div>
