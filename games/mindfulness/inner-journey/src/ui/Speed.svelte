<!--
  How fast the walk runs on this device: the graphics level, frames a second, how long the slowest
  twentieth of them took, and the pixels drawn. For reviews on a real phone: only on previews, and
  only with #speed at the end of the address (docs/inner-journey/visual-review.md).
-->
<script lang="ts">
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  let told = $state('');

  $effect(() => {
    let frames: number[] = [];
    let last = performance.now();
    let since = last;
    let id = requestAnimationFrame(function frame(now) {
      id = requestAnimationFrame(frame);
      frames.push(now - last);
      last = now;
      if (now - since < 2000) return;
      const slowest = frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.95)] ?? 0;
      const rate = (1000 * frames.length) / (now - since);
      const scene = document.querySelector<HTMLCanvasElement>('.journey .world');
      const { quality } = session;
      told = [
        quality ? session.t.settings.qualities[quality] : '',
        `${rate.toFixed(0)} fps`,
        `${slowest.toFixed(0)} ms`,
        `${scene?.width} × ${scene?.height}`,
      ].join(' · ');
      frames = [];
      since = now;
    });
    return () => cancelAnimationFrame(id);
  });
</script>

<p>{told}</p>

<style>
  p {
    position: absolute;
    right: 12px;
    bottom: 12px;
    z-index: 1;
    padding: 4px 10px;
    background: var(--j-panel);
    font-variant-numeric: tabular-nums;
    font-size: 0.875rem;
    pointer-events: none;
  }
  p:empty {
    display: none;
  }
</style>
