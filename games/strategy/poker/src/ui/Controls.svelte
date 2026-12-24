<!--
  Your buttons during a hand: Fold, Check or Call, and Bet or Raise, with the pot odds under them
  when you face a bet. They stay in place between your turns, unavailable, so focus stays where
  it was and the layout doesn't jump. R opens the raise panel instead.
-->
<script lang="ts">
  import { oddsLine } from '../logic/explain.ts';
  import { YOU } from '../logic/players.ts';
  import RaisePanel from './RaisePanel.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { fmt } from './words.ts';

  let { session }: { session: Session } = $props();

  const hand = $derived(session.hand!);
  const legal = $derived(session.legal);
  const stack = $derived(hand.seats[YOU]!.stack);
  const callLabel = $derived.by(() => {
    if (legal?.check) return 'Check';
    if (legal?.call) return `Call ${fmt(legal.call)}${legal.call === stack ? ', all in' : ''}`;
    return 'Call';
  });
  const raiseLabel = $derived.by(() => {
    if (legal?.bet) return 'Bet';
    if (legal?.raise) return 'Raise';
    if (legal?.allIn) return `All in ${fmt(legal.allIn)}`;
    return 'Raise';
  });
  const canCall = $derived(!!legal && (legal.check || legal.call !== null));
  const canRaise = $derived(!!legal && (!!legal.bet || !!legal.raise || legal.allIn !== null));
  const odds = $derived(legal ? oddsLine(hand, legal) : null);
</script>

{#if session.raising && legal}
  <RaisePanel {session} {legal} />
{:else}
  <div class="controls">
    <div class="buttons">
      <button
        type="button"
        class="btn dark"
        aria-disabled={!legal?.fold}
        aria-keyshortcuts="F"
        onclick={() => session.fold()}
      >
        Fold
      </button>
      <button
        type="button"
        class="btn dark solid"
        aria-disabled={!canCall}
        aria-keyshortcuts="C"
        onclick={() => session.checkOrCall()}
      >
        {callLabel}
      </button>
      <button
        type="button"
        class="btn dark primary"
        aria-disabled={!canRaise}
        aria-keyshortcuts="R"
        onclick={() => session.openRaise()}
        use:focusIf={session.raiseClosed}
      >
        {raiseLabel}
      </button>
    </div>
    {#if odds}
      <p class="odds"><strong>Pot odds:</strong> {odds.replace(/^Pot odds: /, '')}</p>
    {/if}
  </div>
{/if}

<style>
  .controls {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .buttons {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .buttons .btn {
    min-height: 56px;
    padding: 6px 8px;
    font-size: var(--step-0);
  }
  .odds {
    padding: 8px 10px;
    border-radius: 10px;
    background: #15281f;
    color: #dce4df;
    font-size: 0.875rem;
  }
  .odds strong {
    color: var(--pk-text);
  }
</style>
