<!--
  The royal council (screen specifications, "Royal council"): one matter at a time. The event,
  the advisors who speak and what each wants, the options with their effects and backers, then
  the decree to seal. After the season's last matter, the council adjourns.

  A click or a tap on an option drafts the decree. Arrow keys only move the choice: Enter or
  Space drafts it, and so do the number keys (App.svelte).
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { MEASURES, type Measure } from '../content/types.ts';
  import { stabilityWord } from '../logic/kingdom.ts';
  import {
    advisor,
    amount,
    backers,
    capital,
    list,
    optionChips,
    seasonLabel,
    uncertainChips,
    type Chip,
  } from '../logic/present.ts';
  import { eventById, type Heard, type ReignState } from '../logic/reign.ts';
  import { seasonName } from '../logic/season.ts';
  import Icon from './art/Icon.svelte';
  import Portrait from './art/Portrait.svelte';
  import { ROOM } from './art/room.ts';
  import Seal from './art/Seal.svelte';
  import Chips from './Chips.svelte';
  import { focusIf } from './focus.ts';
  import { kindIcon, kindLabel } from './kinds.ts';
  import type { Session } from './session.svelte.ts';
  import ViewLink from './ViewLink.svelte';

  let { session, reign }: { session: Session; reign: ReignState } = $props();
  const id = $props.id();

  let title: HTMLElement | undefined = $state();
  let lit: string | null = $state(null);
  let sheetMax = $state(0);
  let sheetBottom = $state(0);

  const sealed = $derived(session.sealed);
  /** The matter on the table: the one before the council, or the one just sealed. */
  const matter = $derived.by(
    (): { event: ReturnType<typeof eventById>; heard: readonly Heard[] } | null => {
      if (sealed) return { event: eventById(sealed.event), heard: reign.decisions.at(-1)!.heard };
      return session.matter;
    },
  );
  const adjourned = $derived(!matter && reign.phase === 'policy');
  const number = $derived(sealed ? reign.index : reign.index + 1);
  const when = $derived(seasonLabel(reign.season));
  const drafted = $derived.by(() => {
    const option = sealed?.option ?? session.chosen;
    return option === undefined ? undefined : matter?.event.options.find((o) => o.id === option);
  });
  const litBy = $derived(matter && lit ? backers(matter.heard, lit) : []);
  const sealedNow = $derived(reign.decisions.filter((d) => d.season === reign.season));
  const nextTitle = $derived(
    reign.phase === 'council' ? eventById(reign.plan[reign.index]!).title : '',
  );

  const name = (who: Heard['who']) => advisor(who).name;
  const NOW: Record<Measure, (v: number) => string> = {
    gold: (v) => `${amount(v)} gold`,
    food: (v) => `${v} ${v === 1 ? 'month' : 'months'} of food`,
    military: (v) => `military ${v}`,
    happiness: (v) => `happiness ${v}`,
    stability: (v) => `stability ${v}, ${stabilityWord(v)}`,
  };
  const realmNow = $derived.by((): Chip[] => {
    if (!sealed) return [];
    return MEASURES.filter((m) => sealed.after[m] !== sealed.before[m]).map((m) => ({
      tone: sealed.after[m] > sealed.before[m] ? 'up' : 'down',
      text: NOW[m](sealed.after[m]),
    }));
  });

  function onClick(event: MouseEvent, option: string) {
    // The radio's own click, and the arrow keys', come with no detail: only a real click drafts.
    if (event.detail > 0) session.choose(option);
  }

  function onOptionKey(event: KeyboardEvent, option: string) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    session.choose(option);
  }

  // "Change my choice", or Escape: focus goes back to the option that was drafted.
  let was: string | undefined;
  $effect(() => {
    const chosen = session.chosen;
    const back = was;
    was = chosen;
    if (chosen === undefined && back !== undefined && !session.sealed) {
      void tick().then(() => document.getElementById(`opt-${id}-${back}`)?.focus());
    }
  });

  async function next() {
    session.nextMatter();
    await tick();
    window.scrollTo({ top: 0 });
    if (!adjourned) title?.focus();
  }

  // On phones the decree is a sheet, between the kingdom bar (while it's on screen) and the tabs.
  function fit() {
    if (!matchMedia('(max-width: 1079px)').matches) return;
    const top = Math.max(
      0,
      document.querySelector('.kingdom .kbar')?.getBoundingClientRect().bottom ?? 0,
    );
    const tabs =
      document.querySelector('.kingdom nav.tabs')?.getBoundingClientRect().top ?? innerHeight;
    const bottom = Math.max(0, innerHeight - tabs);
    const room = Math.round(Math.min(innerHeight - top - bottom - 12, innerHeight * 0.7));
    sheetMax = Math.max(room, 200);
    sheetBottom = Math.round(bottom);
  }
  $effect(() => {
    if (!drafted) return;
    fit();
    addEventListener('scroll', fit, { passive: true });
    addEventListener('resize', fit);
    return () => {
      removeEventListener('scroll', fit);
      removeEventListener('resize', fit);
    };
  });
</script>

