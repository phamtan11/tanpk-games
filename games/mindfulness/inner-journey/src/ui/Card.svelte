<!--
  A fragment in the player's hands: what it is, and one line. The thing itself turns in the scene
  beside the words, so the panel leaves half of the picture free.
-->
<script lang="ts">
  import type { FragmentId } from '../content/ids.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session, id }: { session: Session; id: FragmentId } = $props();
  const uid = $props.id();

  const t = $derived(session.t);
  const fragment = $derived(t.fragments[id]);

  /** The key that picked it up may still be down, and mustn't put it away at once. */
  const onkeydown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const keeps = event.code === 'KeyE' || event.code === 'Enter';
    if (event.repeat && keeps) event.preventDefault();
    else if (event.code === 'KeyE') session.keep();
    else if (event.code === 'Escape') {
      event.preventDefault();
      session.requestPause();
    }
  };
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="card" aria-labelledby="name-{uid}" {onkeydown}>
  <div class="words">
    <h2 id="name-{uid}">{fragment.name}</h2>
    <p id="line-{uid}">{fragment.line}</p>
    <button
      type="button"
      class="go"
      aria-describedby="name-{uid} line-{uid}"
      use:focusIf={true}
      onclick={() => session.keep()}
    >
      {t.keep}
    </button>
  </div>
</section>

<style>
  .card {
    grid-area: 1 / 1;
    justify-self: end;
    display: flex;
    align-items: center;
    width: 58%;
    padding: 32px clamp(20px, 6vw, 88px) 32px 12%;
    /* Night behind the words, thinning out towards the thing itself, as on the title. */
    background: linear-gradient(
      270deg,
      rgb(16 41 47 / 94%) 0%,
      rgb(16 41 47 / 88%) 56%,
      rgb(16 41 47 / 78%) 72%,
      rgb(16 41 47 / 48%) 84%,
      rgb(16 41 47 / 16%) 94%,
      rgb(16 41 47 / 0%) 100%
    );
  }
  .words {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 20px;
    width: min(100%, 440px);
  }
  h2 {
    font: 700 clamp(2rem, 4vw, 3rem) / 1.15 var(--j-display);
    text-wrap: balance;
  }
  p {
    font-size: 1.1875rem;
    line-height: 1.6;
  }
  :global(.journey.motion) .card {
    animation: appear 0.6s ease both;
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  @media (max-aspect-ratio: 1/1) {
    .card {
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
  @media (forced-colors: active) {
    .card {
      border: 2px solid CanvasText;
      background: Canvas;
    }
  }
</style>
