<!--
  The touch stick: it walks where the thumb pushes it, and hurries when it's pushed all the way.
  Keys do the same, so it's only for fingers, and assistive technology doesn't hear of it.
-->
<script lang="ts">
  interface Props {
    /** To the right and ahead, each from -1 to 1. */
    onsteer: (right: number, ahead: number) => void;
  }
  let { onsteer }: Props = $props();

  /** How far the knob goes, in pixels. */
  const REACH = 42;
  /** A resting thumb isn't a push. */
  const REST = 0.14;

  let knob = $state({ x: 0, y: 0 });
  let finger: number | undefined;

  const push = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - left - width / 2) / REACH;
    const y = (event.clientY - top - height / 2) / REACH;
    const size = Math.hypot(x, y);
    const part = size > 1 ? 1 / size : 1;
    knob = { x: x * part, y: y * part };
    if (size < REST) onsteer(0, 0);
    else onsteer(knob.x, -knob.y);
  };
  const letGo = () => {
    finger = undefined;
    knob = { x: 0, y: 0 };
    onsteer(0, 0);
  };

  // The walk can end, or pause, with the thumb still on it.
  $effect(() => () => onsteer(0, 0));
</script>

<div
  class="stick"
  aria-hidden="true"
  onpointerdown={(event) => {
    if (finger !== undefined) return;
    finger = event.pointerId;
    // It may have been let go already, for example by a test.
    if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
    push(event);
  }}
  onpointermove={(event) => {
    if (event.pointerId === finger) push(event);
  }}
  onpointerup={(event) => {
    if (event.pointerId === finger) letGo();
  }}
  onpointercancel={(event) => {
    if (event.pointerId === finger) letGo();
  }}
>
  <div class="knob" style:transform="translate({knob.x * REACH}px, {knob.y * REACH}px)"></div>
</div>

<style>
  .stick {
    position: absolute;
    left: max(20px, env(safe-area-inset-left));
    bottom: max(28px, env(safe-area-inset-bottom));
    display: grid;
    place-items: center;
    width: 132px;
    height: 132px;
    border: 2px solid rgb(233 243 240 / 60%);
    border-radius: 50%;
    background: rgb(16 41 47 / 34%);
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
    pointer-events: auto;
  }
  .knob {
    width: 56px;
    height: 56px;
    border: 2px solid var(--j-night);
    border-radius: 50%;
    background: var(--j-mist);
    opacity: 0.9;
  }
</style>
