<!--
  The title card (screen specifications, "Title card and How to play"): the title, the line, and
  the buttons. Until the title painting (P1) arrives, the emblem on emerald stands in.
-->
<script lang="ts">
  import { yearOf } from '../logic/season.ts';
  import { title } from '../logic/summary.ts';
  import { seasonWord } from '../logic/words.ts';
  import Emblem from './art/Emblem.svelte';
  import Icon from './art/Icon.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
  const id = $props.id();

  const saved = $derived(session.saved);
  const ended = $derived(session.reign?.phase === 'ended' ? session.reign : undefined);
  const where = $derived(
    saved ? `năm ${yearOf(saved.season)}, mùa ${seasonWord(saved.season)}` : '',
  );
</script>

<section class="titlecard" aria-labelledby="tc-{id}">
  <div class="tin">
    <Emblem class="big" />
    <h2 id="tc-{id}" tabindex="-1" use:focusIf={session.moved}>Vương miện và Hội đồng</h2>
    <p class="line">Hội đồng lúc nào cũng sẵn lời khuyên. Hãy tìm xem nó phục vụ lợi ích của ai.</p>
    <div class="tbtns">
      {#if saved}
        <button type="button" class="primary" onclick={() => session.continueReign()}>
          <Icon name="crown" />Tiếp tục: {where}
        </button>
        <button type="button" class="secondary dk" onclick={() => session.begin()}>
          Bắt đầu triều đại mới
        </button>
      {:else}
        <button type="button" class="primary" onclick={() => session.begin()}>
          <Icon name="crown" />Lên ngôi
        </button>
      {/if}
      <button type="button" class="secondary dk" onclick={() => session.openDialog('how')}>
        Cách chơi
      </button>
    </div>
    {#if saved}
      <p class="note">Bắt đầu triều đại mới sẽ kết thúc triều đại đang dở.</p>
    {:else if ended}
      <p class="note">
        Triều đại trước kết thúc sau {ended.seasons.length} mùa: {title(ended).name}.
        <button type="button" class="vlink" onclick={() => session.continueReign()}>
          Đọc trang cuối
        </button>
      </p>
    {/if}
  </div>
</section>

<style>
  .titlecard {
    display: grid;
    place-items: center;
    min-height: min(720px, calc(100dvh - 64px));
    padding: clamp(32px, 8vh, 96px) 20px;
    background:
      radial-gradient(ellipse at 50% 30%, rgb(232 207 142 / 14%), transparent 60%), var(--grain),
      linear-gradient(180deg, var(--k-emerald) 0%, var(--k-night) 100%);
    color: var(--k-ivory);
    text-align: center;
  }
  .tin {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    max-width: 640px;
  }
  .tin :global(.big) {
    width: 112px;
    height: 130px;
    filter: drop-shadow(0 8px 18px rgb(0 0 0 / 55%));
  }
  h2 {
    /* Room for stacked Vietnamese accents, and no word left alone on the second line. */
    font: 600 clamp(38px, 7vw, 64px) / 1.15 var(--k-serif);
    color: var(--k-gold-text);
    text-wrap: balance;
  }
  .line {
    font: italic 500 clamp(21px, 3vw, 26px) / 1.4 var(--k-serif);
    color: var(--k-ivory);
  }
  .tbtns {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    width: min(340px, 100%);
    margin-top: 8px;
  }
  .note {
    font-size: 15px;
    color: var(--k-ivory-soft);
  }
  .note :global(.vlink) {
    color: var(--k-gold-text);
  }
</style>
