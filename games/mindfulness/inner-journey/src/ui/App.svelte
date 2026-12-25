<!--
  Inner Journey: the 3D world on a canvas, and the screen that's on over it. The play page's top
  bar is the h1, so screens start at h2.
-->
<script lang="ts">
  import type { Action } from 'svelte/action';
  import stillTall from '../../assets/still-tall.webp?url';
  import stillWide from '../../assets/still-wide.webp?url';
  import Card from './Card.svelte';
  import Hud from './Hud.svelte';
  import Notice from './Notice.svelte';
  import Speed from './Speed.svelte';
  import Title from './Title.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  const t = $derived(session.t);

  /** The canvas that's on now. A lost one is replaced. */
  let scene: HTMLCanvasElement | undefined = $state();

  const world: Action<HTMLCanvasElement> = (canvas) => ({ destroy: session.attach(canvas) });

  // The keys go to the scene as soon as the walk starts, and again after every pause.
  $effect(() => {
    if (session.walking) scene?.focus({ preventScroll: true });
  });
</script>

<div
  class="journey"
  class:motion={!session.settings.reducedMotion}
  data-phase={session.flow.phase}
  data-world={session.world}
  data-scene={session.shown === 'main-menu' ? 'title' : 'walk'}
>
  <!-- The same view, still: until the world is there, and when it can't be. -->
  <picture class="still">
    <source media="(max-aspect-ratio: 1/1)" srcset={stillTall} />
    <img src={stillWide} alt="" />
  </picture>
  {#key session.canvas}
    <!-- A picture behind the screens, except on the walk: then it's what the player is in. -->
    <canvas
      class="world"
      bind:this={scene}
      use:world
      role={session.walking ? 'application' : undefined}
      tabindex={session.walking ? 0 : undefined}
      aria-label={session.walking ? t.scene : undefined}
      aria-hidden={session.walking ? undefined : 'true'}
    ></canvas>
  {/key}

  {#if session.stopped}
    {#if session.world === 'lost'}
      <Notice
        title={t.lost.title}
        text={t.lost.text}
        action={t.lost.carryOn}
        onaction={() => session.carryOn()}
      />
    {:else if session.world === 'loading'}
      <Notice text={t.loading} />
    {:else}
      <Notice text={t.failed} action={t.retry} onaction={() => location.reload()} />
    {/if}
  {:else if session.shown === 'main-menu'}
    <Title {session} />
  {:else if session.shown === 'loading-world'}
    <Notice text={t.loading} action={t.toTitle} onaction={() => session.toTitle()} />
  {:else if session.shown === 'exploring'}
    <Hud {session} />
  {:else if session.shown === 'interacting' && session.held}
    <Card {session} id={session.held} />
  {/if}
  {#if session.measured}
    <Speed {session} />
  {/if}
</div>
