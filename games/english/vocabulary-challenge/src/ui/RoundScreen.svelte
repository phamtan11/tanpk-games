<!--
  A round in play: progress, score and streak on the pink band (and the Sprint timer), the word
  card, the four answer tiles, then the feedback after each answer.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { Tween } from 'svelte/motion';
  import type { QuestionType } from '../logic/questions.ts';
  import type { Round } from '../logic/round.ts';
  import { HINT_COST, multiplier, SPRINT_SECONDS } from '../logic/scoring.ts';
  import Feedback from './Feedback.svelte';
  import Sentence from './Sentence.svelte';
  import { focusIf } from './focus.ts';
  import { SPRINT_MS, type Session } from './session.svelte.ts';

  let { session, round }: { session: Session; round: Round } = $props();

  const asks: Record<QuestionType, string> = {
    gap: 'Which word fills the gap?',
    meaning: 'What does the highlighted word mean here?',
    collocation: 'Which word completes this pairing?',
  };
  /** The timer turns orange for the last seconds. */
  const LOW_SECONDS = 3;

  const question = $derived(round.question);
  const prompt = $derived(round.prompts[round.index]);
  const total = $derived(round.prompts.filter((p) => !p.retry).length);
  const number = $derived(round.prompts.slice(0, round.index + 1).filter((p) => !p.retry).length);
  const times = $derived(multiplier(round.streak));
  const reduced = $derived(session.settings.reducedMotion);

  // The score counts up to its new value (visual-design-system.md §4), at once with reduced motion.
  const score = new Tween(
    untrack(() => round.score),
    { duration: 450, easing: cubicOut },
  );
  $effect(() => {
    void score.set(round.score, { duration: reduced ? 0 : 450 });
  });

  const seconds = $derived(Math.ceil(session.msLeft / 1000));
  // With reduced motion the bar steps once a second instead of gliding.
  const fraction = $derived(reduced ? seconds / SPRINT_SECONDS : session.msLeft / SPRINT_MS);
</script>

