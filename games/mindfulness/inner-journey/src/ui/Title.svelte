<!--
  The title: the game's name over the real river, the ways in, and the two languages. It works
  before the world has loaded, and without it.
-->
<script lang="ts">
  import { LANGUAGE_NAMES } from '../content/index.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
  const id = $props.id();

  const PANELS = ['journal', 'settings', 'about'] as const;

  const t = $derived(session.t);
</script>

<section class="title" aria-labelledby="title-{id}">
  <div class="words">
    <h2 id="title-{id}" tabindex="-1" use:focusIf={session.moved && !session.closed}>{t.title}</h2>
    <p class="pitch">{t.pitch}</p>

    {#if session.world === 'unsupported'}
      <p>{t.unsupported}</p>
    {:else if session.world === 'failed'}
      <p role="status">{t.failed}</p>
    {:else if session.slow}
      <p class="note">{t.slow}</p>
    {/if}
    <!-- Breathing needs no world, so it's always there. -->
    <div class="ways">
      {#if session.world === 'failed'}
        <button type="button" class="go" onclick={() => location.reload()}>{t.retry}</button>
      {:else if session.world !== 'unsupported'}
        <button type="button" class="go" onclick={() => session.begin()}>
          {session.save.chapter ? t.continue : t.begin}
        </button>
      {/if}
      <button
        type="button"
        class={session.world === 'unsupported' ? 'go' : 'quiet'}
        onclick={() => session.breathe()}
      >
        {t.breathe}
      </button>
    </div>
    <!-- All of it can be read and set without the walk. -->
    <div class="more">
      {#each PANELS as panel (panel)}
        <button
          type="button"
          use:focusIf={session.closed === panel}
          onclick={() => session.open(panel)}
        >
          {t[panel].name}
        </button>
      {/each}
    </div>
    <p class="note" role="status">{session.note?.(t) ?? ''}</p>

    <fieldset>
      <legend class="vh">{t.language}</legend>
      {#each LANGUAGE_NAMES as { id: language, name } (language)}
        <label lang={language}>
          <input
            type="radio"
            name="language-{id}"
            value={language}
            checked={session.settings.language === language}
            onchange={() => session.setLanguage(language)}
          />
          {name}
        </label>
      {/each}
    </fieldset>
  </div>
</section>

<style>
  .title {
    grid-area: 1 / 1;
    display: flex;
    align-items: flex-start;
    width: min(100%, 780px);
    max-height: 100%;
    overflow-y: auto;
    padding: clamp(24px, 6vh, 72px) clamp(20px, 6vw, 88px);
    /* Night behind the words, thinning out into the sky. The words end by 64%, where the panel is
       still dark enough for them over the brightest sky. The steps follow a curve: with only two,
       the eye sees a line where the fading starts. */
    background: linear-gradient(
      90deg,
      rgb(16 41 47 / 94%) 0%,
      rgb(16 41 47 / 90%) 46%,
      rgb(16 41 47 / 80%) 64%,
      rgb(16 41 47 / 55%) 76%,
      rgb(16 41 47 / 26%) 87%,
      rgb(16 41 47 / 7%) 95%,
      rgb(16 41 47 / 0%) 100%
    );
  }
  .words {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 22px;
    /* In the middle, unless there's more than fits: then it starts at the top. */
    margin-block: auto;
    /* Inside the dark part of the panel. */
    width: min(100%, 420px);
  }
  h2 {
    font: 700 clamp(2.75rem, 6vw, 4.5rem) / 1.05 var(--j-display);
    letter-spacing: -0.01em;
    text-wrap: balance;
  }
  .pitch {
    font-size: 1.1875rem;
    line-height: 1.6;
  }
  .note:empty {
    display: none;
  }
  fieldset {
    display: flex;
    flex-wrap: wrap;
    gap: 0 24px;
    margin: 0;
    padding: 0;
    border: 0;
  }
  label {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    font-weight: 600;
    cursor: pointer;
  }
  input {
    flex: none;
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--j-gold);
    cursor: pointer;
  }
  /* Quieter than the two ways in: words with a line under them. */
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 0 26px;
  }
  .more button {
    min-height: 44px;
    padding: 6px 0;
    border: 0;
    background: none;
    color: inherit;
    text-decoration: underline;
    text-decoration-color: var(--j-river);
    text-decoration-thickness: 2px;
    text-underline-offset: 6px;
  }
  .more button:hover {
    text-decoration-color: currentcolor;
  }

  /* A phone held sideways is low: less air, so that the languages are in sight too. */
  @media (max-height: 480px) {
    .title {
      padding-block: 16px;
    }
    .words {
      gap: 8px;
    }
    h2 {
      font-size: 2.125rem;
    }
    .pitch {
      font-size: 1rem;
      line-height: 1.5;
    }
  }
  @media (max-width: 480px), (max-width: 699px) and (min-height: 481px) {
    /* At the foot of the screen, so the sky keeps the rest of it. */
    .title {
      align-self: end;
      width: 100%;
      padding: 128px 20px 28px;
      background: linear-gradient(
        0deg,
        rgb(16 41 47 / 94%) 0%,
        rgb(16 41 47 / 84%) calc(100% - 128px),
        rgb(16 41 47 / 60%) calc(100% - 88px),
        rgb(16 41 47 / 28%) calc(100% - 48px),
        rgb(16 41 47 / 8%) calc(100% - 18px),
        rgb(16 41 47 / 0%) 100%
      );
      /* The thin part goes up with the words, so they're never on it. */
      background-attachment: local;
    }
    .words {
      gap: 16px;
      width: 100%;
    }
  }
  @media (forced-colors: active) {
    .title {
      background: Canvas;
    }
  }
</style>
