<!--
  A daily challenge result, ready to share: optionally the text itself, a button that copies it,
  and, where the device has a share sheet, a button that opens it.
-->
<script lang="ts">
  import { canShare, copyText, shareTextSheet } from '@tanpk-games/platform';
  import { shareText, type DailyResult } from '../logic/daily.ts';

  let {
    result,
    url,
    preview = false,
    primary = false,
  }: { result: DailyResult; url: string; preview?: boolean; primary?: boolean } = $props();

  const text = $derived(shareText(result, url));
  const sharing = canShare();
  let status = $state('');

  async function onCopy() {
    status = (await copyText(text))
      ? 'Copied. Paste it anywhere.'
      : 'Couldn’t copy it. Select the text and copy it yourself.';
  }

  async function onShare() {
    const outcome = await shareTextSheet(text);
    status = outcome === 'failed' ? 'Couldn’t open sharing. Copy the result instead.' : '';
  }
</script>

{#if preview}
  <pre class="text">{text}</pre>
{/if}
<div class="actions share">
  <button type="button" class={['btn', primary && 'primary']} onclick={onCopy}>Copy result</button>
  {#if sharing}
    <button type="button" class="btn" onclick={onShare}>Share</button>
  {/if}
  <!-- Always there, even empty: a live region that appears with its text isn't always read. -->
  <p class="status" role="status">{status}</p>
</div>

<style>
  .text {
    margin: 0;
    padding: 12px 14px;
    border: var(--border);
    border-radius: 12px;
    background: var(--tint-pink);
    font-family: var(--font-text);
    font-size: var(--step-0);
    font-weight: 600;
    line-height: 1.6;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .share {
    align-items: center;
  }
  .status {
    font-weight: 600;
  }
</style>
