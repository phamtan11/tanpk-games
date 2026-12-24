<!--
  The table's menu (docs/poker-concept.md, Screens): difficulty, speed, top up to 1,000, How to
  play, Leave table and New session.
-->
<script lang="ts">
  import { SPEEDS } from '../logic/save.ts';
  import { DIFFICULTIES } from '../logic/session.ts';
  import Choices from './Choices.svelte';
  import type { Session } from './session.svelte.ts';
  import { DIFFICULTY_HINTS, DIFFICULTY_NAMES, SPEED_HINTS, SPEED_NAMES } from './words.ts';

  let { session }: { session: Session } = $props();
</script>

<div class="menu" id="pk-menu" role="region" aria-label="Menu">
  <Choices
    dark
    legend="Difficulty"
    name="pk-menu-difficulty"
    options={DIFFICULTIES}
    value={session.save.difficulty}
    names={DIFFICULTY_NAMES}
    hints={DIFFICULTY_HINTS}
    onpick={(d) => session.setDifficulty(d)}
  />
  <Choices
    dark
    legend="Speed"
    name="pk-menu-speed"
    options={SPEEDS}
    value={session.save.speed}
    names={SPEED_NAMES}
    hints={SPEED_HINTS}
    onpick={(s) => session.setSpeed(s)}
  />
  <div class="actions">
    <button
      type="button"
      class="btn dark"
      aria-disabled={!session.canTopUp}
      onclick={() => session.topUp()}
    >
      Top up to 1,000
    </button>
    <button type="button" class="btn dark" onclick={() => session.show('how')}>How to play</button>
    <button type="button" class="btn dark" onclick={() => session.leave()}>Leave table</button>
    <button type="button" class="btn dark" onclick={() => session.newSession()}>New session</button>
  </div>
  <p class="meta">
    {#if session.playing}
      A new difficulty applies from the next hand. Top up works between hands. Leaving now, or
      starting a new session, folds this hand: the chips you’ve put in are lost.
    {:else}
      Top up works between hands, with less than 1,000 chips.
    {/if}
  </p>
</div>

<style>
  .menu {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px;
    border: 1px solid var(--pk-line);
    border-radius: 14px;
    background: var(--pk-seat);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .actions .btn {
    min-height: 44px;
    padding: 6px 14px;
  }
  .meta {
    color: var(--pk-muted);
    font-size: var(--step--1);
  }
</style>
