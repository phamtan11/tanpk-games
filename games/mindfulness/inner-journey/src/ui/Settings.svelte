<!--
  Everything that can be set, and it counts at once. The sound switch, less motion and the
  language belong to every game on the site. The way to start over is at the end, and asks first.
-->
<script lang="ts">
  import { LANGUAGE_NAMES } from '../content/index.ts';
  import { QUALITIES, SENSITIVITY, type QualitySetting } from '../logic/save.ts';
  import { focusIf } from './focus.ts';
  import Sheet from './Sheet.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
  const id = $props.id();

  const VOLUMES = ['master', 'music', 'ambience', 'effects'] as const;

  /** They're about to start over; or they were, and kept their walk. */
  let sure = $state(false);
  let kept = $state(false);
  let journalToo = $state(false);

  const t = $derived(session.t.settings);
  const now = $derived(session.save.settings);
  const { language, sound, reducedMotion } = $derived(session.settings);
  const written = $derived(session.save.sessions.length + session.save.reflections.length > 0);

  const percent = (value: number) => `${Math.round(100 * value)}%`;
</script>

<Sheet {session} name={t.name} back={session.t.back}>
  <div class="groups">
    <fieldset class="choices">
      <legend>{t.language}</legend>
      {#each LANGUAGE_NAMES as { id: code, name } (code)}
        <label lang={code}>
          <input
            type="radio"
            name="language-{id}"
            value={code}
            checked={language === code}
            onchange={() => session.setLanguage(code)}
          />
          {name}
        </label>
      {/each}
    </fieldset>

    <fieldset>
      <legend>{t.sounds}</legend>
      <label class="tick">
        <input
          type="checkbox"
          checked={sound}
          onchange={(event) => session.setForAll({ sound: event.currentTarget.checked })}
        />
        {t.sound}
      </label>
      {#each VOLUMES as volume (volume)}
        <div class="slide">
          <label for="{volume}-{id}">{t[volume]}</label>
          <output for="{volume}-{id}" aria-hidden="true">{percent(now[volume])}</output>
          <!-- One note when it's let go, to hear how loud that is. -->
          <input
            id="{volume}-{id}"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={now[volume]}
            aria-valuetext={percent(now[volume])}
            oninput={(event) => session.set({ [volume]: event.currentTarget.valueAsNumber })}
            onchange={() => {
              if (volume === 'master' || volume === 'effects') session.sample();
            }}
          />
        </div>
      {/each}
    </fieldset>

    <fieldset>
      <legend>{t.looking}</legend>
      <div class="slide">
        <label for="speed-{id}">{t.sensitivity}</label>
        <output for="speed-{id}" aria-hidden="true">{percent(now.sensitivity)}</output>
        <input
          id="speed-{id}"
          type="range"
          min={SENSITIVITY.min}
          max={SENSITIVITY.max}
          step="0.05"
          value={now.sensitivity}
          aria-valuetext={percent(now.sensitivity)}
          oninput={(event) => session.set({ sensitivity: event.currentTarget.valueAsNumber })}
        />
      </div>
      <label class="tick">
        <input
          type="checkbox"
          checked={now.invertY}
          onchange={(event) => session.set({ invertY: event.currentTarget.checked })}
        />
        {t.invertY}
      </label>
      <label class="tick">
        <input
          type="checkbox"
          checked={now.smoothCamera}
          onchange={(event) => session.set({ smoothCamera: event.currentTarget.checked })}
        />
        {t.smoothCamera}
      </label>
    </fieldset>

    <fieldset>
      <legend>{t.picture}</legend>
      <label class="pick">
        {t.graphics}
        <select
          value={now.quality}
          onchange={(event) =>
            session.set({ quality: event.currentTarget.value as QualitySetting })}
        >
          {#each QUALITIES as quality (quality)}
            <option value={quality}>{t.qualities[quality]}</option>
          {/each}
        </select>
      </label>
      <label class="tick">
        <input
          type="checkbox"
          checked={reducedMotion}
          onchange={(event) => session.setForAll({ reducedMotion: event.currentTarget.checked })}
        />
        {t.reducedMotion}
      </label>
    </fieldset>

    {#if session.save.chapter || written}
      <section aria-labelledby="over-{id}">
        <h3 id="over-{id}">{t.startOver}</h3>
        <p id="what-{id}">{t.startOverText}</p>
        {#if sure}
          {#if written}
            <label class="tick">
              <input type="checkbox" bind:checked={journalToo} />
              {t.journalToo}
            </label>
          {/if}
          <div class="ways">
            <button
              type="button"
              class="quiet"
              use:focusIf={true}
              onclick={() => {
                sure = journalToo = false;
                kept = true;
              }}
            >
              {t.keepWalk}
            </button>
            <button type="button" class="quiet" onclick={() => session.startOver(journalToo)}>
              {t.startOverSure}
            </button>
          </div>
        {:else}
          <button
            type="button"
            class="quiet"
            aria-describedby="what-{id}"
            use:focusIf={kept}
            onclick={() => (sure = true)}
          >
            {t.startOver}
          </button>
        {/if}
      </section>
    {/if}
  </div>
</Sheet>

<style>
  .groups,
  fieldset,
  section {
    display: flex;
    flex-direction: column;
  }
  .groups {
    gap: 32px;
    line-height: 1.5;
  }
  fieldset {
    gap: 8px;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }
  .choices {
    flex-flow: row wrap;
  }
  section {
    align-items: flex-start;
    gap: 14px;
  }
  legend,
  .choices legend,
  h3 {
    margin: 0;
    padding: 0 0 6px;
    font: 700 1.375rem / 1.25 var(--j-display);
    color: var(--j-gold);
  }
  .tick,
  .pick {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
  }
  .tick {
    cursor: pointer;
  }
  .tick input {
    flex: none;
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--j-gold);
    cursor: pointer;
  }
  .slide {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 16px;
  }
  output {
    font-variant-numeric: tabular-nums;
  }
  .slide input {
    grid-column: 1 / -1;
    width: 100%;
    height: 36px;
    margin: 0;
    accent-color: var(--j-gold);
    cursor: pointer;
  }
  .pick {
    flex-wrap: wrap;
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
  @media (forced-colors: active) {
    legend,
    .choices legend,
    h3 {
      color: CanvasText;
    }
  }
</style>
