<!--
  A sentence or pairing with its tested word blanked (a gap), highlighted (a meaning question),
  or filled in and marked (after the answer).
-->
<script lang="ts">
  interface Props {
    text: string;
    span: [number, number];
    show: 'gap' | 'mark' | 'filled';
  }

  let { text, span, show }: Props = $props();

  const before = $derived(text.slice(0, span[0]));
  const word = $derived(text.slice(span[0], span[1]));
  const after = $derived(text.slice(span[1]));
</script>

{before}{#if show === 'gap'}<span class="blank">
    <span class="visually-hidden">blank</span>
  </span>{:else if show === 'mark'}<mark>{word}</mark>{:else}<strong>{word}</strong>{/if}{after}

<style>
  .blank {
    display: inline-block;
    width: 4.2em;
    height: 1em;
    margin: 0 0.1em;
    border-bottom: 3px solid var(--ink);
    vertical-align: baseline;
  }
  mark,
  strong {
    padding: 0 0.15em;
    border-radius: 4px;
    color: var(--ink);
    font-weight: 700;
  }
  mark {
    background: var(--yellow);
  }
  strong {
    background: var(--positive);
  }
</style>
