<!--
  The title card (screen specifications, "Title card and How to play"): the title, the line, and
  the buttons. Until the title painting (P1) arrives, the emblem on emerald stands in.
-->
<script lang="ts">
  import { seasonName, yearOf } from '../logic/season.ts';
  import { title } from '../logic/summary.ts';
  import Emblem from './art/Emblem.svelte';
  import Icon from './art/Icon.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
  const id = $props.id();

  const saved = $derived(session.saved);
  const ended = $derived(session.reign?.phase === 'ended' ? session.reign : undefined);
  const where = $derived(saved ? `year ${yearOf(saved.season)}, ${seasonName(saved.season)}` : '');
</script>

<section class="titlecard" aria-labelledby="tc-{id}">
  <div class="tin">
    <Emblem class="big" />
    <h2 id="tc-{id}" tabindex="-1" use:focusIf={session.moved}>The Crown &amp; The Council</h2>
    <p class="line">Your council always has advice. Work out whose interests it serves.</p>
    <div class="tbtns">
      {#if saved}
        <button type="button" class="primary" onclick={() => session.continueReign()}>
          <Icon name="crown" />Continue: {where}
        </button>
        <button type="button" class="secondary dk" onclick={() => session.begin()}>
          Begin a new reign
        </button>
      {:else}
        <button type="button" class="primary" onclick={() => session.begin()}>
          <Icon name="crown" />Begin your reign
        </button>
      {/if}
      <button type="button" class="secondary dk" onclick={() => session.openDialog('how')}>
        How to play
      </button>
    </div>
    {#if saved}
      <p class="note">Beginning a new reign ends the one in progress.</p>
    {:else if ended}
      <p class="note">
        Your last reign ended after {ended.seasons.length}
        {ended.seasons.length === 1 ? 'season' : 'seasons'}: {title(ended).name}.
        <button type="button" class="vlink" onclick={() => session.continueReign()}>
          Read its last page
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
    font: 600 clamp(38px, 7vw, 64px) / 1.05 var(--k-serif);
    color: var(--k-gold-text);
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
