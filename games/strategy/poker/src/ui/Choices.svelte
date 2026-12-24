<!--
  A choice of one, as radio buttons drawn as tiles: difficulty and speed. The arrow keys move
  between them, as for any radio group.
-->
<script lang="ts" generics="T extends string">
  let {
    legend,
    name,
    options,
    value,
    names,
    hints,
    dark = false,
    onpick,
  }: {
    legend: string;
    name: string;
    options: readonly T[];
    value: T;
    names: Record<T, string>;
    hints: Record<T, string>;
    dark?: boolean;
    onpick: (value: T) => void;
  } = $props();
</script>

<fieldset class={['choices', { dark }]}>
  <legend>{legend}</legend>
  {#each options as option (option)}
    <label class="choice">
      <input
        type="radio"
        {name}
        value={option}
        checked={value === option}
        onchange={() => onpick(option)}
      />
      <span class="name">{names[option]}</span>
      <span class="hint">{hints[option]}</span>
    </label>
  {/each}
</fieldset>

<style>
  .choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }
  legend {
    margin-bottom: 8px;
    padding: 0;
    font-weight: 700;
  }
  .choice {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-height: 44px;
    padding: 10px 12px 10px 40px;
    border: var(--border);
    border-radius: 10px;
    background: var(--white);
    cursor: pointer;
  }
  .choice:has(input:checked) {
    background: var(--tint-green);
    outline: 3px solid var(--ink);
    outline-offset: -5px;
  }
  .choice:has(input:focus-visible) {
    outline: 3px solid var(--blue);
    outline-offset: 3px;
  }
  input {
    position: absolute;
    top: 13px;
    left: 12px;
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--ink);
  }
  .name {
    font-weight: 700;
  }
  .hint {
    color: var(--ink-3);
    font-size: var(--step--1);
  }
  .dark .choice {
    background: var(--pk-seat);
    border-color: var(--pk-line);
    color: var(--pk-text);
  }
  .dark .choice:has(input:checked) {
    border-color: var(--pk-gold);
    outline-color: var(--pk-gold);
    background: #15281f;
  }
  .dark .choice:has(input:focus-visible) {
    outline-color: var(--pk-text);
  }
  .dark input {
    accent-color: var(--pk-gold);
  }
  .dark .hint {
    color: var(--pk-muted);
  }
  @media (forced-colors: active) {
    .choice:has(input:checked) {
      outline-color: Highlight;
    }
  }
</style>
