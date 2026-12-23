<!--
  One team meter, 0 to 100. After a decision the number and the bar tween to the new value
  over 450ms (visual-design-system.md §4), or jump with reduced motion.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { Tween } from 'svelte/motion';
  import type { Meter } from '../content/types.ts';

  let { id, label, value, reduced }: { id: Meter; label: string; value: number; reduced: boolean } =
    $props();

  const shown = new Tween(
    untrack(() => value),
    { duration: 450, easing: cubicOut },
  );
  $effect(() => {
    void shown.set(value, { duration: reduced ? 0 : 450 });
  });
</script>

<div
  class="meter"
  role="meter"
  aria-label={label}
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow={value}
  data-meter={id}
>
  <span class="head">
    <span class="label">{label}</span>
    <span class="value" aria-hidden="true">{Math.round(shown.current)}</span>
  </span>
  <span class="track" aria-hidden="true">
    <span class="fill {id}" style:transform="scaleX({shown.current / 100})"></span>
  </span>
</div>

<style>
  .meter {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }
  .head {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: var(--step--1);
  }
  .label {
    overflow: hidden;
    color: var(--sim-text-2);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .value {
    font-weight: 700;
  }
  .track {
    display: block;
    height: 8px;
    overflow: hidden;
    border-radius: 4px;
    background: var(--sim-line);
  }
  .fill {
    display: block;
    height: 100%;
    border-radius: 4px;
    transform-origin: left;
  }
  .trust {
    background: var(--sim-blue);
  }
  .delivery {
    background: var(--sim-orange);
  }
  .morale {
    background: var(--sim-green);
  }
  .stakeholder {
    background: var(--sim-amber);
  }
  /* High contrast modes drop fills: draw the meter in the text colour, inside an outline. */
  @media (forced-colors: active) {
    .track {
      border: 1px solid CanvasText;
    }
    .fill {
      forced-color-adjust: none;
      background: CanvasText;
    }
  }
</style>
