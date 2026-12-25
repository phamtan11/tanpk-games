<!--
  One panel over the dimmed picture: the menu, the journal, the settings, or what the game is.
  Its name and the way back stay at the top while the rest is scrolled. Escape goes back too.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let {
    session,
    name,
    back,
    focus = true,
    narrow = false,
    children,
  }: {
    session: Session;
    name: string;
    /** What the way back says. */
    back: string;
    /** Whether its name takes the focus. Not when something in it should have it. */
    focus?: boolean;
    narrow?: boolean;
    children: Snippet;
  } = $props();
  const id = $props.id();

  const onkeydown = (event: KeyboardEvent) => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    // The key that opened the menu closes it.
    const closes = event.code === 'Escape' || (event.code === 'KeyM' && session.panel === 'menu');
    if (!closes || event.repeat) return;
    event.preventDefault();
    session.close();
  };
</script>

<div class="dim">
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <section class="sheet" class:narrow aria-labelledby="name-{id}" {onkeydown}>
    <header>
      <h2 id="name-{id}" tabindex="-1" use:focusIf={focus}>{name}</h2>
      <button type="button" class="quiet" onclick={() => session.close()}>{back}</button>
    </header>
    <div class="body">
      {@render children()}
    </div>
  </section>
</div>

<style>
  /* Over the picture rather than in the page, or a long journal would stretch both. */
  .dim {
    position: absolute;
    inset: 0;
    display: flex;
    justify-content: center;
    background: rgb(16 41 47 / 46%);
  }
  .sheet {
    width: min(100%, 720px);
    max-height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    /* Whatever takes the focus comes to lie below the header, not behind it. */
    scroll-padding: 104px 0 24px;
    background: rgb(16 41 47 / 95%);
  }
  .narrow {
    align-self: center;
    width: min(100%, 420px);
  }
  header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 20px;
    padding: 20px clamp(20px, 5vw, 48px) 16px;
    border-bottom: 1px solid rgb(79 163 165 / 45%);
    background: var(--j-night);
  }
  h2 {
    font: 700 clamp(1.75rem, 4vw, 2.5rem) / 1.15 var(--j-display);
  }
  .body {
    padding: 24px clamp(20px, 5vw, 48px) 40px;
  }
  :global(.journey.motion) .dim {
    animation: appear 0.35s ease both;
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  @media (max-height: 480px) {
    .sheet {
      scroll-padding-top: 24px;
    }
    /* There's no room for it to stay. */
    header {
      position: static;
      padding-block: 10px;
    }
    h2 {
      font-size: 1.5rem;
    }
    .body {
      padding-block: 14px 24px;
    }
  }
  @media (forced-colors: active) {
    .dim,
    .sheet,
    header {
      background: Canvas;
    }
    .sheet {
      border: 2px solid CanvasText;
    }
  }
</style>