<div class="council" id="v-council">
  <div class="room" aria-hidden="true">
    <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own art, never player text -->
      {@html ROOM}
    </svg>
  </div>
  <div class="council-in" style:--sheet-max={sheetMax ? `${sheetMax}px` : undefined}>
    <div class="plaque">
      <h2 tabindex="-1" bind:this={title} use:focusIf={session.moved}>Royal council</h2>
      <p class="mcount">
        {#if matter}Matter {number} of {reign.plan.length} · {when}{:else}{when}{/if}
      </p>
    </div>

    {#if matter}
      {@const event = matter.event}
      <article class="event" aria-labelledby="ev-{id}">
        <p class="kind"><Icon name={kindIcon(event)} />{kindLabel(event)}</p>
        <h3 id="ev-{id}">{event.title}</h3>
        <p class="narr">{event.text}</p>
        {#if event.because && reign.kingdom.flags.includes(event.because.flag)}
          <p class="cause">
            {event.because.text}
            <ViewLink {session} to="chronicle">In the Chronicle</ViewLink>
          </p>
        {/if}
      </article>

      <ul
        class="advisors"
        class:focus={litBy.length > 0}
        style:--n={matter.heard.length}
        aria-label="The council's advice"
      >
        {#each matter.heard as h (h.who)}
          <li class="adv" class:lit={litBy.includes(h.who)} data-id={h.who}>
            <div class="portrait"><Portrait who={h.who} /></div>
            <blockquote><p>{h.says}</p></blockquote>
            <div class="plate">
              <cite>{name(h.who)}<span>{advisor(h.who).role}</span></cite>
              <span class="wants"><Icon name="key" />Wants: {advisor(h.who).wants}</span>
            </div>
          </li>
        {/each}
      </ul>

      {#if !drafted}
        <fieldset class="options">
          <legend>
            Your decision {#if session.letterKeys}<span class="keys">
                Keys 1 to {event.options.length}
              </span>{/if}
          </legend>
          <div class="opts" style:--n={event.options.length}>
            {#each event.options as o, i (o.id)}
              {@const by = backers(matter.heard, o.id)}
              <!-- The radio inside takes the keyboard (onOptionKey); the label adds the pointer. -->
              <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
              <label
                class="opt"
                onclick={(e) => onClick(e, o.id)}
                onmouseenter={() => (lit = o.id)}
                onmouseleave={() => (lit = null)}
              >
                <input
                  type="radio"
                  name="opt-{id}"
                  id="opt-{id}-{o.id}"
                  value={o.id}
                  checked={session.chosen === o.id}
                  aria-describedby="fx-{id}-{i} bk-{id}-{i}"
                  onfocus={() => (lit = o.id)}
                  onblur={() => (lit = null)}
                  onkeydown={(e) => onOptionKey(e, o.id)}
                />
                <span class="top">
                  <span class="num" aria-hidden="true">{i + 1}</span><span class="txt">
                    {o.label}
                  </span>
                </span>
                <Chips chips={optionChips(o)} id="fx-{id}-{i}" />
                <span class="back" id="bk-{id}-{i}">
                  {#if by.length}
                    {#each by as who (who)}<span class="med" aria-hidden="true">
                        {name(who)[0]}
                      </span>{/each}Backed by
                    {list(by.map(name))}
                  {:else}
                    No advisor backs this
                  {/if}
                </span>
              </label>
            {/each}
          </div>
        </fieldset>
      {:else}
        <section
          class="decree"
          aria-labelledby="decree-{id}"
          style:--sheet-max={sheetMax ? `${sheetMax}px` : undefined}
          style:--sheet-bottom={sheetMax ? `${sheetBottom}px` : undefined}
        >
          <h3 id="decree-{id}" tabindex="-1" use:focusIf={!sealed}>The decree</h3>
          <p class="draft">By order of the crown: {drafted.decree}.</p>
          <Chips chips={optionChips(drafted)} label="Its effects" />
          {#if uncertainChips(drafted).length}
            <p class="unsure">
              <Icon name="unk" /><span>
                The effects marked ? depend on something the council disagrees about. You'll know at
                the end of the season.
              </span>
            </p>
          {/if}
          <div class="seal-row">
            <button
              type="button"
              class="seal"
              class:sealed={!!sealed}
              aria-disabled={sealed ? 'true' : undefined}
              onclick={() => session.seal()}
            >
              <span class="disc"><Seal /></span>
              <span class="seal-label">{sealed ? 'Sealed' : 'Seal the decree'}</span>
            </button>
            {#if !sealed}
              <button type="button" class="secondary" onclick={() => session.unchoose()}>
                Change my choice
              </button>
            {/if}
          </div>
          {#if sealed}
            <div class="after">
              <div class="now">
                {#if realmNow.length}
                  <span>The realm now</span>
                  <Chips chips={realmNow} />
                {:else}
                  <span>Nothing changes yet. The effects come later.</span>
                {/if}
              </div>
              <button type="button" class="primary" use:focusIf={true} onclick={next}>
                {sealed.last ? 'Close the council' : `Next matter: ${nextTitle}`}
              </button>
            </div>
          {/if}
        </section>
      {/if}
    {:else if adjourned}
      <section class="adjourned" aria-labelledby="adj-{id}">
        <h3 id="adj-{id}" tabindex="-1" use:focusIf={true}>The council is adjourned</h3>
        <p class="lede">Your decrees this {seasonName(reign.season)}, now in the Chronicle:</p>
        <ul class="sealed-list">
          {#each sealedNow as d (d.event)}
            {@const option = eventById(d.event).options.find((o) => o.id === d.option)}
            <li><Seal small /><span>{capital(option?.decree ?? '')}.</span></li>
          {/each}
        </ul>
        <div class="adj-buttons">
          <button type="button" class="primary" onclick={() => session.toPolicy()}>
            <Icon name="treasury" />Set the season's policy
          </button>
          <button type="button" class="secondary" onclick={() => session.go('realm')}>
            Back to the realm
          </button>
        </div>
      </section>
    {/if}
  </div>
</div>
