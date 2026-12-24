<!--
  The raise panel: the amount, a slider from the least raise to all in, a step either way, the
  quick sizes, Back and the confirm button (docs/poker-concept.md, Screens). The arrow keys move
  the amount by one big blind (App.svelte handles the keys).
-->
<script lang="ts">
  import { quickSizes } from '../logic/explain.ts';
  import type { Legal } from '../logic/hand.ts';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';
  import { fmt } from './words.ts';

  let { session, legal }: { session: Session; legal: Legal } = $props();

  const range = $derived((legal.bet ?? legal.raise)!);
  const step = $derived(session.hand!.blinds.big);
  const betting = $derived(!!legal.bet);
  const quick = $derived(quickSizes(session.hand!, legal));
  const amount = $derived(session.amount);
  const allIn = $derived(amount >= range.max);
  const confirm = $derived(
    allIn ? `All in, ${fmt(range.max)}` : `${betting ? 'Bet' : 'Raise to'} ${fmt(amount)}`,
  );
</script>

<div class="raise" role="group" aria-labelledby="pk-raise-label">
  <div class="amount">
    <label id="pk-raise-label" for="pk-raise">{betting ? 'Bet' : 'Raise to'}</label>
    <output for="pk-raise">{fmt(amount)}</output>
  </div>
  <div class="slide">
    <button
      type="button"
      class="btn dark step"
      aria-label={`${step} less`}
      aria-disabled={amount <= range.min}
      onclick={() => session.setAmount(amount - step)}
    >
      −
    </button>
    <input
      id="pk-raise"
      type="range"
      min={range.min}
      max={range.max}
      step="1"
      value={amount}
      aria-valuetext={allIn ? `All in, ${fmt(range.max)}` : fmt(amount)}
      oninput={(e) => session.setAmount(Number(e.currentTarget.value))}
      use:focusIf={true}
    />
    <button
      type="button"
      class="btn dark step"
      aria-label={`${step} more`}
      aria-disabled={amount >= range.max}
      onclick={() => session.setAmount(amount + step)}
    >
      +
    </button>
  </div>
  <p class="ends"><span>Least {fmt(range.min)}</span><span>All in {fmt(range.max)}</span></p>
  <div class="quick" role="group" aria-label="Quick sizes">
    {#each quick as size, i (size.label)}
      <button
        type="button"
        class="btn dark"
        aria-pressed={amount === size.to}
        aria-keyshortcuts={String(i + 1)}
        onclick={() => session.setAmount(size.to)}
      >
        {size.label}
      </button>
    {/each}
  </div>
  <div class="confirm">
    <button
      type="button"
      class="btn dark"
      aria-keyshortcuts="Escape"
      onclick={() => session.closeRaise()}
    >
      Back
    </button>
    <button type="button" class="btn dark primary" onclick={() => session.confirmRaise()}>
      {confirm}
    </button>
  </div>
</div>

<style>
  .raise {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .amount {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  label {
    font-weight: 700;
  }
  output {
    color: var(--pk-gold-text);
    font-family: var(--pk-display);
    font-size: var(--step-3);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .slide {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  input {
    flex: 1;
    min-width: 0;
    height: 44px;
    margin: 0;
    accent-color: var(--pk-gold);
  }
  .step {
    flex: none;
    width: 44px;
    min-height: 44px;
    padding: 0;
    font-size: var(--step-1);
  }
  .ends {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    color: var(--pk-muted);
    font-size: var(--step--1);
  }
  .quick {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(52px, 1fr));
    gap: 6px;
  }
  .quick .btn {
    min-height: 44px;
    padding: 4px 2px;
    border-color: var(--pk-gold);
    font-size: 0.875rem;
  }
  .quick .btn[aria-pressed='true'] {
    background: var(--pk-gold);
    color: var(--pk-navy);
  }
  .confirm {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 8px;
  }
  .confirm .btn {
    min-height: 56px;
  }
  @media (forced-colors: active) {
    .quick .btn[aria-pressed='true'] {
      border: 3px solid Highlight;
    }
  }
</style>
