<!--
  A round's results as a row of squares, as in the share text: blue right, yellow right after a
  hint, white missed. Each square has its level, and a sign, so colour is never the only signal.
-->
<script lang="ts">
  import type { Result } from '../logic/scoring.ts';

  let { results, levels }: { results: readonly Result[]; levels: readonly number[] } = $props();

  const words: Record<Result, string> = {
    right: 'right',
    hint: 'right after a hint',
    wrong: 'missed',
  };
</script>

<ol class="squares" aria-label="Your grids">
  {#each results as result, i (i)}
    <li class={['square', result]}>
      <span class="level" aria-hidden="true">{levels[i]}</span>
      <span class="sign" aria-hidden="true">
        {result === 'wrong' ? '✗' : result === 'hint' ? '?' : '✓'}
      </span>
      <span class="visually-hidden">Grid {i + 1}, level {levels[i]}: {words[result]}</span>
    </li>
  {/each}
</ol>

<style>
  .squares {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .square {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border: var(--border);
    background: var(--white);
    color: var(--ink);
    font-family: var(--lc-display);
    line-height: 1;
  }
  .square.right {
    background: var(--blue);
    color: var(--white);
  }
  .square.hint {
    background: var(--yellow);
  }
  .level {
    font-size: var(--step--1);
  }
  .sign {
    font-size: var(--step-0);
  }
  @media (forced-colors: active) {
    .square.right,
    .square.hint {
      border-width: 4px;
    }
  }
</style>
