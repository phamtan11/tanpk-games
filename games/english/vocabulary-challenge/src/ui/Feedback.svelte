<!--
  After every answer (docs/first-games-concept.md, "Round structure"): right or not and the points,
  what a wrong pick means, the word's meaning, its Vietnamese gloss if the player wants it,
  a common pairing, and "Next word". The completed sentence is on the card above.
-->
<script lang="ts">
  import { isLastPrompt, type Round } from '../logic/round.ts';
  import { multiplier } from '../logic/scoring.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { pairingFor, pickedWord } from './words.ts';

  let { session, round }: { session: Session; round: Round } = $props();

  const record = $derived(round.answers.at(-1));
  const question = $derived(round.question);
  const word = $derived(session.word);
  const answer = $derived(question.options[question.answer] ?? '');
  const picked = $derived(pickedWord(question, session.picked));
  const pairing = $derived(word ? pairingFor(word, question) : undefined);
  const times = $derived(multiplier(round.streak));
  const result = $derived(record?.correct ? 'Right' : record?.timedOut ? 'Time’s up' : 'Not quite');
</script>

<section
  class="feedback panel"
  class:right={record?.correct}
  aria-labelledby="vc-result"
  data-feedback
>
  <h3 id="vc-result" tabindex="-1" use:focusIf={true}>
    {result}
    {#if record?.retry}
      <span class="chip">Practice, no points</span>
    {:else if record?.correct}
      <span class="chip positive">+{record.points}</span>
      {#if times > 1}<span class="chip">×{times} streak</span>{/if}
    {/if}
  </h3>

  {#if record && !record.correct}
    {#if question.type === 'meaning'}
      <p>It means: <strong>{answer}</strong></p>
      {#if picked}
        <p class="aside">The meaning you picked is for “{picked.lemma}”.</p>
      {/if}
    {:else}
      <p>The answer is <strong>{answer}</strong>.</p>
      {#if picked}
        <p class="aside">“{picked.lemma}” means: {picked.definition.replace(/\.$/, '')}.</p>
      {/if}
    {/if}
  {/if}

  {#if word}
    <div class="word">
      <p class="lemma">
        <span class="headword">{word.lemma}</span>
        <span class="ipa">{word.ipa}</span>
        <span class="pos">{word.pos}</span>
      </p>
      <p>{word.definition}</p>
      {#if session.vietnamese}
        <p lang="vi">Tiếng Việt: <strong>{word.vi}</strong></p>
      {/if}
      {#if pairing}
        <p>Goes with: <strong>{pairing}</strong></p>
      {/if}
    </div>
  {/if}

  <div class="actions">
    <button type="button" class="btn primary" onclick={() => session.next()}>
      {isLastPrompt(round) ? 'See your score' : 'Next word'}
    </button>
  </div>
</section>

<style>
  .feedback {
    display: flex;
    flex-direction: column;
    gap: 12px;
    border-top-width: 10px;
    border-top-color: var(--negative);
    border-top-style: solid;
  }
  .feedback.right {
    border-top-color: var(--positive);
  }
  h3 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
    font-size: var(--step-3);
  }
  .aside {
    color: var(--ink-3);
  }
  .word {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--tint-pink);
  }
  .lemma {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
  .headword {
    font-family: var(--vc-display);
    font-size: var(--step-2);
  }
  .ipa,
  .pos {
    color: var(--ink-3);
    font-size: var(--step--1);
  }
  .pos {
    font-style: italic;
  }
  .actions {
    padding-top: 4px;
  }
</style>
