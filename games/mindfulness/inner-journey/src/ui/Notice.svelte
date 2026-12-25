<!-- A small panel over the world: it's loading, or the picture stopped. -->
<script lang="ts">
  import { focusIf } from './focus.ts';

  interface Props {
    title?: string;
    text: string;
    action?: string;
    onaction?: () => void;
  }
  let { title, text, action, onaction }: Props = $props();
</script>

<div class="notice">
  {#if title}
    <h2>{title}</h2>
  {/if}
  <p role="status">{text}</p>
  {#if action}
    <button type="button" class="quiet" use:focusIf={true} onclick={onaction}>{action}</button>
  {/if}
</div>

<style>
  .notice {
    grid-area: 1 / 1;
    place-self: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    width: min(440px, 100% - 32px);
    margin: 16px;
    padding: 28px 24px;
    background: var(--j-panel);
    text-align: center;
  }
  h2 {
    font: 700 1.75rem / 1.15 var(--j-display);
    text-wrap: balance;
  }
  @media (forced-colors: active) {
    .notice {
      border: 2px solid CanvasText;
    }
  }
</style>
