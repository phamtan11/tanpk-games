<!--
  The session summary, once you leave the table: hands, result and difficulty, with your biggest
  pot ever. A new session starts from here.
-->
<script lang="ts">
  import type { SessionRecord } from '../logic/stats.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { DIFFICULTY_NAMES, fmt, signed } from './words.ts';

  let { session, ended }: { session: Session; ended: SessionRecord } = $props();

  const hands = $derived(`${fmt(ended.hands)} ${ended.hands === 1 ? 'hand' : 'hands'}`);
  const verdict = $derived(
    ended.result > 0
      ? 'You left the table ahead.'
      : ended.result < 0
        ? 'You left the table behind. The summaries after each hand show where the chips went.'
        : 'You left the table even.',
  );
</script>

<section class="band" aria-labelledby="pk-over">
  <div class="wrap">
    <h2 id="pk-over" tabindex="-1" use:focusIf={true}>
      {signed(ended.result)} chips over {hands}
    </h2>
    <p class="intro">{verdict}</p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    <section class="panel" aria-labelledby="pk-over-session">
      <h3 id="pk-over-session">The session</h3>
      <dl class="stats">
        <div>
          <dt>Hands</dt>
          <dd>{fmt(ended.hands)}</dd>
        </div>
        <div>
          <dt>Result</dt>
          <dd>{signed(ended.result)}</dd>
        </div>
        <div>
          <dt>Difficulty</dt>
          <dd>{DIFFICULTY_NAMES[ended.difficulty]}</dd>
        </div>
        <div>
          <dt>Biggest pot you’ve won</dt>
          <dd>{fmt(session.save.stats.biggestPot)}</dd>
        </div>
      </dl>
      <p class="meta">The result is your chips at the end, minus every chip you bought in for.</p>
    </section>
    <div class="actions">
      <button type="button" class="btn primary" onclick={() => session.newSession()}>
        New session
      </button>
      <button type="button" class="btn" onclick={() => session.show('stats')}>Stats</button>
      <button type="button" class="btn" onclick={() => session.show('title')}>Done</button>
    </div>
  </div>
</div>

<style>
  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
    gap: 10px;
    margin: 0;
  }
  .stats div {
    padding: 10px 12px;
    background: var(--tint-green);
  }
  dt {
    font-size: var(--step--1);
    font-weight: 600;
  }
  dd {
    margin: 0;
    font-family: var(--pk-display);
    font-size: var(--step-1);
    font-weight: 700;
  }
</style>
