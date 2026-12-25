<!--
  Words beside the picture: a fragment's card, the choices before a meditation, and the question
  after it. Night lies behind them and thins out towards the picture, so half of that stays free.
  On a tall screen the words are at its foot. Whatever doesn't fit can be scrolled to.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Session } from './session.svelte.ts';

  let {
    session,
    label,
    left = false,
    onkeydown,
    children,
  }: {
    session: Session;
    /** The id of the heading. */
    label: string;
    /** Where the title's own words are, for what's opened from there. */
    left?: boolean;
    /** Hears of every key first, but for Escape, which pauses. */
    onkeydown?: (event: KeyboardEvent) => void;
    children: Snippet;
  } = $props();

  const pressed = (event: KeyboardEvent) => {
    if (event.code === 'Escape' && !event.isComposing) {
      event.preventDefault();
      session.requestPause();
    } else onkeydown?.(event);
  };
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="panel" class:left aria-labelledby={label} onkeydown={pressed}>
  <div class="words">
    {@render children()}
  </div>
</section>

<style>
  .panel {
    --to: 270deg;
    grid-area: 1 / 1;
    justify-self: end;
    display: flex;
    width: 58%;
    max-height: 100%;
    padding: 32px clamp(20px, 6vw, 88px) 32px 12%;
    overflow-y: auto;
    background: linear-gradient(
      var(--to),
      rgb(16 41 47 / 94%) 0%,
      rgb(16 41 47 / 88%) 56%,
      rgb(16 41 47 / 78%) 72%,
      rgb(16 41 47 / 48%) 84%,
      rgb(16 41 47 / 16%) 94%,
      rgb(16 41 47 / 0%) 100%
    );
  }
  .left {
    --to: 90deg;
    justify-self: start;
    padding: 32px 12% 32px clamp(20px, 6vw, 88px);
  }
  .words {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
    width: min(100%, 440px);
    /* In the middle, unless there's more than fits: then it starts at the top. */
    margin-block: auto;
  }
  .words > :global(h2) {
    font: 700 clamp(2rem, 4vw, 3rem) / 1.15 var(--j-display);
    text-wrap: balance;
  }
  .words > :global(p) {
    font-size: 1.1875rem;
    line-height: 1.6;
  }
  .words > :global(p.note) {
    font-size: 1rem;
    line-height: 1.5;
  }
  :global(.journey.motion) .panel {
    animation: appear 0.6s ease both;
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  @media (max-aspect-ratio: 1/1) {
    .panel {
      align-self: end;
      width: 100%;
      padding: 96px 20px 28px;
      background: linear-gradient(
        0deg,
        rgb(16 41 47 / 94%) 0%,
        rgb(16 41 47 / 86%) calc(100% - 96px),
        rgb(16 41 47 / 56%) calc(100% - 60px),
        rgb(16 41 47 / 20%) calc(100% - 24px),
        rgb(16 41 47 / 0%) 100%
      );
    }
    .words {
      gap: 14px;
      width: 100%;
    }
  }
  /* A phone held sideways is low: less air, so that less has to be scrolled. */
  @media (max-height: 480px) and (min-aspect-ratio: 1/1) {
    .panel {
      padding-block: 16px;
    }
    .words {
      gap: 12px;
    }
    .words > :global(h2) {
      font-size: 1.75rem;
    }
  }
  @media (forced-colors: active) {
    .panel {
      border: 2px solid CanvasText;
      background: Canvas;
    }
  }
</style>
