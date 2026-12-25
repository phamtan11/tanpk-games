<!--
  What's on the screen while a meditation goes on: one line, the time left for whoever asked for
  it, and a way to end it here. Pause and the sound are in the play page's own bar.
-->
<script lang="ts">
  import { timeLeft, type Meditation } from '../logic/meditation.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let {
    session,
    one,
    name,
    line,
    slow = false,
    dusk = false,
  }: {
    session: Session;
    one: Meditation;
    name: string;
    /** It's read out whenever it changes. */
    line: string | undefined;
    /** It comes and goes over seconds. */
    slow?: boolean;
    /** The picture is darker towards its edges. */
    dusk?: boolean;
  } = $props();

  const t = $derived(session.t);

  const onkeydown = (event: KeyboardEvent) => {
    // The key that began it may still be down, and mustn't end it at once.
    if (event.repeat && (event.code === 'Enter' || event.code === 'Space')) event.preventDefault();
    if (event.code !== 'Escape') return;
    event.preventDefault();
    session.requestPause();
  };
</script>

<!-- The focus is on the whole of it, not on the button: nobody ends it by accident. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="sitting" class:dusk aria-label={name} tabindex="-1" use:focusIf={true} {onkeydown}>
  <p class="line" role="status">
    {#key line}
      {#if line}<span class="shown" class:slow>{line}</span>{/if}
    {/key}
  </p>
  <div class="foot">
    {#if session.save.settings.showTime}
      <p class="time"><span class="vh">{t.sitting.left}</span> {timeLeft(one)}</p>
    {/if}
    <button type="button" class="quiet" onclick={() => session.end()}>{t.sitting.end}</button>
  </div>
</section>

<style>
  .sitting {
    grid-area: 1 / 1;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 18px;
    padding-bottom: max(28px, env(safe-area-inset-bottom));
    outline: none;
    /* The leaf's words are behind it. */
    pointer-events: none;
  }
  /* By the river: a little dusk around the light. */
  .dusk::before {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: radial-gradient(
      ellipse 62% 74% at 50% 42%,
      rgb(16 41 47 / 0%) 0%,
      rgb(16 41 47 / 14%) 48%,
      rgb(16 41 47 / 46%) 100%
    );
    content: '';
  }
  .line {
    display: flex;
    justify-content: center;
    min-height: 3.6rem;
    font: 700 clamp(1.375rem, 3.4vw, 1.875rem) / 1.35 var(--j-display);
    text-align: center;
  }
  .shown {
    align-self: center;
    max-width: 100%;
    padding: 10px clamp(28px, 12vw, 120px);
    background: linear-gradient(
      90deg,
      rgb(16 41 47 / 0%),
      rgb(16 41 47 / 84%) clamp(24px, 10vw, 100px),
      rgb(16 41 47 / 84%) calc(100% - clamp(24px, 10vw, 100px)),
      rgb(16 41 47 / 0%)
    );
    text-wrap: balance;
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 12px 20px;
  }
  .foot button {
    pointer-events: auto;
  }
  .time {
    min-width: 4.5em;
    padding: 10px 16px;
    background: var(--j-panel);
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
  :global(.journey.motion) .dusk::before {
    animation: appear 2s ease both;
  }
  :global(.journey.motion) .shown {
    animation: appear 0.9s ease both;
  }
  :global(.journey.motion) .slow {
    animation-duration: 2.4s;
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  @media (max-height: 480px) {
    .sitting {
      gap: 10px;
      padding-bottom: 14px;
    }
    .line {
      min-height: 2.6rem;
      font-size: 1.25rem;
    }
  }
  @media (forced-colors: active) {
    .shown,
    .time {
      border: 2px solid CanvasText;
      background: Canvas;
    }
    .dusk::before {
      display: none;
    }
  }
</style>
