<!--
  The title: the game's name over the real sky, one button to walk, and the two languages. It
  works before the world has loaded, and without it.
-->
<script lang="ts">
  import { LANGUAGE_NAMES } from '../content/index.ts';
  import { QUALITIES, type QualitySetting } from '../logic/save.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
  const id = $props.id();

  const t = $derived(session.t);
</script>

<section class="title" aria-labelledby="title-{id}">
  <div class="words">
    <h2 id="title-{id}" tabindex="-1" use:focusIf={session.moved}>{t.title}</h2>
    <p class="pitch">{t.pitch}</p>

    {#if session.world === 'unsupported'}
      <p>{t.unsupported}</p>
    {:else if session.world === 'failed'}
      <p role="status">{t.failed}</p>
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
    <p class="kept" role="status">{session.kept ? t.reflection.saved : ''}</p>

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

    <label class="graphics">
      {t.graphics}
      <select
        value={session.save.settings.quality}
        onchange={(event) => session.setQuality(event.currentTarget.value as QualitySetting)}
      >
        {#each QUALITIES as quality (quality)}
          <option value={quality}>{t.qualities[quality]}</option>
        {/each}
      </select>
    </label>
  </div>
</section>

<style>
  .title {
    grid-area: 1 / 1;
    display: flex;
    align-items: center;
    width: min(100%, 780px);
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
  .kept:empty {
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
  .graphics {
    cursor: default;
  }
  select {
    min-height: 44px;
    padding: 6px 12px;
    border: 2px solid var(--j-river);
    border-radius: 0;
    background: var(--j-night);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  select:hover {
    border-color: var(--j-mist);
  }

  @media (max-width: 699px) {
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
