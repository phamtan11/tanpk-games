<!--
  The Chronicle (screen specifications, "Chronicle"): every decree, season by season, with the
  advice heard and, once the season is over, what happened, who was right, and the principle.
  A second tab keeps the council's record: how each advisor's advice has held up.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import {
    advisor,
    councilRecord,
    plural,
    seasonPages,
    VERDICT_WORDS,
    type Entry,
  } from '../logic/present.ts';
  import { SEASONS, type ReignState } from '../logic/reign.ts';
  import { seasonName, yearOf } from '../logic/season.ts';
  import type { Verdict } from '../logic/verdict.ts';
  import Icon from './art/Icon.svelte';
  import type { IconName } from './art/icons.ts';
  import { focusIf } from './focus.ts';
  import NextCard from './NextCard.svelte';
  import type { Session } from './session.svelte.ts';
  import ViewLink from './ViewLink.svelte';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  let tab: 'book' | 'record' = $state('book');
  const pages = $derived(seasonPages(reign));
  let picked: number | null = $state(null);
  const chosen = $derived(
    picked ?? [...pages].reverse().find((p) => p.entries.length)?.season ?? pages.at(-1)!.season,
  );
  const year = $derived(yearOf(reign.season));
  const years = $derived(Array.from({ length: year }, (_, i) => i + 1));
  const record = $derived(councilRecord(reign));
  const summary = $derived.by(() => {
    const decrees = reign.decisions.filter((d) => yearOf(d.season) === year).length;
    const pending =
      reign.decisions.filter((d) => d.fact === undefined).length +
      reign.pending.filter((p) => p.from !== 'army').length;
    return `Year ${year}: ${plural(decrees, 'decree')}, ${plural(pending, 'effect')} still to come.`;
  });

  const VERDICT_ICON: Record<Verdict | 'pending', IconName> = {
    right: 'right',
    mixed: 'mixed',
    wrong: 'wrong',
    pending: 'later',
  };
  const count = (n: number) => (n ? plural(n, 'decree') : 'None yet');

  async function pickTab(next: 'book' | 'record', focus = false) {
    tab = next;
    if (focus) {
      await tick();
      document.getElementById(`tab-${id}-${next}`)?.focus();
    }
  }
  function onTabKey(event: KeyboardEvent) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    void pickTab(tab === 'book' ? 'record' : 'book', true);
  }

  // A page opened on a phone (as details) is the season picked on a wide screen too.
  function onToggle(event: Event, season: number) {
    if ((event.currentTarget as HTMLDetailsElement).open) picked = season;
  }
</script>

