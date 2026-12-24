<!--
  The kingdom's navigation: tabs down the left on desktop, with the reign's progress under them;
  an oak bar along the bottom on phones. Each tab has a letter key.
-->
<script lang="ts">
  import { SEASONS, type ReignState } from '../logic/reign.ts';
  import { yearOf } from '../logic/season.ts';
  import Icon from './art/Icon.svelte';
  import type { IconName } from './art/icons.ts';
  import type { Session, View } from './session.svelte.ts';

  let { session, reign }: { session: Session; reign: ReignState } = $props();

  const TABS: { view: View; label: string; icon: IconName; key: string }[] = [
    { view: 'realm', label: 'Realm', icon: 'realm', key: 'G' },
    { view: 'treasury', label: 'Treasury', icon: 'treasury', key: 'T' },
    { view: 'military', label: 'Military', icon: 'swords', key: 'M' },
    { view: 'diplomacy', label: 'Diplomacy', icon: 'diplomacy', key: 'D' },
    { view: 'chronicle', label: 'Chronicle', icon: 'chronicle', key: 'H' },
  ];
  const tab = $derived(session.view === 'reign' ? 'chronicle' : session.view);
  const done = $derived(reign.seasons.length);
</script>

<nav class="tabs" aria-label="Kingdom">
  <ul>
    {#each TABS as t (t.view)}
      <li>
        <button
          type="button"
          class="tab"
          aria-current={tab === t.view ? 'page' : undefined}
          onclick={() =>
            session.go(t.view === 'chronicle' && reign.phase === 'ended' ? 'reign' : t.view)}
        >
          <Icon name={t.icon} /><span class="l">{t.label}</span>{#if session.letterKeys}<span
              class="key"
              aria-hidden="true"
            >
              {t.key}
            </span>{/if}
        </button>
      </li>
    {/each}
  </ul>
  <div class="reign">
    <p class="rl">The reign</p>
    <ol class="pips" aria-hidden="true">
      {#each { length: SEASONS }, i (i)}
        <li
          class:done={i < done}
          class:now={i === reign.season && reign.phase !== 'ended' && i >= done}
        ></li>
      {/each}
    </ol>
    <p class="rs">
      Season {Math.min(reign.season + 1, SEASONS)} of {SEASONS}<br />Year {yearOf(reign.season)} of 3
    </p>
  </div>
</nav>
