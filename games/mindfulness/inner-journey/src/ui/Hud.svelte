<!--
  What's on the screen during the walk: almost nothing. The area's name when the player arrives,
  then one line at a time about the controls until each has been tried.
-->
<script lang="ts">
  import Stick from './Stick.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  /** How long the area's name stays, in milliseconds. */
  const NAMED = 4000;

  const t = $derived(session.t);
  let naming = $state(true);
  /** A finger, rather than a mouse and keys. It follows what the player uses. */
  let touch = $state(matchMedia('(pointer: coarse)').matches);

  $effect(() => {
    const timer = setTimeout(() => (naming = false), NAMED);
    return () => clearTimeout(timer);
  });
</script>

<svelte:window
  onpointerdown={(event) => (touch = event.pointerType === 'touch')}
  onkeydown={() => (touch = false)}
/>

<div class="hud" class:touch>
  <button type="button" class="quiet" onclick={() => session.toTitle()}>{t.toTitle}</button>
  <p class="line name" role="status">
    {#if naming}<span class="shown">{t.areas.shore}</span>{/if}
  </p>
  <p class="line hint" role="status">
    {#if !naming && session.hint}
      {#key session.hint}
        <span class="shown">{t.hints[session.hint][touch ? 'touch' : 'keys']}</span>
      {/key}
    {/if}
  </p>
  {#if touch}
    <Stick onsteer={(right, ahead) => session.steer(right, ahead)} />
  {/if}
</div>

<style>
  .hud {
    grid-area: 1 / 1;
    position: relative;
    /* The scene takes what isn't on a control. */
    pointer-events: none;
  }
  button {
    position: absolute;
    top: 16px;
    right: 16px;
    pointer-events: auto;
  }
  .line {
    position: absolute;
    inset-inline: 0;
    display: flex;
    justify-content: center;
    text-align: center;
  }
  .name {
    top: 20%;
    font: 700 clamp(1.75rem, 5vw, 2.75rem) / 1.2 var(--j-display);
  }
  .hint {
    bottom: 28px;
    font-size: 1.0625rem;
    line-height: 1.5;
  }
  /* The thumbs are at the foot of the screen, and so is the Wanderer. */
  .touch .hint {
    top: 84px;
    bottom: auto;
  }
  /* Night behind the words, going out to both sides. */
  .shown {
    max-width: 100%;
    padding: 12px clamp(28px, 12vw, 120px);
    background: linear-gradient(
      90deg,
      rgb(16 41 47 / 0%),
      rgb(16 41 47 / 84%) clamp(24px, 10vw, 100px),
      rgb(16 41 47 / 84%) calc(100% - clamp(24px, 10vw, 100px)),
      rgb(16 41 47 / 0%)
    );
  }
  :global(.journey.motion) .shown {
    animation: appear 0.8s ease both;
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
  @media (forced-colors: active) {
    .shown {
      border: 2px solid CanvasText;
      background: Canvas;
    }
  }
</style>
