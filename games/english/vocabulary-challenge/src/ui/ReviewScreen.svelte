<!-- The review deck: words the player got wrong last time, most-missed first. -->
<script lang="ts">
  import { findPack, packs } from '../content/index.ts';
  import { reviewDeck } from '../logic/progress.ts';
  import Dots from './Dots.svelte';
  import Sentence from './Sentence.svelte';
  import { focusIf } from './focus.ts';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();

  const deck = $derived(reviewDeck(packs, session.save.words));
  const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
</script>

<section class="band" aria-labelledby="vc-deck">
  <div class="wrap">
    <h2 id="vc-deck" tabindex="-1" use:focusIf={true}>Review deck</h2>
    <p class="intro">
      Words you got wrong last time. They come back in your rounds until you know them.
    </p>
  </div>
</section>

<div class="content">
  <div class="wrap">
    {#if deck.length === 0}
      <p class="panel">No words to review yet. Words you miss will show up here.</p>
    {:else}
      <ul class="deck">
        {#each deck as { word, packId, progress } (word.id)}
          {@const sentence = word.sentences[0]}
          <li class="panel">
            <h3>{word.lemma}</h3>
            <p class="meta">
              {word.ipa}, <span class="pos">{word.pos}</span>, {findPack(packId)?.title}
            </p>
            <p>{word.definition}</p>
            {#if session.vietnamese}
              <p lang="vi">Tiếng Việt: <strong>{word.vi}</strong></p>
            {/if}
            {#if sentence}
              <p class="example">
                <Sentence text={sentence.text} span={sentence.gap} show="filled" />
              </p>
            {/if}
            <p class="meta progress">
              <Dots filled={progress.box} />
              Missed {times(progress.misses)}
            </p>
          </li>
        {/each}
      </ul>
    {/if}
    <div class="actions">
      <button type="button" class="btn" onclick={() => session.show('title')}>Back</button>
    </div>
  </div>
</div>

<style>
  .deck {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
    gap: 14px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  h3 {
    font-size: var(--step-2);
  }
  .meta {
    color: var(--ink-3);
    font-size: var(--step--1);
  }
  .pos {
    font-style: italic;
  }
  .example {
    padding-top: 2px;
  }
  .progress {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-top: 4px;
  }
</style>
