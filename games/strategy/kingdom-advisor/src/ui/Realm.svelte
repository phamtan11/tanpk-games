<!--
  The realm (screen specifications, "Kingdom overview"): the map of the five regions and their
  states, the next step, what last season did and what's still to come, and the neighbours.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import type { IconName } from './art/icons.ts';
  import {
    lastSeason,
    neighbours,
    realmSummary,
    regions,
    stillToCome,
    TREND_WORDS,
    type Region,
  } from '../logic/present.ts';
  import { RELATION_LABELS, seasonWord } from '../logic/words.ts';
  import type { ReignState } from '../logic/reign.ts';
  import Arms from './art/Arms.svelte';
  import Icon from './art/Icon.svelte';
  import { ABOVE, below, REGION_FILLS, REGION_PATHS } from './art/map.ts';
  import { focusIf } from './focus.ts';
  import NextCard from './NextCard.svelte';
  import type { Session } from './session.svelte.ts';
  import SeasonLines from './SeasonLines.svelte';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  let open: Region['id'] | null = $state(null);
  let hover: Region['id'] | null = $state(null);
  let detail: HTMLElement | undefined = $state();

  const list = $derived(regions(reign.kingdom));
  const shown = $derived(list.find((r) => r.id === open));
  const summary = $derived(realmSummary(reign.kingdom));
  const last = $derived(reign.seasons.at(-1));
  const lines = $derived(lastSeason(reign));
  const coming = $derived(stillToCome(reign));
  const nbrs = $derived(neighbours(reign));

  const REL_ICON: Record<string, IconName> = {
    Allied: 'rel-allied',
    Friendly: 'rel-friendly',
    Wary: 'rel-wary',
    Hostile: 'swords',
  };
  const stateIcon = (r: Region): IconName => (r.warn ? 'warn' : r.up ? 'up' : 'ok');

  async function show(region: Region['id'], fromMap = false) {
    open = open === region ? null : region;
    if (fromMap && open) {
      await tick();
      detail?.focus();
    }
  }

  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return;
    const was = open;
    open = null;
    event.stopPropagation();
    document.querySelector<HTMLElement>(`.regions button[data-id="${was}"]`)?.focus();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="content" id="v-realm" onkeydown={onKey}>
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={session.moved}>Vương quốc</h2>
    <p id="summary-{id}">{summary}</p>
  </div>
  <NextCard {session} {reign} />
  <div class="screen">
    <figure aria-labelledby="summary-{id}">
      <div class="mapframe">
        <div class="map">
          <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own art, never player text -->
            {@html below(`r-${id}`)}
            {#each list as r (r.id)}
              <!-- svelte-ignore a11y_click_events_have_key_events -->
              <path
                class="region"
                class:on={open === r.id}
                data-id={r.id}
                fill={hover === r.id ? '#F6E9C2' : REGION_FILLS[r.id]}
                d={REGION_PATHS[r.id]}
                onclick={() => show(r.id, true)}
                onmouseenter={() => (hover = r.id)}
                onmouseleave={() => (hover = null)}
              />
            {/each}
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own art, never player text -->
            {@html ABOVE}
          </svg>
          {#each list as r (r.id)}
            <span class="place p-{r.id}">{r.name}</span>
            {#if r.warn}
              <span class="tag g-{r.id}"><Icon name="warn" />{r.state}</span>
            {/if}
          {/each}
          <span class="place foreign p-dunmarch"><Arms of="dunmarch" class="x" />Dunmarch</span>
          <span class="place foreign p-kerrowan"><Arms of="kerrowan" class="x" />Kerrowan</span>
          <span class="place foreign p-sael"><Arms of="sael" class="x" />Sael</span>
          <span class="place sea p-sea">Biển Hẹp</span>
        </div>
      </div>
    </figure>
    <ul class="regions" aria-label="Các vùng">
      {#each list as r (r.id)}
        <li>
          <button
            type="button"
            class:warn={r.warn}
            data-id={r.id}
            aria-expanded={open === r.id}
            aria-controls="detail-{id}"
            onclick={() => show(r.id)}
            onmouseenter={() => (hover = r.id)}
            onmouseleave={() => (hover = null)}
            onfocus={() => (hover = r.id)}
            onblur={() => (hover = null)}
          >
            <span class="rn">{r.name}</span><span class="rs">
              <Icon name={stateIcon(r)} />{r.state}
            </span>
          </button>
        </li>
      {/each}
    </ul>
    <div class="detail" id="detail-{id}" hidden={!shown} tabindex="-1" bind:this={detail}>
      {#if shown}
        <h3>{shown.name}: {shown.state.toLowerCase()}</h3>
        <p>{shown.text}</p>
        <button type="button" class="go" onclick={() => session.go(shown.view)}>
          {shown.link}
        </button>
      {/if}
    </div>
  </div>

  <aside class="side" aria-label="Mùa này">
    <section class="dark" aria-labelledby="last-{id}">
      {#if last}
        <h3 id="last-{id}">Mùa trước: mùa {seasonWord(last.season)}</h3>
        <SeasonLines {lines} empty="Không có gì đổi." />
      {:else}
        <h3 id="last-{id}">Mùa đầu tiên</h3>
        <p class="lede">Triều đại của bạn bắt đầu từ mùa xuân này.</p>
      {/if}
      <h4>Còn chờ</h4>
      <SeasonLines lines={coming} empty="Chưa có gì." />
    </section>

    <section class="dark" aria-labelledby="nbrs-{id}">
      <h3 id="nbrs-{id}">Láng giềng</h3>
      <ul class="nbrs">
        {#each nbrs as n (n.id)}
          <li>
            <Arms of={n.id} />
            <div><span class="n">{n.name}</span><span class="trade">{n.trade}</span></div>
            <span class="rel">
              <Icon name={REL_ICON[n.relation] ?? 'rel-wary'} /><span>
                {RELATION_LABELS[n.relation]}<small>{TREND_WORDS[n.trend]}</small>
              </span>
            </span>
          </li>
        {/each}
      </ul>
    </section>
  </aside>
</div>
