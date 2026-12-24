<!--
  How to play (screen specifications, "Title card and How to play"): five short steps, then the
  keys, with a setting to turn the letter keys off.
-->
<script lang="ts">
  import Icon from './art/Icon.svelte';
  import Modal from './Modal.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
  const id = $props.id();

  const STEPS = [
    [
      'Hear the council.',
      'Each season, one or two matters come before the council. Two or three advisors speak.',
    ],
    [
      'Check what each advisor wants.',
      'Every advisor wants something, and it colours their advice. Each knows only part of the truth.',
    ],
    [
      'Choose, and seal the decree.',
      'Each option shows what it does now, what is uncertain (marked ?), and what comes later.',
    ],
    [
      "Set the season's policy.",
      'Taxes and trade in the Treasury, army spending in Military. Then end the season.',
    ],
    [
      'Read the Chronicle to see who was right.',
      'When a season ends, the Chronicle shows what happened, whose advice held up, and why.',
    ],
  ] as const;

  const KEYS = [
    ['1 to 4', 'Choose an option in the council'],
    ['Enter', 'Draft the decree from the option in focus'],
    ['Escape', 'Change your choice, or close a page'],
    ['C', 'Convene the council'],
    ['G, T, M, D, H', 'Realm, Treasury, Military, Diplomacy, Chronicle'],
    ['?', 'How to play'],
  ] as const;
</script>

<Modal class="yearend howto" labelledby="how-{id}" onclose={() => session.closeDialog()}>
  <div class="hin">
    <h2 id="how-{id}" tabindex="-1">How to play</h2>
    <p class="hlede">
      You rule Halvorne for three years, twelve seasons. Keep the kingdom stable, and learn whose
      advice to trust.
    </p>
    <ol class="steps">
      {#each STEPS as [step, text], i (i)}
        <li><span class="sn" aria-hidden="true">{i + 1}</span><span><b>{step}</b> {text}</span></li>
      {/each}
    </ol>
    <h3>Keys</h3>
    <dl class="keylist">
      {#each KEYS as [key, does] (key)}
        <div>
          <dt><kbd>{key}</kbd></dt>
          <dd>{does}</dd>
        </div>
      {/each}
    </dl>
    <label class="lk">
      <input
        type="checkbox"
        checked={session.letterKeys}
        onchange={(e) => session.setLetterKeys(e.currentTarget.checked)}
      /><span>Letter keys (C, G, T, M, D and H)</span>
    </label>
    <div class="hbtns">
      <button type="button" class="primary" onclick={() => session.closeDialog()}>
        <Icon name="crown" />Got it
      </button>
    </div>
  </div>
</Modal>

<style>
  .hin {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 28px clamp(20px, 4vw, 36px) 28px;
  }
  h2 {
    font: 600 34px/1.1 var(--k-serif);
  }
  h3 {
    margin-top: 6px;
    font: 600 22px/1.2 var(--k-serif);
    color: var(--k-ink);
  }
  .hlede {
    color: var(--k-ink-soft);
  }
  .steps {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 0;
    list-style: none;
  }
  .steps li {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }
  .sn {
    flex: none;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--k-emerald);
    color: var(--k-gold-text);
    font: 600 18px/1 var(--k-serif);
  }
  .steps b {
    color: var(--k-ink);
  }
  .keylist {
    display: grid;
    gap: 6px;
    margin: 0;
  }
  .keylist div {
    display: grid;
    grid-template-columns: minmax(110px, auto) 1fr;
    gap: 12px;
    align-items: baseline;
  }
  .keylist dd {
    margin: 0;
  }
  kbd {
    padding: 1px 7px;
    border: 1px solid var(--k-ink-soft);
    border-bottom-width: 2px;
    font: 600 14px/1.4 var(--k-sans);
    white-space: nowrap;
  }
  .lk {
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 44px;
    font-weight: 600;
  }
  .lk input {
    width: 22px;
    height: 22px;
    accent-color: var(--k-emerald);
  }
  .hbtns {
    display: flex;
    gap: 12px;
  }
</style>
