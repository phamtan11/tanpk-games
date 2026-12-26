<!--
  What's on the screen during the walk: almost nothing. The area's name when the player arrives,
  what can be done with the thing at hand, one line at a time about whatever there is to say, and
  a mark for the Guide when it's out of sight. Nothing here has to be read in time: a line only
  goes away while the player walks.
-->
<script lang="ts">
  import type { Texts } from '../content/index.ts';
  import type { ThingId } from '../logic/explore.ts';
  import Stick from './Stick.svelte';
  import type { Passing, Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  /** How long nothing else has been said before a hint comes, in milliseconds. */
  const CALM = 1000;

  const t = $derived(session.t);
  /**
   * It follows what the player uses, but never during a press: the prompt would move away from
   * under it. A mouse moves before it presses, and after a finger has let go, its tap still has to
   * arrive.
   */
  const touch = $derived(session.touch);
  const TAP = 100;
  let tapped: ReturnType<typeof setTimeout> | undefined;
  const onpointermove = ({ pointerType }: PointerEvent) => {
    if (pointerType === 'mouse') session.touch = false;
  };
  const onpointerup = ({ pointerType }: PointerEvent) => {
    if (pointerType === 'touch') tapped = setTimeout(() => (session.touch = true), TAP);
  };
  $effect(() => () => clearTimeout(tapped));

  /** "stone-leaf" is the stone with the leaf. */
  const promptFor = ({ prompts }: Texts, thing: ThingId): string => {
    const [kind, name] = thing.split('-') as [string, never];
    switch (kind) {
      case 'fragment':
        return prompts.fragments[name];
      case 'stone':
        return prompts.stones[name];
      case 'keepsake':
        return prompts.keepsakes[name];
      case 'gate':
        return prompts.gates[name];
      case 'seat':
        return prompts.seats[name];
      default:
        return prompts.crystal;
    }
  };

  /** Lets time pass for something that's on the screen, as long as the player walks. */
  const lasting = (what: () => Passing | undefined, done: () => void) => {
    $effect(() => {
      const one = what();
      if (!one || !session.walking) return;
      const since = performance.now();
      const timer = setTimeout(done, 1000 * one.left);
      return () => {
        clearTimeout(timer);
        one.left -= (performance.now() - since) / 1000;
      };
    });
  };
  lasting(
    () => session.arrival,
    () => (session.arrival = undefined),
  );
  lasting(
    () => session.caption,
    () => session.heard(),
  );

  const busy = $derived(Boolean(session.caption ?? session.watching ?? session.near));
  /** How to walk is said at once, under the area's name: without it, nothing else happens. */
  const urgent = $derived(session.hint === 'walk');
  let calm = $state(false);
  $effect(() => {
    calm = false;
    if (busy || (!urgent && session.arrival)) return;
    const timer = setTimeout(() => (calm = true), urgent ? 0 : CALM);
    return () => clearTimeout(timer);
  });
</script>

<svelte:window
  {onpointermove}
  {onpointerup}
  onpointercancel={onpointerup}
  onkeydown={() => (session.touch = false)}
/>

<div class="hud" class:touch>
  <button
    type="button"
    class="quiet menu"
    aria-keyshortcuts="M"
    onclick={() => session.open('menu')}
  >
    {#if !touch}<kbd aria-hidden="true">M</kbd>{/if}
    {t.menu}
  </button>
  <p class="line name" role="status">
    {#if session.arrival}<span class="shown">{t.areas[session.arrival.area]}</span>{/if}
  </p>
  <div class="foot">
    <p class="line" role="status">
      {#if session.caption}
        {#key session.caption}
          <span class="shown">{session.caption.say(t)}</span>
        {/key}
      {:else if calm && session.hint}
        {#key session.hint}
          <span class="shown">{t.hints[session.hint][touch ? 'touch' : 'keys']}</span>
        {/key}
      {/if}
    </p>
    <!-- The key does the same from the scene, so the button leaves the focus where it is. -->
    <p class="line act" role="status">
      {#if session.watching}
        <button
          type="button"
          class="quiet"
          tabindex="-1"
          onmousedown={(event) => event.preventDefault()}
          onclick={() => session.skip()}
        >
          {#if !touch}<kbd>E</kbd>{/if}
          {t.skip}
        </button>
      {:else if session.near}
        {@const thing = session.near}
        <button
          type="button"
          class="quiet"
          tabindex="-1"
          onmousedown={(event) => event.preventDefault()}
          onclick={() => session.use(thing)}
        >
          {#if !touch}<kbd>E</kbd>{/if}
          {promptFor(t, thing)}
        </button>
      {/if}
    </p>
  </div>
  {#if session.mark}
    {@const { x, y } = session.mark}
    <span
      class="mark"
      aria-hidden="true"
      style:left="calc(50% + {x} * (50% - 30px))"
      style:top="calc(50% - {y} * (50% - 30px))"
    ></span>
  {/if}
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
    /* A thumb that stays on the stick would mark the words, on some phones. */
    -webkit-user-select: none;
    user-select: none;
    -webkit-touch-callout: none;
  }
  button {
    pointer-events: auto;
    /* Tapped twice, or with a thumb on the stick, it doesn't zoom. */
    touch-action: none;
  }
  .menu {
    display: flex;
    align-items: center;
    gap: 12px;
    position: absolute;
    top: 16px;
    right: 16px;
  }
  .line {
    display: flex;
    justify-content: center;
    text-align: center;
  }
  .name {
    position: absolute;
    inset-inline: 0;
    top: 20%;
    font: 700 clamp(1.75rem, 5vw, 2.75rem) / 1.2 var(--j-display);
  }
  .foot {
    position: absolute;
    inset-inline: 0;
    bottom: 28px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    font-size: 1.0625rem;
    line-height: 1.5;
  }
  /* The line above it keeps its place, whether or not there's something at hand. */
  .act {
    min-height: 48px;
  }
  .act button {
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: start;
  }
  kbd {
    flex: none;
    min-width: 28px;
    padding: 2px 6px;
    border: 2px solid var(--j-gold);
    color: var(--j-gold);
    font: inherit;
    font-size: 0.9375rem;
    line-height: 1.25;
    text-align: center;
  }
  /* The left thumb is on the stick: the right one has the prompt, and the words are on top. */
  .touch .foot {
    display: contents;
  }
  .touch .foot .line:first-child {
    position: absolute;
    inset-inline: 0;
    top: 84px;
    font-size: 1.0625rem;
    line-height: 1.5;
  }
  .touch .act {
    position: absolute;
    right: max(16px, env(safe-area-inset-right));
    bottom: max(56px, env(safe-area-inset-bottom));
    max-width: calc(100% - 188px);
  }
  .touch .act button {
    min-height: 60px;
    padding: 10px 18px;
  }
  /* Below a line that takes three rows. */
  .touch .name {
    top: max(20%, 190px);
  }
  /* A phone held sideways is low: the words go to the very top, beside the button. */
  @media (max-height: 480px) and (min-width: 560px) {
    .touch .name,
    .touch .foot .line:first-child {
      inset-inline: 0 132px;
      top: 14px;
    }
    .name {
      font-size: 1.75rem;
    }
    /* There's room for one of them: a line that's still there waits for the area's name. */
    .touch .name:has(.shown) ~ .foot .line:first-child {
      visibility: hidden;
    }
  }
  /* Night behind the words, going out to both sides. */
  .shown {
    max-width: 100%;
    padding: 12px clamp(28px, 12vw, 120px);
    background: linear-gradient(
      90deg,
      rgb(16 41 47 / 0%),
      rgb(16 41 47 / 62%) clamp(9px, 4vw, 40px),
      rgb(16 41 47 / 88%) clamp(22px, 8vw, 80px),
      rgb(16 41 47 / 88%) calc(100% - clamp(22px, 8vw, 80px)),
      rgb(16 41 47 / 62%) calc(100% - clamp(9px, 4vw, 40px)),
      rgb(16 41 47 / 0%)
    );
    text-wrap: balance;
  }
  /* The Guide's own light, at the edge it's behind. */
  .mark {
    position: absolute;
    width: 14px;
    height: 14px;
    margin: -7px;
    border-radius: 50%;
    background: #fff6dc;
    box-shadow:
      0 0 0 2px rgb(16 41 47 / 55%),
      0 0 18px 8px rgb(242 196 109 / 70%);
  }
  :global(.journey.motion) .shown {
    animation: appear 0.8s ease both;
  }
  :global(.journey.motion) .act button {
    animation: appear 0.25s ease both;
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
    .mark {
      border: 2px solid CanvasText;
      background: Highlight;
    }
  }
</style>
