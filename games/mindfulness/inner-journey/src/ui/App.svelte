<!--
  Inner Journey: the 3D world on a canvas, and the screen that's on over it. The play page's top
  bar is the h1, so screens start at h2.
-->
<script lang="ts">
  import type { Action } from 'svelte/action';
  import Hud from './Hud.svelte';
  import Notice from './Notice.svelte';
  import Title from './Title.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  const t = $derived(session.t);

  const world: Action<HTMLCanvasElement> = (canvas) => ({ destroy: session.attach(canvas) });
</script>

<div
  class="journey"
  class:motion={!session.settings.reducedMotion}
  data-phase={session.flow.phase}
  data-world={session.world}
>
  {#key session.canvas}
    <canvas class="world" aria-hidden="true" use:world></canvas>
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
  {/if}
</div>
