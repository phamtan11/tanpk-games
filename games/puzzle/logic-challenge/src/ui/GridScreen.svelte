<!--
  A grid in play: the round's progress, level and points, the board with its gap, the four
  pieces (keys 1 to 4), the hint, then the feedback after a pick. All of it on the puzzle blue,
  with the drafting lines only around the board, where there's no text.
-->
<script lang="ts">
  import { TOP_LEVEL, type Grid } from '../logic/generator.ts';
  import { describe } from '../logic/pieces.ts';
  import { roundLength, score } from '../logic/round.ts';
  import { HINT_POINTS_PER_LEVEL } from '../logic/scoring.ts';
  import Feedback from './Feedback.svelte';
  import Piece from './Piece.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session, grid }: { session: Session; grid: Grid } = $props();

  const round = $derived(session.save.round);
  const picked = $derived(session.picked);
  const hint = $derived(session.hint);
  const index = $derived((round?.results.length ?? 1) - (picked ? 1 : 0));
  const total = $derived(round ? roundLength(round) : 0);
  const where = $derived(
    round?.mode === 'daily'
      ? `Today’s grids: grid ${index + 1} of ${total}`
      : `Grid ${index + 1} of ${total}`,
  );
  const points = $derived(round ? score(round) : 0);
  const crossed = $derived(hint?.crossed ?? []);
  const rungs = [...Array(TOP_LEVEL).keys()];
  const place = (i: number) => `Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}`;
</script>

