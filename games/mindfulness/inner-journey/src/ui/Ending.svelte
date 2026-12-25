<!--
  The end of the walk: someone sits by the pool, the picture draws back over the whole river, and
  one line comes up. Then one last question, as optional as the others, and two ways on.
-->
<script lang="ts">
  import { LINE } from '../logic/ending.ts';
  import { MAX_TEXT, tidy } from '../logic/journal.ts';
  import { isOver, type Meditation } from '../logic/meditation.ts';
  import { focusIf } from './focus.ts';
  import Panel from './Panel.svelte';
  import type { Session } from './session.svelte.ts';

  let { session, one }: { session: Session; one: Meditation } = $props();
  const id = $props.id();

  /** The answer is in the journal. There's room for one. */
  let saved = $state(false);
  let stay: HTMLElement | undefined = $state();
  // The button that saved it is gone: the keys go on from the next one.
  $effect(() => {
    if (saved) stay?.focus();
  });

  const t = $derived(session.t);
  const words = $derived(Boolean(tidy(session.answer)));

  const onkeydown = (event: KeyboardEvent) => {
    // The key that sat down may still be held.
    if (event.repeat && (event.code === 'Enter' || event.code === 'Space')) event.preventDefault();
    if (event.code !== 'Escape') return;
    event.preventDefault();
    session.requestPause();
  };
</script>

{#if !isOver(one)}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <section class="ending" aria-label={t.ending.name} tabindex="-1" use:focusIf={true} {onkeydown}>
    <p class="line" role="status">
      {#if one.active >= LINE}<span class="shown">{t.ending.line}</span>{/if}
    </p>
    <button type="button" class="quiet" onclick={() => session.hurry()}>{t.skip}</button>
  </section>
{:else}
  <Panel {session} label="ask-{id}">
    <p class="theme">{t.ending.line}</p>
    <h2 id="ask-{id}" tabindex="-1" use:focusIf={true}>{t.reflection.questions.ending}</h2>
    <p class="note" class:empty={!saved} role="status">{saved ? t.reflection.saved : ''}</p>
    {#if !saved && session.full}
      <p class="note">{t.reflection.full}</p>
    {:else if !saved}
      <div class="write">
        <textarea
          rows="3"
          maxlength={MAX_TEXT}
          aria-labelledby="ask-{id}"
          aria-describedby="note-{id}"
          bind:value={session.answer}></textarea>
        <p id="note-{id}" class="note">{t.reflection.note}</p>
      </div>
      <button
        type="button"
        class={words ? 'go' : 'quiet'}
        disabled={!words}
        onclick={() => (saved = session.keepLast())}
      >
        {t.reflection.save}
      </button>
    {/if}
    <div class="ways">
      <button
        type="button"
        class={words ? 'quiet' : 'go'}
        bind:this={stay}
        onclick={() => session.stay()}
      >
        {words ? t.ending.stayWithout : t.ending.stay}
      </button>
      <button type="button" class="quiet" onclick={() => session.toTitle()}>
        {words ? t.ending.leaveWithout : t.toTitle}
      </button>
    </div>
  </Panel>
{/if}

<style>
  .ending {
    grid-area: 1 / 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 18px;
    padding-bottom: max(28px, env(safe-area-inset-bottom));
    outline: none;
  }
  .line {
    display: flex;
    justify-content: center;
    width: 100%;
    min-height: 3.6rem;
    font: 700 clamp(1.5rem, 3.6vw, 2.125rem) / 1.35 var(--j-display);
    text-align: center;
  }
  .shown {
    align-self: center;
    max-width: 100%;
    padding: 12px clamp(28px, 12vw, 120px);
    background: linear-gradient(
      90deg,
      rgb(16 41 47 / 0%),
      rgb(16 41 47 / 84%) clamp(24px, 10vw, 100px),
      rgb(16 41 47 / 84%) calc(100% - clamp(24px, 10vw, 100px)),
      rgb(16 41 47 / 0%)
    );
    text-wrap: balance;
  }
  /* It takes no room yet, but it's there: a status that appears with its text may not be read. */
  .empty {
    position: absolute;
  }
  .theme {
    text-wrap: balance;
  }
  :global(.journey.motion) .shown {
    animation: appear 2.4s ease both;
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  @media (max-height: 480px) {
    .ending {
      gap: 10px;
      padding-bottom: 14px;
    }
    .line {
      min-height: 2.6rem;
      font-size: 1.25rem;
    }
    /* In the middle it would be over whoever sits there. */
    .ending > button {
      align-self: flex-end;
      margin-right: max(16px, env(safe-area-inset-right));
    }
  }
  @media (forced-colors: active) {
    .shown {
      border: 2px solid CanvasText;
      background: Canvas;
    }
  }
</style>
