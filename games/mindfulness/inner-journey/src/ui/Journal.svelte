<!--
  The journal: what was found and where, the places on a small drawing, when somebody was here,
  and what they wrote and chose to keep. It counts nothing, and doesn't say what's missing.
-->
<script lang="ts">
  import { AREA_IDS, type AreaId } from '../content/ids.ts';
  import { FOUND_ON } from '../logic/gates.ts';
  import { newest } from '../logic/journal.ts';
  import type { Reflection } from '../logic/save.ts';
  import { focusIf } from './focus.ts';
  import RiverMap from './RiverMap.svelte';
  import Sheet from './Sheet.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
  const id = $props.id();

  /** So many at first, and so many more at a time. */
  const SOME = 12;
  let sittings = $state(SOME);
  let answers = $state(SOME);
  /** The answer that's about to be deleted, and one that has just been. */
  let sure: string | undefined = $state();
  let kept: string | undefined = $state();
  let deleted = $state(false);
  let heading: HTMLElement | undefined = $state();

  const t = $derived(session.t);
  const save = $derived(session.save);
  const chapter = $derived(save.chapter);
  const visited = $derived(AREA_IDS.filter((area) => chapter?.visited.includes(area)));
  const sessions = $derived(newest(save.sessions));
  const reflections = $derived(newest(save.reflections));

  /** In the player's own time, and in the game's language. */
  const date = (on: string): string =>
    new Intl.DateTimeFormat(session.settings.language === 'vi' ? 'vi-VN' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(on));
  const length = (all: number): string => {
    const [minutes, seconds] = [Math.floor(all / 60), all % 60];
    return [
      ...(minutes > 0 ? [`${minutes} ${t.journal.minutes}`] : []),
      ...(seconds > 0 || minutes === 0 ? [`${seconds} ${t.journal.seconds}`] : []),
    ].join(' ');
  };
  const where = (fragment: keyof typeof t.fragments): string => {
    const island = FOUND_ON[fragment];
    return t.areas[island === 'islet' ? 'river' : (island as AreaId)];
  };

  const ask = (one: Reflection) => {
    deleted = false;
    kept = undefined;
    sure = one.id;
  };
  const keep = () => {
    kept = sure;
    sure = undefined;
  };
  const remove = (one: Reflection) => {
    sure = undefined;
    session.forgetReflection(one.id);
    deleted = true;
    // The button is gone with it: the reader goes on from the heading.
    heading?.focus();
  };
</script>

