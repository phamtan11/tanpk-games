<!--
  The game's title card: play today's challenge, or pick a pack and a mode, turn the Vietnamese
  meanings on or off, then start a round. Or carry on with the round in progress.
-->
<script lang="ts">
  import { longDay } from '@tanpk-games/platform';
  import { findPack, packs } from '../content/index.ts';
  import { dayOf } from '../logic/dates.ts';
  import { packProgress, reviewDeck } from '../logic/progress.ts';
  import { TOP_BOX } from '../logic/scheduler.ts';
  import { HINT_COST, SPRINT_SECONDS, type Mode } from '../logic/scoring.ts';
  import Dots from './Dots.svelte';
  import ShareResult from './ShareResult.svelte';
  import Stars from './Stars.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { levelRange } from './words.ts';

  let { session }: { session: Session } = $props();

  const modes: { id: Mode; name: string; note: string }[] = [
    { id: 'relaxed', name: 'Relaxed', note: 'No timer. Take your time.' },
    {
      id: 'sprint',
      name: 'Sprint',
      note: `${SPRINT_SECONDS} seconds a word, with extra points for speed.`,
    },
  ];

  const today = dayOf(new Date());
  const choice = $derived(session.save.choice);
  const rows = $derived(
    packs.map((pack) => ({
      pack,
      progress: packProgress(pack, session.save.words, session.save.packs[pack.id], today),
    })),
  );
  const deck = $derived(reviewDeck(packs, session.save.words).length);
  const round = $derived(session.round);
  const roundName = $derived.by(() => {
    if (!round) return '';
    if (round.daily === today) return 'today’s challenge';
    if (round.daily) return `the challenge for ${longDay(round.daily)}`;
    return `a ${findPack(round.packId)?.title ?? ''} round`;
  });
  /** Today's result, once the player has finished today's challenge. */
  const done = $derived(session.save.daily?.day === today ? session.save.daily : undefined);
  const format = (n: number) => n.toLocaleString('en');
  const roundWord = $derived(
    round ? round.prompts.slice(0, round.index + 1).filter((p) => !p.retry).length : 0,
  );
  const roundTotal = $derived(round ? round.prompts.filter((p) => !p.retry).length : 0);
</script>

<section class="band" aria-labelledby="vc-title">
  <div class="wrap">
    <h2 id="vc-title" tabindex="-1" use:focusIf={session.moved}>Ten words a round</h2>
    <p class="intro">
      Real work sentences, one word at a time. Miss a word and it comes back until it sticks.
    </p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    {#if round}
      <div class="panel resume">
        <p>You have {roundName} in progress: word {roundWord} of {roundTotal}.</p>
        <button type="button" class="btn primary" onclick={() => session.continueRound()}>
          Continue round
        </button>
      </div>
    {/if}

    {#if round?.daily !== today}
      <section class="panel daily" aria-labelledby="vc-daily">
        <h3 id="vc-daily">Today’s challenge</h3>
        {#if done}
          <p>
            You got <strong>{done.correct} of {done.total}</strong> right first time, for
            <strong>{format(done.score)}</strong> points. A new challenge comes tomorrow.
          </p>
          <ShareResult result={done} url={session.shareUrl} />
        {:else}
          <p>The same ten words for everyone today, from every pack, with no timer.</p>
          <div class="actions">
            <button type="button" class="btn" onclick={() => session.startDaily()}>
              Play today’s challenge
            </button>
          </div>
          {#if round}
            <p class="meta">Starting it ends your round in progress.</p>
          {/if}
        {/if}
      </section>
    {/if}

    <fieldset>
      <legend>Pack</legend>
      <div class="choices packs">
        {#each rows as { pack, progress } (pack.id)}
          <label class="choice">
            <input
              type="radio"
              name="vc-pack"
              value={pack.id}
              checked={choice.packId === pack.id}
              onchange={() => session.choose(pack.id, choice.mode)}
            />
            <span class="name">{pack.title}</span>
            <span class="meta">{levelRange(pack.levels)}, {progress.total} words</span>
            <span class="progress">
              <Dots filled={Math.round(progress.mastery * TOP_BOX)} />
              <Stars count={progress.stars} />
            </span>
            <span class="meta">
              {#if progress.seen === 0}
                New to you
              {:else}
                {progress.seen} seen, {progress.due} due today
              {/if}
            </span>
          </label>
        {/each}
      </div>
    </fieldset>

    <fieldset>
      <legend>Mode</legend>
      <div class="choices modes">
        {#each modes as mode (mode.id)}
          <label class="choice">
            <input
              type="radio"
              name="vc-mode"
              value={mode.id}
              checked={choice.mode === mode.id}
              onchange={() => session.choose(choice.packId, mode.id)}
            />
            <span class="name">{mode.name}</span>
            <span class="meta">{mode.note}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    <label class="switch">
      <input
        type="checkbox"
        checked={session.vietnamese}
        onchange={(event) => session.setVietnamese(event.currentTarget.checked)}
      />
      <span>
        <span class="name">Show Vietnamese meanings</span>
        <span class="meta">
          After each answer, and as a hint before you answer, for {HINT_COST} points.
        </span>
      </span>
    </label>

    <div class="actions">
      <button type="button" class={['btn', !round && 'primary']} onclick={() => session.start()}>
        {round ? 'Start a new round' : 'Start round'}
      </button>
      <button type="button" class="btn" onclick={() => session.show('how')}>How to play</button>
      <button type="button" class="btn" onclick={() => session.show('review')}>
        Review deck ({deck})
      </button>
    </div>
  </div>
</div>

<style>
  .daily {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .daily h3 {
    font-size: var(--step-2);
  }
  .resume {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    background: var(--tint-yellow);
    font-weight: 600;
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }
  legend {
    padding: 0;
    margin-bottom: 10px;
    font-family: var(--vc-display);
    font-size: var(--step-2);
  }
  .choices {
    display: grid;
    gap: 12px;
  }
  .packs {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
  }
  .modes {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  }
  .choice,
  .switch {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    border: var(--border);
    border-radius: 14px;
    background: var(--vc-white);
    cursor: pointer;
  }
  .choice input {
    position: absolute;
    top: 14px;
    right: 14px;
    width: 22px;
    height: 22px;
    margin: 0;
    accent-color: var(--ink);
  }
  .choice:has(input:checked) {
    background: var(--tint-pink);
    box-shadow: inset 0 0 0 2px var(--ink);
  }
  .choice:has(input:focus-visible),
  .switch:has(input:focus-visible) {
    outline: 3px solid var(--blue);
    outline-offset: 3px;
  }
  .choice input:focus-visible,
  .switch input:focus-visible {
    outline: none;
  }
  .name {
    padding-right: 30px;
    font-family: var(--vc-display);
    font-size: var(--step-1);
  }
  .meta {
    color: var(--ink-3);
    font-size: var(--step--1);
    font-weight: 500;
  }
  .progress {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin: 4px 0;
  }
  .switch {
    flex-direction: row;
    align-items: flex-start;
    gap: 12px;
  }
  .switch input {
    flex: none;
    width: 22px;
    height: 22px;
    margin: 2px 0 0;
    accent-color: var(--ink);
  }
  .switch > span {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .switch .name {
    padding-right: 0;
  }
</style>
