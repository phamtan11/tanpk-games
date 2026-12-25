<!--
  Let It Go: a leaf, with a word or without, and a line or two that nobody keeps. They lie over
  the leaf for a moment. Then there's only the leaf, on its way down the river in the scene, and
  three lines on the way.
-->
<script lang="ts">
  import { LEAF_WORDS } from '../content/ids.ts';
  import { MAX_TEXT, glimpse, tidy } from '../logic/journal.ts';
  import { WORDS_STAY, lineAt } from '../logic/leaf.ts';
  import type { Meditation } from '../logic/meditation.ts';
  import { focusIf } from './focus.ts';
  import Panel from './Panel.svelte';
  import ShowTime from './ShowTime.svelte';
  import Sitting from './Sitting.svelte';
  import type { Session } from './session.svelte.ts';

  let { session, one }: { session: Session; one: Meditation } = $props();
  const id = $props.id();

  const LINES = ['first', 'second', 'third'] as const;

  const t = $derived(session.t);
  const line = $derived(LINES[lineAt(one.active) ?? -1]);
  const words = $derived(glimpse(tidy(session.words)));
  const carried = $derived(one.active < WORDS_STAY && Boolean(session.word ?? words));
</script>

{#if one.state === 'ready'}
  <Panel {session} label="name-{id}">
    <h2 id="name-{id}" tabindex="-1" use:focusIf={true}>{t.leaf.name}</h2>
    <p>{t.leaf.text}</p>
    <fieldset class="choices">
      <legend>{t.leaf.carries}</legend>
      {#each [...LEAF_WORDS, undefined] as word (word)}
        <label>
          <input
            type="radio"
            name="word-{id}"
            value={word ?? ''}
            checked={session.word === word}
            onchange={() => (session.word = word)}
          />
          {word ? t.leaf.words[word] : t.leaf.none}
        </label>
      {/each}
    </fieldset>
    <div class="write">
      <label for="words-{id}">{t.leaf.write}</label>
      <textarea
        id="words-{id}"
        rows="2"
        maxlength={MAX_TEXT}
        aria-describedby="note-{id}"
        bind:value={session.words}></textarea>
      <p id="note-{id}" class="note">{t.leaf.note}</p>
    </div>
    <ShowTime {session} />
    <div class="ways">
      <button type="button" class="go" onclick={() => session.start()}>{t.leaf.go}</button>
      <button type="button" class="quiet" onclick={() => session.leave()}>
        {t.sitting.notNow}
      </button>
    </div>
  </Panel>
{:else}
  {#if carried}
    <div class="carried" class:short={!words}>
      {#if session.word}<p class="word">{t.leaf.words[session.word]}</p>{/if}
      {#if words}<p class="words">{words}</p>{/if}
    </div>
  {/if}
  <Sitting {session} {one} name={t.leaf.name} line={line && t.leaf.lines[line]} slow />
{/if}

<style>
  .carried {
    grid-area: 1 / 1;
    align-self: center;
    justify-self: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: min(100% - 40px, 560px);
    margin-bottom: 14vh;
    padding: 18px 40px;
    background: radial-gradient(
      closest-side,
      rgb(16 41 47 / 80%) 0%,
      rgb(16 41 47 / 72%) 60%,
      rgb(16 41 47 / 0%) 100%
    );
    text-align: center;
  }
  .word {
    font: 700 clamp(1.75rem, 5vw, 2.5rem) / 1.2 var(--j-display);
  }
  .words {
    font-size: 1.125rem;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  /* The same nine seconds as WORDS_STAY. A pause stops them, because it stops the clock that takes
     them away; the fading is only for the eye. */
  :global(.journey.motion) .carried {
    animation: carried 9s ease both;
  }
  @keyframes carried {
    0%,
    100% {
      opacity: 0;
    }
    12%,
    72% {
      opacity: 1;
    }
  }
  @media (forced-colors: active) {
    .carried {
      border: 2px solid CanvasText;
      background: Canvas;
    }
  }
</style>