<Sheet {session} name={t.journal.name} back={t.back}>
  <div class="pages">
    <section aria-labelledby="memories-{id}">
      <h3 id="memories-{id}">{t.journal.memories}</h3>
      {#if chapter?.fragments.length}
        <ul class="memories">
          {#each chapter.fragments as { id: fragment } (fragment)}
            <li>
              <h4>{t.fragments[fragment].name}</h4>
              <p>{t.fragments[fragment].line}</p>
              <p class="small">{where(fragment)}</p>
            </li>
          {/each}
        </ul>
        <p class="small">{t.journal.more}</p>
      {:else}
        <p>{t.journal.noMemories}</p>
      {/if}
    </section>

    <section aria-labelledby="places-{id}">
      <h3 id="places-{id}">{t.journal.places}</h3>
      {#if visited.length}
        <RiverMap {visited} fragments={chapter?.fragments.map((one) => one.id) ?? []} />
        <ol class="places">
          {#each visited as area (area)}
            <li>{t.areas[area]}</li>
          {/each}
        </ol>
      {:else}
        <p>{t.journal.noPlaces}</p>
      {/if}
    </section>

    <section aria-labelledby="reflections-{id}">
      <h3 id="reflections-{id}" tabindex="-1" bind:this={heading}>{t.journal.reflections}</h3>
      <p class="small deleted" role="status">{deleted ? t.journal.deleted : ''}</p>
      {#if reflections.length}
        <ul class="reflections">
          {#each reflections.slice(0, answers) as one (one.id)}
            <li>
              <p class="small">
                <time datetime={one.on}>{date(one.on)}</time>
                <span>
                  {t.journal.from[one.from]}{one.word ? `: ${t.leaf.words[one.word]}` : ''}
                </span>
              </p>
              <p class="text" id="text-{id}-{one.id}">{one.text}</p>
              {#if sure === one.id}
                <div class="ways" role="group" aria-label={t.journal.sure}>
                  <p class="sure">{t.journal.sure}</p>
                  <button type="button" class="quiet" use:focusIf={true} onclick={keep}>
                    {t.journal.keep}
                  </button>
                  <button type="button" class="quiet" onclick={() => remove(one)}>
                    {t.journal.delete}
                  </button>
                </div>
              {:else}
                <button
                  type="button"
                  class="quiet plain"
                  aria-describedby="text-{id}-{one.id}"
                  use:focusIf={kept === one.id}
                  onclick={() => ask(one)}
                >
                  {t.journal.delete}
                </button>
              {/if}
            </li>
          {/each}
        </ul>
        {#if reflections.length > answers}
          <button type="button" class="quiet" onclick={() => (answers += SOME)}>
            {t.journal.older}
          </button>
        {/if}
      {:else}
        <p>{t.journal.noReflections}</p>
      {/if}
    </section>

    <section aria-labelledby="sitting-{id}">
      <h3 id="sitting-{id}">{t.journal.sitting}</h3>
      {#if sessions.length}
        <ul class="sessions">
          {#each sessions.slice(0, sittings) as one, i (i)}
            <li>
              <span>{t.journal.kinds[one.kind]}</span>
              <span>{length(one.seconds)}</span>
              <time class="small" datetime={one.on}>{date(one.on)}</time>
            </li>
          {/each}
        </ul>
        {#if sessions.length > sittings}
          <button type="button" class="quiet" onclick={() => (sittings += SOME)}>
            {t.journal.older}
          </button>
        {/if}
      {:else}
        <p>{t.journal.noSitting}</p>
      {/if}
    </section>

    <p class="small">{t.journal.note}</p>
  </div>
</Sheet>

<style>
  .pages,
  section {
    display: flex;
    flex-direction: column;
  }
  .pages {
    gap: 40px;
    line-height: 1.6;
  }
  section {
    align-items: flex-start;
    gap: 14px;
  }
  h3 {
    font: 700 1.5rem / 1.2 var(--j-display);
    color: var(--j-gold);
  }
  h3:focus {
    outline: none;
  }
  h4 {
    margin: 0;
    font-size: 1.0625rem;
  }
  ul,
  ol {
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .small {
    font-size: 0.9375rem;
    color: #b9d3d0;
  }
  .deleted:empty {
    display: none;
  }
  .memories,
  .reflections {
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .memories li {
    padding-left: 18px;
    border-left: 3px solid var(--j-gold);
  }
  .places {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 24px;
    font-weight: 600;
  }
  .reflections li {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding-bottom: 20px;
    border-bottom: 1px solid rgb(79 163 165 / 45%);
  }
  .reflections .small {
    display: flex;
    flex-wrap: wrap;
    gap: 0 14px;
  }
  .text {
    font-size: 1.125rem;
    overflow-wrap: anywhere;
    white-space: pre-line;
  }
  .plain {
    min-height: 44px;
    padding: 6px 16px;
    font-size: 0.9375rem;
  }
  .ways {
    align-items: center;
  }
  .sure {
    width: 100%;
    font-weight: 700;
  }
  .sessions li {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 20px;
    padding: 10px 0;
    border-bottom: 1px solid rgb(79 163 165 / 45%);
  }
  .sessions span:first-child {
    flex: 1 1 10em;
    font-weight: 600;
  }
  .sessions .small {
    flex: 1 1 100%;
  }
  @media (forced-colors: active) {
    .small,
    h3 {
      color: CanvasText;
    }
  }
</style>
