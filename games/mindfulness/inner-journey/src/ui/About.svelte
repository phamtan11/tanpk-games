<!-- What this is, what it isn't, and who made the parts that aren't ours. -->
<script lang="ts">
  import Sheet from './Sheet.svelte';
  import type { Session } from './session.svelte.ts';

  let { session }: { session: Session } = $props();
  const id = $props.id();

  /** docs/inner-journey/asset-manifest.md has each of them, with its licence. */
  const MAKERS = [
    { of: 'wanderer', name: 'Kay Lousberg (KayKit)', url: 'https://kaylousberg.com', by: 'CC0' },
    { of: 'nature', name: 'Quaternius', url: 'https://quaternius.com', by: 'CC0' },
    {
      of: 'river',
      name: 'Thimras',
      url: 'https://opengameart.org/content/park-ambiences',
      by: 'CC0',
    },
    {
      of: 'birds',
      name: 'Joseph Sardin (BigSoundBank)',
      url: 'https://bigsoundbank.com/countryside-s0097.html',
      by: 'CC0',
    },
    {
      of: 'letters',
      name: 'The Philosopher Project Authors',
      url: 'https://fonts.google.com/specimen/Philosopher',
      by: 'OFL 1.1',
    },
    { of: 'picture', name: 'Three.js', url: 'https://threejs.org', by: 'MIT' },
  ] as const;

  const t = $derived(session.t.about);
</script>

<Sheet {session} name={t.name} back={session.t.back}>
  <div class="about">
    <p>{t.text}</p>
    <p>{t.care}</p>
    <p>{t.keeps}</p>
    <section aria-labelledby="thanks-{id}">
      <h3 id="thanks-{id}">{t.thanks}</h3>
      <ul>
        {#each MAKERS as { of, name, url, by } (of)}
          <li>
            <a href={url} target="_blank" rel="noopener">{name}</a>
            <span>{t.credits[of]} ({by})</span>
          </li>
        {/each}
      </ul>
      <p>{t.ours}</p>
    </section>
  </div>
</Sheet>

<style>
  .about,
  section {
    display: flex;
    flex-direction: column;
    gap: 16px;
    line-height: 1.6;
  }
  section {
    margin-top: 12px;
  }
  h3 {
    margin: 0;
    font: 700 1.5rem / 1.2 var(--j-display);
    color: var(--j-gold);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-direction: column;
  }
  a {
    align-self: flex-start;
    padding: 2px 0;
    color: inherit;
    font-weight: 700;
    text-decoration: underline;
    text-decoration-color: var(--j-river);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
  }
  a:hover {
    text-decoration-color: currentcolor;
  }
  @media (forced-colors: active) {
    h3 {
      color: CanvasText;
    }
    a {
      color: LinkText;
    }
  }
</style>