<section class="band" aria-label="Round">
  <div class="wrap">
    <div class="status">
      <p class="count">
        Word {number} of {total}
        {#if prompt?.retry}<span class="chip">Practice</span>{/if}
      </p>
      <p class="score">
        <span class="label">Score</span>
        <span class="value">{Math.round(score.current).toLocaleString('en')}</span>
      </p>
      {#if round.streak >= 2}
        <p class="chip streak">
          {round.streak} in a row{#if times > 1}, ×{times}{/if}
        </p>
      {/if}
    </div>
    {#if session.timed && !round.answered}
      <div class="timer" class:low={seconds <= LOW_SECONDS}>
        <span class="track"><span class="fill" style:transform="scaleX({fraction})"></span></span>
        <span class="seconds" role="timer" aria-label="{seconds} seconds left">{seconds}s</span>
      </div>
    {/if}
  </div>
</section>

<div class="content">
  {#key round.index}
    <div class="wrap">
      <article class="card" aria-labelledby="vc-ask">
        <h2 id="vc-ask" class="ask" tabindex="-1" use:focusIf={true}>{asks[question.type]}</h2>
        <p class="sentence">
          <Sentence
            text={question.text}
            span={question.span}
            show={question.type === 'meaning' ? 'mark' : round.answered ? 'filled' : 'gap'}
          />
        </p>
        {#if session.vietnamese && !round.answered && session.word}
          {#if session.peeked}
            <p class="hint" lang="vi">Tiếng Việt: {session.word.vi}</p>
          {:else}
            <button type="button" class="btn small peek" onclick={() => session.peek()}>
              Peek at the Vietnamese{#if !prompt?.retry}, −{HINT_COST} points{/if}
            </button>
          {/if}
        {/if}
      </article>

      <div class="tiles" class:long={question.type === 'meaning'} role="group" aria-label="Answers">
        {#each question.options as option, i (i)}
          {@const right = round.answered && i === question.answer}
          {@const wrong = round.answered && i === session.picked && !right}
          <button
            type="button"
            class="tile"
            class:right
            class:wrong
            disabled={round.answered}
            aria-keyshortcuts={String(i + 1)}
            onclick={() => session.pick(i)}
          >
            <span class="key" aria-hidden="true">{i + 1}</span>
            <span class="option">{option}</span>
            {#if right}
              <svg class="sign" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M4 12.5l5 5L20 6.5" />
              </svg>
              <span class="visually-hidden">: the answer</span>
            {:else if wrong}
              <svg class="sign" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <span class="visually-hidden">: your pick</span>
            {/if}
          </button>
        {/each}
      </div>

      {#if round.answered}
        <Feedback {session} {round} />
      {/if}
    </div>
  {/key}
</div>

<style>
  .status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 18px;
  }
  .count {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--vc-display);
    font-size: var(--step-1);
  }
  .score {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-left: auto;
    font-family: var(--vc-display);
  }
  .score .label {
    font-size: var(--step-0);
  }
  .score .value {
    min-width: 3ch;
    font-size: var(--step-3);
    line-height: 1;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .streak {
    background: var(--yellow);
  }
  .timer {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 14px;
  }
  .track {
    flex: 1;
    height: 14px;
    overflow: hidden;
    border: var(--border);
    border-radius: 999px;
    background: var(--vc-white);
  }
  .fill {
    display: block;
    height: 100%;
    background: var(--yellow);
    transform-origin: left center;
  }
  .low .fill {
    background: var(--orange);
  }
  .seconds {
    min-width: 3ch;
    font-family: var(--vc-display);
    font-size: var(--step-1);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .content {
    margin-top: -6px;
  }
  .card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    padding: 22px 24px 24px;
    background: var(--vc-white);
    border: var(--border);
    border-radius: 20px;
    box-shadow: 8px 8px 0 var(--ink);
    transform: rotate(-1.2deg);
  }
  .ask {
    font-size: var(--step-0);
    color: var(--ink-3);
  }
  .sentence {
    font-size: var(--step-2);
    font-weight: 600;
    line-height: 1.45;
  }
  .hint {
    padding: 6px 12px;
    border-radius: 10px;
    background: var(--tint-pink);
    font-weight: 600;
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
  .tiles.long {
    grid-template-columns: minmax(0, 1fr);
  }
  .tile {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 64px;
    padding: 12px 14px;
    border: var(--border);
    border-radius: 14px;
    background: var(--vc-white);
    box-shadow: var(--vc-press);
    color: var(--ink);
    font: inherit;
    font-size: var(--step-1);
    font-weight: 600;
    line-height: 1.3;
    text-align: left;
    cursor: pointer;
  }
  .long .tile {
    font-size: var(--step-0);
  }
  .key {
    flex: none;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border: var(--border);
    border-radius: 50%;
    font-family: var(--vc-display);
    font-size: var(--step--1);
  }
  .option {
    flex: 1;
    overflow-wrap: anywhere;
  }
  .sign {
    flex: none;
    width: 24px;
    height: 24px;
    fill: none;
    stroke: var(--ink);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .tile:disabled {
    box-shadow: none;
    cursor: default;
  }
  .tile:disabled:not(.right, .wrong) {
    opacity: 0.55;
  }
  .tile.right {
    background: var(--positive);
  }
  .tile.wrong {
    background: var(--negative);
  }

  /* High contrast modes drop fills: draw the timer bar and the answer marks in the text colour. */
  @media (forced-colors: active) {
    .fill,
    .low .fill {
      forced-color-adjust: none;
      background: CanvasText;
    }
    .sign {
      stroke: CanvasText;
    }
  }

  :global(.vocab.motion) .tile {
    transition:
      transform var(--dur-press) ease,
      box-shadow var(--dur-press) ease;
  }
  :global(.vocab.motion) .tile:not(:disabled):hover {
    transform: translate(-2px, -2px);
    box-shadow: var(--vc-lift);
  }
  :global(.vocab.motion) .tile:not(:disabled):active {
    transform: translate(2px, 2px);
    box-shadow: 0 0 0 var(--ink);
  }
  :global(.vocab.motion) .tile.right,
  :global(.vocab.motion) .tile.wrong {
    animation: pop var(--dur-feedback) var(--vc-pop);
  }
  :global(.vocab.motion) .card {
    animation: deal var(--dur-feedback) var(--ease-out);
  }
  @keyframes pop {
    from {
      transform: scale(0.9);
    }
  }
  @keyframes deal {
    from {
      opacity: 0;
      transform: translateY(12px) rotate(1deg);
    }
  }

  @media (max-width: 699px) {
    .card {
      padding: 18px 18px 20px;
    }
    .sentence {
      font-size: var(--step-1);
    }
    .tiles {
      gap: 12px;
    }
    .tile {
      gap: 10px;
      padding: 10px 12px;
      font-size: var(--step-0);
    }
  }
</style>
