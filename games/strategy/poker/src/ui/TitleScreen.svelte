<!--
  The title card: continue the session, or start a new one, at the difficulty picked here. Also
  How to play and Stats (docs/poker-concept.md, Screens).
-->
<script lang="ts">
  import { YOU } from '../logic/players.ts';
  import { DIFFICULTIES } from '../logic/session.ts';
  import Choices from './Choices.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { DIFFICULTY_HINTS, DIFFICULTY_NAMES, fmt } from './words.ts';

  let { session }: { session: Session } = $props();

  const table = $derived(session.table);
  const where = $derived.by(() => {
    if (!table) return '';
    const chips = `${fmt(table.stacks[YOU]!)} chips`;
    return table.hands === 0 ? `A new session, ${chips}` : `Hand ${table.hands}, ${chips}`;
  });
</script>

<section class="band" aria-labelledby="pk-title">
  <div class="wrap">
    <h2 id="pk-title" tabindex="-1" use:focusIf={session.moved}>Take a seat</h2>
    <p class="intro">Four opponents, four styles. Count the odds, read the bets, make the call.</p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    {#if session.notice}
      <p class="panel notice" role="status">{session.notice}</p>
    {/if}

    {#if table}
      <div class="panel resume">
        <p>Your session: {where}.</p>
        <button type="button" class="btn primary" onclick={() => session.continueSession()}>
          Continue
        </button>
      </div>
    {/if}

    <section class="panel" aria-labelledby="pk-new">
      <h3 id="pk-new">A session</h3>
      <p>
        You and four computer players start with 1,000 chips each. Blinds are 10 and 20, and the
        session lasts until you leave the table.
      </p>
      <Choices
        legend="Difficulty"
        name="pk-difficulty"
        options={DIFFICULTIES}
        value={session.save.difficulty}
        names={DIFFICULTY_NAMES}
        hints={DIFFICULTY_HINTS}
        onpick={(d) => session.setDifficulty(d)}
      />
      <div class="actions">
        <button
          type="button"
          class={['btn', !table && 'primary']}
          onclick={() => session.newSession()}
        >
          New session
        </button>
        <button type="button" class="btn" onclick={() => session.show('how')}>How to play</button>
        <button type="button" class="btn" onclick={() => session.show('stats')}>Stats</button>
      </div>
      {#if table}
        <p class="meta">A new session ends the one in progress, and records it in your stats.</p>
      {/if}
      <p class="meta">Chips are only for play: no money, nothing to buy, nothing to win.</p>
    </section>
  </div>
</div>

<style>
  .notice {
    background: var(--tint-yellow);
    font-weight: 600;
  }
  .resume {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    background: var(--tint-green);
    font-weight: 600;
  }
</style>