{#snippet verdict(v: Verdict | 'pending', text: string)}
  <span class="verdict {v}"><Icon name={VERDICT_ICON[v]} />{text}</span>
{/snippet}

{#snippet entryView(e: Entry, season: string, first: boolean)}
  <article class="entry" class:first aria-labelledby="e-{id}-{e.id}">
    <h4 id="e-{id}-{e.id}"><span class="vh">{season}: </span>{e.title}</h4>
    <p class="dec">{e.decree}</p>
    <ul class="advice" aria-label="The advice">
      {#each e.advice as a (a.who)}
        <li>
          <span class="med" aria-hidden="true">{advisor(a.who).name[0]}</span>
          <div>
            <span class="who">
              {advisor(a.who).name}, {advisor(a.who).role}{#if a.followed}<span class="fol">
                  . You followed this.
                </span>{/if}
              {@render verdict(a.verdict, VERDICT_WORDS[a.verdict])}
            </span><span class="said">“{a.said}”</span>
          </div>
        </li>
      {/each}
    </ul>
    {#if e.outcome}
      <p class="outcome"><b>What happened:</b> {e.reveal} {e.outcome}</p>
    {:else}
      <p class="outcome"><b>Still to come:</b> we will know at the end of the season.</p>
    {/if}
    {#if e.later}
      <p class="outcome"><b>Later:</b> {e.later}</p>
    {/if}
    {#if e.principle}
      <p class="principle"><Icon name="lamp" /><span><b>{e.principle}.</b> {e.lesson}</span></p>
    {:else}
      <p class="principle later">
        <Icon name="lamp" /><span>The principle is written when the outcome is known.</span>
      </p>
    {/if}
  </article>
{/snippet}

<div class="content wide" id="v-chronicle">
  <div class="screen-head">
    <h2 tabindex="-1" use:focusIf={session.moved && session.dialog !== 'year'}>Chronicle</h2>
    <p>{summary}</p>
  </div>
  <NextCard {session} {reign} />
  <div class="lead-note booktabs" role="tablist" aria-label="Chronicle">
    <button
      type="button"
      role="tab"
      id="tab-{id}-book"
      aria-controls="p-{id}-book"
      aria-selected={tab === 'book'}
      tabindex={tab === 'book' ? 0 : -1}
      onclick={() => pickTab('book')}
      onkeydown={onTabKey}
    >
      The decrees
    </button>
    <button
      type="button"
      role="tab"
      id="tab-{id}-record"
      aria-controls="p-{id}-record"
      aria-selected={tab === 'record'}
      tabindex={tab === 'record' ? 0 : -1}
      onclick={() => pickTab('record')}
      onkeydown={onTabKey}
    >
      The council's record
    </button>
  </div>
  <div class="screen">
    <div
      class="book"
      id="p-{id}-book"
      role="tabpanel"
      aria-labelledby="tab-{id}-book"
      hidden={tab !== 'book'}
    >
      <nav class="page left" aria-label="Seasons">
        {#each years as y (y)}
          <p class="ph4">Year {y}</p>
          <ul class="seasons">
            {#each pages.filter((p) => yearOf(p.season) === y) as p (p.season)}
              <li>
                <button
                  type="button"
                  aria-current={p.season === chosen}
                  onclick={() => (picked = p.season)}
                >
                  <span>
                    {p.short}
                    {#if p.now}<span class="cnt">(now)</span>{/if}
                  </span><span class="cnt">{count(p.entries.length)}</span>
                </button>
              </li>
            {/each}
          </ul>
        {/each}
        {#if year < 3}
          <p class="ph4 dim">{year === 1 ? 'Years 2 and 3' : 'Year 3'}</p>
          <p class="dimtext">Still to be written.</p>
        {/if}
      </nav>
      <div class="page right">
        {#each pages as p (p.season)}
          <details
            class="sd"
            class:sel={p.season === chosen}
            open={p.season === chosen}
            ontoggle={(e) => onToggle(e, p.season)}
          >
            <summary>{p.name}<span class="cnt">{count(p.entries.length)}</span></summary>
            <h3>{p.name}</h3>
            {#each p.entries as e, i (e.id)}
              {@render entryView(e, p.name, i === 0)}
            {:else}
              {#if p.now && reign.phase === 'council'}
                <p class="empty">
                  No decree yet this {seasonName(p.season)}. <ViewLink {session} to="council">
                    The council awaits.
                  </ViewLink>
                </p>
              {:else if p.now}
                <p class="empty">No matters came before the council this {seasonName(p.season)}.</p>
              {:else}
                <p class="empty">No decree this season.</p>
              {/if}
            {/each}
          </details>
        {/each}
      </div>
    </div>
    <div
      class="book record"
      id="p-{id}-record"
      role="tabpanel"
      aria-labelledby="tab-{id}-record"
      hidden={tab !== 'record'}
    >
      <div class="page full">
        <h3>The council's record</h3>
        <p class="rlede">Whether each advisor's advice held up, whether you followed it or not.</p>
        <ul class="reclist">
          {#each record as r (r.who)}
            {@const a = advisor(r.who)}
            <li>
              <div class="rhead">
                <span class="med" aria-hidden="true">{a.name[0]}</span>
                <div><span class="rname">{a.name}</span><span class="rrole">{a.role}</span></div>
              </div>
              <p class="rwants"><Icon name="key" />Wants: {a.wants}</p>
              <p class="rheard">{r.heard}</p>
              {#if r.lines.length}
                <p class="rv">
                  {#each r.lines as l, i (i)}{@render verdict(l.verdict, l.text)}{/each}
                </p>
              {/if}
            </li>
          {/each}
        </ul>
        {#if reign.seasons.length < SEASONS}
          <p class="rlede">Advice is judged when its season ends.</p>
        {/if}
      </div>
    </div>
  </div>
</div>