<section class="stage" aria-labelledby="lc-ask">
  <div class="wrap">
    <div class="status">
      <p class="count">{where}</p>
      <p class="level">
        <span class="ladder" aria-hidden="true">
          {#each rungs as step (step)}
            <span class="rung" class:on={step < grid.level}></span>
          {/each}
        </span>
        <span>Level {grid.level}<span class="visually-hidden">{` of ${TOP_LEVEL}`}</span></span>
      </p>
      <p class="points">
        <span class="value">{points.toLocaleString('en')}</span> points
      </p>
    </div>

    {#key `${round?.seed}:${index}`}
      <div class="layout">
        <div class="field">
          <div class="board" role="group" aria-label="The grid">
            {#each grid.cells as cell, i (i)}
              {#if i !== grid.gap}
                <div class="cell" role="img" aria-label="{place(i)}: {describe(cell)}">
                  <Piece piece={cell} />
                </div>
              {:else if picked}
                <div
                  class="cell answer"
                  role="img"
                  aria-label="{place(i)}, the missing piece: {describe(cell)}"
                  data-answer
                >
                  <Piece piece={cell} />
                </div>
              {:else}
                <div class="cell gap" role="img" aria-label="{place(i)}: the gap" data-gap>
                  <span aria-hidden="true">?</span>
                </div>
              {/if}
            {/each}
          </div>
        </div>

        <div class="side">
          <h2 id="lc-ask" class="ask" tabindex="-1" use:focusIf={true}>
            Which piece fills the gap?
          </h2>

          <div class="pieces" role="group" aria-label="Pieces">
            {#each grid.options as option, i (i)}
              {@const right = picked !== undefined && i === grid.answer}
              {@const wrong = picked !== undefined && i === picked.pick && !right}
              {@const off = crossed.includes(i)}
              {@const mark = right
                ? 'Right piece'
                : wrong
                  ? 'Your pick'
                  : off && !picked
                    ? 'Crossed off'
                    : ''}
              <button
                type="button"
                class="option"
                class:right
                class:wrong
                class:off
                class:dim={picked !== undefined && !right && !wrong}
                aria-disabled={picked !== undefined || off ? 'true' : undefined}
                aria-keyshortcuts={String(i + 1)}
                onclick={() => session.pick(i)}
              >
                <!-- The name in one piece: "Piece 1: 2 small half-filled triangles, Right piece". -->
                <span class="visually-hidden">
                  {`Piece ${i + 1}: ${describe(option)}${mark ? `, ${mark}` : ''}`}
                </span>
                <span class="key" aria-hidden="true">{i + 1}</span>
                <span class="picture"><Piece piece={option} /></span>
                {#if mark}
                  <span class={['mark', right ? 'positive' : 'negative']} aria-hidden="true">
                    <svg viewBox="0 0 24 24" focusable="false">
                      {#if right}
                        <path d="M4 12.5l5 5L20 6.5" />
                      {:else}
                        <path d="M6 6l12 12M18 6L6 18" />
                      {/if}
                    </svg>
                    <span>{mark}</span>
                  </span>
                {/if}
              </button>
            {/each}
          </div>

          {#if picked}
            <Feedback {session} {grid} {picked} />
          {:else}
            <div class="help">
              <button
                type="button"
                class="btn"
                aria-disabled={hint ? 'true' : undefined}
                aria-keyshortcuts="H"
                onclick={() => session.useHint()}
              >
                {hint ? 'Hint shown' : 'Show a hint'}
              </button>
              <p class="note">
                {#if hint}
                  This grid now scores {(HINT_POINTS_PER_LEVEL * grid.level).toLocaleString('en')} points.
                {:else}
                  A hint shows one rule and crosses off two pieces. The grid then scores half.
                {/if}
              </p>
            </div>
            {#if hint}
              <section class="panel hint" aria-labelledby="lc-hint" data-hint>
                <h3 id="lc-hint">Hint</h3>
                <p>{hint.text}</p>
                <p>Two pieces break it, so they’re crossed off. Find one more rule.</p>
              </section>
            {/if}
          {/if}
        </div>
      </div>
    {/key}
  </div>
</section>

<style>
  .stage {
    flex: 1;
    padding: 20px var(--margin) 0;
    color: var(--white);
  }
  .status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 20px;
    margin-bottom: 18px;
    font-weight: 600;
  }
  .count {
    font-family: var(--lc-display);
    font-size: var(--step-1);
  }
  .level {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .ladder {
    display: flex;
    gap: 3px;
  }
  .rung {
    width: 12px;
    height: 12px;
    border: 2px solid var(--white);
  }
  .rung.on {
    background: var(--white);
  }
  .points {
    margin-left: auto;
  }
  .points .value {
    font-family: var(--lc-display);
    font-size: var(--step-2);
    font-variant-numeric: tabular-nums;
  }

  .layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 22px;
    align-items: start;
  }
  @media (min-width: 880px) {
    .layout {
      grid-template-columns: minmax(0, 440px) minmax(0, 1fr);
      gap: 36px;
    }
  }

  /* Drafting lines, behind the board only: never behind text (white on blue is 4.7:1). */
  .field {
    width: min(100%, 440px);
    padding: 12px;
    background-image:
      linear-gradient(rgb(255 255 255 / 0.16) 1px, transparent 1px),
      linear-gradient(90deg, rgb(255 255 255 / 0.16) 1px, transparent 1px);
    background-size: 22px 22px;
    background-position: -1px -1px;
  }
  .board {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    padding: 8px;
    background: var(--ink);
  }
  .cell {
    position: relative;
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    background: var(--white);
    color: var(--ink);
  }
  .cell.gap {
    background: var(--ink);
    border: 3px dashed var(--white);
    color: var(--white);
    font-family: var(--lc-display);
    font-size: var(--step-4);
  }
  .cell.answer {
    outline: 5px solid var(--yellow);
    outline-offset: -5px;
  }

  .side {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .ask {
    font-size: var(--step-2);
  }
  .pieces {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }
  @media (max-width: 479px) {
    .pieces {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
  }
  .option {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    min-width: 0;
    padding: 6px 6px 8px;
    border: var(--border);
    border-radius: 0;
    background: var(--white);
    box-shadow: var(--shadow-press);
    color: var(--ink);
    font: inherit;
    cursor: pointer;
  }
  .key {
    align-self: flex-start;
    padding: 2px 8px;
    background: var(--ink);
    color: var(--white);
    font-family: var(--lc-display);
    font-size: var(--step--1);
    line-height: 1.4;
  }
  .picture {
    display: block;
    aspect-ratio: 1;
  }
  .mark {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 2px 4px;
    border: var(--border);
    font-size: var(--step--1);
    font-weight: 700;
    line-height: 1.3;
    text-align: center;
  }
  .mark.positive {
    background: var(--positive);
  }
  .mark.negative {
    background: var(--negative);
  }
  .mark svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ink);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .option[aria-disabled='true'] {
    box-shadow: none;
    cursor: default;
  }
  .option.off .picture,
  .option.dim .picture {
    opacity: 0.35;
  }
  .option.right {
    outline: 5px solid var(--yellow);
    outline-offset: -2px;
  }

  .help {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }
  .note {
    flex: 1 1 16ch;
    font-size: var(--step--1);
  }
  .hint h3 {
    font-size: var(--step-1);
  }
  .hint {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  /* High contrast modes drop fills: the ladder and the answer switch to system colours. */
  @media (forced-colors: active) {
    .rung.on {
      forced-color-adjust: none;
      background: CanvasText;
    }
    .cell.answer,
    .option.right {
      outline-color: Highlight;
    }
    .mark svg {
      stroke: CanvasText;
    }
  }

  :global(.logic.motion) .option {
    transition:
      transform var(--dur-press) ease,
      box-shadow var(--dur-press) ease;
  }
  :global(.logic.motion) .option:not([aria-disabled='true']):hover {
    transform: translate(-2px, -2px);
    box-shadow: var(--shadow-lift);
  }
  :global(.logic.motion) .option:not([aria-disabled='true']):active {
    transform: translate(2px, 2px);
    box-shadow: 0 0 0 var(--ink);
  }
  /* The right piece drops into the gap. With reduced motion it's an instant swap. */
  :global(.logic.motion) .cell.answer {
    animation: drop 300ms var(--ease-out);
  }
  @keyframes drop {
    from {
      opacity: 0.4;
      transform: translate(6px, -12px) scale(0.92);
    }
  }
</style>
